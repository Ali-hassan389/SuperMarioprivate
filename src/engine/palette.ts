// Exact VGA Mode 13h 256-color palette (0..15 standard, 40..63 from gfx_vid.asm, 64..74 extended scenic VGA DAC)

function dac6To8(v: number): number {
  return Math.round((v * 255) / 63);
}

export const PALETTE_RGB: Array<[number, number, number]> = Array.from({ length: 256 }, () => [0, 0, 0]);

const standard16: Array<[number, number, number]> = [
  [0x00, 0x00, 0x00], // 0: Black / Trans
  [0x00, 0x00, 0xaa], // 1: Blue
  [0x00, 0xaa, 0x00], // 2: Green / GrassDark
  [0x00, 0xaa, 0xaa], // 3: Cyan
  [0xaa, 0x00, 0x00], // 4: Red
  [0xaa, 0x00, 0xaa], // 5: Magenta
  [0xaa, 0x55, 0x00], // 6: Brown / Dirt
  [0xaa, 0xaa, 0xaa], // 7: Light Grey
  [0x55, 0x55, 0x55], // 8: Dark Grey
  [0x55, 0x55, 0xff], // 9: Light Blue
  [0x55, 0xff, 0x55], // 10: Light Green / Grass
  [0x55, 0xff, 0xff], // 11: Light Cyan
  [0xff, 0x55, 0x55], // 12: Light Red
  [0xff, 0x55, 0xff], // 13: Light Magenta
  [0xff, 0xff, 0x55], // 14: Yellow
  [0xff, 0xff, 0xff], // 15: White
];

for (let i = 0; i < standard16.length; i++) {
  PALETTE_RGB[i] = standard16[i];
}

// Original 24 custom 6-bit DAC colors (40..63) from source/gfx/gfx_vid.asm
const custom40to63: Array<[number, number, number]> = [
  [63, 44, 34], // 40 Skin
  [22, 10,  0], // 41 DarkDirt
  [49, 29,  2], // 42 CoinOrange
  [62, 49,  4], // 43 CoinGold
  [63, 58, 36], // 44 CoinCream
  [50, 19,  3], // 45 Brick
  [63, 47, 44], // 46 Mortar
  [23, 37, 63], // 47 Sky / TSky
  [ 0, 42,  0], // 48 TGrass
  [43, 25,  8], // 49 TDirt
  [34, 19,  0], // 50 GoombaBrown
  [63, 55, 42], // 51 GoombaSkin
  [ 1,  1,  1], // 52 GoombaBlack
  [52, 10,  1], // 53 ShroomRed
  [63, 55, 42], // 54 ShroomStem
  [23, 10,  0], // 55 BlockDark
  [63, 40, 17], // 56 BlockOrange
  [34, 25, 13], // 57 UsedBrown
  [62, 40, 25], // 58 BrickHighlight
  [ 0, 24,  0], // 59 PipeDark
  [ 1, 39,  1], // 60 PipeMid
  [24, 49, 19], // 61 PipeLight
  [ 2, 28,  2], // 62 PipeShadow
  [63, 55,  8], // 63 KoopaYellow
];

for (let i = 0; i < custom40to63.length; i++) {
  const [r, g, b] = custom40to63[i];
  PALETTE_RGB[40 + i] = [dac6To8(r), dac6To8(g), dac6To8(b)];
}

// Extended 6-bit VGA DAC colors (64..74) for clouds, sky bands, hills, bushes & castle
const extended64to74: Array<[number, number, number]> = [
  [48, 56, 63], // 64 CloudShade
  [17, 30, 58], // 65 SkyTop
  [32, 46, 63], // 66 SkyHorizon
  [12, 46, 16], // 67 HillLight
  [ 6, 35, 10], // 68 HillMid
  [ 2, 22,  6], // 69 HillDark
  [16, 52, 14], // 70 BushLight
  [46, 40, 34], // 71 CastleLight
  [28, 22, 18], // 72 CastleDark
  [63, 48, 22], // 73 BlockShimmer1
  [63, 55, 32], // 74 BlockShimmer2
];

for (let i = 0; i < extended64to74.length; i++) {
  const [r, g, b] = extended64to74[i];
  PALETTE_RGB[64 + i] = [dac6To8(r), dac6To8(g), dac6To8(b)];
}

export const PALETTE_RGBA32 = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  const [r, g, b] = PALETTE_RGB[i];
  PALETTE_RGBA32[i] = (255 << 24) | (b << 16) | (g << 8) | r;
}
