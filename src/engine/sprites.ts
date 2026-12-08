import { Color } from './constants';
import { VGAFramebuffer } from './framebuffer';

const tr = Color.Trans;
const bk = Color.Black;
const bu = Color.Blue;
const rd = Color.Red;
const dr = Color.Dirt;
const lr = Color.LightRed;
const yl = Color.Yellow;
const wh = Color.White;
const sn = Color.Skin;
const co = Color.CoinOrange;
const cg = Color.CoinGold;
const cc = Color.CoinCream;
const gb = Color.GoombaBrown;
const gp = Color.GoombaSkin;
const gx = Color.GoombaBlack;
const sr = Color.ShroomRed;
const st = Color.ShroomStem;
const bd = Color.BlockDark;
const bo = Color.BlockOrange;
const ub = Color.UsedBrown;
const pd = Color.PipeDark;
const pm = Color.PipeMid;
const pl = Color.PipeLight;
const ps = Color.PipeShadow;
const ky = Color.KoopaYellow;
const cs = Color.CloudShade;
const gd = Color.GrassDark;
const gr = Color.Grass;
const bl = Color.BushLight;

// =========================================================================
// ORIGINAL ASSEMBLY SPRITES (EXACT PIXEL-FOR-PIXEL FROM source/gfx/*.asm)
// =========================================================================

export const MARIO_STAND_FRAME = new Uint8Array([
  tr,tr,tr,tr,tr,rd,rd,rd,rd,rd,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,rd,rd,rd,rd,rd,rd,rd,rd,rd,tr,tr,tr,
  tr,tr,tr,tr,dr,dr,dr,sn,sn,dr,sn,tr,tr,tr,tr,tr,
  tr,tr,tr,dr,sn,dr,sn,sn,sn,dr,sn,sn,sn,tr,tr,tr,
  tr,tr,tr,dr,sn,dr,dr,sn,sn,sn,dr,sn,sn,sn,tr,tr,
  tr,tr,tr,dr,dr,sn,sn,sn,sn,dr,dr,dr,dr,tr,tr,tr,
  tr,tr,tr,tr,tr,sn,sn,sn,sn,sn,sn,sn,tr,tr,tr,tr,
  tr,tr,tr,tr,rd,rd,bu,rd,rd,rd,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,rd,rd,rd,bu,rd,rd,bu,rd,rd,rd,tr,tr,tr,
  tr,tr,rd,rd,rd,rd,bu,bu,bu,bu,rd,rd,rd,rd,tr,tr,
  tr,tr,sn,sn,rd,bu,yl,bu,bu,yl,bu,rd,sn,sn,tr,tr,
  tr,tr,sn,sn,sn,bu,bu,bu,bu,bu,bu,sn,sn,sn,tr,tr,
  tr,tr,tr,sn,bu,bu,bu,bu,bu,bu,bu,bu,sn,tr,tr,tr,
  tr,tr,tr,tr,bu,bu,bu,tr,tr,bu,bu,bu,tr,tr,tr,tr,
  tr,tr,tr,dr,dr,dr,tr,tr,tr,tr,dr,dr,dr,tr,tr,tr,
  tr,tr,dr,dr,dr,dr,tr,tr,tr,tr,dr,dr,dr,dr,tr,tr,
]);

export const MARIO_WALK_FRAME = new Uint8Array([
  tr,tr,tr,tr,tr,rd,rd,rd,rd,rd,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,rd,rd,rd,rd,rd,rd,rd,rd,rd,tr,tr,tr,
  tr,tr,tr,tr,dr,dr,dr,sn,sn,dr,sn,tr,tr,tr,tr,tr,
  tr,tr,tr,dr,sn,dr,sn,sn,sn,dr,sn,sn,sn,tr,tr,tr,
  tr,tr,tr,dr,sn,dr,dr,sn,sn,sn,dr,sn,sn,sn,tr,tr,
  tr,tr,tr,dr,dr,sn,sn,sn,sn,dr,dr,dr,dr,tr,tr,tr,
  tr,tr,tr,tr,tr,sn,sn,sn,sn,sn,sn,sn,tr,tr,tr,tr,
  tr,tr,tr,rd,rd,rd,bu,rd,rd,rd,tr,tr,tr,tr,tr,tr,
  tr,tr,rd,rd,rd,rd,bu,rd,rd,bu,rd,rd,tr,tr,tr,tr,
  tr,tr,sn,sn,rd,rd,bu,bu,bu,bu,rd,rd,tr,tr,tr,tr,
  tr,tr,tr,sn,rd,bu,yl,bu,bu,yl,bu,rd,sn,tr,tr,tr,
  tr,tr,tr,tr,bu,bu,bu,bu,bu,bu,bu,sn,sn,tr,tr,tr,
  tr,tr,tr,tr,bu,bu,bu,bu,bu,bu,bu,tr,tr,tr,tr,tr,
  tr,tr,tr,dr,dr,dr,bu,bu,bu,dr,dr,dr,tr,tr,tr,tr,
  tr,tr,dr,dr,dr,dr,tr,tr,tr,dr,dr,dr,dr,tr,tr,tr,
  tr,tr,dr,dr,dr,tr,tr,tr,tr,tr,dr,dr,dr,tr,tr,tr,
]);

// Bonus Mario Jump Pose (16x16 matching exact original assembly Mario palette & proportions)
export const MARIO_JUMP_FRAME = new Uint8Array([
  tr,tr,tr,tr,tr,rd,rd,rd,rd,rd,tr,tr,tr,sn,sn,tr,
  tr,tr,tr,tr,rd,rd,rd,rd,rd,rd,rd,rd,rd,sn,sn,tr,
  tr,tr,tr,tr,dr,dr,dr,sn,sn,dr,sn,tr,rd,rd,tr,tr,
  tr,tr,tr,dr,sn,dr,sn,sn,sn,dr,sn,sn,sn,rd,tr,tr,
  tr,tr,tr,dr,sn,dr,dr,sn,sn,sn,dr,sn,sn,rd,tr,tr,
  tr,tr,tr,dr,dr,sn,sn,sn,sn,dr,dr,dr,dr,tr,tr,tr,
  tr,tr,tr,tr,tr,sn,sn,sn,sn,sn,sn,sn,tr,tr,tr,tr,
  tr,tr,rd,rd,rd,rd,bu,rd,rd,rd,rd,rd,tr,tr,tr,tr,
  tr,sn,sn,rd,rd,rd,bu,rd,rd,bu,rd,tr,tr,tr,tr,tr,
  tr,sn,sn,tr,rd,bu,bu,bu,bu,bu,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,bu,bu,yl,bu,bu,yl,bu,tr,tr,tr,tr,tr,
  tr,tr,tr,bu,bu,bu,bu,bu,bu,bu,bu,bu,tr,tr,tr,tr,
  tr,tr,bu,bu,bu,tr,tr,tr,bu,bu,bu,bu,dr,tr,tr,tr,
  tr,dr,dr,dr,tr,tr,tr,tr,tr,tr,dr,dr,dr,tr,tr,tr,
  tr,dr,dr,tr,tr,tr,tr,tr,tr,tr,dr,dr,dr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
]);

const c0 = tr;
const c1 = lr;
const c2 = dr;
const c3 = sn;
const c4 = bu;
const c5 = yl;
export const LIFE_MARIO_SPRITE = new Uint8Array([
  c0,c0,c0,c0,c1,c1,c1,c1,c1,c0,c0,c0,c0,c0,
  c0,c0,c0,c1,c1,c1,c1,c1,c1,c1,c1,c1,c0,c0,
  c0,c0,c0,c2,c2,c2,c3,c3,c2,c3,c0,c0,c0,c0,
  c0,c0,c2,c3,c2,c3,c3,c3,c2,c3,c3,c3,c0,c0,
  c0,c0,c2,c3,c2,c2,c3,c3,c3,c2,c3,c3,c3,c0,
  c0,c0,c2,c2,c3,c3,c3,c3,c2,c2,c2,c2,c0,c0,
  c0,c0,c0,c0,c3,c3,c3,c3,c3,c3,c3,c0,c0,c0,
  c0,c0,c0,c1,c1,c4,c1,c1,c1,c0,c0,c0,c0,c0,
  c0,c0,c1,c1,c1,c4,c1,c1,c4,c1,c1,c1,c0,c0,
  c0,c1,c1,c1,c1,c4,c4,c4,c4,c1,c1,c1,c1,c0,
  c0,c3,c3,c1,c4,c5,c4,c4,c5,c4,c1,c3,c3,c0,
  c0,c3,c3,c3,c4,c4,c4,c4,c4,c4,c3,c3,c3,c0,
  c0,c3,c3,c4,c4,c4,c4,c4,c4,c4,c4,c3,c3,c0,
  c0,c0,c0,c4,c4,c4,c0,c0,c4,c4,c4,c0,c0,c0,
  c0,c0,c2,c2,c2,c0,c0,c0,c0,c2,c2,c2,c0,c0,
  c0,c2,c2,c2,c2,c0,c0,c0,c0,c2,c2,c2,c2,c0,
]);

export const GOOMBA_WALK_FRAME = new Uint8Array([
  tr,tr,tr,tr,tr,tr,gx,gx,gx,gx,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,gx,gx,gb,gb,gb,gb,gx,gx,tr,tr,tr,tr,
  tr,tr,tr,gx,gb,gb,gb,gb,gb,gb,gb,gb,gx,tr,tr,tr,
  tr,tr,gx,gb,gb,gb,gb,gb,gb,gb,gb,gb,gb,gx,tr,tr,
  tr,gx,gb,gb,wh,wh,gb,gb,gb,gb,wh,wh,gb,gb,gx,tr,
  tr,gb,gb,gb,wh,gx,gb,gb,gb,gb,gx,wh,gb,gb,gb,tr,
  tr,gb,gb,gb,wh,gx,gb,gb,gb,gb,gx,wh,gb,gb,gb,tr,
  gb,gb,gb,gb,wh,wh,gb,gb,gb,gb,wh,wh,gb,gb,gb,gb,
  gb,gb,gb,gb,gb,gb,gb,gb,gb,gb,gb,gb,gb,gb,gb,gb,
  tr,gb,gb,gb,gb,gb,gb,gb,gb,gb,gb,gb,gb,gb,gb,tr,
  tr,tr,tr,gp,gp,gp,gp,gp,gp,gp,gp,gp,gp,tr,tr,tr,
  tr,tr,gp,gp,gp,wh,wh,wh,wh,wh,wh,gp,gp,gp,tr,tr,
  tr,tr,gx,gx,gx,gp,gp,gp,gp,gp,gp,gx,gx,gx,tr,tr,
  tr,gx,gx,gx,gx,gx,tr,tr,tr,tr,gx,gx,gx,gx,gx,tr,
  tr,tr,gx,gx,gx,tr,tr,tr,tr,tr,tr,gx,gx,gx,tr,tr,
  tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
]);

export const GOOMBA_SQUISHED_FRAME = new Uint8Array([
  tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,gx,gb,gb,gb,gb,gb,gb,gx,tr,tr,tr,tr,
  tr,tr,gx,gb,gb,wh,gx,gb,gb,gx,wh,gb,gb,gx,tr,tr,
  tr,gb,gb,gb,gb,gb,gb,gb,gb,gb,gb,gb,gb,gb,gb,tr,
  tr,tr,gp,gp,gp,gp,gp,gp,gp,gp,gp,gp,gp,gp,tr,tr,
  tr,tr,gx,gx,gx,tr,tr,tr,tr,tr,tr,gx,gx,gx,tr,tr,
]);

export const KOOPA_WALK_SPRITE = new Uint8Array([
  tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,ky,ky,tr,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,ky,wh,ky,ky,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,ky,bk,ky,ky,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,ky,ky,tr,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,pd,pd,pd,pd,pd,pd,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,pd,pl,pl,pd,pd,pl,pl,pd,tr,tr,tr,tr,tr,
  tr,tr,pd,pd,pl,pl,pd,pd,pl,pl,pd,pd,tr,tr,tr,tr,
  tr,tr,pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,tr,tr,tr,tr,
  tr,tr,pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,tr,tr,tr,tr,
  tr,tr,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,tr,tr,tr,tr,
  tr,tr,tr,tr,ky,ky,ky,ky,ky,ky,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,ky,ky,ky,ky,ky,ky,tr,tr,tr,tr,tr,tr,
  tr,tr,ky,ky,ky,ky,tr,tr,ky,ky,ky,ky,tr,tr,tr,tr,
  tr,tr,ky,ky,ky,ky,tr,tr,ky,ky,ky,ky,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
]);

export const KOOPA_SHELL_SPRITE = new Uint8Array([
  tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,pd,pd,pd,pd,pd,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,pd,pl,pl,pd,pl,pl,pd,tr,tr,tr,tr,tr,
  tr,tr,tr,pd,pd,pl,pl,pd,pl,pl,pd,pd,tr,tr,tr,tr,
  tr,tr,tr,pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,tr,tr,tr,
  tr,tr,tr,pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,tr,tr,tr,
  tr,tr,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,tr,tr,
  tr,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,tr,
  tr,tr,wh,bk,wh,wh,wh,wh,wh,wh,wh,wh,bk,wh,tr,tr,
  tr,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,tr,
  tr,tr,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,tr,tr,
  tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
]);

export const BLOCK_QUESTION_SPRITE = new Uint8Array([
  bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,
  bd,bo,bo,bo,bo,bo,bo,bo,bo,bo,bo,bo,bo,bo,bo,bd,
  bd,bo,bd,bo,bo,bo,bo,bo,bo,bo,bo,bo,bo,bd,bo,bd,
  bd,bo,bo,bo,bo,bo,wh,wh,wh,wh,wh,bo,bo,bo,bo,bd,
  bd,bo,bo,bo,bo,wh,wh,bo,bo,bo,wh,wh,bo,bo,bo,bd,
  bd,bo,bo,bo,bo,bo,bo,bo,bo,bo,wh,wh,bo,bo,bo,bd,
  bd,bo,bo,bo,bo,bo,bo,bo,bo,wh,wh,bo,bo,bo,bo,bd,
  bd,bo,bo,bo,bo,bo,bo,bo,wh,wh,bo,bo,bo,bo,bo,bd,
  bd,bo,bo,bo,bo,bo,bo,wh,wh,bo,bo,bo,bo,bo,bo,bd,
  bd,bo,bo,bo,bo,bo,bo,bo,bo,bo,bo,bo,bo,bo,bo,bd,
  bd,bo,bo,bo,bo,bo,bo,wh,wh,bo,bo,bo,bo,bo,bo,bd,
  bd,bo,bo,bo,bo,bo,bo,wh,wh,bo,bo,bo,bo,bo,bo,bd,
  bd,bo,bo,bo,bo,bo,bo,bo,bo,bo,bo,bo,bo,bo,bo,bd,
  bd,bo,bd,bo,bo,bo,bo,bo,bo,bo,bo,bo,bo,bd,bo,bd,
  bd,bo,bo,bo,bo,bo,bo,bo,bo,bo,bo,bo,bo,bo,bo,bd,
  bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,
]);

function makeShimmerQuestionBlock(fillColor: number): Uint8Array {
  const out = new Uint8Array(BLOCK_QUESTION_SPRITE.length);
  for (let i = 0; i < out.length; i++) {
    out[i] = BLOCK_QUESTION_SPRITE[i] === bo ? fillColor : BLOCK_QUESTION_SPRITE[i];
  }
  return out;
}

export const BLOCK_QUESTION_FRAMES = [
  BLOCK_QUESTION_SPRITE,
  makeShimmerQuestionBlock(Color.BlockShimmer1),
  makeShimmerQuestionBlock(Color.BlockShimmer2),
  makeShimmerQuestionBlock(Color.BlockShimmer1),
];

export const BLOCK_USED_SPRITE = new Uint8Array([
  bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,
  bd,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,bd,
  bd,ub,bd,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,bd,ub,bd,
  bd,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,bd,
  bd,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,bd,
  bd,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,bd,
  bd,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,bd,
  bd,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,bd,
  bd,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,bd,
  bd,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,bd,
  bd,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,bd,
  bd,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,bd,
  bd,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,bd,
  bd,ub,bd,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,bd,ub,bd,
  bd,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,ub,bd,
  bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,bd,
]);

export const BRICK_SPRITE = new Uint8Array([
  0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
  58,58,58,58,58,58,58,0,56,56,56,56,56,56,56,0,
  56,56,56,56,56,56,56,0,56,56,56,56,56,56,56,0,
  56,56,56,56,56,56,56,0,56,56,56,56,56,56,56,0,
  0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
  58,58,58,0,56,56,56,56,56,56,56,0,56,56,56,0,
  56,56,56,0,56,56,56,56,56,56,56,0,56,56,56,0,
  56,56,56,0,56,56,56,56,56,56,56,0,56,56,56,0,
  0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
  58,58,58,58,58,58,58,0,56,56,56,56,56,56,56,0,
  56,56,56,56,56,56,56,0,56,56,56,56,56,56,56,0,
  56,56,56,56,56,56,56,0,56,56,56,56,56,56,56,0,
  0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
  58,58,58,0,56,56,56,56,56,56,56,0,56,56,56,0,
  56,56,56,0,56,56,56,56,56,56,56,0,56,56,56,0,
  0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
]);

export const COIN_SPRITE = new Uint8Array([
  tr,tr,tr,tr,tr,tr,co,co,co,co,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,co,co,cg,cg,cg,cg,co,co,tr,tr,tr,tr,
  tr,tr,tr,co,cg,cg,cg,cc,cc,cg,cg,cg,cg,tr,tr,tr,
  tr,tr,co,cg,cg,cc,cc,cc,cc,cc,cc,cg,cg,co,tr,tr,
  tr,tr,co,cg,cg,cc,cc,cc,cc,cc,cc,cg,cg,co,tr,tr,
  tr,co,cg,cg,cc,cc,cc,cc,cc,cc,cc,cc,cg,cg,co,tr,
  tr,co,cg,cg,cc,cc,cc,cc,cc,cc,cc,cc,cg,cg,co,tr,
  tr,co,cg,cg,cc,cc,cc,cc,cc,cc,cc,cc,cg,cg,co,tr,
  tr,co,cg,cg,cc,cc,cc,cc,cc,cc,cc,cc,cg,cg,co,tr,
  tr,co,cg,cg,cc,cc,cc,cc,cc,cc,cc,cc,cg,cg,co,tr,
  tr,co,cg,cg,cc,cc,cc,cc,cc,cc,cc,cc,cg,cg,co,tr,
  tr,tr,cg,cg,cg,cc,cc,cc,cc,cc,cc,cg,cg,co,tr,tr,
  tr,tr,co,cg,cg,cc,cc,cc,cc,cc,cc,cg,cg,co,tr,tr,
  tr,tr,tr,co,cg,cg,cg,cc,cc,cg,cg,cg,co,tr,tr,tr,
  tr,tr,tr,tr,co,co,cg,cg,cg,cg,co,co,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,co,co,co,co,tr,tr,tr,tr,tr,tr,
]);

// Spinning pixel coin frames (exact same coin palette)
export const COIN_NARROW_SPRITE = new Uint8Array([
  tr,tr,tr,tr,tr,tr,co,co,co,co,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,co,cg,cg,cg,cg,co,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,co,cg,cg,cc,cc,cg,cg,co,tr,tr,tr,tr,
  tr,tr,tr,tr,co,cg,cc,cc,cc,cc,cg,co,tr,tr,tr,tr,
  tr,tr,tr,tr,co,cg,cc,cc,cc,cc,cg,co,tr,tr,tr,tr,
  tr,tr,tr,tr,co,cg,cc,cc,cc,cc,cg,co,tr,tr,tr,tr,
  tr,tr,tr,tr,co,cg,cc,cc,cc,cc,cg,co,tr,tr,tr,tr,
  tr,tr,tr,tr,co,cg,cc,cc,cc,cc,cg,co,tr,tr,tr,tr,
  tr,tr,tr,tr,co,cg,cc,cc,cc,cc,cg,co,tr,tr,tr,tr,
  tr,tr,tr,tr,co,cg,cc,cc,cc,cc,cg,co,tr,tr,tr,tr,
  tr,tr,tr,tr,co,cg,cc,cc,cc,cc,cg,co,tr,tr,tr,tr,
  tr,tr,tr,tr,co,cg,cc,cc,cc,cc,cg,co,tr,tr,tr,tr,
  tr,tr,tr,tr,co,cg,cc,cc,cc,cc,cg,co,tr,tr,tr,tr,
  tr,tr,tr,tr,co,cg,cg,cc,cc,cg,cg,co,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,co,cg,cg,cg,cg,co,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,co,co,co,co,tr,tr,tr,tr,tr,tr,
]);

export const COIN_EDGE_SPRITE = new Uint8Array([
  tr,tr,tr,tr,tr,tr,tr,co,co,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,co,cg,cc,co,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,co,cg,cc,co,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,co,cg,cc,co,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,co,cg,cc,co,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,co,cg,cc,co,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,co,cg,cc,co,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,co,cg,cc,co,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,co,cg,cc,co,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,co,cg,cc,co,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,co,cg,cc,co,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,co,cg,cc,co,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,co,cg,cc,co,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,co,cg,cc,co,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,co,cg,cc,co,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,tr,co,co,tr,tr,tr,tr,tr,tr,tr,
]);

export const COIN_ANIM_FRAMES = [
  COIN_SPRITE,
  COIN_NARROW_SPRITE,
  COIN_EDGE_SPRITE,
  COIN_NARROW_SPRITE,
];

export const SHROOM_SPRITE = new Uint8Array([
  tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,sr,sr,sr,sr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,sr,sr,wh,wh,wh,wh,sr,sr,tr,tr,tr,tr,
  tr,tr,tr,sr,sr,wh,wh,wh,wh,wh,wh,sr,sr,tr,tr,tr,
  tr,tr,tr,sr,sr,wh,wh,wh,wh,wh,wh,sr,sr,tr,tr,tr,
  tr,tr,sr,sr,sr,sr,wh,wh,wh,wh,sr,sr,sr,sr,tr,tr,
  tr,tr,sr,wh,wh,sr,sr,sr,sr,sr,sr,wh,wh,sr,tr,tr,
  tr,sr,sr,wh,wh,sr,sr,sr,sr,sr,sr,wh,wh,sr,sr,tr,
  tr,sr,sr,sr,sr,sr,sr,sr,sr,sr,sr,sr,sr,sr,sr,tr,
  tr,tr,sr,sr,sr,sr,sr,sr,sr,sr,sr,sr,sr,sr,tr,tr,
  tr,tr,tr,st,st,st,st,st,st,st,st,st,st,tr,tr,tr,
  tr,tr,tr,st,st,gx,st,st,st,st,gx,st,st,tr,tr,tr,
  tr,tr,tr,tr,st,gx,st,st,st,st,gx,st,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,st,st,st,st,st,st,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,st,st,st,st,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
]);

export const STAIR_SPRITE = new Uint8Array(16 * 16);
for (let r = 0; r < 16; r++) {
  for (let c = 0; c < 16; c++) {
    STAIR_SPRITE[r * 16 + c] =
      r === 0 || r === 15 || c === 0 || c === 15 ? ub : sn;
  }
}

const pipeTopRim = [
  pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,pd,
];
const pipeCapRow = [
  pd,pm,pm,pl,pl,pl,pl,pm,pm,pm,pm,pm,pm,pm,pm,pm,pm,pm,pm,pm,pm,ps,ps,ps,ps,ps,ps,ps,ps,pm,pm,pd,
];
const pipeNeckRow = [
  tr,tr,pd,pm,pm,pl,pl,pl,pl,pm,pm,pm,pm,pm,pm,pm,pm,ps,ps,ps,ps,ps,ps,ps,ps,ps,pm,pm,pm,pd,tr,tr,
];
export const PIPE_SPRITE = new Uint8Array(32 * 32);
for (let r = 0; r < 32; r++) {
  const rowData =
    r === 0 || r === 13 ? pipeTopRim : r < 13 ? pipeCapRow : pipeNeckRow;
  PIPE_SPRITE.set(rowData, r * 32);
}
export const PIPE_NECK_SPRITE = PIPE_SPRITE.subarray(15 * 32, 31 * 32);

// =========================================================================
// NEW ASSEMBLY-STYLE PIXEL-ART CLOUDS & BUSHES (256-COLOR VGA BITMAPS)
// =========================================================================

// 32x14 Pixel-Art Cloud Sprite (White + CloudShade belly)
export const CLOUD_LARGE_W = 32;
export const CLOUD_LARGE_H = 14;
export const CLOUD_LARGE_SPRITE = new Uint8Array([
  tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,wh,wh,wh,wh,wh,wh,wh,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,tr,tr,tr,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,tr,tr,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,tr,tr,tr,tr,tr,
  tr,tr,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,tr,tr,tr,
  tr,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,tr,tr,
  wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,tr,
  wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,
  wh,cs,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,cs,wh,
  tr,cs,cs,cs,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,cs,cs,cs,tr,
  tr,tr,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,tr,tr,
  tr,tr,tr,tr,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,tr,cs,cs,cs,cs,tr,tr,tr,cs,cs,cs,cs,cs,tr,tr,tr,cs,cs,cs,tr,tr,tr,tr,tr,tr,tr,
]);

// 24x11 Small Pixel-Art Cloud Sprite
export const CLOUD_SMALL_W = 24;
export const CLOUD_SMALL_H = 11;
export const CLOUD_SMALL_SPRITE = new Uint8Array([
  tr,tr,tr,tr,tr,tr,tr,tr,wh,wh,wh,wh,wh,wh,tr,tr,tr,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,tr,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,tr,tr,tr,tr,
  tr,tr,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,tr,tr,tr,
  tr,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,tr,tr,
  wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,tr,
  wh,cs,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,cs,wh,
  tr,cs,cs,cs,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,wh,cs,cs,cs,tr,
  tr,tr,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,tr,tr,
  tr,tr,tr,tr,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,cs,tr,tr,tr,tr,
]);

// 24x10 Pixel-Art Meadow Bush Sprite
export const BUSH_W = 24;
export const BUSH_H = 10;
export const BUSH_SPRITE = new Uint8Array([
  tr,tr,tr,tr,tr,tr,tr,tr,gd,gd,gd,gd,gd,gd,gd,gd,tr,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,tr,tr,tr,gd,bl,bl,gr,gr,gr,bl,bl,gr,gd,tr,tr,tr,tr,tr,tr,tr,
  tr,tr,tr,tr,gd,gd,gd,bl,bl,gr,gr,gr,gr,gr,bl,gr,gr,gd,gd,gd,tr,tr,tr,tr,
  tr,tr,tr,gd,bl,bl,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,bl,bl,gr,gd,tr,tr,tr,
  tr,tr,gd,bl,gr,gr,gr,gr,gd,gr,gr,gr,gr,gr,gd,gr,gr,gr,gr,gr,gr,gd,tr,tr,
  tr,gd,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gd,tr,
  gd,gr,gr,gr,gd,gr,gr,gr,gr,gr,gr,gd,gr,gr,gr,gr,gr,gr,gd,gr,gr,gr,gr,gd,
  gd,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gd,
  gd,gd,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gr,gd,gd,
  gd,gd,gd,gd,gd,gd,gd,gd,gd,gd,gd,gd,gd,gd,gd,gd,gd,gd,gd,gd,gd,gd,gd,gd,
]);

// HUD Heart icon (9x8 bitmask) — source/ui/Hud.asm
const HEART_BITS = [0x0c6, 0x1ef, 0x1ff, 0x1ff, 0x0fe, 0x07c, 0x038, 0x010];

export function drawHeart(fb: VGAFramebuffer, x: number, y: number, color: number): void {
  for (let row = 0; row < 8; row++) {
    const bits = HEART_BITS[row];
    for (let col = 0; col < 9; col++) {
      if ((bits & (0x100 >> col)) !== 0) {
        fb.putPixel(x + col, y + row, color);
      }
    }
  }
}

export function drawLifeMario(fb: VGAFramebuffer, x: number, y: number, scale: number): void {
  for (let r = 0; r < 16; r++) {
    for (let c = 0; c < 14; c++) {
      const col = LIFE_MARIO_SPRITE[r * 14 + c];
      if (col !== 0) {
        fb.fillRect(x + c * scale, y + r * scale, scale, scale, col);
      }
    }
  }
}

export function drawMarioSprite(
  fb: VGAFramebuffer,
  x: number,
  y: number,
  dir: number,
  frame: number,
  isSuperMario: boolean,
  invincTimer: number,
): void {
  const sprite =
    frame === 2 ? MARIO_JUMP_FRAME : frame === 1 ? MARIO_WALK_FRAME : MARIO_STAND_FRAME;
  const ix = Math.trunc(x);
  const iy = Math.trunc(y);

  for (let r = 0; r < 16; r++) {
    const destY = iy + (isSuperMario ? r * 2 : r);
    for (let c = 0; c < 16; c++) {
      let col = sprite[r * 16 + c];
      if (col === tr) continue;
      if (invincTimer > 0 && col === rd) {
        col = dr;
      }
      const destX = dir === 0 ? ix + c : ix + (15 - c);
      fb.putPixel(destX, destY, col);
      if (isSuperMario) {
        fb.putPixel(destX, destY + 1, col);
      }
    }
  }
}
