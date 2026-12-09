/**
 * Offscreen pixel canvas utilities for crisp 32-bit Hi-Bit arcade sprite baking.
 * Provides integer-locked organic primitives (ellipses, articulated limb capsules,
 * tapered polygons, combat smear arcs), warm-dark 1px pixel outlines,
 * horizontal flip caching, and white hit-flash variants.
 */

export interface BakedSprite {
  canvas: HTMLCanvasElement;
  flipped: HTMLCanvasElement;
  flash: HTMLCanvasElement;
  flashFlipped: HTMLCanvasElement;
  width: number;
  height: number;
  anchorX: number;
  anchorY: number;
  logicalWidth: number;
  logicalHeight: number;
  logicalAnchorX: number;
  logicalAnchorY: number;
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
 * Draws a crisp integer-aligned filled pixel ellipse (no anti-aliasing blur!).
 */
export function pxEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
): void {
  if (rx <= 0 || ry <= 0) return;
  ctx.fillStyle = color;
  const ryi = Math.ceil(ry);
  const icx = Math.round(cx);
  const icy = Math.round(cy);

  for (let dy = -ryi; dy <= ryi; dy++) {
    const ny = dy / ry;
    if (ny * ny > 1) continue;
    const span = Math.floor(rx * Math.sqrt(Math.max(0, 1 - ny * ny)));
    ctx.fillRect(icx - span, icy + dy, span * 2 + 1, 1);
  }
}

export function pxCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
): void {
  pxEllipse(ctx, cx, cy, r, r, color);
}

/**
 * Draws an articulated rounded limb segment (capsule) from (x1,y1) to (x2,y2)
 * with pixel-crisp rounded joints at both ends — ideal for bent elbows & knees!
 */
export function pxCapsule(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  radius: number,
  color: string,
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 1.4));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pxCircle(ctx, x1 + dx * t, y1 + dy * t, radius, color);
  }
}

/**
 * Draws a crisp pixel-art tapered limb or garment polygon via scanline rasterization.
 */
export function pxPoly(
  ctx: CanvasRenderingContext2D,
  points: Array<[number, number]>,
  color: string,
): void {
  if (points.length < 3) return;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [, y] of points) {
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const y0 = Math.floor(minY);
  const y1 = Math.ceil(maxY);
  ctx.fillStyle = color;

  for (let y = y0; y <= y1; y++) {
    const sy = y + 0.5;
    const xs: number[] = [];
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [xi, yi] = points[i];
      const [xj, yj] = points[j];
      if ((yi <= sy && yj > sy) || (yj <= sy && yi > sy)) {
        xs.push(xi + ((sy - yi) * (xj - xi)) / (yj - yi));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const lx = Math.round(xs[k]);
      const rx = Math.round(xs[k + 1]);
      if (rx >= lx) ctx.fillRect(lx, y, rx - lx + 1, 1);
    }
  }
}

/**
 * Draws a punchy arcade combat smear arc (kick wind, uppercut trail, bat whoosh!).
 */
export function pxArcSmear(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  startDeg: number,
  endDeg: number,
  color: string,
): void {
  ctx.fillStyle = color;
  const steps = Math.max(12, Math.ceil(Math.abs(endDeg - startDeg) * 0.7));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const deg = startDeg + (endDeg - startDeg) * t;
    const rad = (deg * Math.PI) / 180;
    // Taper arc thickness toward the start tail for manga swoosh feel!
    const thickness = (rOuter - rInner) * Math.sin(t * Math.PI * 0.85 + 0.15);
    const rMid = rOuter - thickness * 0.5;
    const radialSteps = Math.max(1, Math.ceil(thickness));
    for (let j = 0; j <= radialSteps; j++) {
      const r = rMid - thickness * 0.5 + (thickness * j) / radialSteps;
      ctx.fillRect(Math.round(cx + Math.cos(rad) * r), Math.round(cy + Math.sin(rad) * r), 1, 1);
    }
  }
}

/**
 * Adds a crisp 1px pixel-art dark outline around all opaque pixels.
 */
export function applyPixelOutline(
  source: HTMLCanvasElement,
  outlineColor = '#1b1022',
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

/**
 * Bakes a sprite at native pixel dimensions (w x h) with optional Hi-Bit density divisor
 * (e.g., density=2 maps a 96x112 Hi-Bit sprite cleanly onto 48x56 logical game units!).
 */
export function bakeSprite(
  w: number,
  h: number,
  anchorX: number,
  anchorY: number,
  drawFn: (ctx: CanvasRenderingContext2D) => void,
  withOutline = true,
  density = 1,
  drawVfxAfterOutline?: (ctx: CanvasRenderingContext2D) => void,
): BakedSprite {
  const { canvas, ctx } = createPixelCanvas(w, h);
  drawFn(ctx);
  const finalCanvas = withOutline ? applyPixelOutline(canvas) : canvas;
  if (drawVfxAfterOutline) {
    const fctx = finalCanvas.getContext('2d')!;
    fctx.imageSmoothingEnabled = false;
    drawVfxAfterOutline(fctx);
  }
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
    logicalWidth: w / density,
    logicalHeight: h / density,
    logicalAnchorX: anchorX / density,
    logicalAnchorY: anchorY / density,
  };
}

/**
 * Slices a single frame from a loaded transparent PNG sprite strip into a BakedSprite
 * with cached horizontal flip & white hit-flash variants.
 */
export function bakeSpriteFromRegion(
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  logicalWidth: number,
  logicalHeight: number,
  logicalAnchorX: number,
  logicalAnchorY: number,
): BakedSprite {
  const { canvas, ctx } = createPixelCanvas(sw, sh);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  const flipped = flipCanvasHorizontal(canvas);
  const flash = createWhiteFlash(canvas);
  const flashFlipped = flipCanvasHorizontal(flash);
  return {
    canvas,
    flipped,
    flash,
    flashFlipped,
    width: sw,
    height: sh,
    anchorX: Math.round((logicalAnchorX / logicalWidth) * sw),
    anchorY: Math.round((logicalAnchorY / logicalHeight) * sh),
    logicalWidth,
    logicalHeight,
    logicalAnchorX,
    logicalAnchorY,
  };
}
