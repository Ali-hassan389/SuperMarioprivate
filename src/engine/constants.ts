// Exact constants from source/include/const.inc + extended VGA palette indices for clouds, hills & castle

export const Color = {
  Trans: 0,
  Black: 0,
  Blue: 1,
  Green: 2,
  Red: 4,
  Dirt: 0x06,
  Grey: 8,
  Grass: 0x0a,
  GrassDark: 0x02,
  Sky: 47,
  LightRed: 12,
  Yellow: 0x0e,
  White: 15,
  Skin: 40,
  DarkDirt: 41,

  CoinOrange: 42,
  CoinGold: 43,
  CoinCream: 44,

  Brick: 45,
  Mortar: 46,
  TSky: 47,
  TGrass: 48,
  TDirt: 49,

  GoombaBrown: 50,
  GoombaSkin: 51,
  GoombaBlack: 52,

  ShroomRed: 53,
  ShroomStem: 54,
  BlockDark: 55,
  BlockOrange: 56,
  UsedBrown: 57,
  BrickHighlight: 58,
  PipeDark: 59,
  PipeMid: 60,
  PipeLight: 61,
  PipeShadow: 62,
  KoopaYellow: 63,

  // Extended VGA DAC entries (64..74) for pixel-art clouds, hills, bushes & castle
  CloudShade: 64,
  SkyTop: 65,
  SkyHorizon: 66,
  HillLight: 67,
  HillMid: 68,
  HillDark: 69,
  BushLight: 70,
  CastleLight: 71,
  CastleDark: 72,
  BlockShimmer1: 73,
  BlockShimmer2: 74,
} as const;

export const ScreenWidth = 320;
export const ScreenHeight = 200;
export const TileSize = 16;

// Level 1-1 coordinates
export const Block1X = 80;
export const Block1Y = 98;

export const Brick1X = 144;
export const Brick1Y = 98;
export const Block2X = 160;
export const Block2Y = 98;
export const Brick2X = 176;
export const Brick2Y = 98;
export const Block3X = 192;
export const Block3Y = 98;
export const Brick3X = 208;
export const Brick3Y = 98;

export const Block4X = 160;
export const Block4Y = 48;

// Level 1-2 coordinates
export const Pipe1X = 360;
export const Pipe1Y = 114;

export const Pipe2X = 460;
export const Pipe2Y = 98;
export const Pipe2Height = 48;
export const PipeSize = 32;

export const IslandBrick1X = 390;
export const IslandBlock1X = 406;
export const IslandBrick2X = 422;
export const IslandFloatY = 50;

export const Pit1X = 256;
export const Pit1Width = 48;
export const Pit1End = Pit1X + Pit1Width;
export const Pit2X = 540;
export const Pit2Width = 48;

export const DIR_RIGHT = 0;
export const DIR_LEFT = 1;

// Level 1-3 coordinates
export const Stair1X = 816;
export const Stair1Y = 130;
export const Stair2X = 832;
export const Stair2Y = 114;
export const Stair3X = 848;
export const Stair3Y = 98;
export const Stair4X = 864;
export const Stair4Y = 82;

// Flagpole
export const FlagPoleX = 915;
export const FlagTopY = 40;
export const FlagBaseX = 908;
export const FlagBaseY = 130;
export const FlagStartY = 44;
export const FlagEndY = 112;

// Block row after Pit 2
export const RowY = 98;
export const RowB1X = 656;
export const RowB2X = 672;
export const RowLX = 688;
export const RowB3X = 704;
export const RowB4X = 720;
export const RowMinX = 612;
export const RowMaxX = 734;

export const Pit3X = 752;
export const Pit3Width = 48;

export const HudHeight = 24;
export const StartTime = 300;
export const MAX_CAMERA_X = 640;

// 8.8 Fixed-point physics (exact values from const.inc)
export const AccelWalk = 0x0100;
export const FrictionSpeed = 0x0080;
export const MaxWalkSpeed = 0x0400;
export const MaxRunSpeed = 0x0600;
export const GravityFP = 0x0090;
export const JumpStartSpeed = -0x0840;
export const JumpCutSpeed = -0x0300;
export const MaxFallSpeed = 0x0600;
export const StompBounceSpeed = -0x0480;
export const DeathHopSpeed = -0x0500;
export const TimerHz = 30;

export const KoopaWakeFrames = 175;
export const KoopaGraceFrames = 8;
export const KoopaWalkSpeed = 1;
export const KoopaSlideSpeed = 3;
export const WinWalkFrames = 30;
export const PopupFrames = 22;
export const POPUP_COUNT = 4;

export enum GameState {
  TITLE = 0,
  PLAYING = 1,
  PAUSED = 2,
  DYING = 3,
  LIFELOST = 4,
  WIN = 5,
  COMPLETE = 6,
  GAMEOVER = 7,
  EXIT = 8,
}
