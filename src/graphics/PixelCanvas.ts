/**
 * Offscreen pixel canvas utilities for crisp 16-bit arcade sprite baking.
 * Supports pixel-grid drawing, automatic 1px dark outline generation,
 * horizontal flip caching, and white hit-flash variants.
 */

export interface BakedSprite {
  canvas: HTMLCanvasElement;
  flipped: HTMLCanvasElement;
  flash: HTMLCanvasElement;
  flashFlipped: HTMLCanvasElement;
  width: number;
  height: number;
  anchorX: number; // foot center X
  anchorY: number; // foot bottom Y
}

export function createPixelCanvas(w: number, h: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

export function pxRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function pxDot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
}

/**
 * Adds a crisp 1px pixel-art dark outline around all opaque pixels.
 */
export function applyPixelOutline(
  source: HTMLCanvasElement,
  outlineColor = '#1c121e',
): HTMLCanvasElement {
  const w = source.width;
  const h = source.height;
  const { canvas, ctx } = createPixelCanvas(w, h);
  const srcCtx = source.getContext('2d')!;
  const srcData = srcCtx.getImageData(0, 0, w, h).data;

  const isOpaque = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    return srcData[(y * w + x) * 4 + 3] > 20;
  };

  ctx.fillStyle = outlineColor;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!isOpaque(x, y)) {
        if (
          isOpaque(x - 1, y) ||
          isOpaque(x + 1, y) ||
          isOpaque(x, y - 1) ||
          isOpaque(x, y + 1)
        ) {
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }
  ctx.drawImage(source, 0, 0);
  return canvas;
}

export function flipCanvasHorizontal(source: HTMLCanvasElement): HTMLCanvasElement {
  const { canvas, ctx } = createPixelCanvas(source.width, source.height);
  ctx.translate(source.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(source, 0, 0);
  return canvas;
}

export function createWhiteFlash(source: HTMLCanvasElement): HTMLCanvasElement {
  const { canvas, ctx } = createPixelCanvas(source.width, source.height);
  ctx.drawImage(source, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = '#fff5e4';
  ctx.fillRect(0, 0, source.width, source.height);
  return canvas;
}

export function bakeSprite(
  w: number,
  h: number,
  anchorX: number,
  anchorY: number,
  drawFn: (ctx: CanvasRenderingContext2D) => void,
  withOutline = true,
): BakedSprite {
  const { canvas, ctx } = createPixelCanvas(w, h);
  drawFn(ctx);
  const finalCanvas = withOutline ? applyPixelOutline(canvas) : canvas;
  const flipped = flipCanvasHorizontal(finalCanvas);
  const flash = createWhiteFlash(finalCanvas);
  const flashFlipped = flipCanvasHorizontal(flash);
  return {
    canvas: finalCanvas,
    flipped,
    flash,
    flashFlipped,
    width: w,
    height: h,
    anchorX,
    anchorY,
  };
}
