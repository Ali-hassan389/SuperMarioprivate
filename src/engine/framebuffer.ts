import { ScreenHeight, ScreenWidth } from './constants';
import { PALETTE_RGBA32 } from './palette';

/**
 * Authentic 320x200 8-bit indexed VGA Mode 13h framebuffer (bufferSeg / bgSeg).
 */
export class VGAFramebuffer {
  public readonly buffer = new Uint8Array(ScreenWidth * ScreenHeight);
  public readonly bgBuffer = new Uint8Array(ScreenWidth * ScreenHeight);

  public clear(color: number): void {
    this.buffer.fill(color & 0xff);
  }

  public saveBackground(): void {
    this.bgBuffer.set(this.buffer);
  }

  public restoreBackground(): void {
    this.buffer.set(this.bgBuffer);
  }

  public putPixel(x: number, y: number, color: number): void {
    const ix = Math.trunc(x);
    const iy = Math.trunc(y);
    if (ix < 0 || ix >= ScreenWidth || iy < 0 || iy >= ScreenHeight) return;
    this.buffer[iy * ScreenWidth + ix] = color & 0xff;
  }

  public fillRect(x: number, y: number, w: number, h: number, color: number): void {
    const col = color & 0xff;
    const x0 = Math.max(0, Math.trunc(x));
    const y0 = Math.max(0, Math.trunc(y));
    const x1 = Math.min(ScreenWidth, Math.trunc(x + w));
    const y1 = Math.min(ScreenHeight, Math.trunc(y + h));
    if (x1 <= x0 || y1 <= y0) return;

    for (let py = y0; py < y1; py++) {
      const rowOffset = py * ScreenWidth;
      this.buffer.fill(col, rowOffset + x0, rowOffset + x1);
    }
  }

  public drawFrame(x: number, y: number, w: number, h: number, color: number): void {
    this.fillRect(x, y, w, 2, color);
    this.fillRect(x, y + h - 2, w, 2, color);
    this.fillRect(x, y, 2, h, color);
    this.fillRect(x + w - 2, y, 2, h, color);
  }

  public drawBitmapSprite(
    sprite: Uint8Array,
    x: number,
    y: number,
    width: number,
    height: number,
    transparentColor: number,
    flipX = false,
  ): void {
    const ix = Math.trunc(x);
    const iy = Math.trunc(y);
    for (let row = 0; row < height; row++) {
      const py = iy + row;
      if (py < 0) continue;
      if (py >= ScreenHeight) break;
      const dstRow = py * ScreenWidth;
      const srcRow = row * width;
      for (let col = 0; col < width; col++) {
        const px = ix + col;
        if (px < 0 || px >= ScreenWidth) continue;
        const srcCol = flipX ? width - 1 - col : col;
        const color = sprite[srcRow + srcCol];
        if (transparentColor !== 256 && color === transparentColor) continue;
        this.buffer[dstRow + px] = color;
      }
    }
  }

  public present(ctx: CanvasRenderingContext2D, imageData: ImageData): void {
    const dst = new Uint32Array(imageData.data.buffer);
    const src = this.buffer;
    for (let i = 0; i < src.length; i++) {
      dst[i] = PALETTE_RGBA32[src[i]];
    }
    ctx.putImageData(imageData, 0, 0);
  }
}
