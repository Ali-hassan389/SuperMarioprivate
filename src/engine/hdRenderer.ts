import {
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
  DIR_LEFT,
  FlagBaseX,
  FlagBaseY,
  FlagPoleX,
  FlagTopY,
  IslandBlock1X,
  IslandBrick1X,
  IslandBrick2X,
  IslandFloatY,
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
  RowB1X,
  RowB2X,
  RowB3X,
  RowB4X,
  RowLX,
  RowY,
  Stair1X,
  Stair1Y,
  Stair2X,
  Stair2Y,
  Stair3X,
  Stair3Y,
  Stair4X,
  Stair4Y,
  TileSize,
} from './constants';
import kingdomSkyUrl from '../assets/images/kingdom_sky_backdrop_1796553107499.jpg';

export const HD_WIDTH = 1280;
export const HD_HEIGHT = 720;
const WORLD_SCALE = 4; // 320 * 4 = 1280px wide
const WORLD_Y_OFFSET = 16; // Maps world Y=16..196 -> 0..720px

export interface RenderParticle {
  kind: 'dust' | 'sparkle' | 'brick' | 'ring';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  angle: number;
  spin: number;
  color: string;
}

export interface RenderGoomba {
  active: number;
  x: number;
  y: number;
  dir: number;
  timer: number;
}

export interface RenderKoopa {
  active: number;
  x: number;
  y: number;
  dir: number;
}

export interface RenderCoin {
  x: number;
  y: number;
}

export interface RenderPopup {
  x: number;
  y: number;
  value: number;
  progress: number; // 0..1
}

export interface WorldRenderSnapshot {
  timeSec: number;
  cameraX: number;
  shakeX: number;
  shakeY: number;
  mario: {
    visible: boolean;
    x: number;
    y: number;
    h: number;
    dir: number;
    isSuper: boolean;
    isJumping: boolean;
    isDying: boolean;
    onFlag: boolean;
    velX: number;
    velY: number;
    runCycle: number;
    squashX: number;
    squashY: number;
    invincTimer: number;
    growthGlow: number;
  };
  blocks: {
    block1Hit: boolean;
    block2Hit: boolean;
    block3Hit: boolean;
    block4Hit: boolean;
    brick1Hit: boolean;
    brick2Hit: boolean;
    brick3Hit: boolean;
    islandBrick1Hit: boolean;
    islandBrick2Hit: boolean;
    islandBlockHit: boolean;
    rowB1Hit: boolean;
    rowB2Hit: boolean;
    rowB3Hit: boolean;
    rowB4Hit: boolean;
    rowLHit: boolean;
    bumps: Record<string, number>;
  };
  shroom: {
    active: number;
    x: number;
    y: number;
  };
  coins: RenderCoin[];
  goombas: RenderGoomba[];
  koopas: RenderKoopa[];
  flagY: number;
  popups: RenderPopup[];
  particles: RenderParticle[];
}

interface CloudDef {
  x: number;
  y: number;
  scale: number;
  speed: number;
  opacity: number;
}

const CLOUDS: ReadonlyArray<CloudDef> = [
  { x: 120, y: 84, scale: 1.15, speed: 6, opacity: 0.42 },
  { x: 460, y: 122, scale: 0.85, speed: 4.5, opacity: 0.34 },
  { x: 840, y: 74, scale: 1.3, speed: 7, opacity: 0.4 },
  { x: 1180, y: 114, scale: 0.95, speed: 5, opacity: 0.35 },
];

const GROUND_SPANS: ReadonlyArray<[number, number]> = [
  [0, Pit1X],
  [Pit1End, Pit2X],
  [Pit2X + Pit2Width, Pit3X],
  [Pit3X + Pit3Width, 1280],
];

const BUSH_POSITIONS: ReadonlyArray<[number, number]> = [
  [44, 1.0],
  [124, 0.78],
  [210, 0.92],
  [326, 0.85],
  [424, 0.95],
  [508, 0.72],
  [616, 1.05],
  [712, 0.82],
  [884, 0.76],
];

function wx(worldX: number, camX: number): number {
  return (worldX - camX) * WORLD_SCALE;
}

function wy(worldY: number): number {
  return (worldY - WORLD_Y_OFFSET) * WORLD_SCALE;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export class HDRenderer {
  private skyImg: HTMLImageElement | null = null;
  private skyLoaded = false;
  private soilPattern: CanvasPattern | null = null;
  private brickTile: HTMLCanvasElement;
  private stairTile: HTMLCanvasElement;
  private usedBlockTile: HTMLCanvasElement;

  constructor() {
    if (typeof Image !== 'undefined') {
      const img = new Image();
      img.onload = () => {
        this.skyLoaded = true;
      };
      img.src = kingdomSkyUrl;
      this.skyImg = img;
    }

    this.brickTile = this.createBrickTile();
    this.stairTile = this.createStairTile();
    this.usedBlockTile = this.createUsedBlockTile();
    this.soilPattern = this.createSoilPattern();
  }

  private createSoilPattern(): CanvasPattern | null {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (!ctx) return null;

    // Rich loamy soil base
    ctx.fillStyle = '#5c341d';
    ctx.fillRect(0, 0, 128, 128);

    // Organic strata & soil clumps
    const clumps: Array<[number, number, number, number, string]> = [
      [18, 22, 22, 12, '#4a2815'],
      [78, 18, 26, 14, '#6e3f23'],
      [46, 54, 30, 16, '#472512'],
      [108, 60, 20, 12, '#693c21'],
      [20, 92, 28, 15, '#6b3e22'],
      [84, 102, 24, 14, '#452412'],
    ];
    for (const [x, y, rx, ry, col] of clumps) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }

    // Embedded realistic pebbles with top sunlight rim
    const pebbles: Array<[number, number, number, number, string]> = [
      [14, 36, 7, 5, '#7c6a5a'],
      [56, 26, 9, 6, '#6e5c4d'],
      [102, 42, 6, 4.5, '#847161'],
      [34, 78, 8, 5, '#69584a'],
      [90, 76, 10, 6.5, '#786657'],
      [66, 114, 7, 4.5, '#6a594a'],
      [12, 112, 5.5, 4, '#806e5e'],
    ];
    for (const [px, py, rx, ry, col] of pebbles) {
      ctx.fillStyle = 'rgba(20, 10, 4, 0.45)';
      ctx.beginPath();
      ctx.ellipse(px + 1, py + 2, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 232, 205, 0.22)';
      ctx.beginPath();
      ctx.ellipse(px - rx * 0.25, py - ry * 0.25, rx * 0.45, ry * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    return ctx.createPattern(c, 'repeat');
  }

  private createBrickTile(): HTMLCanvasElement {
    const size = TileSize * WORLD_SCALE; // 64
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;

    // Recessed warm charcoal mortar
    ctx.fillStyle = '#2d170e';
    ctx.fillRect(0, 0, size, size);

    const drawSubBrick = (x: number, y: number, w: number, h: number, tint: number) => {
      const g = ctx.createLinearGradient(x, y, x, y + h);
      g.addColorStop(0, tint > 0 ? '#d86c3b' : '#ca5e2e');
      g.addColorStop(0.45, tint > 0 ? '#b74b21' : '#aa421b');
      g.addColorStop(1, '#7f2c11');
      roundRectPath(ctx, x, y, w, h, 2.5);
      ctx.fillStyle = g;
      ctx.fill();

      // Sunlit top bevel
      ctx.fillStyle = 'rgba(255, 212, 168, 0.34)';
      ctx.fillRect(x + 2, y + 1, w - 4, 2);

      // Subtle dark bottom edge
      ctx.fillStyle = 'rgba(32, 10, 4, 0.36)';
      ctx.fillRect(x + 2, y + h - 2.5, w - 4, 2);

      // Clay micro-texture specks
      ctx.fillStyle = 'rgba(255, 224, 192, 0.12)';
      ctx.fillRect(x + w * 0.22, y + h * 0.4, 3, 2);
      ctx.fillStyle = 'rgba(40, 12, 4, 0.16)';
      ctx.fillRect(x + w * 0.65, y + h * 0.55, 4, 2);
    };

    const rowH = 16;
    const m = 2;
    for (let row = 0; row < 4; row++) {
      const y = row * rowH + m / 2;
      const h = rowH - m;
      if (row % 2 === 0) {
        drawSubBrick(m / 2, y, 30, h, 1);
        drawSubBrick(32 + m / 2, y, 30, h, 0);
      } else {
        drawSubBrick(m / 2, y, 14, h, 0);
        drawSubBrick(16 + m / 2, y, 30, h, 1);
        drawSubBrick(48 + m / 2, y, 14, h, 0);
      }
    }

    // Crisp outer rim
    ctx.strokeStyle = 'rgba(25, 10, 4, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(0.75, 0.75, size - 1.5, size - 1.5);
    return c;
  }

  private createStairTile(): HTMLCanvasElement {
    const size = TileSize * WORLD_SCALE;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;

    // Chiseled warm sandstone block
    const bg = ctx.createLinearGradient(0, 0, size, size);
    bg.addColorStop(0, '#e3caa2');
    bg.addColorStop(0.5, '#c19c6b');
    bg.addColorStop(1, '#8c6940');
    roundRectPath(ctx, 1, 1, size - 2, size - 2, 4);
    ctx.fillStyle = bg;
    ctx.fill();

    // Top-left sunlit bevel triangles
    ctx.fillStyle = 'rgba(255, 245, 224, 0.45)';
    ctx.beginPath();
    ctx.moveTo(2, 2);
    ctx.lineTo(size - 2, 2);
    ctx.lineTo(size - 10, 10);
    ctx.lineTo(10, 10);
    ctx.lineTo(10, size - 10);
    ctx.lineTo(2, size - 2);
    ctx.closePath();
    ctx.fill();

    // Bottom-right shadow bevel
    ctx.fillStyle = 'rgba(54, 34, 14, 0.42)';
    ctx.beginPath();
    ctx.moveTo(size - 2, 2);
    ctx.lineTo(size - 2, size - 2);
    ctx.lineTo(2, size - 2);
    ctx.lineTo(10, size - 10);
    ctx.lineTo(size - 10, size - 10);
    ctx.lineTo(size - 10, 10);
    ctx.closePath();
    ctx.fill();

    // Inner recessed stone face
    const inner = ctx.createLinearGradient(10, 10, size - 10, size - 10);
    inner.addColorStop(0, '#d7b98c');
    inner.addColorStop(1, '#af8a5a');
    roundRectPath(ctx, 10, 10, size - 20, size - 20, 2);
    ctx.fillStyle = inner;
    ctx.fill();

    // Subtle stone pits
    ctx.fillStyle = 'rgba(72, 46, 20, 0.22)';
    ctx.fillRect(18, 22, 4, 3);
    ctx.fillRect(38, 36, 5, 3);
    ctx.fillRect(24, 44, 3, 2);

    ctx.strokeStyle = 'rgba(48, 28, 12, 0.6)';
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, 1, 1, size - 2, size - 2, 4);
    ctx.stroke();

    return c;
  }

  private createUsedBlockTile(): HTMLCanvasElement {
    const size = TileSize * WORLD_SCALE;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;

    const g = ctx.createLinearGradient(0, 0, size, size);
    g.addColorStop(0, '#8d6c4d');
    g.addColorStop(0.5, '#6a4e36');
    g.addColorStop(1, '#493322');
    roundRectPath(ctx, 1, 1, size - 2, size - 2, 6);
    ctx.fillStyle = g;
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 228, 196, 0.2)';
    ctx.lineWidth = 2;
    roundRectPath(ctx, 4, 4, size - 8, size - 8, 4);
    ctx.stroke();

    // 4 Corner bronze rivets
    const rivets: Array<[number, number]> = [
      [11, 11],
      [size - 11, 11],
      [11, size - 11],
      [size - 11, size - 11],
    ];
    for (const [rx, ry] of rivets) {
      ctx.fillStyle = '#2d1c10';
      ctx.beginPath();
      ctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 224, 190, 0.28)';
      ctx.beginPath();
      ctx.arc(rx - 0.8, ry - 0.8, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = '#29180d';
    ctx.lineWidth = 2;
    roundRectPath(ctx, 1, 1, size - 2, size - 2, 6);
    ctx.stroke();
    return c;
  }

  public render(ctx: CanvasRenderingContext2D, snap: WorldRenderSnapshot): void {
    ctx.save();
    ctx.translate(snap.shakeX, snap.shakeY);

    this.drawSkyAndParallax(ctx, snap.cameraX, snap.timeSec);
    this.drawTerrain(ctx, snap.cameraX, snap.timeSec);
    this.drawScenicCastle(ctx, snap.cameraX);
    this.drawBlocksAndBricks(ctx, snap);
    this.drawPipes(ctx, snap.cameraX);
    this.drawStairs(ctx, snap.cameraX);
    this.drawFlagpole(ctx, snap.cameraX, snap.flagY, snap.timeSec);
    this.drawCoins(ctx, snap.cameraX, snap.coins, snap.timeSec);
    this.drawShroom(ctx, snap.cameraX, snap.shroom);
    this.drawGoombas(ctx, snap.cameraX, snap.goombas, snap.timeSec);
    this.drawKoopas(ctx, snap.cameraX, snap.koopas, snap.timeSec);
    if (snap.mario.visible) {
      this.drawMario(ctx, snap.cameraX, snap.mario, snap.timeSec);
    }
    this.drawParticles(ctx, snap.cameraX, snap.particles);
    this.drawPopups(ctx, snap.cameraX, snap.popups);
    this.drawAtmosphericOverlay(ctx, snap.timeSec);

    ctx.restore();
  }

  private drawSkyAndParallax(ctx: CanvasRenderingContext2D, camX: number, timeSec: number): void {
    // Fallback luminous golden-hour sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, HD_HEIGHT);
    skyGrad.addColorStop(0, '#1e69b8');
    skyGrad.addColorStop(0.5, '#5da6e0');
    skyGrad.addColorStop(0.78, '#c8dff0');
    skyGrad.addColorStop(1, '#f4d39c');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, HD_WIDTH, HD_HEIGHT);

    // High-fidelity generated painterly alpine landscape scrolling smoothly
    if (this.skyLoaded && this.skyImg) {
      const scrollPx = ((camX * 0.35) % HD_WIDTH + HD_WIDTH) % HD_WIDTH;
      const drawW = HD_WIDTH + 4;
      const drawH = HD_HEIGHT - 120;
      ctx.drawImage(this.skyImg, -scrollPx, 0, drawW, drawH);
      ctx.drawImage(this.skyImg, HD_WIDTH - scrollPx, 0, drawW, drawH);

      // Soft warm horizon haze so midground hills blend naturally
      const mist = ctx.createLinearGradient(0, 360, 0, 560);
      mist.addColorStop(0, 'rgba(255, 240, 210, 0)');
      mist.addColorStop(0.65, 'rgba(230, 240, 232, 0.28)');
      mist.addColorStop(1, 'rgba(72, 118, 62, 0.45)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, 360, HD_WIDTH, 200);
    }

    // Soft drifting volumetric cloud wisps
    for (const cl of CLOUDS) {
      const cx =
        ((cl.x - camX * 0.55 + timeSec * cl.speed) % (HD_WIDTH + 340) + (HD_WIDTH + 340)) %
          (HD_WIDTH + 340) -
        170;
      this.drawSoftCloud(ctx, cx, cl.y, cl.scale, cl.opacity);
    }

    // Mid-distance sunlit rolling hills (0.35x parallax)
    const hillShift = (camX * 1.1) % 640;
    ctx.save();
    for (let i = -1; i < 4; i++) {
      const hx = i * 640 - hillShift;
      const hg = ctx.createLinearGradient(hx, 400, hx, 560);
      hg.addColorStop(0, '#5a9c48');
      hg.addColorStop(0.55, '#3b7a34');
      hg.addColorStop(1, '#265425');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.moveTo(hx - 40, 560);
      ctx.quadraticCurveTo(hx + 160, 380, hx + 360, 560);
      ctx.closePath();
      ctx.fill();

      // Secondary sunlit ridge
      const hg2 = ctx.createLinearGradient(hx + 240, 430, hx + 240, 560);
      hg2.addColorStop(0, '#6bb251');
      hg2.addColorStop(1, '#2f652c');
      ctx.fillStyle = hg2;
      ctx.beginPath();
      ctx.moveTo(hx + 220, 560);
      ctx.quadraticCurveTo(hx + 450, 420, hx + 680, 560);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Foreground meadow bushes anchored to safe terrain
    const groundTopY = wy(146);
    for (const [bxWorld, bScale] of BUSH_POSITIONS) {
      const bx = wx(bxWorld, camX);
      if (bx < -160 || bx > HD_WIDTH + 160) continue;
      this.drawBush(ctx, bx, groundTopY + 4, bScale);
    }
  }

  private drawSoftCloud(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    scale: number,
    opacity: number,
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.globalAlpha = opacity;

    const grad = ctx.createLinearGradient(0, -28, 0, 26);
    grad.addColorStop(0, '#fffdf7');
    grad.addColorStop(0.65, '#f2e8d8');
    grad.addColorStop(1, '#c8d2e2');
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.arc(-44, 6, 22, 0, Math.PI * 2);
    ctx.arc(-16, -6, 30, 0, Math.PI * 2);
    ctx.arc(20, -2, 26, 0, Math.PI * 2);
    ctx.arc(48, 8, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawBush(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const g = ctx.createRadialGradient(-10, -26, 6, 0, -14, 52);
    g.addColorStop(0, '#6bc047');
    g.addColorStop(0.55, '#3b8831');
    g.addColorStop(1, '#1f5321');
    ctx.fillStyle = g;

    ctx.beginPath();
    ctx.arc(-28, -10, 22, Math.PI, 0);
    ctx.arc(0, -18, 28, Math.PI, 0);
    ctx.arc(30, -10, 20, Math.PI, 0);
    ctx.lineTo(50, 4);
    ctx.lineTo(-50, 4);
    ctx.closePath();
    ctx.fill();

    // Sunlit leaf highlights
    ctx.fillStyle = 'rgba(218, 255, 168, 0.25)';
    ctx.beginPath();
    ctx.arc(-6, -28, 12, 0, Math.PI * 2);
    ctx.arc(20, -18, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawTerrain(ctx: CanvasRenderingContext2D, camX: number, timeSec: number): void {
    const topY = wy(146);
    const groundH = HD_HEIGHT - topY + 24;

    for (const [startW, endW] of GROUND_SPANS) {
      const sx = wx(startW, camX);
      const ex = wx(endW, camX);
      if (ex < -32 || sx > HD_WIDTH + 32) continue;

      const drawX = Math.max(-24, sx);
      const drawEnd = Math.min(HD_WIDTH + 24, ex);
      const drawW = drawEnd - drawX;
      if (drawW <= 0) continue;

      ctx.save();
      roundRectPath(ctx, sx, topY, ex - sx, groundH, 10);
      ctx.clip();

      // Rich textured soil shifted with camera so ground scrolls authentically
      if (this.soilPattern) {
        ctx.save();
        ctx.translate(-(camX * WORLD_SCALE) % 128, topY);
        ctx.fillStyle = this.soilPattern;
        ctx.fillRect(-128, 0, HD_WIDTH + 256, groundH);
        ctx.restore();
      } else {
        ctx.fillStyle = '#5c341d';
        ctx.fillRect(drawX, topY, drawW, groundH);
      }

      // Subterranean ambient depth shadow
      const depthGrad = ctx.createLinearGradient(0, topY + 18, 0, HD_HEIGHT);
      depthGrad.addColorStop(0, 'rgba(18, 9, 4, 0.35)');
      depthGrad.addColorStop(0.25, 'rgba(18, 9, 4, 0.05)');
      depthGrad.addColorStop(1, 'rgba(12, 6, 3, 0.65)');
      ctx.fillStyle = depthGrad;
      ctx.fillRect(drawX, topY, drawW, groundH);

      // Cliff-edge rock shading on pits
      if (startW > 0) {
        const leftRim = ctx.createLinearGradient(sx, 0, sx + 22, 0);
        leftRim.addColorStop(0, 'rgba(15, 8, 4, 0.7)');
        leftRim.addColorStop(1, 'rgba(15, 8, 4, 0)');
        ctx.fillStyle = leftRim;
        ctx.fillRect(sx, topY, 22, groundH);
      }
      if (endW < 1200) {
        const rightRim = ctx.createLinearGradient(ex - 22, 0, ex, 0);
        rightRim.addColorStop(0, 'rgba(15, 8, 4, 0)');
        rightRim.addColorStop(1, 'rgba(15, 8, 4, 0.7)');
        ctx.fillStyle = rightRim;
        ctx.fillRect(ex - 22, topY, 22, groundH);
      }

      // Lush multi-layered sunlit grass turf cap
      const turfGrad = ctx.createLinearGradient(0, topY, 0, topY + 26);
      turfGrad.addColorStop(0, '#8fe048');
      turfGrad.addColorStop(0.35, '#4eb436');
      turfGrad.addColorStop(0.85, '#2b7a28');
      turfGrad.addColorStop(1, '#1c531e');
      ctx.fillStyle = turfGrad;
      ctx.fillRect(sx, topY, ex - sx, 22);

      // Scalloped hanging grass overhang tufts
      ctx.fillStyle = '#2c7c28';
      const firstTuft = Math.floor(startW / 8) * 8;
      for (let tw = firstTuft; tw <= endW; tw += 8) {
        const tx = wx(tw, camX);
        if (tx < -40 || tx > HD_WIDTH + 40) continue;
        ctx.beginPath();
        ctx.arc(tx + 16, topY + 21, 14, 0, Math.PI);
        ctx.fill();
      }

      // Bright sunlit top rim along grass
      ctx.fillStyle = 'rgba(232, 255, 168, 0.55)';
      ctx.fillRect(sx + 4, topY + 1, ex - sx - 8, 3);

      ctx.restore();

      // Swaying individual grass blades along top edge
      ctx.strokeStyle = '#6dd142';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      const startBlade = Math.max(startW + 2, Math.floor(camX / 6) * 6);
      const endBlade = Math.min(endW - 2, camX + 324);
      for (let bw = startBlade; bw <= endBlade; bw += 6) {
        const bx = wx(bw, camX);
        const sway = Math.sin(timeSec * 2.8 + bw * 0.25) * 3.5;
        const bh = 6 + ((bw * 7) % 6);
        ctx.beginPath();
        ctx.moveTo(bx, topY + 2);
        ctx.quadraticCurveTo(bx + sway * 0.5, topY - bh * 0.6, bx + sway, topY - bh);
        ctx.stroke();
      }
    }
  }

  private drawScenicCastle(ctx: CanvasRenderingContext2D, camX: number): void {
    const cx = wx(936, camX);
    if (cx > HD_WIDTH + 200 || cx < -240) return;
    const baseY = wy(146);

    ctx.save();
    // Main stone fortress body
    const stone = ctx.createLinearGradient(cx, baseY - 170, cx + 180, baseY);
    stone.addColorStop(0, '#c8b49a');
    stone.addColorStop(0.55, '#9d886e');
    stone.addColorStop(1, '#6f5d49');
    ctx.fillStyle = stone;
    ctx.fillRect(cx, baseY - 124, 156, 124);

    // Upper central keep tower
    ctx.fillRect(cx + 34, baseY - 186, 88, 66);

    // Battlements
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(cx + i * 33, baseY - 140, 22, 18);
    }
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(cx + 34 + i * 32, baseY - 200, 22, 16);
    }

    // Arched shadowy doorway
    ctx.fillStyle = '#1b1410';
    ctx.beginPath();
    ctx.arc(cx + 78, baseY - 46, 26, Math.PI, 0);
    ctx.lineTo(cx + 104, baseY);
    ctx.lineTo(cx + 52, baseY);
    ctx.closePath();
    ctx.fill();

    // Tower arrow slits
    ctx.fillStyle = '#251c16';
    roundRectPath(ctx, cx + 52, baseY - 166, 12, 24, 6);
    ctx.fill();
    roundRectPath(ctx, cx + 92, baseY - 166, 12, 24, 6);
    ctx.fill();

    ctx.restore();
  }

  private drawBlocksAndBricks(ctx: CanvasRenderingContext2D, snap: WorldRenderSnapshot): void {
    const { blocks, cameraX, timeSec } = snap;
    const drawQ = (key: string, x: number, y: number, used: boolean) => {
      const sx = wx(x, cameraX);
      if (sx < -72 || sx > HD_WIDTH + 72) return;
      const bump = blocks.bumps[key] ?? 0;
      this.drawQuestionOrUsedBlock(ctx, sx, wy(y) - bump, used, timeSec);
    };
    const drawB = (key: string, x: number, y: number, broken: boolean) => {
      if (broken) return;
      const sx = wx(x, cameraX);
      if (sx < -72 || sx > HD_WIDTH + 72) return;
      const bump = blocks.bumps[key] ?? 0;
      const sy = wy(y) - bump;
      // Soft drop shadow
      ctx.fillStyle = 'rgba(15, 22, 32, 0.24)';
      roundRectPath(ctx, sx + 4, sy + 6, 64, 64, 4);
      ctx.fill();
      ctx.drawImage(this.brickTile, sx, sy);
    };

    drawQ('block1', Block1X, Block1Y, blocks.block1Hit);
    drawB('brick1', Brick1X, Brick1Y, blocks.brick1Hit);
    drawQ('block2', Block2X, Block2Y, blocks.block2Hit);
    drawB('brick2', Brick2X, Brick2Y, blocks.brick2Hit);
    drawQ('block3', Block3X, Block3Y, blocks.block3Hit);
    drawB('brick3', Brick3X, Brick3Y, blocks.brick3Hit);
    drawQ('block4', Block4X, Block4Y, blocks.block4Hit);

    drawB('islandBrick1', IslandBrick1X, IslandFloatY, blocks.islandBrick1Hit);
    drawQ('islandBlock', IslandBlock1X, IslandFloatY, blocks.islandBlockHit);
    drawB('islandBrick2', IslandBrick2X, IslandFloatY, blocks.islandBrick2Hit);

    drawB('rowB1', RowB1X, RowY, blocks.rowB1Hit);
    drawB('rowB2', RowB2X, RowY, blocks.rowB2Hit);
    drawQ('rowL', RowLX, RowY, blocks.rowLHit);
    drawB('rowB3', RowB3X, RowY, blocks.rowB3Hit);
    drawB('rowB4', RowB4X, RowY, blocks.rowB4Hit);
  }

  private drawQuestionOrUsedBlock(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    used: boolean,
    timeSec: number,
  ): void {
    const size = 64;
    // Soft ambient shadow
    ctx.fillStyle = 'rgba(15, 22, 32, 0.24)';
    roundRectPath(ctx, x + 4, y + 6, size, size, 6);
    ctx.fill();

    if (used) {
      ctx.drawImage(this.usedBlockTile, x, y);
      return;
    }

    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 4.5);

    // Subtle warm golden aura
    ctx.save();
    ctx.shadowColor = `rgba(255, 196, 56, ${0.28 + pulse * 0.22})`;
    ctx.shadowBlur = 16;

    const g = ctx.createLinearGradient(x, y, x + size, y + size);
    g.addColorStop(0, '#ffe37a');
    g.addColorStop(0.45, '#f5a623');
    g.addColorStop(1, '#b85d0b');
    roundRectPath(ctx, x + 1, y + 1, size - 2, size - 2, 7);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();

    // Inner metallic bevel
    ctx.strokeStyle = 'rgba(255, 248, 210, 0.65)';
    ctx.lineWidth = 2.5;
    roundRectPath(ctx, x + 4, y + 4, size - 8, size - 8, 5);
    ctx.stroke();

    // 4 Rivets
    const rivets: Array<[number, number]> = [
      [x + 11, y + 11],
      [x + size - 11, y + 11],
      [x + 11, y + size - 11],
      [x + size - 11, y + size - 11],
    ];
    for (const [rx, ry] of rivets) {
      ctx.fillStyle = '#6c3504';
      ctx.beginPath();
      ctx.arc(rx, ry, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 244, 195, 0.6)';
      ctx.beginPath();
      ctx.arc(rx - 0.8, ry - 0.8, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Embossed '?' mark
    ctx.save();
    ctx.font = '800 38px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(110, 48, 0, 0.72)';
    ctx.fillText('?', x + size / 2 + 2, y + size / 2 + 4);
    ctx.fillStyle = '#fff9e6';
    ctx.fillText('?', x + size / 2, y + size / 2 + 1);
    ctx.restore();

    // Outer dark bronze outline
    ctx.strokeStyle = '#5c2d05';
    ctx.lineWidth = 2;
    roundRectPath(ctx, x + 1, y + 1, size - 2, size - 2, 7);
    ctx.stroke();
  }

  private drawPipes(ctx: CanvasRenderingContext2D, camX: number): void {
    this.drawOnePipe(ctx, wx(Pipe1X, camX), wy(Pipe1Y), PipeSize * WORLD_SCALE, 32 * WORLD_SCALE);
    this.drawOnePipe(ctx, wx(Pipe2X, camX), wy(Pipe2Y), PipeSize * WORLD_SCALE, 48 * WORLD_SCALE);
  }

  private drawOnePipe(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
  ): void {
    if (x < -w - 20 || x > HD_WIDTH + 20) return;

    const lipH = 44;
    const bodyInset = 10;
    const bodyX = x + bodyInset;
    const bodyW = w - bodyInset * 2;

    // Ground cast shadow beside pipe
    ctx.fillStyle = 'rgba(10, 26, 12, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x + w / 2 + 12, y + h, w * 0.56, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cylindrical enamel green gradient helper
    const makePipeGrad = (gx: number, gw: number) => {
      const grad = ctx.createLinearGradient(gx, 0, gx + gw, 0);
      grad.addColorStop(0, '#104919');
      grad.addColorStop(0.14, '#298f32');
      grad.addColorStop(0.28, '#9bf072'); // Glossy specular stripe
      grad.addColorStop(0.38, '#41b642');
      grad.addColorStop(0.7, '#1d7a26');
      grad.addColorStop(0.9, '#0f4717');
      grad.addColorStop(1, '#1a6021');
      return grad;
    };

    // Pipe shaft
    ctx.fillStyle = makePipeGrad(bodyX, bodyW);
    ctx.fillRect(bodyX, y + lipH - 2, bodyW, h - lipH + 4);

    // Cast shadow right underneath the collar lip
    const underShadow = ctx.createLinearGradient(0, y + lipH, 0, y + lipH + 18);
    underShadow.addColorStop(0, 'rgba(4, 24, 8, 0.65)');
    underShadow.addColorStop(1, 'rgba(4, 24, 8, 0)');
    ctx.fillStyle = underShadow;
    ctx.fillRect(bodyX, y + lipH, bodyW, 18);

    ctx.strokeStyle = '#092d10';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(bodyX, y + lipH - 2, bodyW, h - lipH + 4);

    // Pipe collar lip
    roundRectPath(ctx, x, y, w, lipH, 5);
    ctx.fillStyle = makePipeGrad(x, w);
    ctx.fill();

    // Top sunlit bevel on lip
    ctx.fillStyle = 'rgba(218, 255, 190, 0.45)';
    ctx.fillRect(x + 6, y + 3, w - 12, 4);

    // Dark recessed rim on bottom of lip
    ctx.fillStyle = 'rgba(6, 30, 10, 0.35)';
    ctx.fillRect(x + 4, y + lipH - 5, w - 8, 4);

    ctx.strokeStyle = '#092d10';
    ctx.lineWidth = 2.5;
    roundRectPath(ctx, x, y, w, lipH, 5);
    ctx.stroke();
  }

  private drawStairs(ctx: CanvasRenderingContext2D, camX: number): void {
    const blocks: Array<[number, number]> = [
      [Stair1X, Stair1Y],
      [Stair2X, Stair2Y],
      [Stair2X, Stair2Y + 16],
      [Stair3X, Stair3Y],
      [Stair3X, Stair3Y + 16],
      [Stair3X, Stair3Y + 32],
      [Stair4X, Stair4Y],
      [Stair4X, Stair4Y + 16],
      [Stair4X, Stair4Y + 32],
      [Stair4X, Stair4Y + 48],
      [FlagBaseX, FlagBaseY],
    ];
    for (const [bx, by] of blocks) {
      const sx = wx(bx, camX);
      if (sx < -72 || sx > HD_WIDTH + 72) continue;
      ctx.drawImage(this.stairTile, sx, wy(by));
    }
  }

  private drawFlagpole(
    ctx: CanvasRenderingContext2D,
    camX: number,
    flagYWorld: number,
    timeSec: number,
  ): void {
    const poleX = wx(FlagPoleX, camX);
    if (poleX < -100 || poleX > HD_WIDTH + 100) return;

    const topY = wy(FlagTopY);
    const baseY = wy(FlagBaseY);

    // Brushed metallic pole
    const poleGrad = ctx.createLinearGradient(poleX, 0, poleX + 10, 0);
    poleGrad.addColorStop(0, '#1e5c2b');
    poleGrad.addColorStop(0.35, '#86e27c');
    poleGrad.addColorStop(0.7, '#2d823b');
    poleGrad.addColorStop(1, '#123d1c');
    ctx.fillStyle = poleGrad;
    ctx.fillRect(poleX, topY, 10, baseY - topY);

    // Gleaming golden finial orb
    const orbGrad = ctx.createRadialGradient(poleX + 2, topY - 12, 2, poleX + 5, topY - 8, 15);
    orbGrad.addColorStop(0, '#fff9d6');
    orbGrad.addColorStop(0.45, '#f6be2a');
    orbGrad.addColorStop(1, '#995e06');
    ctx.fillStyle = orbGrad;
    ctx.beginPath();
    ctx.arc(poleX + 5, topY - 8, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6b3e02';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Animated rippling silk pennant
    const fy = wy(flagYWorld);
    const wave1 = Math.sin(timeSec * 6.5) * 4;
    const wave2 = Math.cos(timeSec * 6.5 + 1.2) * 5;

    ctx.save();
    const flagGrad = ctx.createLinearGradient(poleX - 66, fy, poleX, fy + 44);
    flagGrad.addColorStop(0, '#f0f4f8');
    flagGrad.addColorStop(0.55, '#ffffff');
    flagGrad.addColorStop(1, '#d3dde6');
    ctx.fillStyle = flagGrad;
    ctx.beginPath();
    ctx.moveTo(poleX, fy);
    ctx.quadraticCurveTo(poleX - 30, fy + 8 + wave1, poleX - 64, fy + 20 + wave2);
    ctx.quadraticCurveTo(poleX - 30, fy + 32 + wave1, poleX, fy + 42);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(30, 50, 70, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Crimson emblem inside pennant
    ctx.fillStyle = '#d93829';
    ctx.beginPath();
    ctx.arc(poleX - 22, fy + 21 + wave1 * 0.5, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawCoins(
    ctx: CanvasRenderingContext2D,
    camX: number,
    coins: RenderCoin[],
    timeSec: number,
  ): void {
    for (const c of coins) {
      const cx = wx(c.x + 8, camX);
      if (cx < -48 || cx > HD_WIDTH + 48) continue;
      const cy = wy(c.y + 8) + Math.sin(timeSec * 4.2 + c.x * 0.08) * 3;
      const spin = Math.cos(timeSec * 5.2 + c.x * 0.05);
      const rx = Math.max(4, Math.abs(spin) * 20);
      const ry = 24;

      ctx.save();
      // Subtle golden ambient glow
      const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, 32);
      halo.addColorStop(0, 'rgba(255, 222, 92, 0.32)');
      halo.addColorStop(1, 'rgba(255, 222, 92, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, 32, 0, Math.PI * 2);
      ctx.fill();

      // Coin rim depth
      ctx.fillStyle = '#9c5a08';
      ctx.beginPath();
      ctx.ellipse(cx + (spin >= 0 ? 3 : -3), cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Coin gold metallic face
      const face = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
      face.addColorStop(0, '#fff7b2');
      face.addColorStop(0.4, '#ffd034');
      face.addColorStop(0.85, '#e08b0e');
      face.addColorStop(1, '#a85a06');
      ctx.fillStyle = face;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Inner embossed ridge
      if (rx > 8) {
        ctx.strokeStyle = 'rgba(255, 250, 210, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * 0.62, ry * 0.68, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Center vertical relief slot
        ctx.fillStyle = 'rgba(180, 102, 4, 0.55)';
        roundRectPath(ctx, cx - rx * 0.14, cy - 10, rx * 0.28, 20, 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawShroom(
    ctx: CanvasRenderingContext2D,
    camX: number,
    shroom: WorldRenderSnapshot['shroom'],
  ): void {
    if (shroom.active === 0) return;
    const x = wx(shroom.x, camX);
    if (x < -72 || x > HD_WIDTH + 72) return;
    const y = wy(shroom.y);

    ctx.save();
    // Contact shadow
    ctx.fillStyle = 'rgba(12, 22, 14, 0.3)';
    ctx.beginPath();
    ctx.ellipse(x + 32, y + 61, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stem
    const stemGrad = ctx.createLinearGradient(x + 14, y + 34, x + 50, y + 60);
    stemGrad.addColorStop(0, '#fff3dc');
    stemGrad.addColorStop(0.65, '#edd1a8');
    stemGrad.addColorStop(1, '#c49f72');
    roundRectPath(ctx, x + 15, y + 32, 34, 28, 12);
    ctx.fillStyle = stemGrad;
    ctx.fill();
    ctx.strokeStyle = '#5c3c22';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Expressive eyes
    ctx.fillStyle = '#1b1410';
    ctx.beginPath();
    ctx.ellipse(x + 26, y + 46, 3, 5.5, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 38, y + 46, 3, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x + 25, y + 44, 1.3, 0, Math.PI * 2);
    ctx.arc(x + 37, y + 44, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted glossy crimson cap
    const capGrad = ctx.createRadialGradient(x + 24, y + 14, 4, x + 32, y + 24, 34);
    capGrad.addColorStop(0, '#ff6347');
    capGrad.addColorStop(0.45, '#dc2626');
    capGrad.addColorStop(1, '#821010');
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.arc(x + 32, y + 33, 29, Math.PI, 0);
    ctx.quadraticCurveTo(x + 62, y + 39, x + 50, y + 39);
    ctx.lineTo(x + 14, y + 39);
    ctx.quadraticCurveTo(x + 2, y + 39, x + 3, y + 33);
    ctx.closePath();
    ctx.fill();

    // Ivory spots clipped inside cap
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#fff9eb';
    ctx.beginPath();
    ctx.arc(x + 32, y + 16, 10, 0, Math.PI * 2);
    ctx.arc(x + 10, y + 29, 9, 0, Math.PI * 2);
    ctx.arc(x + 54, y + 29, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = '#5a0e0e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + 32, y + 33, 29, Math.PI, 0);
    ctx.quadraticCurveTo(x + 62, y + 39, x + 50, y + 39);
    ctx.lineTo(x + 14, y + 39);
    ctx.quadraticCurveTo(x + 2, y + 39, x + 3, y + 33);
    ctx.closePath();
    ctx.stroke();

    ctx.restore();
  }

  private drawGoombas(
    ctx: CanvasRenderingContext2D,
    camX: number,
    goombas: RenderGoomba[],
    timeSec: number,
  ): void {
    for (const g of goombas) {
      if (g.active === 0) continue;
      const x = wx(g.x, camX);
      if (x < -72 || x > HD_WIDTH + 72) continue;
      const y = wy(g.y);

      ctx.save();
      // Ground shadow
      ctx.fillStyle = 'rgba(12, 20, 14, 0.34)';
      ctx.beginPath();
      ctx.ellipse(x + 32, y + 62, 26, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      if (g.active === 2) {
        // Flattened squished Goomba
        const sqGrad = ctx.createLinearGradient(x, y + 40, x, y + 62);
        sqGrad.addColorStop(0, '#9e5725');
        sqGrad.addColorStop(1, '#582c0e');
        ctx.fillStyle = sqGrad;
        ctx.beginPath();
        ctx.ellipse(x + 32, y + 52, 30, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#2c1406';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Dizzy squinted eyes
        ctx.strokeStyle = '#fff5e4';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x + 18, y + 49);
        ctx.lineTo(x + 26, y + 52);
        ctx.moveTo(x + 46, y + 49);
        ctx.lineTo(x + 38, y + 52);
        ctx.stroke();
        ctx.restore();
        continue;
      }

      const waddle = Math.sin(timeSec * 12 + g.x * 0.08);
      const bob = Math.abs(waddle) * 2.5;

      // Waddling dark leather boots
      ctx.fillStyle = '#251811';
      ctx.beginPath();
      ctx.ellipse(x + 20, y + 56 - Math.max(0, waddle) * 5, 11, 7, -0.1, 0, Math.PI * 2);
      ctx.ellipse(x + 44, y + 56 - Math.max(0, -waddle) * 5, 11, 7, 0.1, 0, Math.PI * 2);
      ctx.fill();

      // Plump beige stem torso
      const stem = ctx.createLinearGradient(x + 18, y + 38, x + 46, y + 56);
      stem.addColorStop(0, '#f3d4ad');
      stem.addColorStop(1, '#c39769');
      roundRectPath(ctx, x + 17, y + 38 - bob, 30, 18, 8);
      ctx.fillStyle = stem;
      ctx.fill();

      // Sculpted chestnut mushroom head
      const headGrad = ctx.createRadialGradient(x + 24, y + 14 - bob, 4, x + 32, y + 26 - bob, 34);
      headGrad.addColorStop(0, '#be6b30');
      headGrad.addColorStop(0.5, '#8f4719');
      headGrad.addColorStop(1, '#4f2309');
      ctx.fillStyle = headGrad;
      ctx.beginPath();
      ctx.moveTo(x + 32, y + 4 - bob);
      ctx.bezierCurveTo(x + 56, y + 6 - bob, x + 64, y + 32 - bob, x + 56, y + 42 - bob);
      ctx.quadraticCurveTo(x + 32, y + 47 - bob, x + 8, y + 42 - bob);
      ctx.bezierCurveTo(x, y + 32 - bob, x + 8, y + 6 - bob, x + 32, y + 4 - bob);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#361605';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Expressive eyes
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(x + 23, y + 27 - bob, 5.5, 7, -0.1, 0, Math.PI * 2);
      ctx.ellipse(x + 41, y + 27 - bob, 5.5, 7, 0.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#18100c';
      ctx.beginPath();
      ctx.arc(x + 24.5, y + 28 - bob, 3.2, 0, Math.PI * 2);
      ctx.arc(x + 39.5, y + 28 - bob, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Furrowed angry brows
      ctx.strokeStyle = '#240f05';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + 15, y + 19 - bob);
      ctx.lineTo(x + 28, y + 24 - bob);
      ctx.moveTo(x + 49, y + 19 - bob);
      ctx.lineTo(x + 36, y + 24 - bob);
      ctx.stroke();

      // Tiny fangs
      ctx.fillStyle = '#fff9ee';
      ctx.beginPath();
      ctx.moveTo(x + 22, y + 40 - bob);
      ctx.lineTo(x + 25, y + 35 - bob);
      ctx.lineTo(x + 28, y + 40 - bob);
      ctx.moveTo(x + 36, y + 40 - bob);
      ctx.lineTo(x + 39, y + 35 - bob);
      ctx.lineTo(x + 42, y + 40 - bob);
      ctx.fill();

      ctx.restore();
    }
  }

  private drawKoopas(
    ctx: CanvasRenderingContext2D,
    camX: number,
    koopas: RenderKoopa[],
    timeSec: number,
  ): void {
    for (const k of koopas) {
      if (k.active === 0) continue;
      const x = wx(k.x, camX);
      if (x < -72 || x > HD_WIDTH + 72) continue;
      const y = wy(k.y);

      ctx.save();
      // Contact shadow
      ctx.fillStyle = 'rgba(12, 20, 14, 0.32)';
      ctx.beginPath();
      ctx.ellipse(x + 32, y + 63, 25, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      if (k.active !== 1) {
        // Glossy ribbed Koopa Shell (idle / sliding / falling)
        const spinOffset = k.active === 3 ? Math.sin(timeSec * 36) * 5 : 0;

        // Motion streaks when sliding
        if (k.active === 3) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
          ctx.lineWidth = 2;
          const trailDir = k.dir === 0 ? -1 : 1;
          ctx.beginPath();
          ctx.moveTo(x + 32 + trailDir * 28, y + 34);
          ctx.lineTo(x + 32 + trailDir * 48, y + 34);
          ctx.moveTo(x + 32 + trailDir * 26, y + 46);
          ctx.lineTo(x + 32 + trailDir * 42, y + 46);
          ctx.stroke();
        }

        // White belly rim
        ctx.fillStyle = '#f8f5ec';
        ctx.beginPath();
        ctx.ellipse(x + 32, y + 51, 27, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#334232';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Sculpted emerald carapace dome
        const shGrad = ctx.createRadialGradient(x + 24, y + 26, 4, x + 32, y + 36, 30);
        shGrad.addColorStop(0, '#78ea5c');
        shGrad.addColorStop(0.5, '#259e36');
        shGrad.addColorStop(1, '#0e4f1a');
        ctx.fillStyle = shGrad;
        ctx.beginPath();
        ctx.arc(x + 32, y + 47, 26, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#0a3312';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Hexagonal shell ridges
        ctx.strokeStyle = 'rgba(220, 255, 196, 0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 22 + spinOffset, y + 26);
        ctx.lineTo(x + 32 + spinOffset, y + 34);
        ctx.lineTo(x + 42 + spinOffset, y + 26);
        ctx.stroke();

        ctx.restore();
        continue;
      }

      // Walking Koopa Troopa — flip horizontally based on facing dir
      const waddle = Math.sin(timeSec * 11 + k.x * 0.08);
      ctx.translate(x + 32, y + 32);
      if (k.dir === DIR_LEFT) {
        ctx.scale(-1, 1);
      }

      // Animated feet
      ctx.fillStyle = '#f2b824';
      ctx.beginPath();
      ctx.ellipse(-10 + waddle * 4, 26, 9, 5.5, 0, 0, Math.PI * 2);
      ctx.ellipse(10 - waddle * 4, 26, 9, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6b4704';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Cream belly
      ctx.fillStyle = '#fdf4d8';
      ctx.beginPath();
      ctx.ellipse(4, 12, 16, 14, -0.2, 0, Math.PI * 2);
      ctx.fill();

      // Glossy green shell on back
      const shell = ctx.createRadialGradient(-10, -2, 3, -4, 6, 24);
      shell.addColorStop(0, '#72e655');
      shell.addColorStop(0.55, '#249834');
      shell.addColorStop(1, '#0e4c19');
      ctx.fillStyle = shell;
      ctx.beginPath();
      ctx.ellipse(-6, 6, 17, 19, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#093110';
      ctx.lineWidth = 2;
      ctx.stroke();

      // White rim along shell edge
      ctx.strokeStyle = '#f8f5ec';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-2, 6, 16, -0.9, 1.1);
      ctx.stroke();

      // Golden head & snout
      const head = ctx.createRadialGradient(14, -18, 2, 14, -14, 15);
      head.addColorStop(0, '#ffe46b');
      head.addColorStop(0.7, '#f2b622');
      head.addColorStop(1, '#c4830c');
      ctx.fillStyle = head;
      ctx.beginPath();
      ctx.ellipse(13, -14, 12, 11, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6b4506';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Eye
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(15, -18, 4.5, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#18100c';
      ctx.beginPath();
      ctx.arc(17, -18, 2.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  private drawMario(
    ctx: CanvasRenderingContext2D,
    camX: number,
    m: WorldRenderSnapshot['mario'],
    timeSec: number,
  ): void {
    const x = wx(m.x, camX);
    const y = wy(m.y);
    const w = TileSize * WORLD_SCALE; // 64
    const h = m.h * WORLD_SCALE; // 64 or 128

    // Dynamic ground contact shadow (fades & shrinks with elevation)
    if (!m.isDying && y + h <= wy(146) + 20) {
      const groundY = wy(146);
      const dist = Math.max(0, groundY - (y + h));
      const shadowScale = Math.max(0.25, 1 - dist / 260);
      ctx.fillStyle = `rgba(10, 18, 12, ${0.32 * shadowScale})`;
      ctx.beginPath();
      ctx.ellipse(x + w / 2, groundY + 2, 24 * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();

    // Invincibility translucent shimmer
    if (m.invincTimer > 0) {
      ctx.globalAlpha = (m.invincTimer & 2) !== 0 ? 0.38 : 0.88;
    }

    // Pivot at feet center for squash-and-stretch + lean
    const pivotX = x + w / 2;
    const pivotY = y + h;
    ctx.translate(pivotX, pivotY);

    // Subtle forward run lean
    const speedRatio = Math.min(1, Math.abs(m.velX) / 0x0600);
    const lean = m.isDying ? 0 : m.onFlag ? 0 : (m.velX / 0x0600) * 0.08;
    ctx.rotate(lean);

    // Growth glow aura when transforming to Super Mario
    if (m.growthGlow > 0) {
      const glowGrad = ctx.createRadialGradient(0, -h / 2, 10, 0, -h / 2, h * 0.72);
      glowGrad.addColorStop(0, `rgba(255, 226, 98, ${m.growthGlow * 0.65})`);
      glowGrad.addColorStop(1, 'rgba(255, 226, 98, 0)');
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(0, -h / 2, h * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }

    // Horizontal flip + squash/stretch
    const flip = m.dir === DIR_LEFT ? -1 : 1;
    ctx.scale(flip * m.squashX, m.squashY);

    // Normalize drawing coordinates to a 64x64 (Small) or 64x112 (Super) character rig anchored at (0,0) feet
    const scaleY = m.isSuper ? 1.72 : 1.0;
    const scaleX = m.isSuper ? 1.12 : 1.0;
    ctx.scale(scaleX, scaleY);

    const stride = m.isJumping
      ? 0.9
      : m.onFlag
        ? 0.2
        : Math.sin(m.runCycle) * speedRatio;
    const bounce = m.isJumping ? 0 : Math.abs(Math.sin(m.runCycle)) * 2.5 * speedRatio;

    const redPrimary = m.invincTimer > 0 && (m.invincTimer & 4) !== 0 ? '#f59e0b' : '#dc2626';
    const redDark = m.invincTimer > 0 && (m.invincTimer & 4) !== 0 ? '#b45309' : '#991b1b';

    // Back Arm
    ctx.save();
    ctx.translate(-6, -29 - bounce);
    ctx.rotate(m.isJumping ? -1.1 : -stride * 0.85);
    ctx.fillStyle = redDark;
    roundRectPath(ctx, -4, 0, 9, 15, 4);
    ctx.fill();
    // Back glove
    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath();
    ctx.arc(0.5, 16, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Back Leg & Leather Boot
    ctx.save();
    ctx.translate(-5, -16 - bounce * 0.5);
    ctx.rotate(m.isJumping ? 0.55 : -stride * 0.75);
    ctx.fillStyle = '#1e3a8a';
    roundRectPath(ctx, -5, 0, 11, 11, 4);
    ctx.fill();
    ctx.fillStyle = '#5c3114';
    ctx.beginPath();
    ctx.ellipse(2, 13, 9, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Front Leg & Leather Boot
    ctx.save();
    ctx.translate(6, -16 - bounce * 0.5);
    ctx.rotate(m.isJumping ? -0.65 : stride * 0.75);
    ctx.fillStyle = '#2563eb';
    roundRectPath(ctx, -5, 0, 11, 11, 4);
    ctx.fill();
    const bootGrad = ctx.createLinearGradient(-4, 8, 10, 16);
    bootGrad.addColorStop(0, '#8a4d22');
    bootGrad.addColorStop(1, '#47230c');
    ctx.fillStyle = bootGrad;
    ctx.beginPath();
    ctx.ellipse(3, 13, 9.5, 5.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Torso (Crimson shirt + Sculpted Denim Overalls)
    const shirtGrad = ctx.createRadialGradient(-3, -30 - bounce, 2, 0, -26 - bounce, 18);
    shirtGrad.addColorStop(0, '#ef4444');
    shirtGrad.addColorStop(0.6, redPrimary);
    shirtGrad.addColorStop(1, redDark);
    ctx.fillStyle = shirtGrad;
    roundRectPath(ctx, -14, -36 - bounce, 28, 22, 9);
    ctx.fill();

    // Denim overalls body & straps
    const denimGrad = ctx.createLinearGradient(-12, -32 - bounce, 12, -13 - bounce);
    denimGrad.addColorStop(0, '#3b82f6');
    denimGrad.addColorStop(0.55, '#1d4ed8');
    denimGrad.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = denimGrad;
    roundRectPath(ctx, -13, -27 - bounce, 26, 15, 7);
    ctx.fill();
    ctx.fillRect(-9, -35 - bounce, 5.5, 11);
    ctx.fillRect(3.5, -35 - bounce, 5.5, 11);

    // Gleaming brass overall buttons
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(-6.2, -25 - bounce, 2.4, 0, Math.PI * 2);
    ctx.arc(6.2, -25 - bounce, 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Head & Sculpted Face
    const headY = -47 - bounce;
    // Hair back & sideburn
    ctx.fillStyle = '#4a2610';
    ctx.beginPath();
    ctx.arc(-6, headY + 1, 11, 0, Math.PI * 2);
    ctx.fill();

    // Warm sunlit skin
    const skinGrad = ctx.createRadialGradient(4, headY - 3, 2, 1, headY, 15);
    skinGrad.addColorStop(0, '#ffe0bd');
    skinGrad.addColorStop(0.65, '#f4bc8c');
    skinGrad.addColorStop(1, '#d38e5c');
    ctx.fillStyle = skinGrad;
    ctx.beginPath();
    ctx.arc(1, headY, 13.5, 0, Math.PI * 2);
    ctx.fill();

    // Ear
    ctx.fillStyle = '#ebae7c';
    ctx.beginPath();
    ctx.arc(-10, headY + 2, 3.8, 0, Math.PI * 2);
    ctx.fill();

    // Expressive Eye
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(7.5, headY - 2, 3.2, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.ellipse(8.4, headY - 2, 1.9, 3.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(8.8, headY - 2, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(8.1, headY - 3.6, 0.9, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted Nose
    ctx.fillStyle = '#f2b17f';
    ctx.beginPath();
    ctx.ellipse(14.5, headY + 1.5, 5.2, 4.1, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 224, 0.45)';
    ctx.beginPath();
    ctx.ellipse(14.2, headY + 0.2, 2.2, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Mustache
    ctx.fillStyle = '#3b1e0c';
    ctx.beginPath();
    ctx.ellipse(10.5, headY + 5.8, 7.2, 2.8, 0.08, 0, Math.PI * 2);
    ctx.fill();

    // Sideburn
    ctx.fillStyle = '#4a2610';
    roundRectPath(ctx, -7, headY - 4, 4.5, 8.5, 2);
    ctx.fill();

    // Iconic Red Cap with Glossy Dome, Visor & Emblem
    const capGrad = ctx.createRadialGradient(0, headY - 14, 2, 0, headY - 8, 18);
    capGrad.addColorStop(0, '#ff5959');
    capGrad.addColorStop(0.5, redPrimary);
    capGrad.addColorStop(1, redDark);
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.ellipse(-1, headY - 9, 15.5, 10, -0.08, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    // Cap visor
    ctx.fillStyle = redDark;
    ctx.beginPath();
    ctx.ellipse(9, headY - 8.5, 11.5, 3.2, 0.05, 0, Math.PI * 2);
    ctx.fill();

    // White cap emblem badge
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(6.5, headY - 12.5, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = redPrimary;
    ctx.font = '800 5.5px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('M', 6.6, headY - 12.2);

    // Front Arm (raised heroically during jump!)
    ctx.save();
    ctx.translate(4, -30 - bounce);
    const armAngle = m.isJumping
      ? -2.35
      : m.onFlag
        ? -1.2 + Math.sin(timeSec * 8) * 0.08
        : stride * 0.9;
    ctx.rotate(armAngle);
    ctx.fillStyle = redPrimary;
    roundRectPath(ctx, -4.5, 0, 9.5, 15, 4.5);
    ctx.fill();
    // Crisp white glove
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0.5, 16, 5.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  private drawParticles(
    ctx: CanvasRenderingContext2D,
    camX: number,
    particles: RenderParticle[],
  ): void {
    for (const p of particles) {
      const px = wx(p.x, camX);
      const py = wy(p.y);
      const alpha = Math.max(0, p.life / p.maxLife);

      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.kind === 'dust') {
        const r = p.size * (1.4 - alpha * 0.5);
        const g = ctx.createRadialGradient(px, py, 1, px, py, r);
        g.addColorStop(0, 'rgba(246, 236, 214, 0.72)');
        g.addColorStop(1, 'rgba(246, 236, 214, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'sparkle') {
        ctx.translate(px, py);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color;
        const s = p.size * alpha;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.3, -s * 0.3);
        ctx.lineTo(s, 0);
        ctx.lineTo(s * 0.3, s * 0.3);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.3, s * 0.3);
        ctx.lineTo(-s, 0);
        ctx.lineTo(-s * 0.3, -s * 0.3);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'brick') {
        ctx.translate(px, py);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color;
        roundRectPath(ctx, -p.size / 2, -p.size / 2, p.size, p.size * 0.75, 2);
        ctx.fill();
        ctx.strokeStyle = '#3d1909';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (p.kind === 'ring') {
        const radius = p.size * (1.8 - alpha * 1.2);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3 * alpha;
        ctx.beginPath();
        ctx.ellipse(px, py, radius, radius * 0.45, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawPopups(ctx: CanvasRenderingContext2D, camX: number, popups: RenderPopup[]): void {
    ctx.save();
    ctx.font = '800 26px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const p of popups) {
      const sx = wx(p.x + 8, camX);
      const sy = wy(p.y);
      if (sx < -40 || sx > HD_WIDTH + 40) continue;
      const alpha = p.progress < 0.7 ? 1 : Math.max(0, (1 - p.progress) / 0.3);

      ctx.globalAlpha = alpha;
      const text = `+${p.value}`;
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.strokeText(text, sx, sy);
      ctx.fillStyle = p.value >= 1000 ? '#fde047' : '#ffffff';
      ctx.fillText(text, sx, sy);
    }
    ctx.restore();
  }

  private drawAtmosphericOverlay(ctx: CanvasRenderingContext2D, timeSec: number): void {
    // Subtle warm sunlit rays from upper right
    ctx.save();
    const rayGrad = ctx.createRadialGradient(HD_WIDTH * 0.88, -40, 20, HD_WIDTH * 0.85, 60, 620);
    rayGrad.addColorStop(0, `rgba(255, 240, 195, ${0.14 + Math.sin(timeSec * 0.9) * 0.02})`);
    rayGrad.addColorStop(0.5, 'rgba(255, 224, 150, 0.04)');
    rayGrad.addColorStop(1, 'rgba(255, 224, 150, 0)');
    ctx.fillStyle = rayGrad;
    ctx.fillRect(0, 0, HD_WIDTH, HD_HEIGHT);

    // Subtle cinematic edge vignette for visual focus
    const vig = ctx.createRadialGradient(
      HD_WIDTH / 2,
      HD_HEIGHT / 2,
      HD_WIDTH * 0.36,
      HD_WIDTH / 2,
      HD_HEIGHT / 2,
      HD_WIDTH * 0.68,
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(7, 11, 20, 0.28)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, HD_WIDTH, HD_HEIGHT);
    ctx.restore();
  }
}
