import { SoundEffects } from './audio';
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
  DeathHopSpeed,
  DIR_LEFT,
  DIR_RIGHT,
  FlagBaseX,
  FlagBaseY,
  FlagEndY,
  FlagPoleX,
  FlagStartY,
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
import { RenderCoin, RenderParticle, WorldRenderSnapshot } from './hdRenderer';

export interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  shift: boolean;
}

export interface HudSnapshot {
  state: GameState;
  score: number;
  coins: number;
  lives: number;
  timeLeft: number;
  isSuperMario: boolean;
  muted: boolean;
  lcPreScore: number;
  lcSeconds: number;
  lcBonus: number;
}

interface Goomba {
  active: number;
  x: number;
  prevX: number;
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
  prevX: number;
  y: number;
  prevY: number;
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
  prevY: number;
  baseY: number;
  velY: number;
  timer: number;
}

interface ScorePopup {
  x: number;
  y: number;
  prevY: number;
  value: number;
  frames: number;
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

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function createKoopaInit(index: number): Koopa {
  if (index === 0) {
    const x = Pipe1X + 8;
    const y = Pipe1Y - 16;
    return {
      active: 1,
      dir: 0,
      x,
      prevX: x,
      y,
      prevY: y,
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
      prevX: 412,
      y: 130,
      prevY: 130,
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
    prevX: 700,
    y: 130,
    prevY: 130,
    minX: RowMinX,
    maxX: RowMaxX,
    timer: 0,
    grace: 0,
    pitX: Pit2X + Pit2Width,
  };
}

export class SuperMarioEngine {
  public readonly sfx = new SoundEffects();
  public state: GameState = GameState.TITLE;

  public readonly input: InputState = {
    left: false,
    right: false,
    jump: false,
    shift: false,
  };

  private onHudChange?: (hud: HudSnapshot) => void;
  private lifeLostFrames = 0;

  // Player state
  private marioX = 32;
  private prevMarioX = 32;
  private marioXFrac = 0;
  private marioYFrac = 0;
  private velX = 0;
  private marioY = 130;
  private prevMarioY = 130;
  private marioW = TileSize;
  private marioH = TileSize;
  private readonly groundY = 130;
  private isJumping = false;
  private wasJumping = false;
  private velocityY = 0;
  private isSuperMario = false;
  private marioDir = DIR_RIGHT;
  private invincTimer = 0;

  // Smooth kinematics & juice
  private runCycle = 0;
  private prevRunCycle = 0;
  private squashX = 1;
  private squashY = 1;
  private growthGlow = 0;
  private shakeMag = 0;
  private dustCooldown = 0;

  // Camera
  private cameraX = 0;
  private prevCameraX = 0;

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
  private prevDeathY = 0;
  private deathFrac = 0;
  private deathVel = 0;

  // Win sequence
  private flagY = FlagStartY;
  private prevFlagY = FlagStartY;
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
  private prevShroomX = Block1X;
  private shroomY = Block1Y;
  private prevShroomY = Block1Y;
  private shroomTop = Block1Y - 16;
  private shroomVelX = 1;

  // Dynamic coins
  private blockCoins: BlockCoin[] = Array.from({ length: 3 }, () => ({
    active: false,
    landed: false,
    x: 0,
    y: 0,
    prevY: 0,
    baseY: 0,
    velY: 0,
    timer: 0,
  }));

  // Static coins
  private coin2Got: boolean[] = Array(STATIC_COINS.length).fill(false);

  // Enemies
  private goombas: Goomba[] = [
    { active: 1, x: 200, prevX: 200, y: 130, dir: 1, speed: 1, timer: 0, minX: 16, maxX: 240 },
    { active: 1, x: 100, prevX: 100, y: 130, dir: 0, speed: 1, timer: 0, minX: 16, maxX: 240 },
    { active: 1, x: 424, prevX: 424, y: 130, dir: 0, speed: 1, timer: 0, minX: Pipe1X + PipeSize, maxX: Pipe2X - 16 },
    { active: 1, x: 640, prevX: 640, y: 130, dir: 0, speed: 1, timer: 0, minX: RowMinX, maxX: RowMaxX },
  ];

  private koopas: Koopa[] = [createKoopaInit(0), createKoopaInit(1), createKoopaInit(2)];

  // Score popups
  private popups: ScorePopup[] = Array.from({ length: POPUP_COUNT }, () => ({
    x: 0,
    y: 0,
    prevY: 0,
    value: 0,
    frames: 0,
  }));

  // Visual particles (updated smoothly at 60+ FPS in updateParticles)
  private particles: RenderParticle[] = [];

  constructor(onHudChange?: (hud: HudSnapshot) => void) {
    this.onHudChange = onHudChange;
  }

  public getHudSnapshot(): HudSnapshot {
    return {
      state: this.state,
      score: this.score,
      coins: this.coins,
      lives: this.lives,
      timeLeft: this.timeLeft,
      isSuperMario: this.isSuperMario,
      muted: this.sfx.muted,
      lcPreScore: this.lcPreScore,
      lcSeconds: this.lcSeconds,
      lcBonus: this.lcBonus,
    };
  }

  private emitHud(): void {
    this.onHudChange?.(this.getHudSnapshot());
  }

  // =========================================================================
  // PUBLIC ACTIONS (WIRED TO KEYBOARD & UI BUTTONS)
  // =========================================================================

  public startGame(): void {
    this.sfx.unlock();
    this.newGameInit();
    this.state = GameState.PLAYING;
    this.input.jump = false;
    this.emitHud();
  }

  public togglePause(): void {
    if (this.state === GameState.PLAYING) {
      this.state = GameState.PAUSED;
      this.sfx.pause();
      this.emitHud();
    } else if (this.state === GameState.PAUSED) {
      this.state = GameState.PLAYING;
      this.timeAcc = 0;
      this.sfx.pause();
      this.emitHud();
    }
  }

  public restartGame(): void {
    this.sfx.unlock();
    this.newGameInit();
    this.state = GameState.PLAYING;
    this.emitHud();
  }

  public returnToTitle(): void {
    this.newGameInit();
    this.state = GameState.TITLE;
    this.emitHud();
  }

  public toggleMute(): void {
    this.sfx.muted = !this.sfx.muted;
    this.emitHud();
  }

  // =========================================================================
  // FIXED-TIMESTEP 30 HZ SIMULATION + SMOOTH VISUAL UPDATE
  // =========================================================================

  public tick(): void {
    // Capture previous positions for smooth 60/120fps interpolation
    this.capturePrevState();

    // Decay block bump animations & visual squash/stretch/shake
    for (const key of Object.keys(this.blockBumpTimer)) {
      this.blockBumpTimer[key]--;
      if (this.blockBumpTimer[key] <= 0) {
        delete this.blockBumpTimer[key];
      }
    }
    this.squashX += (1 - this.squashX) * 0.35;
    this.squashY += (1 - this.squashY) * 0.35;
    this.growthGlow = Math.max(0, this.growthGlow - 0.05);
    this.shakeMag = Math.max(0, this.shakeMag * 0.72 - 0.15);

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
  }

  /** Called every display frame (60-144Hz) for ultra-fluid particles */
  public updateVisualEffects(dtSec: number): void {
    if (this.state === GameState.PAUSED) return;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dtSec;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      if (p.kind === 'brick') {
        p.vy += 320 * dtSec;
      } else if (p.kind === 'dust') {
        p.vx *= 0.94;
        p.vy -= 14 * dtSec;
      }
      p.angle += p.spin * dtSec;
    }
  }

  public getRenderSnapshot(alpha: number, timeSec: number): WorldRenderSnapshot {
    const t = this.state === GameState.PAUSED ? 1 : Math.max(0, Math.min(1, alpha));
    const camX = lerp(this.prevCameraX, this.cameraX, t);

    const isDying = this.state === GameState.DYING;
    const mX = lerp(this.prevMarioX, this.marioX, t);
    const mY = isDying
      ? lerp(this.prevDeathY, this.deathY, t)
      : lerp(this.prevMarioY, this.marioY, t);

    const bumps: Record<string, number> = {};
    for (const [key, rem] of Object.entries(this.blockBumpTimer)) {
      const prog = 1 - rem / 7;
      bumps[key] = Math.sin(prog * Math.PI) * 14;
    }

    const coins: RenderCoin[] = [];
    for (const c of this.blockCoins) {
      if (c.active) {
        coins.push({ x: c.x, y: lerp(c.prevY, c.y, t) });
      }
    }
    for (let i = 0; i < STATIC_COINS.length; i++) {
      if (!this.coin2Got[i]) {
        coins.push({ x: STATIC_COINS[i][0], y: STATIC_COINS[i][1] });
      }
    }

    const shakeX = this.shakeMag > 0.2 ? (Math.random() - 0.5) * 2 * this.shakeMag : 0;
    const shakeY = this.shakeMag > 0.2 ? (Math.random() - 0.5) * 2 * this.shakeMag : 0;

    return {
      timeSec,
      cameraX: camX,
      shakeX,
      shakeY,
      mario: {
        visible: this.winPhase !== 3 && mY <= ScreenHeight + 24,
        x: mX,
        y: mY,
        h: this.marioH,
        dir: this.marioDir,
        isSuper: this.isSuperMario,
        isJumping: this.isJumping || isDying,
        isDying,
        onFlag: this.winPhase === 1,
        velX: this.velX,
        velY: this.velocityY,
        runCycle: lerp(this.prevRunCycle, this.runCycle, t),
        squashX: this.squashX,
        squashY: this.squashY,
        invincTimer: this.invincTimer,
        growthGlow: this.growthGlow,
      },
      blocks: {
        block1Hit: this.block1Hit,
        block2Hit: this.block2Hit,
        block3Hit: this.block3Hit,
        block4Hit: this.block4Hit,
        brick1Hit: this.brick1Hit,
        brick2Hit: this.brick2Hit,
        brick3Hit: this.brick3Hit,
        islandBrick1Hit: this.islandBrick1Hit,
        islandBrick2Hit: this.islandBrick2Hit,
        islandBlockHit: this.islandBlockHit,
        rowB1Hit: this.rowB1Hit,
        rowB2Hit: this.rowB2Hit,
        rowB3Hit: this.rowB3Hit,
        rowB4Hit: this.rowB4Hit,
        rowLHit: this.rowLHit,
        bumps,
      },
      shroom: {
        active: this.shroomActive,
        x: lerp(this.prevShroomX, this.shroomX, t),
        y: lerp(this.prevShroomY, this.shroomY, t),
      },
      coins,
      goombas: this.goombas.map((g) => ({
        active: g.active,
        x: lerp(g.prevX, g.x, t),
        y: g.y,
        dir: g.dir,
        timer: g.timer,
      })),
      koopas: this.koopas.map((k) => ({
        active: k.active,
        x: lerp(k.prevX, k.x, t),
        y: lerp(k.prevY, k.y, t),
        dir: k.dir,
      })),
      flagY: lerp(this.prevFlagY, this.flagY, t),
      popups: this.popups
        .filter((p) => p.frames > 0)
        .map((p) => ({
          x: p.x,
          y: lerp(p.prevY, p.y, t),
          value: p.value,
          progress: 1 - p.frames / PopupFrames,
        })),
      particles: this.particles,
    };
  }

  private capturePrevState(): void {
    this.prevCameraX = this.cameraX;
    this.prevMarioX = this.marioX;
    this.prevMarioY = this.marioY;
    this.prevDeathY = this.deathY;
    this.prevRunCycle = this.runCycle;
    this.prevFlagY = this.flagY;
    this.prevShroomX = this.shroomX;
    this.prevShroomY = this.shroomY;
    for (const c of this.blockCoins) c.prevY = c.y;
    for (const g of this.goombas) g.prevX = g.x;
    for (const k of this.koopas) {
      k.prevX = k.x;
      k.prevY = k.y;
    }
    for (const p of this.popups) p.prevY = p.y;
  }

  // =========================================================================
  // PARTICLE SPAWNERS
  // =========================================================================

  private spawnDust(worldX: number, worldY: number, count = 3): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'dust',
        x: worldX + (Math.random() - 0.5) * 8,
        y: worldY - Math.random() * 3,
        vx: (Math.random() - 0.5) * 28,
        vy: -8 - Math.random() * 14,
        size: 10 + Math.random() * 8,
        life: 0.28 + Math.random() * 0.16,
        maxLife: 0.44,
        angle: 0,
        spin: 0,
        color: '#f5ebd6',
      });
    }
  }

  private spawnSparkles(worldX: number, worldY: number, count = 7, color = '#fde047'): void {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 24 + Math.random() * 44;
      this.particles.push({
        kind: 'sparkle',
        x: worldX,
        y: worldY,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 12,
        size: 11 + Math.random() * 7,
        life: 0.32 + Math.random() * 0.18,
        maxLife: 0.5,
        angle: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 8,
        color,
      });
    }
  }

  private spawnBrickShatter(worldX: number, worldY: number): void {
    const velocities: Array<[number, number]> = [
      [-48, -110],
      [48, -110],
      [-32, -72],
      [32, -72],
    ];
    for (const [vx, vy] of velocities) {
      this.particles.push({
        kind: 'brick',
        x: worldX + 8 + (vx > 0 ? 3 : -3),
        y: worldY + 8,
        vx,
        vy,
        size: 18,
        life: 0.65,
        maxLife: 0.65,
        angle: Math.random() * Math.PI,
        spin: vx > 0 ? 11 : -11,
        color: '#c85a2b',
      });
    }
    this.shakeMag = 4.5;
  }

  private spawnStompRing(worldX: number, worldY: number): void {
    this.particles.push({
      kind: 'ring',
      x: worldX + 8,
      y: worldY + 10,
      vx: 0,
      vy: 0,
      size: 28,
      life: 0.24,
      maxLife: 0.24,
      angle: 0,
      spin: 0,
      color: '#fffbeb',
    });
    this.spawnSparkles(worldX + 8, worldY + 8, 5, '#fef08a');
    this.shakeMag = 3;
  }

  // =========================================================================
  // GAMEPLAY TICK HANDLERS
  // =========================================================================

  private tickPlaying(): void {
    this.playFrame();
    if (this.deathPending) {
      this.startDying();
      return;
    }
    if (this.flagDown) {
      this.state = GameState.WIN;
      this.emitHud();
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
      this.emitHud();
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
    this.prevDeathY = this.marioY;
    this.deathFrac = 0;
    this.deathVel = DeathHopSpeed;
    this.state = GameState.DYING;
    this.emitHud();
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
      this.emitHud();
    } else {
      if (this.timeLeft === 0) {
        this.timeLeft = StartTime;
      }
      this.lifeLostFrames = 54;
      this.state = GameState.LIFELOST;
      this.emitHud();
    }
  }

  private tickLifeLost(): void {
    this.lifeLostFrames--;
    if (this.lifeLostFrames <= 0) {
      this.resetLevelState();
      this.state = GameState.PLAYING;
      this.emitHud();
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
      g.prevX = initX;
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
    this.prevMarioX = 32;
    this.marioXFrac = 0;
    this.marioYFrac = 0;
    this.velX = 0;
    this.winPhase = 0;
    this.marioY = 130;
    this.prevMarioY = 130;
    this.marioH = TileSize;
    this.velocityY = 0;
    this.isJumping = false;
    this.wasJumping = false;
    this.isSuperMario = false;
    this.invincTimer = 0;
    this.cameraX = 0;
    this.prevCameraX = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.growthGlow = 0;
    this.shakeMag = 0;
    this.runCycle = 0;
    this.prevRunCycle = 0;

    this.resetOneGoomba(this.goombas[0], 200, 1);
    this.resetOneGoomba(this.goombas[1], 100, 0);
    this.resetOneGoomba(this.goombas[2], 424, 0);
    this.resetOneGoomba(this.goombas[3], 640, 0);

    this.resetOneKoopa(0);
    this.resetOneKoopa(1);
    this.resetOneKoopa(2);

    this.flagDown = false;
    this.flagY = FlagStartY;
    this.prevFlagY = FlagStartY;
    this.stompChain = 0;
    for (const p of this.popups) p.frames = 0;
    this.deathPending = false;
    this.levelDone = false;
    this.timeAcc = 0;
  }

  // =========================================================================
  // GAMEPLAY FRAME STEP
  // =========================================================================

  private playFrame(): void {
    this.wasJumping = this.isJumping;
    this.checkInput();
    this.applyPhysics();
    this.updateCamera();

    // Landing squash & dust puff
    if (this.wasJumping && !this.isJumping && !this.deathPending) {
      this.squashX = 1.18;
      this.squashY = 0.84;
      this.spawnDust(this.marioX + 8, this.marioY + this.marioH, 4);
    }

    // Flag animation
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
      this.squashX = 0.84;
      this.squashY = 1.18;
      this.spawnDust(this.marioX + 8, this.marioY + this.marioH, 4);
      this.sfx.jump(this.isSuperMario);
    }
    this.updateHorizontal();
  }

  private updateHorizontal(): void {
    const maxSpeed = this.input.shift ? MaxRunSpeed : MaxWalkSpeed;
    let vx = this.velX;
    let skidding = false;

    if (this.input.left === this.input.right) {
      if (vx > 0) vx = Math.max(0, vx - FrictionSpeed);
      else if (vx < 0) vx = Math.min(0, vx + FrictionSpeed);
    } else if (this.input.left) {
      this.marioDir = DIR_LEFT;
      if (vx > 0) {
        vx -= AccelWalk;
        skidding = true;
      }
      vx -= AccelWalk;
      if (vx < -maxSpeed) vx = -maxSpeed;
    } else {
      this.marioDir = DIR_RIGHT;
      if (vx < 0) {
        vx += AccelWalk;
        skidding = true;
      }
      vx += AccelWalk;
      if (vx > maxSpeed) vx = maxSpeed;
    }

    this.velX = vx;

    if (!this.isJumping && Math.abs(vx) > 0) {
      this.runCycle += Math.abs(vx) / 0x0520;
      if (this.dustCooldown > 0) {
        this.dustCooldown--;
      } else if (skidding || Math.abs(vx) >= MaxRunSpeed * 0.85) {
        this.spawnDust(this.marioX + (vx > 0 ? 2 : 14), this.marioY + this.marioH, skidding ? 2 : 1);
        this.dustCooldown = skidding ? 3 : 6;
      }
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
    this.blockBumpTimer[key] = 7;
  }

  private checkHeadBumps(): void {
    if (this.checkBumpTarget(Block1X, Block1Y)) {
      this.triggerBlockBump('block1');
      if (!this.block1Hit) {
        this.block1Hit = true;
        this.spawnShroomAt(Block1X, Block1Y);
        this.spawnSparkles(Block1X + 8, Block1Y, 5, '#fef08a');
        this.sfx.blockBump();
      } else {
        this.sfx.blockBump();
      }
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
        this.spawnSparkles(IslandBlock1X + 8, IslandFloatY, 5, '#fef08a');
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
    this.velocityY = 0;
    this.velX = 0;
    this.winPhase = 1;
    this.spawnSparkles(FlagPoleX, this.marioY + 8, 12, '#fde047');
    this.sfx.flagpole();
  }

  private winSequence(): void {
    this.stompGrace = 2;
    this.velX = 0;
    if (this.winPhase === 1) {
      if (this.marioY + this.marioH >= FlagBaseY) {
        this.marioY = 146 - this.marioH;
        this.marioX = FlagPoleX + 2;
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
      this.runCycle += 0.35;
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
    this.emitHud();
  }

  private scoreEvent(points: number, worldX: number, y: number): void {
    this.addScore(points);
    for (const p of this.popups) {
      if (p.frames === 0) {
        p.x = worldX;
        p.y = y;
        p.prevY = y;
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
    if (this.lives < 99) {
      this.lives++;
      this.emitHud();
    }
  }

  private addCoin(): void {
    this.coins++;
    if (this.coins >= 100) {
      this.coins = 0;
      this.addLife();
    }
    this.emitHud();
  }

  private awardCoin(worldX: number, y: number): void {
    this.scoreEvent(200, worldX, y - 16);
    this.addCoin();
    this.spawnSparkles(worldX + 8, y - 8, 7, '#fde047');
    this.sfx.coin();
  }

  private awardMushroom(): void {
    this.scoreEvent(1000, this.marioX, this.marioY - 12);
    this.spawnSparkles(this.marioX + 8, this.marioY + 8, 12, '#fb923c');
    this.growthGlow = 1;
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
    slot.prevY = by - 4;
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
    this.prevShroomX = bx;
    this.shroomY = by;
    this.prevShroomY = by;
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
        this.prevMarioY = this.marioY;
        this.squashX = 0.85;
        this.squashY = 1.2;
        this.emitHud();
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
          this.squashX = 1.2;
          this.squashY = 0.82;
          this.spawnStompRing(g.x, g.y);
          this.sfx.stomp();
        } else if (this.invincTimer === 0 && this.stompGrace === 0) {
          if (this.isSuperMario) {
            this.isSuperMario = false;
            this.marioH = 16;
            this.marioY += 16;
            this.prevMarioY = this.marioY;
            this.invincTimer = 60;
            this.shakeMag = 5;
            this.sfx.shrink();
            this.emitHud();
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
      this.spawnStompRing(k.x, k.y);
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
      this.spawnDust(k.x + 8, k.y + 14, 4);
      this.sfx.kick();
      return;
    }

    if (this.invincTimer !== 0 || this.stompGrace !== 0) return;

    if (this.isSuperMario) {
      this.isSuperMario = false;
      this.marioH = 16;
      this.marioY += 16;
      this.prevMarioY = this.marioY;
      this.invincTimer = 60;
      this.shakeMag = 5;
      this.sfx.shrink();
      this.emitHud();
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
        this.spawnStompRing(g.x, g.y);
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
        this.emitHud();
        if (this.timeLeft === 0) {
          this.deathPending = true;
        }
      }
    }
  }
}
