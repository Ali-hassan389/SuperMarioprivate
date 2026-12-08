; ============================================================================
; asm/sound.asm - 16-bit x86 NASM DOS PC Speaker Sound Engine (PIT Channel 2)
; ============================================================================
; Non-blocking, tick-driven square-wave sound effect player using standard
; IBM PC 8253/8254 PIT ports 43h, 42h and PPI port 61h.
;
; Usage in your 30 Hz main loop:
;   - Trigger a sound anytime:    mov si, sfx_coin / call sound_play
;   - Call once per 30 Hz frame:  call sound_update
;   - Mute/clean up on exit:      call sound_stop
;
; PIT frequency formula:
;   divisor = 1193180 / freq_hz
;   Each sequence entry is: dw pit_divisor, db duration_ticks
;   Terminated by:          dw 0
; ============================================================================

; ----------------------------------------------------------------------------
; sound_play: Starts a non-blocking SFX sequence
; Input: SI = pointer to sound sequence table
; ----------------------------------------------------------------------------
sound_play:
    cmp byte [sfxMuted], 1
    je .done
    mov [sfxPtr], si
    mov byte [sfxTicks], 0
    call sound_update
.done:
    ret

; ----------------------------------------------------------------------------
; sound_update: Advances active PC Speaker SFX by 1 tick (call at 30 Hz)
; ----------------------------------------------------------------------------
sound_update:
    push ax
    push si

    mov si, [sfxPtr]
    or si, si
    jz .done

    cmp byte [sfxTicks], 0
    je .nextNote
    dec byte [sfxTicks]
    jmp .done

.nextNote:
    mov ax, [si]                ; PIT divisor (0 = end of SFX)
    or ax, ax
    jz .stopNow

    cmp ax, 1                   ; 1 = silent rest
    je .restNote
    call pc_speaker_on
    jmp .loadDuration

.restNote:
    call pc_speaker_off

.loadDuration:
    mov al, [si + 2]            ; duration in 30 Hz frames
    mov [sfxTicks], al
    add si, 3
    mov [sfxPtr], si
    jmp .done

.stopNow:
    call sound_stop

.done:
    pop si
    pop ax
    ret

; ----------------------------------------------------------------------------
; sound_stop: Silences PC Speaker immediately and clears active SFX pointer
; ----------------------------------------------------------------------------
sound_stop:
    mov word [sfxPtr], 0
    mov byte [sfxTicks], 0
    call pc_speaker_off
    ret

; ----------------------------------------------------------------------------
; pc_speaker_on: Programs PIT Channel 2 square wave and enables speaker gate
; Input: AX = PIT divisor (1193180 / frequency_hz)
; ----------------------------------------------------------------------------
pc_speaker_on:
    push ax
    mov al, 0xB6                ; PIT ch2, lobyte/hibyte, mode 3 (square wave)
    out 0x43, al
    pop ax
    out 0x42, al                ; low byte of divisor
    mov al, ah
    out 0x42, al                ; high byte of divisor
    in al, 0x61                 ; enable speaker & timer 2 gate (bits 0..1)
    or al, 0x03
    out 0x61, al
    ret

; ----------------------------------------------------------------------------
; pc_speaker_off: Disables PC Speaker gate (bits 0..1 of port 61h)
; ----------------------------------------------------------------------------
pc_speaker_off:
    push ax
    in al, 0x61
    and al, 0xFC
    out 0x61, al
    pop ax
    ret

; ----------------------------------------------------------------------------
; State Variables
; ----------------------------------------------------------------------------
sfxPtr      dw 0
sfxTicks    db 0
sfxMuted    db 0

; ----------------------------------------------------------------------------
; Sound Effect Tables (dw pit_divisor, db frames_at_30hz ... dw 0)
; ----------------------------------------------------------------------------

; Jump: rising chirp (240 Hz -> 620 Hz)
sfx_jump:
    dw 4971, 1                  ; 240 Hz
    dw 3728, 1                  ; 320 Hz
    dw 2711, 1                  ; 440 Hz
    dw 1924, 1                  ; 620 Hz
    dw 0

; Coin: classic B5 (988 Hz) -> E6 (1319 Hz)
sfx_coin:
    dw 1207, 2                  ; 988 Hz
    dw  905, 5                  ; 1319 Hz
    dw 0

; Block bump: low thud
sfx_bump:
    dw 7457, 1                  ; 160 Hz
    dw 12000, 1                 ; ~99 Hz
    dw 0

; Brick shatter: crunch burst
sfx_brick:
    dw 4589, 1                  ; 260 Hz
    dw 9943, 1                  ; 120 Hz
    dw 14914, 1                 ; 80 Hz
    dw 0

; Enemy stomp: bounce blip
sfx_stomp:
    dw 3140, 1                  ; 380 Hz
    dw 6628, 1                  ; 180 Hz
    dw 2057, 2                  ; 580 Hz
    dw 0

; Mushroom power-up arpeggio
sfx_powerup:
    dw 3043, 1                  ; G4 392 Hz
    dw 2415, 1                  ; B4 494 Hz
    dw 2032, 1                  ; D5 587 Hz
    dw 1522, 1                  ; G5 784 Hz
    dw 1810, 1                  ; E5 659 Hz
    dw 1522, 1                  ; G5 784 Hz
    dw 1140, 2                  ; C6 1047 Hz
    dw 0

; Mario death jingle
sfx_die:
    dw 2415, 2                  ; B4
    dw 1709, 2                  ; F5
    dw 1709, 2                  ; F5
    dw 1810, 2                  ; E5
    dw 2032, 2                  ; D5
    dw 2281, 5                  ; C5
    dw 0

; Flagpole victory fanfare
sfx_flagpole:
    dw 3043, 2                  ; G4
    dw 2281, 2                  ; C5
    dw 1810, 2                  ; E5
    dw 1522, 2                  ; G5
    dw 1810, 2                  ; E5
    dw 1522, 2                  ; G5
    dw 1140, 7                  ; C6
    dw 0
