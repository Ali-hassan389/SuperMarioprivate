; ============================================================================
; asm/bg.asm - 16-bit x86 NASM VGA Mode 13h Parallax Background & Scenery
; ============================================================================
; Drop-in enhancement for MARIO.COM (320x200 256-color VGA Mode 13h).
; Adds:
;   - Extended VGA DAC colors (indices 64..74) via ports 3C8h / 3C9h
;   - 3-band sky gradient (SkyTop, Sky, SkyHorizon)
;   - Parallax drifting pixel-art clouds (0.25x cameraX + wind drift)
;   - Parallax stepped rolling hills (0.40x cameraX)
;   - Meadow bushes along safe ground spans
;   - Pixel-art stone castle past the flagpole (world X = 928)
;
; Expected symbols from your project:
;   bufferSeg        - segment of 320x200 offscreen framebuffer
;   cameraX          - word, current horizontal camera scroll (0..640)
;   animTick         - word, incremented once per 30 Hz game frame
;   DrawRect         - proc (ax=x, bx=y, cx=w, dx=h, si=color)
;   DrawBitmapSprite - proc (si=sprite, ax=x, bx=y, cx=w, dx=h, bp=transColor)
; ============================================================================

; Extended VGA Palette Indices (64..74)
ColorCloudShade   equ 64
ColorSkyTop       equ 65
ColorSkyHorizon   equ 66
ColorHillLight    equ 67
ColorHillMid      equ 68
ColorHillDark     equ 69
ColorBushLight    equ 70
ColorCastleLight  equ 71
ColorCastleDark   equ 72
ColorBlockShim1   equ 73
ColorBlockShim2   equ 74

; ----------------------------------------------------------------------------
; setupExtendedPalette: Programs VGA DAC entries 64..74 (6-bit R,G,B 0..63)
; ----------------------------------------------------------------------------
setupExtendedPalette:
    push ax
    push cx
    push dx
    push si

    mov dx, 0x03C8              ; VGA DAC Write Index Register
    mov al, 64                  ; Start at palette index 64
    out dx, al

    mov dx, 0x03C9              ; VGA DAC Data Register
    mov si, extendedDacTable
    mov cx, 11 * 3              ; 11 colors * 3 channels (R, G, B)
.dacLoop:
    lodsb
    out dx, al
    loop .dacLoop

    pop si
    pop dx
    pop cx
    pop ax
    ret

; 6-bit VGA RGB triples (0..63)
extendedDacTable:
    db 46, 52, 60               ; 64: CloudShade
    db 18, 35, 58               ; 65: SkyTop
    db 38, 52, 63               ; 66: SkyHorizon
    db 14, 46, 18               ; 67: HillLight
    db  6, 36, 12               ; 68: HillMid
    db  2, 22,  6               ; 69: HillDark
    db 24, 58, 22               ; 70: BushLight
    db 44, 42, 40               ; 71: CastleLight
    db 26, 24, 23               ; 72: CastleDark
    db 63, 46, 18               ; 73: BlockShimmer1
    db 63, 56, 30               ; 74: BlockShimmer2

; ----------------------------------------------------------------------------
; draw_sky_and_bg: Draws layered sky, parallax clouds, hills, bushes, castle
; ----------------------------------------------------------------------------
draw_sky_and_bg:
    push ax
    push bx
    push cx
    push dx
    push si
    push di
    push bp

    ; 1. Layered 3-band sky (y = 24..146)
    xor ax, ax
    mov bx, 24
    mov cx, 320
    mov dx, 30
    mov si, ColorSkyTop
    call DrawRect

    xor ax, ax
    mov bx, 54
    mov cx, 320
    mov dx, 62
    mov si, 47                  ; Classic Mario Sky (index 47)
    call DrawRect

    xor ax, ax
    mov bx, 116
    mov cx, 320
    mov dx, 30
    mov si, ColorSkyHorizon
    call DrawRect

    ; 2. Parallax drifting clouds: scroll = (cameraX / 4) + (animTick / 8)
    mov ax, [cameraX]
    shr ax, 2
    mov bx, [animTick]
    shr bx, 3
    add ax, bx
    and ax, 511                 ; 512px horizontal wrap loop
    mov [bgCloudScroll], ax

    mov di, cloudTable
    mov cx, CLOUD_COUNT
.cloudLoop:
    push cx
    mov ax, [di]                ; base cloud X
    sub ax, [bgCloudScroll]
    and ax, 511
    sub ax, 40                  ; allow smooth entry from left edge
    cmp ax, 320
    jge .nextCloud

    mov bx, [di + 2]            ; cloud Y
    mov dl, [di + 4]            ; 1 = large (32x14), 0 = small (24x11)
    cmp dl, 1
    jne .smallCloud
    mov si, cloud_large_sprite
    mov cx, 32
    mov dx, 14
    jmp .drawCloud
.smallCloud:
    mov si, cloud_small_sprite
    mov cx, 24
    mov dx, 11
.drawCloud:
    xor bp, bp                  ; transparent color = 0
    call DrawBitmapSprite
.nextCloud:
    add di, 5
    pop cx
    loop .cloudLoop

    ; 3. Parallax rolling hills: scroll = (cameraX * 2) / 5
    mov ax, [cameraX]
    shl ax, 1
    xor dx, dx
    mov bx, 5
    div bx
    mov [bgHillScroll], ax

    mov di, hillTable
    mov cx, HILL_COUNT
.hillLoop:
    push cx
    mov ax, [di]                ; hill base X
    sub ax, [bgHillScroll]
.wrapHillNeg:
    cmp ax, -84
    jge .hillInRange
    add ax, 480
    jmp .wrapHillNeg
.hillInRange:
    cmp ax, 320
    jge .nextHill
    mov cx, [di + 2]            ; width
    mov dx, [di + 4]            ; height
    call draw_pixel_hill
.nextHill:
    add di, 6
    pop cx
    loop .hillLoop

    ; 4. World-space meadow bushes on safe ground (y = 136)
    mov di, bushTable
    mov cx, BUSH_COUNT
.bushLoop:
    push cx
    mov ax, [di]
    sub ax, [cameraX]
    cmp ax, -24
    jl .nextBush
    cmp ax, 320
    jge .nextBush
    mov bx, 136
    mov si, bush_sprite
    mov cx, 24
    mov dx, 10
    xor bp, bp
    call DrawBitmapSprite
.nextBush:
    add di, 2
    pop cx
    loop .bushLoop

    ; 5. Pixel-art stone castle past the flagpole (world X = 928)
    mov ax, 928
    sub ax, [cameraX]
    cmp ax, -48
    jl .doneBg
    cmp ax, 320
    jge .doneBg
    call draw_pixel_castle

.doneBg:
    pop bp
    pop di
    pop si
    pop dx
    pop cx
    pop bx
    pop ax
    ret

; ----------------------------------------------------------------------------
; draw_pixel_hill: Draws a stepped pixel-art mound resting at y = 146
; Input: AX = screen X, CX = width, DX = height
; ----------------------------------------------------------------------------
draw_pixel_hill:
    push ax
    push bx
    push cx
    push dx
    push si
    push di

    mov [hillBaseX], ax
    mov [hillWidth], cx
    mov [hillHeight], dx
    xor di, di                  ; row = 0 .. height - 1
.rowLoop:
    cmp di, [hillHeight]
    jge .hillDone

    ; inset = (row * (width / 2)) / height
    mov ax, [hillWidth]
    shr ax, 1
    mul di
    div word [hillHeight]       ; AX = inset

    mov bx, 145
    sub bx, di                  ; screen Y = 145 - row

    mov cx, [hillWidth]
    sub cx, ax
    sub cx, ax                  ; row span width = width - 2 * inset
    cmp cx, 2
    jle .hillDone

    add ax, [hillBaseX]         ; row start X = hillBaseX + inset
    mov dx, 1
    mov si, ColorHillMid
    call DrawRect

    ; 1px dark outline on left & right edge
    mov dx, 1
    mov cx, 1
    mov si, ColorHillDark
    call DrawRect

    inc di
    jmp .rowLoop
.hillDone:
    pop di
    pop si
    pop dx
    pop cx
    pop bx
    pop ax
    ret

; ----------------------------------------------------------------------------
; draw_pixel_castle: Draws the finish-line pixel castle at screen X = AX
; ----------------------------------------------------------------------------
draw_pixel_castle:
    push ax
    push bx
    push cx
    push dx
    push si

    mov [castleX], ax
    ; Upper tower body
    add ax, 10
    mov bx, 90
    mov cx, 25
    mov dx, 18
    mov si, ColorCastleLight
    call DrawRect

    ; Lower keep body (45x38 resting on y=146)
    mov ax, [castleX]
    mov bx, 108
    mov cx, 45
    mov dx, 38
    mov si, ColorCastleLight
    call DrawRect

    ; Arched doorway
    mov ax, [castleX]
    add ax, 17
    mov bx, 124
    mov cx, 11
    mov dx, 22
    xor si, si                  ; Black
    call DrawRect

    pop si
    pop dx
    pop cx
    pop bx
    pop ax
    ret

; ----------------------------------------------------------------------------
; Background layout tables & scratch variables
; ----------------------------------------------------------------------------
bgCloudScroll   dw 0
bgHillScroll    dw 0
hillBaseX       dw 0
hillWidth       dw 0
hillHeight      dw 0
castleX         dw 0

CLOUD_COUNT     equ 6
cloudTable:
    dw  24, 34
    db 1
    dw 112, 48
    db 0
    dw 196, 30
    db 1
    dw 294, 46
    db 0
    dw 372, 36
    db 1
    dw 454, 52
    db 0

HILL_COUNT      equ 4
hillTable:
    dw  14, 72, 28
    dw 140, 46, 17
    dw 238, 80, 32
    dw 376, 54, 20

BUSH_COUNT      equ 8
bushTable:
    dw 42, 116, 322, 412, 504, 616, 708, 882

; ----------------------------------------------------------------------------
; 24x11 Small Cloud & 32x14 Large Cloud & 24x10 Bush VGA Sprites
; 0 = transparent, 15 = White, 64 = CloudShade, 2 = GrassDark, 10 = Grass, 70 = BushLight
; ----------------------------------------------------------------------------
cloud_small_sprite:
    db  0, 0, 0, 0, 0, 0, 0, 0,15,15,15,15,15,15, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0
    db  0, 0, 0, 0, 0, 0,15,15,15,15,15,15,15,15,15,15, 0, 0, 0, 0, 0, 0, 0, 0
    db  0, 0, 0, 0,15,15,15,15,15,15,15,15,15,15,15,15,15,15, 0, 0, 0, 0, 0, 0
    db  0, 0, 0,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15, 0, 0, 0, 0
    db  0, 0,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15, 0, 0, 0
    db  0,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15, 0, 0
    db 15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15, 0
    db 15,64,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,64,15
    db  0,64,64,64,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,64,64,64, 0
    db  0, 0,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64, 0, 0
    db  0, 0, 0, 0,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64, 0, 0, 0, 0

cloud_large_sprite:
    db  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,15,15,15,15,15,15,15, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0
    db  0, 0, 0, 0, 0, 0, 0, 0, 0,15,15,15,15,15,15,15,15,15,15,15, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0
    db  0, 0, 0, 0, 0, 0, 0, 0,15,15,15,15,15,15,15,15,15,15,15,15,15, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0
    db  0, 0, 0, 0, 0,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15, 0, 0, 0, 0, 0, 0, 0
    db  0, 0, 0,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15, 0, 0, 0, 0, 0
    db  0, 0,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15, 0, 0, 0
    db  0,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15, 0, 0
    db 15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15, 0
    db 15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15
    db 15,64,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,64,15
    db  0,64,64,64,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,64,64,64, 0
    db  0, 0,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64, 0, 0
    db  0, 0, 0, 0,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64,64, 0, 0, 0, 0
    db  0, 0, 0, 0, 0, 0, 0,64,64,64,64, 0, 0, 0,64,64,64,64,64, 0, 0, 0,64,64,64, 0, 0, 0, 0, 0, 0, 0

bush_sprite:
    db  0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, 2, 2, 2, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0
    db  0, 0, 0, 0, 0, 0, 0, 2,70,70,10,10,10,70,70,10, 2, 0, 0, 0, 0, 0, 0, 0
    db  0, 0, 0, 0, 2, 2, 2,70,70,10,10,10,10,10,70,10,10, 2, 2, 2, 0, 0, 0, 0
    db  0, 0, 0, 2,70,70,10,10,10,10,10,10,10,10,10,10,10,70,70,10, 2, 0, 0, 0
    db  0, 0, 2,70,10,10,10,10, 2,10,10,10,10,10, 2,10,10,10,10,10,10, 2, 0, 0
    db  0, 2,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10, 2, 0
    db  2,10,10,10, 2,10,10,10,10,10,10, 2,10,10,10,10,10,10, 2,10,10,10,10, 2
    db  2,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10, 2
    db  2, 2,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10, 2, 2
    db  2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2
