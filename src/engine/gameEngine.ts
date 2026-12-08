import { PCSpeakerAudio } from './audio';
import {
  AccelWalk,
  Block1X,
  Block1Y,
  Block2X,
  Block2Y,
  Block3X,
  Block3Y,
  Block4X,
  Block4Y,
  Brick1X,
  Brick1Y,
  Brick2X,
  Brick2Y,
  Brick3X,
  Brick3Y,
  Color,
  DeathHopSpeed,
  DIR_LEFT,
  DIR_RIGHT,
  FlagBaseX,
  FlagBaseY,
  FlagEndY,
  FlagPoleX,
  FlagStartY,
  FlagTopY,
  FrictionSpeed,
  GameState,
  GravityFP,
  HudHeight,
  IslandBlock1X,
  IslandBrick1X,
  IslandBrick2X,
  IslandFloatY,
  JumpCutSpeed,
  JumpStartSpeed,
  KoopaGraceFrames,
  KoopaSlideSpeed,
  KoopaWakeFrames,
  KoopaWalkSpeed,
  MAX_CAMERA_X,
  MaxFallSpeed,
  MaxRunSpeed,
  MaxWalkSpeed,
  Pipe1X,
  Pipe1Y,
  Pipe2X,
  Pipe2Y,
  PipeSize,
  Pit1End,
  Pit1Width,
  Pit1X,
  Pit2Width,
  Pit2X,
  Pit3Width,
  Pit3X,
  POPUP_COUNT,
  PopupFrames,
  RowB1X,
  RowB2X,
  RowB3X,
  RowB4X,
  RowLX,
  RowMaxX,
  RowMinX,
  RowY,
  ScreenHeight,
  ScreenWidth,
  Stair1X,
  Stair1Y,
  Stair2X,
  Stair2Y,
  Stair3X,
  Stair3Y,
  Stair4X,
  Stair4Y,
  StartTime,
  StompBounceSpeed,
  TileSize,
  TimerHz,
  WinWalkFrames,
} from './constants';
import {
  drawBiosText,
  drawBiosTextCentered,
  drawDecimalSmall,
  drawText3x5,
  drawText3x5Center,
} from './fonts';
import { VGAFramebuffer } from './framebuffer';
import {
  BLOCK_QUESTION_FRAMES,
  BLOCK_USED_SPRITE,
  BRICK_SPRITE,
  BUSH_H,
  BUSH_SPRITE,
  BUSH_W,
  CLOUD_LARGE_H,
  CLOUD_LARGE_SPRITE,
  CLOUD_LARGE_W,
  CLOUD_SMALL_H,
  CLOUD_SMALL_SPRITE,
  CLOUD_SMALL_W,
  COIN_ANIM_FRAMES,
  drawHeart,
  drawLifeMario,
  drawMarioSprite,
  GOOMBA_SQUISHED_FRAME,
  GOOMBA_WALK_FRAME,
  KOOPA_SHELL_SPRITE,
  KOOPA_WALK_SPRITE,
  PIPE_NECK_SPRITE,
  PIPE_SPRITE,
  SHROOM_SPRITE,
  STAIR_SPRITE,
} from './sprites';

export interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  shift: boolean;
}

interface Goomba {
  active: number;
  x: number;
  y: number;
  dir: number;
  speed: number;
  timer: number;
  minX: number;
  maxX: number;
}

interface Koopa {
  active: number;
  dir: number;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  timer: number;
  grace: number;
  pitX: number;
}

interface BlockCoin {
  active: boolean;
  landed: boolean;
  x: number;
  y: number;
  baseY: number;
  velY: number;
  timer: number;
}

interface ScorePopup {
  x: number;
  y: number;
  value: number;
  frames: number;
}

interface PixelParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: number;
  gravity: number;
  life: number;
}

const STOMP_TABLE = [100, 200, 400, 500, 800, 1000, 2000, 4000, 5000, 8000];

const STATIC_COINS: ReadonlyArray<[number, number]> = [
  [224, 128],
  [240, 128],
  [264, 96],
  [288, 84],
  [312, 96],
  [160, 32],
  [410, 96],
  [434, 96],
  [548, 96],
  [572, 84],
  [596, 96],
  [672, 128],
  [696, 128],
  [816, 114],
  [832, 98],
  [848, 82],
  [864, 66],
];

const SHROOM_FLOORS: ReadonlyArray<[number, number, number]> = [
  [Block1X, Block1X + 16, Block1Y - 16],
  [Pipe1X, Pipe1X + PipeSize, Pipe1Y - 16],
  [Pipe2X, Pipe2X + PipeSize, Pipe2Y - 16],
  [IslandBrick1X, IslandBrick2X + 16, IslandFloatY - 16],
  [0, Pit1X, 130],
  [Pit1End, Pit2X, 130],
  [Pit2X + Pit2Width, Pit3X, 130],
  [Pit3X + Pit3Width, 1000, 130],
];

// Parallax cloud layout (wrapped across 512px sky loop)
const WORLD_CLOUDS: ReadonlyArray<{ x: number; y: number; large: boolean }> = [
  { x: 24, y: 34, large: true },
  { x: 112, y: 48, large: false },
  { x: 196, y: 30, large: true },
  { x: 294, y: 46, large: false },
  { x: 372, y: 36, large: true },
  { x: 454, y: 52, large: false },
];

// Parallax rolling hill layout (wrapped across 480px hill loop)
const WORLD_HILLS: ReadonlyArray<{ x: number; w: number; h: number }> = [
  { x: 14, w: 72, h: 28 },
  { x: 140, w: 46, h: 17 },
  { x: 238, w: 80, h: 32 },
  { x: 376, w: 54, h: 20 },
];

// World-space bushes on safe ground spans (y = 146 - BUSH_H = 136)
const WORLD_BUSHES: ReadonlyArray<number> = [
  42, 116, 322, 412, 504, 616, 708, 882,
];

function createKoopaInit(index: number): Koopa {
  if (index === 0) {
    return {
      active: 1,
      dir: 0,
      x: Pipe1X + 8,
      y: Pipe1Y - 16,
      minX: Pipe1X,
      maxX: Pipe1X + PipeSize - 16,
      timer: 0,
      grace: 0,
      pitX: 0,
    };
  }
  if (index === 1) {
    return {
      active: 1,
      dir: 1,
      x: 412,
      y: 130,
      minX: Pipe1X + PipeSize,
      maxX: Pipe2X - 16,
      timer: 0,
      grace: 0,
      pitX: 0,
    };
  }
  return {
    active: 1,
    dir: 1,
    x: 700,
    y: 130,
    minX: RowMinX,
    maxX: RowMaxX,
    timer: 0,
    grace: 0,
    pitX: Pit2X + Pit2Width,
  };
}

export class SuperMarioEngine {
  public readonly fb = new VGAFramebuffer();
  public readonly sfx = new PCSpeakerAudio();
  public state: GameState = GameState.TITLE;

  public readonly input: InputState = {
    left: false,
    right: false,
    jump: false,
    shift: false,
  };

  private onMuteChange?: (muted: boolean) => void;

  // Menu cursor indices
  private titleSelection = 0; // 0 = START GAME, 1 = EXIT
  private pauseSelection = 0; // 0 = RESUME, 1 = RESTART, 2 = MAIN MENU

  // Animation & timing counters
  private animTick = 0;
  private lifeLostFrames = 0;

  // Player state (exact 8.8 fixed-point assembly physics)
  private marioX = 32;
  private marioXFrac = 0;
  private marioYFrac = 0;
  private velX = 0;
  private marioY = 130;
  private marioW = TileSize;
  private marioH = TileSize;
  private readonly groundY = 130;
  private isJumping = false;
  private velocityY = 0;
  private isSuperMario = false;
  private marioDir = DIR_RIGHT;
  private marioWalkTick = 0;
  private invincTimer = 0;

  // Camera
  private cameraX = 0;

  // Score, lives, coins, time
  private score = 0;
  private lives = 3;
  private coins = 0;
  private timeLeft = StartTime;
  private timeAcc = 0;
  private stompChain = 0;
  private stompGrace = 0;

  // Level complete summary snapshot
  private lcSeconds = 0;
  private lcPreScore = 0;
  private lcBonus = 0;

  // Death animation
  private deathPending = false;
  private deathY = 0;
  private deathFrac = 0;
  private deathVel = 0;

  // Win sequence
  private flagY = FlagStartY;
  private flagDown = false;
  private winPhase = 0;
  private winTimer = 0;
  private levelDone = false;

  // Block & brick states
  private block1Hit = false;
  private block2Hit = false;
  private block3Hit = false;
  private block4Hit = false;
  private brick1Hit = false;
  private brick2Hit = false;
  private brick3Hit = false;
  private islandBrick1Hit = false;
  private islandBrick2Hit = false;
  private islandBlockHit = false;
  private rowB1Hit = false;
  private rowB2Hit = false;
  private rowB3Hit = false;
  private rowB4Hit = false;
  private rowLHit = false;
  private blockBumpTimer: Record<string, number> = {};

  // Mushroom
  private shroomActive = 0;
  private shroomX = Block1X;
  private shroomY = Block1Y;
  private shroomTop = Block1Y - 16;
  private shroomVelX = 1;

  // Dynamic coins
  private blockCoins: BlockCoin[] = Array.from({ length: 3 }, () => ({
    active: false,
    landed: false,
    x: 0,
    y: 0,
    baseY: 0,
    velY: 0,
    timer: 0,
  }));

  // Static coins
  private coin2Got: boolean[] = Array(STATIC_COINS.length).fill(false);

  // Enemies
  private goombas: Goomba[] = [
    { active: 1, x: 200, y: 130, dir: 1, speed: 1, timer: 0, minX: 16, maxX: 240 },
    { active: 1, x: 100, y: 130, dir: 0, speed: 1, timer: 0, minX: 16, maxX: 240 },
    { active: 1, x: 424, y: 130, dir: 0, speed: 1, timer: 0, minX: Pipe1X + PipeSize, maxX: Pipe2X - 16 },
    { active: 1, x: 640, y: 130, dir: 0, speed: 1, timer: 0, minX: RowMinX, maxX: RowMaxX },
  ];

  private koopas: Koopa[] = [createKoopaInit(0), createKoopaInit(1), createKoopaInit(2)];

  // Score popups
  private popups: ScorePopup[] = Array.from({ length: POPUP_COUNT }, () => ({
    x: 0,
    y: 0,
    value: 0,
    frames: 0,
  }));

  // Pixel-art debris & dust particles
  private particles: PixelParticle[] = [];

  constructor(onMuteChange?: (muted: boolean) => void) {
    this.onMuteChange = onMuteChange;
    this.render();
  }

  public isMuted(): boolean {
    return this.sfx.muted;
  }

  public toggleMute(): void {
    this.sfx.muted = !this.sfx.muted;
    this.onMuteChange?.(this.sfx.muted);
    if (!this.sfx.muted) {
      this.sfx.unlock();
      this.sfx.menuMove();
    }
  }

  // =========================================================================
  // DISCRETE KEY HANDLERS (MENUS, PAUSE, RESTART)
  // =========================================================================

  public handleKeyDown(code: string): void {
    this.sfx.unlock();

    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (this.state === GameState.TITLE) {
      if (code === 'ArrowUp' || code === 'KeyW') {
        if (this.titleSelection !== 0) {
          this.titleSelection = 0;
          this.sfx.menuMove();
        }
      } else if (code === 'ArrowDown' || code === 'KeyS') {
        if (this.titleSelection !== 1) {
          this.titleSelection = 1;
          this.sfx.menuMove();
        }
      } else if (code === 'Enter' || code === 'Space') {
        this.sfx.menuSelect();
        if (this.titleSelection === 0) {
          this.startGame();
        } else {
          this.state = GameState.EXIT;
        }
      }
      return;
    }

    if (this.state === GameState.PLAYING) {
      if (code === 'KeyP' || code === 'Escape') {
        this.pauseSelection = 0;
        this.state = GameState.PAUSED;
        this.sfx.pause();
      }
      return;
    }

    if (this.state === GameState.PAUSED) {
      if (code === 'KeyP' || code === 'Escape') {
        this.state = GameState.PLAYING;
        this.timeAcc = 0;
        this.sfx.pause();
      } else if (code === 'KeyR') {
        this.sfx.menuSelect();
        this.startGame();
      } else if (code === 'ArrowUp' || code === 'KeyW') {
        this.pauseSelection = (this.pauseSelection + 2) % 3;
        this.sfx.menuMove();
      } else if (code === 'ArrowDown' || code === 'KeyS') {
        this.pauseSelection = (this.pauseSelection + 1) % 3;
        this.sfx.menuMove();
      } else if (code === 'Enter' || code === 'Space') {
        this.sfx.menuSelect();
        if (this.pauseSelection === 0) {
          this.state = GameState.PLAYING;
          this.timeAcc = 0;
        } else if (this.pauseSelection === 1) {
          this.startGame();
        } else {
          this.returnToTitle();
        }
      }
      return;
    }

    if (this.state === GameState.LIFELOST) {
      if (code === 'Enter' || code === 'Space') {
        this.lifeLostFrames = 0;
      }
      return;
    }

    if (
      this.state === GameState.COMPLETE ||
      this.state === GameState.GAMEOVER ||
      this.state === GameState.EXIT
    ) {
      if (code === 'Enter' || code === 'Space' || code === 'KeyR') {
        this.sfx.menuSelect();
        this.startGame();
      } else if (code === 'Escape') {
        this.sfx.menuMove();
        this.returnToTitle();
      }
    }
  }

  public startGame(): void {
    this.sfx.unlock();
    this.newGameInit();
    this.state = GameState.PLAYING;
    this.input.jump = false;
  }

  public returnToTitle(): void {
    this.newGameInit();
    this.titleSelection = 0;
    this.state = GameState.TITLE;
  }

  // =========================================================================
  // 30 HZ SIMULATION TICK
  // =========================================================================

  public tick(): void {
    this.animTick++;

    // Decay block bump animations
    for (const key of Object.keys(this.blockBumpTimer)) {
      this.blockBumpTimer[key]--;
      if (this.blockBumpTimer[key] <= 0) {
        delete this.blockBumpTimer[key];
      }
    }

    // Update pixel particles
    if (this.state !== GameState.PAUSED) {
      this.updateParticles();
    }

    switch (this.state) {
      case GameState.PLAYING:
        this.tickPlaying();
        break;
      case GameState.DYING:
        this.tickDying();
        break;
      case GameState.LIFELOST:
        this.tickLifeLost();
        break;
      case GameState.WIN:
        this.tickWin();
        break;
      default:
        break;
    }

    this.render();
  }

  private tickPlaying(): void {
    this.playFrame();
    if (this.deathPending) {
      this.startDying();
      return;
    }
    if (this.flagDown) {
      this.state = GameState.WIN;
    }
  }

  private tickWin(): void {
    this.playFrame();
    if (this.levelDone) {
      this.levelDone = false;
      this.lcSeconds = this.timeLeft;
      this.lcPreScore = this.score;
      this.awardTimeBonus(this.lcSeconds);
      this.lcBonus = this.lcSeconds * 50;
      this.state = GameState.COMPLETE;
    }
  }

  private startDying(): void {
    this.deathPending = false;
    this.sfx.die();
    if (this.marioY >= 192) {
      this.finishDying();
      return;
    }
    this.invincTimer = 0;
    this.deathY = this.marioY;
    this.deathFrac = 0;
    this.deathVel = DeathHopSpeed;
    this.state = GameState.DYING;
  }

  private tickDying(): void {
    const sum = this.deathFrac + this.deathVel;
    const dy = sum >> 8;
    this.deathFrac = sum & 0xff;
    this.deathY += dy;
    this.deathVel += 0x60;

    if (this.deathY >= ScreenHeight + 20) {
      this.finishDying();
    }
  }

  private finishDying(): void {
    this.lives = Math.max(0, this.lives - 1);
    if (this.lives === 0) {
      this.state = GameState.GAMEOVER;
      this.sfx.gameOver();
    } else {
      if (this.timeLeft === 0) {
        this.timeLeft = StartTime;
      }
      this.lifeLostFrames = 54;
      this.state = GameState.LIFELOST;
    }
  }

  private tickLifeLost(): void {
    this.lifeLostFrames--;
    if (this.lifeLostFrames <= 0) {
      this.resetLevelState();
      this.state = GameState.PLAYING;
    }
  }

  // =========================================================================
  // WORLD RESET & INIT
  // =========================================================================

  private newGameInit(): void {
    this.score = 0;
    this.lives = 3;
    this.coins = 0;
    this.particles = [];
    this.blockBumpTimer = {};
    this.resetWorldFull();
  }

  private resetWorldFull(): void {
    for (const g of this.goombas) {
      g.active = 1;
      g.y = 130;
    }
    for (const k of this.koopas) {
      k.active = 1;
    }
    this.block1Hit = false;
    this.block2Hit = false;
    this.block3Hit = false;
    this.block4Hit = false;
    this.brick1Hit = false;
    this.brick2Hit = false;
    this.brick3Hit = false;
    this.islandBrick1Hit = false;
    this.islandBrick2Hit = false;
    this.islandBlockHit = false;
    this.rowB1Hit = false;
    this.rowB2Hit = false;
    this.rowB3Hit = false;
    this.rowB4Hit = false;
    this.rowLHit = false;
    this.shroomActive = 0;
    for (const c of this.blockCoins) c.active = false;
    this.coin2Got.fill(false);
    this.timeLeft = StartTime;
    this.resetLevelState();
  }

  private resetOneGoomba(g: Goomba, initX: number, initDir: number): void {
    if (g.active === 1 && g.y === 130) {
      g.x = initX;
      g.dir = initDir;
    } else {
      g.active = 0;
    }
  }

  private resetOneKoopa(index: number): void {
    const k = this.koopas[index];
    if (k.active !== 0 && k.active !== 4) {
      this.koopas[index] = createKoopaInit(index);
    } else {
      k.active = 0;
    }
  }

  private resetLevelState(): void {
    this.marioX = 32;
    this.marioXFrac = 0;
    this.marioYFrac = 0;
    this.velX = 0;
    this.winPhase = 0;
    this.marioY = 130;
    this.marioH = TileSize;
    this.velocityY = 0;
    this.isJumping = false;
    this.isSuperMario = false;
    this.invincTimer = 0;
    this.marioWalkTick = 0;
    this.cameraX = 0;
    this.particles = [];
    this.blockBumpTimer = {};

    this.resetOneGoomba(this.goombas[0], 200, 1);
    this.resetOneGoomba(this.goombas[1], 100, 0);
    this.resetOneGoomba(this.goombas[2], 424, 0);
    this.resetOneGoomba(this.goombas[3], 640, 0);

    this.resetOneKoopa(0);
    this.resetOneKoopa(1);
    this.resetOneKoopa(2);

    this.flagDown = false;
    this.flagY = FlagStartY;
    this.stompChain = 0;
    for (const p of this.popups) p.frames = 0;
    this.deathPending = false;
    this.levelDone = false;
    this.timeAcc = 0;
  }

  // =========================================================================
  // PIXEL PARTICLES (BRICK DEBRIS & DUST)
  // =========================================================================

  private spawnDust(worldX: number, worldY: number, count = 3): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: worldX + (Math.random() - 0.5) * 6,
        y: worldY - 2,
        vx: (Math.random() - 0.5) * 1.4,
        vy: -0.4 - Math.random() * 0.7,
        size: 2,
        color: i % 2 === 0 ? Color.White : Color.CloudShade,
        gravity: 0.04,
        life: 8 + Math.floor(Math.random() * 5),
      });
    }
  }

  private spawnBrickShatter(worldX: number, worldY: number): void {
    const chunks: ReadonlyArray<[number, number]> = [
      [-2.1, -4.6],
      [2.1, -4.6],
      [-1.4, -3.0],
      [1.4, -3.0],
    ];
    for (let i = 0; i < chunks.length; i++) {
      const [vx, vy] = chunks[i];
      this.particles.push({
        x: worldX + (vx > 0 ? 9 : 3),
        y: worldY + (i < 2 ? 3 : 9),
        vx,
        vy,
        size: 4,
        color: i % 2 === 0 ? Color.BlockOrange : Color.BrickHighlight,
        gravity: 0.38,
        life: 26,
      });
    }
  }

  private spawnSparkles(worldX: number, worldY: number, color: number): void {
    const dirs: ReadonlyArray<[number, number]> = [
      [-1.5, -1.6],
      [1.5, -1.6],
      [-0.8, -2.4],
      [0.8, -2.4],
    ];
    for (const [vx, vy] of dirs) {
      this.particles.push({
        x: worldX + 7,
        y: worldY + 4,
        vx,
        vy,
        size: 2,
        color,
        gravity: 0.12,
        life: 10,
      });
    }
  }

  private updateParticles(): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life--;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
    }
  }

  // =========================================================================
  // GAMEPLAY FRAME STEP
  // =========================================================================

  private playFrame(): void {
    this.checkInput();
    this.applyPhysics();
    this.updateCamera();

    if (this.flagDown && this.flagY < FlagEndY) {
      this.flagY += 2;
    }

    this.updateCoins();
    this.updateShroom();
    this.updateGoombas();
    this.updateKoopas();
    this.updatePopups();

    if (this.invincTimer > 0) this.invincTimer--;
    if (this.stompGrace > 0) this.stompGrace--;
    this.updateTimer();
  }

  private checkInput(): void {
    if (this.flagDown) return;
    if (this.input.jump && !this.isJumping) {
      this.isJumping = true;
      this.velocityY = JumpStartSpeed;
      this.sfx.jump(this.isSuperMario);
    }
    this.updateHorizontal();
  }

  private updateHorizontal(): void {
    const maxSpeed = this.input.shift ? MaxRunSpeed : MaxWalkSpeed;
    let vx = this.velX;

    if (this.input.left === this.input.right) {
      if (vx > 0) vx = Math.max(0, vx - FrictionSpeed);
      else if (vx < 0) vx = Math.min(0, vx + FrictionSpeed);
    } else if (this.input.left) {
      this.marioDir = DIR_LEFT;
      if (vx > 0) {
        vx -= AccelWalk;
      }
      vx -= AccelWalk;
      if (vx < -maxSpeed) vx = -maxSpeed;
    } else {
      this.marioDir = DIR_RIGHT;
      if (vx < 0) {
        vx += AccelWalk;
      }
      vx += AccelWalk;
      if (vx > maxSpeed) vx = maxSpeed;
    }

    this.velX = vx;

    if (!this.isJumping && Math.abs(vx) > 0) {
      this.marioWalkTick++;
    } else if (vx === 0) {
      this.marioWalkTick = 0;
    }

    const sum = this.marioXFrac + this.velX;
    const dx = sum >> 8;
    this.marioXFrac = sum & 0xff;
    let nx = this.marioX + dx;

    if (nx < 0) {
      nx = 0;
      this.velX = 0;
    }
    const maxX = 960 - this.marioW;
    if (nx > maxX) {
      nx = maxX;
      this.velX = 0;
    }

    this.marioX = nx;
    const beforePipes = this.marioX;
    this.resolvePipeWalls();
    if (this.marioX !== beforePipes) {
      this.velX = 0;
    }
  }

  private applyPhysics(): void {
    if (this.winPhase !== 0) {
      this.winSequence();
      return;
    }

    this.resolvePipeWalls();
    this.resolveStairWalls();
    this.resolveBlockWalls();
    this.checkFlagTouch();

    if (this.velocityY < 0 && !this.input.jump && this.velocityY < JumpCutSpeed) {
      this.velocityY = JumpCutSpeed;
    }

    const sum = this.marioYFrac + this.velocityY;
    const dy = sum >> 8;
    this.marioYFrac = sum & 0xff;
    let ny = this.marioY + dy;
    if (ny < HudHeight) {
      ny = HudHeight;
      this.velocityY = 0;
    }
    this.marioY = ny;

    this.velocityY = Math.min(MaxFallSpeed, this.velocityY + GravityFP);

    if (this.velocityY < 0) {
      this.checkHeadBumps();
    } else {
      this.checkStandingOnBlocks();
    }

    const centerX = this.marioX + (this.marioW >> 1);
    const inPit =
      (centerX >= Pit1X && centerX < Pit1End) ||
      (centerX >= Pit2X && centerX < Pit2X + Pit2Width) ||
      (centerX >= Pit3X && centerX < Pit3X + Pit3Width);

    if (inPit) {
      if (this.marioY >= ScreenHeight + 16) {
        this.deathPending = true;
      }
      return;
    }

    const floorY = this.isSuperMario ? this.groundY - 16 : this.groundY;
    if (this.marioY >= floorY) {
      this.marioY = floorY;
      this.velocityY = 0;
      this.isJumping = false;
      this.stompChain = 0;
    }
  }

  private triggerBlockBump(key: string): void {
    this.blockBumpTimer[key] = 5;
  }

  private getBlockBumpOffset(key: string): number {
    const rem = this.blockBumpTimer[key];
    if (!rem) return 0;
    if (rem === 3) return -3;
    if (rem === 4 || rem === 2) return -2;
    return -1;
  }

  private checkHeadBumps(): void {
    if (this.checkBumpTarget(Block1X, Block1Y)) {
      this.triggerBlockBump('block1');
      if (!this.block1Hit) {
        this.block1Hit = true;
        this.spawnShroomAt(Block1X, Block1Y);
        this.spawnSparkles(Block1X, Block1Y - 4, Color.Yellow);
      }
      this.sfx.blockBump();
    }
    if (this.checkBumpTarget(Block2X, Block2Y)) {
      this.triggerBlockBump('block2');
      if (!this.block2Hit) {
        this.block2Hit = true;
        this.spawnCoin(Block2X, Block2Y);
        this.sfx.coin();
      } else {
        this.sfx.blockBump();
      }
    }
    if (this.checkBumpTarget(Block3X, Block3Y)) {
      this.triggerBlockBump('block3');
      if (!this.block3Hit) {
        this.block3Hit = true;
        this.spawnCoin(Block3X, Block3Y);
        this.sfx.coin();
      } else {
        this.sfx.blockBump();
      }
    }
    if (this.checkBumpTarget(Block4X, Block4Y)) {
      this.triggerBlockBump('block4');
      if (!this.block4Hit) {
        this.block4Hit = true;
        this.spawnCoin(Block4X, Block4Y);
        this.sfx.coin();
      } else {
        this.sfx.blockBump();
      }
    }

    const handleBrick = (
      key: string,
      x: number,
      y: number,
      isHit: boolean,
      setHit: () => void,
    ) => {
      if (isHit) return;
      if (!this.checkBumpTarget(x, y)) return;
      if (this.isSuperMario) {
        setHit();
        this.scoreEvent(50, x, y);
        this.spawnBrickShatter(x, y);
        this.sfx.brickBreak();
      } else {
        this.triggerBlockBump(key);
        this.sfx.blockBump();
      }
    };

    handleBrick('brick1', Brick1X, Brick1Y, this.brick1Hit, () => (this.brick1Hit = true));
    handleBrick('brick2', Brick2X, Brick2Y, this.brick2Hit, () => (this.brick2Hit = true));
    handleBrick('brick3', Brick3X, Brick3Y, this.brick3Hit, () => (this.brick3Hit = true));

    handleBrick(
      'islandBrick1',
      IslandBrick1X,
      IslandFloatY,
      this.islandBrick1Hit,
      () => (this.islandBrick1Hit = true),
    );
    handleBrick(
      'islandBrick2',
      IslandBrick2X,
      IslandFloatY,
      this.islandBrick2Hit,
      () => (this.islandBrick2Hit = true),
    );
    if (this.checkBumpTarget(IslandBlock1X, IslandFloatY)) {
      this.triggerBlockBump('islandBlock');
      if (!this.islandBlockHit) {
        this.islandBlockHit = true;
        this.spawnShroomAt(IslandBlock1X, IslandFloatY);
        this.spawnSparkles(IslandBlock1X, IslandFloatY - 4, Color.Yellow);
      }
      this.sfx.blockBump();
    }

    handleBrick('rowB1', RowB1X, RowY, this.rowB1Hit, () => (this.rowB1Hit = true));
    handleBrick('rowB2', RowB2X, RowY, this.rowB2Hit, () => (this.rowB2Hit = true));
    handleBrick('rowB3', RowB3X, RowY, this.rowB3Hit, () => (this.rowB3Hit = true));
    handleBrick('rowB4', RowB4X, RowY, this.rowB4Hit, () => (this.rowB4Hit = true));

    if (this.checkBumpTarget(RowLX, RowY)) {
      this.triggerBlockBump('rowL');
      if (!this.rowLHit) {
        this.rowLHit = true;
        this.spawnCoin(RowLX, RowY);
        this.sfx.coin();
      } else {
        this.sfx.blockBump();
      }
    }
  }

  private checkBumpTarget(tx: number, ty: number): boolean {
    if (this.marioX + this.marioW - 4 < tx) return false;
    if (this.marioX + 4 > tx + TileSize) return false;
    if (this.marioY < ty) return false;
    if (this.marioY > ty + TileSize) return false;
    this.marioY = ty + TileSize;
    this.velocityY = 1;
    return true;
  }

  private checkStandingOnBlocks(): void {
    if (this.velocityY < 0) return;

    const targets: Array<[number, number]> = [
      [Stair1X, Stair1Y],
      [Stair2X, Stair2Y],
      [Stair3X, Stair3Y],
      [Stair4X, Stair4Y],
      [FlagBaseX, FlagBaseY],
    ];
    if (!this.rowB1Hit) targets.push([RowB1X, RowY]);
    if (!this.rowB2Hit) targets.push([RowB2X, RowY]);
    if (!this.rowB3Hit) targets.push([RowB3X, RowY]);
    if (!this.rowB4Hit) targets.push([RowB4X, RowY]);
    targets.push([RowLX, RowY]);

    targets.push([Block1X, Block1Y], [Block2X, Block2Y], [Block3X, Block3Y], [Block4X, Block4Y]);
    if (!this.brick1Hit) targets.push([Brick1X, Brick1Y]);
    if (!this.brick2Hit) targets.push([Brick2X, Brick2Y]);
    if (!this.brick3Hit) targets.push([Brick3X, Brick3Y]);

    for (const [tx, ty] of targets) {
      if (this.checkLandOnTarget(tx, ty)) return;
    }

    if (this.checkLandOnPipe(Pipe1X, Pipe1Y)) return;
    if (this.checkLandOnPipe(Pipe2X, Pipe2Y)) return;

    if (!this.islandBrick1Hit && this.checkLandOnTarget(IslandBrick1X, IslandFloatY)) return;
    if (this.checkLandOnTarget(IslandBlock1X, IslandFloatY)) return;
    if (!this.islandBrick2Hit && this.checkLandOnTarget(IslandBrick2X, IslandFloatY)) return;
  }

  private checkLandOnTarget(tx: number, ty: number): boolean {
    if (this.marioX + this.marioW - 4 < tx) return false;
    if (this.marioX + 4 > tx + TileSize) return false;
    const feet = this.marioY + this.marioH;
    if (feet < ty || feet > ty + 14) return false;

    this.marioY = ty - this.marioH;
    this.velocityY = 0;
    this.isJumping = false;
    this.stompChain = 0;
    return true;
  }

  private checkLandOnPipe(px: number, py: number): boolean {
    if (this.marioX + this.marioW - 4 < px) return false;
    if (this.marioX + 4 > px + PipeSize) return false;
    const feet = this.marioY + this.marioH;
    if (feet < py || feet > py + 14) return false;

    this.marioY = py - this.marioH;
    this.velocityY = 0;
    this.isJumping = false;
    this.stompChain = 0;
    return true;
  }

  private resolvePipeWalls(): void {
    this.pushOutOfPipe(Pipe1X, Pipe1Y);
    this.pushOutOfPipe(Pipe2X, Pipe2Y);
  }

  private pushOutOfPipe(px: number, py: number): void {
    if (this.marioY + this.marioH <= py) return;
    if (this.marioX + this.marioW <= px) return;
    if (this.marioX >= px + PipeSize) return;
    const marioCenter = this.marioX + (this.marioW >> 1);
    this.marioX = marioCenter < px + 16 ? px - this.marioW : px + PipeSize;
  }

  private resolveStairWalls(): void {
    this.pushOutOfStair(Stair1X, Stair1Y);
    this.pushOutOfStair(Stair2X, Stair2Y);
    this.pushOutOfStair(Stair3X, Stair3Y);
    this.pushOutOfStair(Stair4X, Stair4Y);
    this.pushOutOfStair(FlagBaseX, FlagBaseY);
  }

  private pushOutOfStair(sx: number, sy: number): void {
    if (this.marioY + this.marioH <= sy) return;
    if (this.marioX + this.marioW <= sx) return;
    if (this.marioX >= sx + TileSize) return;
    const marioCenter = this.marioX + (this.marioW >> 1);
    this.marioX = marioCenter < sx + (TileSize >> 1) ? sx - this.marioW : sx + TileSize;
  }

  private resolveBlockWalls(): void {
    this.pushOutOfBlock(Block1X, Block1Y);
    this.pushOutOfBlock(Block2X, Block2Y);
    this.pushOutOfBlock(Block3X, Block3Y);
    this.pushOutOfBlock(Block4X, Block4Y);
    if (!this.brick1Hit) this.pushOutOfBlock(Brick1X, Brick1Y);
    if (!this.brick2Hit) this.pushOutOfBlock(Brick2X, Brick2Y);
    if (!this.brick3Hit) this.pushOutOfBlock(Brick3X, Brick3Y);
    if (!this.islandBrick1Hit) this.pushOutOfBlock(IslandBrick1X, IslandFloatY);
    this.pushOutOfBlock(IslandBlock1X, IslandFloatY);
    if (!this.islandBrick2Hit) this.pushOutOfBlock(IslandBrick2X, IslandFloatY);
    if (!this.rowB1Hit) this.pushOutOfBlock(RowB1X, RowY);
    if (!this.rowB2Hit) this.pushOutOfBlock(RowB2X, RowY);
    this.pushOutOfBlock(RowLX, RowY);
    if (!this.rowB3Hit) this.pushOutOfBlock(RowB3X, RowY);
    if (!this.rowB4Hit) this.pushOutOfBlock(RowB4X, RowY);
  }

  private pushOutOfBlock(bx: number, by: number): void {
    if (this.marioY >= by + TileSize) return;
    if (this.marioY + this.marioH <= by) return;
    if (this.marioX + this.marioW <= bx) return;
    if (this.marioX >= bx + TileSize) return;
    const marioCenter = this.marioX + (this.marioW >> 1);
    this.marioX = marioCenter < bx + (TileSize >> 1) ? bx - this.marioW : bx + TileSize;
  }

  private checkFlagTouch(): void {
    if (this.flagDown) return;
    if (this.marioX + this.marioW < FlagBaseX) return;
    if (this.marioX >= FlagPoleX + 2) return;

    this.flagDown = true;
    this.flagScore();
    this.marioX = FlagPoleX + 2 - this.marioW;
    this.marioDir = DIR_RIGHT;
    this.isJumping = false;
    this.velocityY = 0;
    this.velX = 0;
    this.marioWalkTick = 0;
    this.winPhase = 1;
    this.spawnSparkles(FlagPoleX - 4, this.marioY, Color.Yellow);
    this.sfx.flagpole();
  }

  private winSequence(): void {
    this.stompGrace = 2;
    this.velX = 0;
    this.isJumping = false;
    if (this.winPhase === 1) {
      if (this.marioY + this.marioH >= FlagBaseY) {
        this.marioY = 146 - this.marioH;
        this.marioX = FlagPoleX + 2;
        this.marioDir = DIR_RIGHT;
        this.marioWalkTick = 0;
        this.winPhase = 2;
        this.winTimer = 0;
      } else {
        this.marioY += 2;
      }
      return;
    }
    if (this.winPhase === 2) {
      this.marioDir = DIR_RIGHT;
      this.marioX += 1;
      this.marioWalkTick++;
      this.winTimer++;
      if (this.winTimer >= WinWalkFrames) {
        this.winPhase = 3;
        this.winTimer = 0;
      }
      return;
    }
    this.winTimer++;
    if (this.winTimer >= WinWalkFrames) {
      this.levelDone = true;
    }
  }

  private updateCamera(): void {
    const screenX = this.marioX - this.cameraX;
    if (screenX > 160) {
      let newCam = this.marioX - 160;
      if (newCam > MAX_CAMERA_X) newCam = MAX_CAMERA_X;
      if (newCam > this.cameraX) this.cameraX = newCam;
    }
    if (this.marioX < this.cameraX) {
      this.marioX = this.cameraX;
      this.velX = 0;
    }
  }

  // =========================================================================
  // SCORE & POPUPS
  // =========================================================================

  private addScore(points: number): void {
    this.score = Math.min(999_999, this.score + points);
  }

  private scoreEvent(points: number, worldX: number, y: number): void {
    this.addScore(points);
    for (const p of this.popups) {
      if (p.frames === 0) {
        p.x = worldX;
        p.y = y;
        p.value = points;
        p.frames = PopupFrames;
        break;
      }
    }
  }

  private stompScore(enemyX: number, enemyY: number): void {
    this.stompGrace = 12;
    if (this.stompChain >= STOMP_TABLE.length) {
      this.addLife();
      return;
    }
    const pts = STOMP_TABLE[this.stompChain];
    this.stompChain++;
    this.scoreEvent(pts, enemyX, enemyY);
  }

  private addLife(): void {
    if (this.lives < 99) this.lives++;
  }

  private addCoin(): void {
    this.coins++;
    if (this.coins >= 100) {
      this.coins = 0;
      this.addLife();
    }
  }

  private awardCoin(worldX: number, y: number): void {
    this.scoreEvent(200, worldX, y - 16);
    this.addCoin();
    this.spawnSparkles(worldX, y - 12, Color.CoinCream);
    this.sfx.coin();
  }

  private awardMushroom(): void {
    this.scoreEvent(1000, this.marioX, this.marioY - 12);
    this.spawnSparkles(this.marioX, this.marioY, Color.Yellow);
    this.sfx.powerup();
  }

  private flagScore(): void {
    const feet = this.marioY + this.marioH;
    let pts = 5000;
    if (feet >= 3) {
      const band = (feet - 3) >> 4;
      if (band <= 3) pts = 5000;
      else if (band === 4) pts = 2000;
      else if (band === 5) pts = 800;
      else if (band <= 7) pts = 400;
      else pts = 100;
    }
    this.scoreEvent(pts, this.marioX, this.marioY - 12);
  }

  private awardTimeBonus(seconds: number): void {
    if (!this.flagDown) return;
    this.addScore(seconds * 50);
  }

  private updatePopups(): void {
    for (const p of this.popups) {
      if (p.frames === 0) continue;
      p.frames--;
      if ((p.frames & 1) === 0) p.y--;
    }
  }

  // =========================================================================
  // ENTITIES (COINS, MUSHROOM, GOOMBAS, KOOPAS)
  // =========================================================================

  private spawnCoin(bx: number, by: number): void {
    let slot = this.blockCoins.find((c) => !c.active);
    if (!slot) slot = this.blockCoins[2];
    slot.active = true;
    slot.landed = false;
    slot.x = bx;
    slot.baseY = by;
    slot.y = by - 4;
    slot.velY = -6;
    slot.timer = 0;
  }

  private updateCoins(): void {
    for (const c of this.blockCoins) {
      if (!c.active) continue;
      if (c.landed) {
        c.timer++;
        if (c.timer >= 120) {
          c.active = false;
          continue;
        }
      } else {
        c.y += c.velY;
        c.velY++;
        if (c.velY > 0 && c.y >= c.baseY - 16) {
          c.y = c.baseY - 16;
          c.velY = 0;
          c.landed = true;
        }
      }
      if (
        this.marioX + this.marioW >= c.x + 3 &&
        this.marioX <= c.x + 13 &&
        this.marioY + this.marioH >= c.y + 1 &&
        this.marioY <= c.y + 15
      ) {
        c.active = false;
        this.awardCoin(c.x, c.y + 16);
      }
    }

    for (let i = 0; i < STATIC_COINS.length; i++) {
      if (this.coin2Got[i]) continue;
      const [cx, cy] = STATIC_COINS[i];
      if (
        this.marioX + this.marioW >= cx + 3 &&
        this.marioX <= cx + 13 &&
        this.marioY + this.marioH >= cy + 1 &&
        this.marioY <= cy + 15
      ) {
        this.coin2Got[i] = true;
        this.awardCoin(cx, cy + 16);
      }
    }
  }

  private spawnShroomAt(bx: number, by: number): void {
    if (this.shroomActive !== 0) return;
    this.shroomActive = 1;
    this.shroomX = bx;
    this.shroomY = by;
    this.shroomTop = by - 16;
    this.shroomVelX = 1;
  }

  private updateShroom(): void {
    if (this.shroomActive === 0) return;

    if (this.shroomActive === 1) {
      this.shroomY--;
      if (this.shroomY <= this.shroomTop) {
        this.shroomActive = 2;
      }
      return;
    }

    const oldX = this.shroomX;
    let nx = oldX + this.shroomVelX;
    if (nx <= 4) {
      this.shroomVelX = 1;
      nx = oldX;
    } else if (nx >= 800) {
      this.shroomVelX = -1;
      nx = oldX;
    }
    if (this.shroomY >= Pipe1Y - 15) {
      const hitPipe1 = nx + 16 > Pipe1X && nx < Pipe1X + PipeSize;
      const hitPipe2 = nx + 16 > Pipe2X && nx < Pipe2X + PipeSize;
      if (hitPipe1 || hitPipe2) {
        this.shroomVelX = -this.shroomVelX;
        nx = oldX;
      }
    }
    this.shroomX = nx;

    let bestFloor = 1000;
    for (const [fMin, fMax, fY] of SHROOM_FLOORS) {
      if (this.shroomX + 16 <= fMin || this.shroomX >= fMax) continue;
      if (fY < this.shroomY - 2) continue;
      if (fY < bestFloor) bestFloor = fY;
    }

    if (this.shroomY < bestFloor) {
      this.shroomY += 2;
      if (this.shroomY > bestFloor && bestFloor !== 1000) this.shroomY = bestFloor;
    } else if (bestFloor !== 1000) {
      this.shroomY = bestFloor;
    }

    if (this.shroomY >= 180) {
      this.shroomActive = 0;
      return;
    }

    if (
      this.marioX + this.marioW >= this.shroomX &&
      this.marioX <= this.shroomX + 16 &&
      this.marioY + this.marioH >= this.shroomY &&
      this.marioY <= this.shroomY + 16
    ) {
      this.shroomActive = 0;
      this.awardMushroom();
      if (!this.isSuperMario) {
        this.isSuperMario = true;
        this.marioH = 32;
        this.marioY -= 16;
      }
    }
  }

  private updateGoombas(): void {
    this.updateOneGoomba(this.goombas[0]);

    const g1 = this.goombas[0];
    const g2 = this.goombas[1];
    if (g1.active === 1 && g2.active === 1 && Math.abs(g1.x - g2.x) < 14) {
      g1.dir ^= 1;
      g2.dir ^= 1;
      if (g1.x < g2.x) {
        g1.x -= 3;
        g2.x += 3;
      } else {
        g1.x += 3;
        g2.x -= 3;
      }
    }

    this.updateOneGoomba(this.goombas[1]);
    this.updateOneGoomba(this.goombas[2]);
    this.updateOneGoomba(this.goombas[3]);
  }

  private updateOneGoomba(g: Goomba): void {
    if (g.active === 0) return;

    if (g.active === 1) {
      const relX = g.x - this.cameraX;
      if (relX <= -32) {
        g.active = 0;
        return;
      }
      if (relX >= ScreenWidth + 16) return;

      if (g.dir === 0) {
        g.x += g.speed;
        if (g.x >= g.maxX) {
          g.x = g.maxX;
          g.dir = 1;
        }
      } else {
        g.x -= g.speed;
        if (g.x <= g.minX) {
          g.x = g.minX;
          g.dir = 0;
        }
      }
      g.y = 130;

      if (
        this.marioX + this.marioW >= g.x &&
        this.marioX <= g.x + 16 &&
        this.marioY + this.marioH >= g.y &&
        this.marioY <= g.y + 16
      ) {
        if (this.velocityY > 0) {
          this.stompScore(g.x, g.y);
          this.velocityY = StompBounceSpeed;
          g.active = 2;
          g.timer = 0;
          this.spawnSparkles(g.x, g.y + 4, Color.White);
          this.sfx.stomp();
        } else if (this.invincTimer === 0 && this.stompGrace === 0) {
          if (this.isSuperMario) {
            this.isSuperMario = false;
            this.marioH = 16;
            this.marioY += 16;
            this.invincTimer = 60;
            this.sfx.shrink();
          } else {
            this.deathPending = true;
          }
        }
      }
    } else if (g.active === 2) {
      g.timer++;
      if (g.timer >= 20) g.active = 0;
    }
  }

  private updateKoopas(): void {
    for (const k of this.koopas) {
      this.updateOneKoopa(k);
    }
  }

  private updateOneKoopa(k: Koopa): void {
    if (k.active === 0) return;

    const relX = k.x - this.cameraX;
    if (relX <= -32) {
      k.active = 0;
      return;
    }
    if (k.active === 1 && relX >= ScreenWidth + 16) return;

    if (k.grace > 0) k.grace--;

    let skipCollision = false;

    if (k.active === 4) {
      k.x -= 2;
      k.y += 4;
      if (k.y >= 180) {
        k.active = 0;
        return;
      }
      skipCollision = true;
    } else if (k.active === 5) {
      k.y += 4;
      if (k.y >= 130) {
        k.y = 130;
        k.active = 3;
      }
      skipCollision = true;
    } else if (k.active === 1) {
      const nx = k.dir === 0 ? k.x + KoopaWalkSpeed : k.x - KoopaWalkSpeed;
      this.koopaBounce(k, nx);
    } else if (k.active === 2) {
      k.timer++;
      if (k.timer >= KoopaWakeFrames) k.active = 1;
    } else if (k.active === 3) {
      k.timer++;
      if (k.timer >= KoopaWakeFrames) {
        k.active = 1;
      } else {
        if (k.dir === 1) {
          const nx = k.x - KoopaSlideSpeed;
          if (k.pitX !== 0) {
            k.x = nx;
            if (nx < k.pitX - 8) {
              k.active = 4;
            } else {
              this.checkShellGoombaKill(k);
            }
          } else {
            if (k.y < 130 && nx < k.minX) {
              k.x = Pipe1X - 16;
              k.dir = 1;
              k.minX = Pit1End;
              k.maxX = Pipe1X - 16;
              k.active = 5;
              skipCollision = true;
            } else {
              this.koopaBounce(k, nx);
              this.checkShellGoombaKill(k);
            }
          }
        } else {
          const nx = k.x + KoopaSlideSpeed;
          if (k.y < 130 && nx > k.maxX) {
            k.x = Pipe1X + PipeSize;
            k.dir = 0;
            k.minX = Pipe1X + PipeSize;
            k.maxX = Pipe2X - 16;
            k.active = 5;
            skipCollision = true;
          } else {
            this.koopaBounce(k, nx);
            this.checkShellGoombaKill(k);
          }
        }
      }
    }

    if (!skipCollision && k.grace === 0) {
      this.checkMarioKoopaCollision(k);
    }
  }

  private koopaBounce(k: Koopa, nx: number): void {
    if (nx <= k.minX) {
      k.x = k.minX;
      k.dir = 0;
    } else if (nx >= k.maxX) {
      k.x = k.maxX;
      k.dir = 1;
    } else {
      k.x = nx;
    }
  }

  private checkMarioKoopaCollision(k: Koopa): void {
    if (this.marioX + this.marioW < k.x) return;
    if (this.marioX > k.x + 16) return;
    if (this.marioY + this.marioH < k.y) return;
    if (this.marioY > k.y + 16) return;

    const prevFeet = this.marioY + this.marioH - (this.velocityY >> 8);
    const isStomp = this.velocityY > 0 && prevFeet <= k.y + 12;

    if (isStomp) {
      this.velocityY = StompBounceSpeed;
      this.stompScore(k.x, k.y);
      this.spawnSparkles(k.x, k.y + 4, Color.White);
      this.sfx.stomp();
      if (k.active === 1) {
        k.active = 2;
        k.timer = 0;
        k.grace = KoopaGraceFrames;
      } else {
        k.active = 0;
      }
      return;
    }

    if (k.active === 2) {
      this.scoreEvent(400, k.x, k.y);
      k.active = 3;
      k.timer = 0;
      k.grace = KoopaGraceFrames;
      k.dir = this.marioX < k.x ? 0 : 1;
      this.spawnDust(k.x + 8, k.y + 14, 3);
      this.sfx.kick();
      return;
    }

    if (this.invincTimer !== 0 || this.stompGrace !== 0) return;

    if (this.isSuperMario) {
      this.isSuperMario = false;
      this.marioH = 16;
      this.marioY += 16;
      this.invincTimer = 60;
      this.sfx.shrink();
    } else {
      this.deathPending = true;
    }
  }

  private checkShellGoombaKill(k: Koopa): void {
    for (const g of this.goombas) {
      if (g.active !== 1) continue;
      if (g.x + 16 >= k.x && g.x <= k.x + 16 && g.y + 16 > k.y && g.y < k.y + 16) {
        g.active = 0;
        this.scoreEvent(500, g.x, g.y);
        this.spawnSparkles(g.x, g.y + 4, Color.White);
        this.sfx.stomp();
      }
    }
  }

  private updateTimer(): void {
    if (this.flagDown) return;
    this.timeAcc++;
    if (this.timeAcc >= TimerHz) {
      this.timeAcc -= TimerHz;
      if (this.timeLeft > 0) {
        this.timeLeft--;
        if (this.timeLeft === 0) {
          this.deathPending = true;
        }
      }
    }
  }

  // =========================================================================
  // AUTHENTIC 320x200 VGA MODE 13H RENDERING
  // =========================================================================

  public render(): void {
    switch (this.state) {
      case GameState.TITLE:
        this.renderTitleScreen();
        break;
      case GameState.PLAYING:
      case GameState.WIN:
        this.renderGameplay(false);
        break;
      case GameState.DYING:
        this.renderGameplay(true);
        break;
      case GameState.PAUSED:
        this.renderGameplay(false);
        this.renderPauseOverlay();
        break;
      case GameState.LIFELOST:
        this.renderLifeLostScreen();
        break;
      case GameState.COMPLETE:
        this.renderCompleteScreen();
        break;
      case GameState.GAMEOVER:
        this.renderGameOverScreen();
        break;
      case GameState.EXIT:
        this.renderExitScreen();
        break;
    }
  }

  // -------------------------------------------------------------------------
  // TITLE SCREEN (source/ui/start.asm + drifting VGA pixel clouds & hill)
  // -------------------------------------------------------------------------

  private renderTitleScreen(): void {
    const fb = this.fb;

    // 1. Brick border around outer 16px margin (drawn after sky so clouds clip cleanly!)
    // Inner sky (16, 16, 288, 136) with layered sky bands
    fb.fillRect(16, 16, 288, 34, Color.SkyTop);
    fb.fillRect(16, 50, 288, 66, Color.Sky);
    fb.fillRect(16, 116, 288, 36, Color.SkyHorizon);

    // Subtle parallax pixel hills inside title sky
    this.drawPixelHill(56, 152, 68, 26);
    this.drawPixelHill(216, 152, 54, 18);

    // Drifting pixel-art clouds across title sky (outer brick border clips cleanly over edges)
    const drift = Math.floor(this.animTick * 0.25);
    const titleClouds: ReadonlyArray<{ x: number; y: number; large: boolean }> = [
      { x: 24, y: 26, large: false },
      { x: 144, y: 58, large: true },
      { x: 248, y: 32, large: true },
      { x: 80, y: 88, large: false },
    ];
    for (const cl of titleClouds) {
      const span = 320;
      const sx = (((cl.x - drift) % span) + span) % span - 16;
      if (cl.large) {
        fb.drawBitmapSprite(CLOUD_LARGE_SPRITE, sx, cl.y, CLOUD_LARGE_W, CLOUD_LARGE_H, Color.Trans);
      } else {
        fb.drawBitmapSprite(CLOUD_SMALL_SPRITE, sx, cl.y, CLOUD_SMALL_W, CLOUD_SMALL_H, Color.Trans);
      }
    }

    // Meadow bushes behind Mario & Goomba
    fb.drawBitmapSprite(BUSH_SPRITE, 54, 142, BUSH_W, BUSH_H, Color.Trans);
    fb.drawBitmapSprite(BUSH_SPRITE, 240, 142, BUSH_W, BUSH_H, Color.Trans);

    // Grass & dirt ground inside title frame
    fb.fillRect(16, 152, 288, 4, Color.TGrass);
    fb.fillRect(16, 156, 288, 28, Color.TDirt);
    for (let x = 24; x < 300; x += 20) {
      fb.fillRect(x, 162, 3, 2, Color.DarkDirt);
      fb.fillRect(x + 9, 172, 2, 2, Color.DarkDirt);
    }

    // Brick border (top, bottom, left, right) cleanly framing the drifting clouds
    for (let x = 0; x < ScreenWidth; x += 16) {
      fb.drawBitmapSprite(BRICK_SPRITE, x, 0, 16, 16, 256);
      fb.drawBitmapSprite(BRICK_SPRITE, x, 184, 16, 16, 256);
    }
    for (let y = 16; y < 184; y += 16) {
      fb.drawBitmapSprite(BRICK_SPRITE, 0, y, 16, 16, 256);
      fb.drawBitmapSprite(BRICK_SPRITE, 304, y, 16, 16, 256);
    }

    // Standing Mario (28, 136) and Goomba (276, 136)
    drawMarioSprite(fb, 28, 136, DIR_RIGHT, 0, false, 0);
    fb.drawBitmapSprite(
      GOOMBA_WALK_FRAME,
      276,
      136,
      16,
      16,
      Color.Trans,
      ((this.animTick >> 4) & 1) === 1,
    );

    // 'SUPER MARIO' (8x16 BIOS scale 3, black shadow + LightRed)
    drawBiosText(fb, 'SUPER MARIO', 31, 23, 3, Color.Black);
    drawBiosText(fb, 'SUPER MARIO', 28, 20, 3, Color.LightRed);

    // 'E N G I N E' centered y=70 scale 2 Yellow with 1px black shadow
    drawBiosTextCentered(fb, 'E N G I N E', 71, 2, Color.Black);
    drawBiosTextCentered(fb, 'E N G I N E', 70, 2, Color.Yellow);

    // Menu box (90, 106, 140, 44) white outer / (92, 108, 136, 40) black inner
    fb.fillRect(90, 106, 140, 44, Color.White);
    fb.fillRect(92, 108, 136, 40, Color.Black);

    drawBiosText(
      fb,
      'START GAME',
      124,
      111,
      1,
      this.titleSelection === 0 ? Color.Yellow : Color.White,
    );
    drawBiosText(
      fb,
      'EXIT',
      124,
      129,
      1,
      this.titleSelection === 1 ? Color.Yellow : Color.White,
    );
    drawBiosText(fb, '>', 102, this.titleSelection === 0 ? 111 : 129, 1, Color.Yellow);

    // Credits line matching original start.asm
    drawBiosTextCentered(fb, 'Group #001 | Ali Hassan, AbdurRehman', 161, 1, Color.White);
  }

  // -------------------------------------------------------------------------
  // GAMEPLAY WORLD RENDERER (320x200 VGA MODE 13H + CLOUDS/HILLS/BUSHES/CASTLE)
  // -------------------------------------------------------------------------

  private renderGameplay(isDying: boolean): void {
    const fb = this.fb;

    // 1. Layered VGA Sky Bands (y = 24..146)
    fb.fillRect(0, HudHeight, ScreenWidth, 30, Color.SkyTop);
    fb.fillRect(0, HudHeight + 30, ScreenWidth, 62, Color.Sky);
    fb.fillRect(0, 116, ScreenWidth, 30, Color.SkyHorizon);

    // 2. Parallax Drifting Pixel-Art Clouds (0.25x scroll + slow wind drift)
    const cloudOffset = Math.floor(this.cameraX * 0.25) + Math.floor(this.animTick * 0.15);
    const cloudLoop = 512;
    for (const cl of WORLD_CLOUDS) {
      let sx = (((cl.x - cloudOffset) % cloudLoop) + cloudLoop) % cloudLoop - 40;
      if (sx > ScreenWidth) continue;
      if (cl.large) {
        fb.drawBitmapSprite(CLOUD_LARGE_SPRITE, sx, cl.y, CLOUD_LARGE_W, CLOUD_LARGE_H, Color.Trans);
      } else {
        fb.drawBitmapSprite(CLOUD_SMALL_SPRITE, sx, cl.y, CLOUD_SMALL_W, CLOUD_SMALL_H, Color.Trans);
      }
      // If near right edge of loop, draw wrapped copy if visible
      if (sx + cloudLoop < ScreenWidth) {
        sx += cloudLoop;
        if (cl.large) {
          fb.drawBitmapSprite(CLOUD_LARGE_SPRITE, sx, cl.y, CLOUD_LARGE_W, CLOUD_LARGE_H, Color.Trans);
        } else {
          fb.drawBitmapSprite(CLOUD_SMALL_SPRITE, sx, cl.y, CLOUD_SMALL_W, CLOUD_SMALL_H, Color.Trans);
        }
      }
    }

    // 3. Parallax Pixel-Art Rolling Hills (0.4x scroll)
    const hillOffset = Math.floor(this.cameraX * 0.4);
    const hillLoop = 480;
    for (const hill of WORLD_HILLS) {
      const sx = (((hill.x - hillOffset) % hillLoop) + hillLoop) % hillLoop - 84;
      if (sx + hill.w >= 0 && sx < ScreenWidth) {
        this.drawPixelHill(sx, 146, hill.w, hill.h);
      }
      const wrapped = sx + hillLoop;
      if (wrapped < ScreenWidth) {
        this.drawPixelHill(wrapped, 146, hill.w, hill.h);
      }
    }

    // 4. World-space Meadow Bushes (1:1 scroll on safe ground)
    for (const bx of WORLD_BUSHES) {
      const sx = bx - this.cameraX;
      if (sx + BUSH_W < 0 || sx >= ScreenWidth) continue;
      fb.drawBitmapSprite(BUSH_SPRITE, sx, 146 - BUSH_H, BUSH_W, BUSH_H, Color.Trans);
    }

    // 5. Pixel-Art Stone Castle past the flagpole (x = 928)
    this.drawPixelCastle(928 - this.cameraX, 86);

    // 6. Ground (Grass + Dark Grass Trim + Dirt + Scrolling Soil Speckles)
    fb.fillRect(0, 146, ScreenWidth, 4, Color.Grass);
    fb.fillRect(0, 150, ScreenWidth, 2, Color.GrassDark);
    fb.fillRect(0, 152, ScreenWidth, ScreenHeight - 152, Color.Dirt);

    // Deterministic scrolling dirt speckles so camera speed feels crisp
    const startSpeck = Math.floor(this.cameraX / 16) * 16;
    for (let wx = startSpeck; wx <= this.cameraX + ScreenWidth + 16; wx += 16) {
      const sx = wx - this.cameraX;
      fb.fillRect(sx + 3, 158, 3, 2, Color.DarkDirt);
      fb.fillRect(sx + 10, 168, 2, 2, Color.DarkDirt);
      fb.fillRect(sx + 5, 180, 3, 2, Color.DarkDirt);
      fb.fillRect(sx + 12, 190, 2, 2, Color.DarkDirt);
    }

    // 7. Pit cutouts (matching SkyHorizon)
    this.drawPit(Pit1X, Pit1Width);
    this.drawPit(Pit2X, Pit2Width);
    this.drawPit(Pit3X, Pit3Width);

    // 8. Flagpole & Flag (Level 1-3)
    const poleSX = FlagPoleX - this.cameraX;
    if (poleSX >= -16 && poleSX < ScreenWidth + 16) {
      // Flagpole mast (2px wide with highlight)
      fb.fillRect(poleSX, FlagTopY, 2, FlagBaseY - FlagTopY, Color.White);
      fb.fillRect(poleSX + 2, FlagTopY, 1, FlagBaseY - FlagTopY, Color.Grey);
      // Golden finial ball
      fb.fillRect(poleSX - 1, FlagTopY - 4, 4, 4, Color.Yellow);
      // Triangular pixel flag
      const fy = this.flagY;
      for (let r = 0; r < 10; r++) {
        const w = 12 - r;
        fb.fillRect(poleSX - w, fy + r, w, 1, r < 2 || r > 7 ? Color.GrassDark : Color.Grass);
      }
      fb.drawBitmapSprite(STAIR_SPRITE, FlagBaseX - this.cameraX, FlagBaseY, 16, 16, 256);
    }

    // 9. Pipes
    this.drawPipe(Pipe1X, Pipe1Y, false);
    this.drawPipe(Pipe2X, Pipe2Y, true);

    // 10. Stairs (Level 1-3)
    this.drawStairColumn(Stair1X, Stair1Y);
    this.drawStairColumn(Stair2X, Stair2Y);
    this.drawStairColumn(Stair3X, Stair3Y);
    this.drawStairColumn(Stair4X, Stair4Y);

    // 11. Mushroom (behind blocks when rising from block, in front once free)
    if (this.shroomActive === 1) {
      this.drawWorldSprite(SHROOM_SPRITE, this.shroomX, this.shroomY, 16, 16, Color.Trans);
    }

    // 12. Blocks & Bricks (with shimmer & bump hop)
    const qFrame = BLOCK_QUESTION_FRAMES[(this.animTick >> 3) & 3];
    this.drawQuestionBlock('block1', Block1X, Block1Y, this.block1Hit, qFrame);
    this.drawQuestionBlock('block2', Block2X, Block2Y, this.block2Hit, qFrame);
    this.drawQuestionBlock('block3', Block3X, Block3Y, this.block3Hit, qFrame);
    this.drawQuestionBlock('block4', Block4X, Block4Y, this.block4Hit, qFrame);

    if (!this.brick1Hit) this.drawBrickTile('brick1', Brick1X, Brick1Y);
    if (!this.brick2Hit) this.drawBrickTile('brick2', Brick2X, Brick2Y);
    if (!this.brick3Hit) this.drawBrickTile('brick3', Brick3X, Brick3Y);

    if (!this.islandBrick1Hit) this.drawBrickTile('islandBrick1', IslandBrick1X, IslandFloatY);
    this.drawQuestionBlock('islandBlock', IslandBlock1X, IslandFloatY, this.islandBlockHit, qFrame);
    if (!this.islandBrick2Hit) this.drawBrickTile('islandBrick2', IslandBrick2X, IslandFloatY);

    if (!this.rowB1Hit) this.drawBrickTile('rowB1', RowB1X, RowY);
    if (!this.rowB2Hit) this.drawBrickTile('rowB2', RowB2X, RowY);
    this.drawQuestionBlock('rowL', RowLX, RowY, this.rowLHit, qFrame);
    if (!this.rowB3Hit) this.drawBrickTile('rowB3', RowB3X, RowY);
    if (!this.rowB4Hit) this.drawBrickTile('rowB4', RowB4X, RowY);

    if (this.shroomActive === 2) {
      this.drawWorldSprite(SHROOM_SPRITE, this.shroomX, this.shroomY, 16, 16, Color.Trans);
    }

    // 13. Spinning Pixel Coins (Static + Block Popped)
    const coinFrame = COIN_ANIM_FRAMES[(this.animTick >> 2) & 3];
    for (let i = 0; i < STATIC_COINS.length; i++) {
      if (this.coin2Got[i]) continue;
      const [cx, cy] = STATIC_COINS[i];
      this.drawWorldSprite(coinFrame, cx, cy, 16, 16, Color.Trans);
    }
    for (const c of this.blockCoins) {
      if (!c.active) continue;
      this.drawWorldSprite(coinFrame, c.x, c.y, 16, 16, Color.Trans);
    }

    // 14. Goombas (alternating horizontal flip waddle)
    const goombaFlip = ((this.animTick >> 3) & 1) === 1;
    for (const g of this.goombas) {
      if (g.active === 0) continue;
      const spr = g.active === 2 ? GOOMBA_SQUISHED_FRAME : GOOMBA_WALK_FRAME;
      this.drawWorldSprite(spr, g.x, g.y, 16, 16, Color.Trans, g.active === 1 && goombaFlip);
    }

    // 15. Koopas
    for (const k of this.koopas) {
      if (k.active === 0) continue;
      const spr = k.active === 1 ? KOOPA_WALK_SPRITE : KOOPA_SHELL_SPRITE;
      this.drawWorldSprite(spr, k.x, k.y, 16, 16, Color.Trans, k.active === 1 && k.dir === 0);
    }

    // 16. Mario (exact original 2-frame stand/walk animation & winning sequence stride)
    if (this.winPhase !== 3) {
      const mSX = this.marioX - this.cameraX;
      const mSY = isDying ? this.deathY : this.marioY;
      let frame = 0;
      if (isDying || this.winPhase === 1) {
        frame = 0;
      } else if (this.winPhase === 2) {
        frame = (Math.floor(this.marioWalkTick / 3) & 1) === 1 ? 1 : 0;
      } else if (this.isJumping) {
        frame = 1;
      } else if (Math.abs(this.velX) > 0) {
        frame = (Math.floor(this.marioWalkTick / 3) & 1) === 1 ? 1 : 0;
      }
      drawMarioSprite(
        fb,
        mSX,
        mSY,
        this.marioDir,
        frame,
        this.isSuperMario,
        isDying ? 0 : this.invincTimer,
      );
    }

    // 17. Pixel Particles (Brick debris, dust puffs, sparkles)
    for (const p of this.particles) {
      const sx = Math.trunc(p.x) - this.cameraX;
      const sy = Math.trunc(p.y);
      if (sx + p.size < 0 || sx >= ScreenWidth || sy < HudHeight || sy >= ScreenHeight) continue;
      fb.fillRect(sx, sy, p.size, p.size, p.color);
    }

    // 18. Score Popups (3x5 pixel font with 1px black shadow)
    for (const p of this.popups) {
      if (p.frames === 0) continue;
      const sx = p.x - this.cameraX;
      if (sx < -24 || sx >= ScreenWidth) continue;
      drawDecimalSmall(fb, p.value, sx + 1, p.y + 1, Color.Black);
      drawDecimalSmall(fb, p.value, sx, p.y, Color.White);
    }

    // 19. Classic Top HUD Bar (y = 0..24)
    this.renderHud();
  }

  private drawPixelHill(x: number, baseY: number, width: number, height: number): void {
    const fb = this.fb;
    const halfW = width >> 1;
    for (let row = 0; row < height; row++) {
      const y = baseY - 1 - row;
      if (y < HudHeight) break;
      const inset = Math.floor((row * halfW) / height);
      const x0 = x + inset;
      const w = width - inset * 2;
      if (w <= 2) {
        fb.fillRect(x0, y, Math.max(1, w), 1, Color.HillDark);
        continue;
      }
      fb.putPixel(x0, y, Color.HillDark);
      fb.putPixel(x0 + w - 1, y, Color.HillDark);
      fb.fillRect(x0 + 1, y, w - 2, 1, row === height - 1 ? Color.HillDark : Color.HillMid);
      // Subtle top-left sunlight edge
      if (w > 6 && row < height - 1) {
        fb.fillRect(x0 + 1, y, Math.min(3, w - 4), 1, Color.HillLight);
      }
    }
    // Classic pixel-art decorative hill spots
    const cx = x + halfW;
    if (height >= 20) {
      fb.fillRect(cx - 6, baseY - 12, 2, 3, Color.HillDark);
      fb.fillRect(cx + 4, baseY - 15, 2, 3, Color.HillDark);
      fb.fillRect(cx + 1, baseY - 7, 2, 3, Color.HillDark);
    } else {
      fb.fillRect(cx - 2, baseY - 9, 2, 3, Color.HillDark);
    }
  }

  private drawPixelCastle(sx: number, topY: number): void {
    if (sx + 48 < 0 || sx >= ScreenWidth) return;
    const fb = this.fb;

    // Upper tower (centered)
    const tx = sx + 10;
    const ty = topY;
    // Tower battlements
    for (let i = 0; i < 4; i++) {
      fb.fillRect(tx + i * 7, ty, 4, 4, Color.CastleLight);
    }
    fb.fillRect(tx, ty + 4, 25, 18, Color.CastleLight);
    // Tower brick mortar lines
    for (let r = ty + 8; r < ty + 22; r += 4) {
      fb.fillRect(tx, r, 25, 1, Color.CastleDark);
    }
    // Tower windows
    fb.fillRect(tx + 5, ty + 8, 4, 6, Color.Black);
    fb.fillRect(tx + 16, ty + 8, 4, 6, Color.Black);

    // Lower keep body (45px wide, y = topY + 22 .. 146)
    const ky = topY + 22;
    const kh = 146 - ky;
    // Lower battlements
    for (let i = 0; i < 6; i++) {
      fb.fillRect(sx + i * 8, ky - 4, 5, 4, Color.CastleLight);
    }
    fb.fillRect(sx, ky, 45, kh, Color.CastleLight);

    // Stone brick pattern
    for (let r = ky; r < 146; r += 5) {
      fb.fillRect(sx, r, 45, 1, Color.CastleDark);
      const stagger = ((r - ky) / 5) % 2 === 0 ? 0 : 4;
      for (let c = sx + stagger; c < sx + 45; c += 9) {
        fb.fillRect(c, r, 1, 5, Color.CastleDark);
      }
    }

    // Arched black doorway (Mario walks right into it!)
    fb.fillRect(sx + 17, 124, 11, 22, Color.Black);
    fb.fillRect(sx + 19, 121, 7, 3, Color.Black);
    fb.fillRect(sx + 21, 120, 3, 1, Color.Black);
  }

  private drawPit(pitX: number, pitW: number): void {
    const sx = pitX - this.cameraX;
    if (sx + pitW < 0 || sx >= ScreenWidth) return;
    this.fb.fillRect(sx, 146, pitW, ScreenHeight - 146, Color.SkyHorizon);
  }

  private drawPipe(px: number, py: number, tall: boolean): void {
    const sx = px - this.cameraX;
    if (sx + PipeSize < 0 || sx >= ScreenWidth) return;
    this.fb.drawBitmapSprite(PIPE_SPRITE, sx, py, PipeSize, PipeSize, Color.Trans);
    if (tall) {
      this.fb.drawBitmapSprite(PIPE_NECK_SPRITE, sx, py + 32, PipeSize, 16, Color.Trans);
    }
  }

  private drawStairColumn(sxWorld: number, topY: number): void {
    const sx = sxWorld - this.cameraX;
    if (sx + 16 < 0 || sx >= ScreenWidth) return;
    for (let y = topY; y < 146; y += 16) {
      this.fb.drawBitmapSprite(STAIR_SPRITE, sx, y, 16, 16, 256);
    }
  }

  private drawQuestionBlock(
    key: string,
    wx: number,
    wy: number,
    hit: boolean,
    qFrame: Uint8Array,
  ): void {
    const sx = wx - this.cameraX;
    if (sx + 16 < 0 || sx >= ScreenWidth) return;
    const bump = this.getBlockBumpOffset(key);
    this.fb.drawBitmapSprite(hit ? BLOCK_USED_SPRITE : qFrame, sx, wy + bump, 16, 16, 256);
  }

  private drawBrickTile(key: string, wx: number, wy: number): void {
    const sx = wx - this.cameraX;
    if (sx + 16 < 0 || sx >= ScreenWidth) return;
    const bump = this.getBlockBumpOffset(key);
    this.fb.drawBitmapSprite(BRICK_SPRITE, sx, wy + bump, 16, 16, 256);
  }

  private drawWorldSprite(
    sprite: Uint8Array,
    wx: number,
    wy: number,
    w: number,
    h: number,
    trans: number,
    flipX = false,
  ): void {
    const sx = wx - this.cameraX;
    if (sx + w < 0 || sx >= ScreenWidth) return;
    this.fb.drawBitmapSprite(sprite, sx, wy, w, h, trans, flipX);
  }

  // -------------------------------------------------------------------------
  // ORIGINAL HUD BAR (source/ui/Hud.asm)
  // -------------------------------------------------------------------------

  private renderHud(): void {
    const fb = this.fb;
    fb.fillRect(0, 0, ScreenWidth, HudHeight, Color.Black);

    // Exact original 6-column Hud.asm layout across 320x24 black bar
    drawText3x5(fb, 'SCORE', 8, 4, 1, Color.White);
    drawText3x5(fb, String(this.score).padStart(6, '0'), 8, 13, 1, Color.White);

    drawText3x5(fb, 'COINS', 74, 4, 1, Color.White);
    drawText3x5(fb, `X${String(this.coins).padStart(2, '0')}`, 78, 13, 1, Color.Yellow);

    drawText3x5(fb, 'WORLD', 128, 4, 1, Color.White);
    drawText3x5(fb, '1-1', 132, 13, 1, Color.White);

    drawText3x5(fb, 'TIME', 180, 4, 1, Color.White);
    drawText3x5(
      fb,
      String(this.timeLeft).padStart(3, '0'),
      182,
      13,
      1,
      this.timeLeft <= 60 ? Color.LightRed : Color.White,
    );

    drawText3x5(fb, 'LIVES', 224, 4, 1, Color.White);
    drawText3x5(fb, `X${this.lives}`, 230, 13, 1, Color.White);

    drawText3x5(fb, 'HEALTH', 272, 4, 1, Color.White);
    drawHeart(fb, 276, 12, Color.LightRed);
    drawHeart(fb, 289, 12, this.isSuperMario ? Color.LightRed : Color.Grey);
  }

  private drawMenuArrow(x: number, y: number, color: number): void {
    const fb = this.fb;
    fb.fillRect(x, y, 1, 5, color);
    fb.fillRect(x + 1, y + 1, 1, 3, color);
    fb.fillRect(x + 2, y + 2, 1, 1, color);
  }

  // -------------------------------------------------------------------------
  // ORIGINAL OVERLAY & TRANSITION SCREENS (pause.asm, life.asm, comple.asm, over.asm)
  // -------------------------------------------------------------------------

  private renderPauseOverlay(): void {
    const fb = this.fb;
    fb.fillRect(74, 52, 172, 96, Color.Black);
    fb.drawFrame(74, 52, 172, 96, Color.White);

    drawText3x5Center(fb, 'PAUSED', 61, 2, Color.Yellow);
    fb.fillRect(86, 76, 148, 1, Color.Grey);

    const items = ['RESUME', 'RESTART', 'TITLE SCREEN'];
    for (let i = 0; i < items.length; i++) {
      const y = 86 + i * 14;
      const selected = i === this.pauseSelection;
      if (selected) {
        this.drawMenuArrow(104, y, Color.Yellow);
      }
      drawText3x5(fb, items[i], 114, y, 1, selected ? Color.Yellow : Color.White);
    }

    drawText3x5Center(fb, 'P:RESUME   R:RESTART', 135, 1, Color.Grey);
  }

  private renderLifeLostScreen(): void {
    const fb = this.fb;
    fb.clear(Color.Black);
    drawText3x5Center(fb, 'WORLD 1-1', 52, 2, Color.White);
    drawLifeMario(fb, 118, 84, 2);
    drawText3x5(fb, `X ${this.lives}`, 158, 96, 2, Color.White);
  }

  private renderCompleteScreen(): void {
    const fb = this.fb;
    fb.clear(Color.Black);
    fb.drawFrame(24, 18, 272, 164, Color.White);
    fb.drawFrame(28, 22, 264, 156, Color.Yellow);

    drawText3x5Center(fb, 'LEVEL COMPLETE!', 34, 2, Color.Yellow);
    drawText3x5Center(fb, 'WORLD 1-1', 52, 1, Color.White);
    fb.fillRect(48, 63, 224, 1, Color.Grey);

    drawText3x5(fb, `SCORE:       ${String(this.lcPreScore).padStart(6, '0')}`, 72, 74, 1, Color.White);
    drawText3x5(
      fb,
      `TIME BONUS:  ${String(this.lcSeconds).padStart(3, '0')} * 50 = ${this.lcBonus}`,
      72,
      88,
      1,
      Color.CoinGold,
    );
    drawText3x5(fb, `TOTAL SCORE: ${String(this.score).padStart(6, '0')}`, 72, 104, 1, Color.Yellow);
    drawText3x5(fb, `COINS:       ${String(this.coins).padStart(2, '0')}`, 72, 118, 1, Color.White);

    fb.fillRect(48, 132, 224, 1, Color.Grey);
    drawText3x5Center(fb, 'PRESS ENTER TO PLAY AGAIN', 142, 1, Color.Grass);
    drawText3x5Center(fb, 'PRESS ESC FOR TITLE', 156, 1, Color.White);
  }

  private renderGameOverScreen(): void {
    const fb = this.fb;
    fb.clear(Color.Black);
    fb.drawFrame(28, 24, 264, 152, Color.LightRed);

    drawText3x5Center(fb, 'GAME OVER', 54, 3, Color.LightRed);
    fb.fillRect(60, 78, 200, 1, Color.Grey);

    drawText3x5Center(fb, `FINAL SCORE: ${String(this.score).padStart(6, '0')}`, 92, 1, Color.White);
    drawText3x5Center(fb, `COINS: ${String(this.coins).padStart(2, '0')}`, 106, 1, Color.Yellow);

    drawText3x5Center(fb, 'PRESS ENTER TO RETRY', 132, 1, Color.White);
    drawText3x5Center(fb, 'PRESS ESC FOR TITLE', 146, 1, Color.Grey);
  }

  private renderExitScreen(): void {
    const fb = this.fb;
    fb.clear(Color.Black);
    drawText3x5(fb, 'C: MARIO.COM', 24, 34, 1, Color.Grey);
    drawText3x5Center(fb, 'THANKS FOR PLAYING!', 82, 2, Color.Yellow);
    drawText3x5Center(fb, 'PRESS ENTER TO LAUNCH AGAIN', 118, 1, Color.White);
  }
}
