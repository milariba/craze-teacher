import {
  HALLWAY_END_X,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  OFFICE_END_X,
  WORLD_WIDTH,
  Z_MIN,
} from '../game/constants';
import { StageProp } from '../game/types';
import { BackdropKey } from './AssetLoader';
import { SpriteBank } from './SpriteBank';

/**
 * Renders the 3 golden-hour sunset campus zones & 05:30 AM dawn playground.
 * Uses Nano Banana 3 1440x810 HD pixel backdrops directly at 1080p when loaded,
 * with automatic fallback to procedural 16-bit pixel art.
 */
export class BackgroundRenderer {
  private hdBackdrops: Partial<Record<BackdropKey, HTMLImageElement>> = {};

  public applyExternalBackdrops(bgs: Partial<Record<BackdropKey, HTMLImageElement>>): void {
    this.hdBackdrops = { ...bgs };
  }

  public hasHighRes(isEndless: boolean): boolean {
    if (isEndless) return !!this.hdBackdrops.dawn;
    return !!(this.hdBackdrops.office || this.hdBackdrops.hallway || this.hdBackdrops.gate);
  }

  /**
   * Draws a seamlessly scrolling HD backdrop onto the 480x270 logical space (scaled 4x to 1920x1080).
   * Alternates normal + mirrored tiles so scrolling across long zones has zero visible seam!
   */
  private drawTiledBackdrop(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    scrollX: number,
    alpha = 1,
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = true;
    const tileW = LOGICAL_WIDTH;
    const period = tileW * 2;
    let offset = -(scrollX % period);
    if (offset > 0) offset -= period;

    for (let k = 0; k < 3; k++) {
      const dx = offset + k * tileW;
      if (dx + tileW < -4 || dx > LOGICAL_WIDTH + 4) continue;
      const tileIndex = Math.floor((scrollX + dx + period * 100) / tileW);
      if (tileIndex % 2 === 0) {
        ctx.drawImage(img, Math.round(dx), 0, tileW + 1, LOGICAL_HEIGHT);
      } else {
        ctx.save();
        ctx.translate(Math.round(dx) + tileW + 1, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, 0, tileW + 1, LOGICAL_HEIGHT);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  /**
   * Renders Nano Banana 3 HD pixel art story scenes directly onto the 1080p display canvas.
   */
  public renderHighRes(
    ctx: CanvasRenderingContext2D,
    camX: number,
    time: number,
    props: StageProp[],
    sprites: SpriteBank,
    victoryMode: boolean,
  ): void {
    const centerX = camX + LOGICAL_WIDTH * 0.5;
    const blendSpan = 160;
    const officeImg = this.hdBackdrops.office;
    const hallwayImg = this.hdBackdrops.hallway;
    const gateImg = this.hdBackdrops.gate;

    // Determine primary & transitioning zone backdrop with silky crossfade
    if (centerX < OFFICE_END_X + blendSpan) {
      if (officeImg) {
        this.drawTiledBackdrop(ctx, officeImg, camX * 0.62, 1);
      }
      if (hallwayImg && centerX > OFFICE_END_X - blendSpan) {
        const t = Math.max(0, Math.min(1, (centerX - (OFFICE_END_X - blendSpan)) / (blendSpan * 2)));
        this.drawTiledBackdrop(ctx, hallwayImg, (camX - OFFICE_END_X) * 0.65, t);
      }
    } else if (centerX < HALLWAY_END_X + blendSpan) {
      if (hallwayImg) {
        this.drawTiledBackdrop(ctx, hallwayImg, (camX - OFFICE_END_X) * 0.65, 1);
      }
      if (gateImg && centerX > HALLWAY_END_X - blendSpan) {
        const t = Math.max(0, Math.min(1, (centerX - (HALLWAY_END_X - blendSpan)) / (blendSpan * 2)));
        this.drawTiledBackdrop(ctx, gateImg, (camX - HALLWAY_END_X) * 0.55, t);
      }
    } else if (gateImg) {
      this.drawTiledBackdrop(ctx, gateImg, (camX - HALLWAY_END_X) * 0.55, 1);
    }

    // Subtle golden-hour diagonal atmospheric sunbeams & floating chalk motes
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const bx = ((i * 190 - camX * 0.25 + 6000) % (LOGICAL_WIDTH + 140)) - 70;
      const grad = ctx.createLinearGradient(bx, 0, bx + 90, LOGICAL_HEIGHT);
      grad.addColorStop(0, 'rgba(255, 206, 118, 0.11)');
      grad.addColorStop(0.7, 'rgba(255, 166, 77, 0.04)');
      grad.addColorStop(1, 'rgba(255, 166, 77, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 54, 0);
      ctx.lineTo(bx + 128, LOGICAL_HEIGHT);
      ctx.lineTo(bx + 62, LOGICAL_HEIGHT);
      ctx.closePath();
      ctx.fill();
    }
    // Floating golden dust motes
    ctx.fillStyle = 'rgba(255, 236, 179, 0.45)';
    for (let i = 0; i < 14; i++) {
      const mx = ((i * 47 + time * (8 + (i % 4) * 3) - camX * 0.35 + 8000) % LOGICAL_WIDTH);
      const my = 32 + ((i * 29 + Math.sin(time * 1.4 + i) * 10) % (LOGICAL_HEIGHT - 60));
      ctx.fillRect(mx, my, 1.5, 1.5);
    }
    ctx.restore();

    // Subtle soft ground-lane vignette starting cleanly at Z_MIN (zero hard seam!)
    const floorGrad = ctx.createLinearGradient(0, Z_MIN, 0, LOGICAL_HEIGHT);
    floorGrad.addColorStop(0, 'rgba(20, 12, 26, 0)');
    floorGrad.addColorStop(1, 'rgba(18, 10, 24, 0.22)');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, Z_MIN, LOGICAL_WIDTH, LOGICAL_HEIGHT - Z_MIN);

    // Interactive world landmarks (glass door shatter visual, school gate victory glow, guard)
    ctx.save();
    ctx.translate(-Math.round(camX), 0);

    // Glass door shatter indicator at HALLWAY_END_X
    const doorProp = props.find((p) => p.kind === 'glassDoor');
    if (doorProp && doorProp.state === 'broken') {
      const dx = HALLWAY_END_X - 18;
      if (dx > camX - 60 && dx < camX + LOGICAL_WIDTH + 60) {
        ctx.fillStyle = 'rgba(202, 240, 248, 0.85)';
        for (let i = 0; i < 12; i++) {
          ctx.fillRect(dx - 8 + (i * 5) % 36, Z_MIN - 6 + (i % 4) * 5, 3, 2);
        }
      }
    }

    // Security guard saluting near school gate on victory
    const guardX = 3220;
    if (guardX > camX - 60 && guardX < camX + LOGICAL_WIDTH + 60) {
      const guardSpr = victoryMode ? sprites.guardSalute : sprites.guardIdle;
      ctx.drawImage(
        guardSpr.canvas,
        guardX - guardSpr.logicalAnchorX,
        Z_MIN - guardSpr.logicalAnchorY + 6,
        guardSpr.logicalWidth,
        guardSpr.logicalHeight,
      );
    }

    // Golden freedom beam at school gate exit when victory opens the gate!
    if (victoryMode) {
      const gx = 3270;
      const vgrad = ctx.createLinearGradient(gx, 0, gx + 140, 0);
      vgrad.addColorStop(0, 'rgba(255, 224, 102, 0.35)');
      vgrad.addColorStop(1, 'rgba(255, 224, 102, 0)');
      ctx.fillStyle = vgrad;
      ctx.fillRect(gx, 0, 140, LOGICAL_HEIGHT);
    }
    ctx.restore();
  }

  /**
   * Renders Nano Banana 3 HD 05:30 AM Pre-Dawn Playground backdrop directly at 1080p.
   */
  public renderDawnPlaygroundHighRes(ctx: CanvasRenderingContext2D, time: number): void {
    const img = this.hdBackdrops.dawn;
    if (!img) return;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    // Crop top 68px of empty night sky so the red rubber running track aligns cleanly with Z_MIN=194!
    const cropTop = Math.round(img.naturalHeight * 0.085);
    ctx.drawImage(
      img,
      0,
      cropTop,
      img.naturalWidth,
      img.naturalHeight - cropTop,
      0,
      0,
      LOGICAL_WIDTH,
      LOGICAL_HEIGHT,
    );

    // Subtle pulsing floodlight glow beams synced to radio calisthenics beat!
    const pulse = 0.06 + 0.04 * Math.sin(time * 4.5);
    ctx.globalCompositeOperation = 'lighter';
    const g1 = ctx.createRadialGradient(60, 48, 8, 120, 140, 160);
    g1.addColorStop(0, `rgba(255, 236, 170, ${pulse * 1.4})`);
    g1.addColorStop(1, 'rgba(255, 236, 170, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    const g2 = ctx.createRadialGradient(315, 92, 6, 340, 160, 130);
    g2.addColorStop(0, `rgba(255, 230, 160, ${pulse})`);
    g2.addColorStop(1, 'rgba(255, 230, 160, 0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Gentle cool pre-dawn mist drifting over the track
    ctx.globalCompositeOperation = 'source-over';
    const mistGrad = ctx.createLinearGradient(0, Z_MIN - 14, 0, LOGICAL_HEIGHT);
    mistGrad.addColorStop(0, 'rgba(130, 175, 255, 0.08)');
    mistGrad.addColorStop(1, 'rgba(14, 16, 36, 0.24)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, Z_MIN - 14, LOGICAL_WIDTH, LOGICAL_HEIGHT - (Z_MIN - 14));
    ctx.restore();
  }
  public render(
    ctx: CanvasRenderingContext2D,
    camX: number,
    time: number,
    props: StageProp[],
    sprites: SpriteBank,
    victoryMode: boolean,
  ): void {
    const startX = Math.floor(camX);
    const endX = startX + LOGICAL_WIDTH;

    // 1. Far parallax sunset sky (visible through windows & at the gate)
    this.drawSunsetSky(ctx, camX, time);

    ctx.save();
    ctx.translate(-Math.round(camX), 0);

    // 2. Draw visible zone sections
    if (startX < OFFICE_END_X) {
      this.drawOfficeZone(ctx, time, sprites);
    }
    if (endX > OFFICE_END_X - 40 && startX < HALLWAY_END_X + 40) {
      this.drawHallwayZone(ctx, time, props, sprites);
    }
    if (endX > HALLWAY_END_X - 40) {
      this.drawGateZone(ctx, time, props, sprites, victoryMode);
    }

    ctx.restore();
  }

  private drawSunsetSky(ctx: CanvasRenderingContext2D, camX: number, time: number): void {
    // Rich golden-hour horizontal pixel bands
    const bands = [
      { y: 0, h: 24, c: '#3d284d' },
      { y: 24, h: 24, c: '#6e3b56' },
      { y: 48, h: 26, c: '#b8534a' },
      { y: 74, h: 28, c: '#e87f46' },
      { y: 102, h: 30, c: '#f7b259' },
      { y: 132, h: 26, c: '#ffe08a' },
    ];
    for (const b of bands) {
      ctx.fillStyle = b.c;
      ctx.fillRect(0, b.y, LOGICAL_WIDTH, b.h);
    }

    // Setting pixel sun with slow parallax
    const sunX = Math.round(350 - camX * 0.04);
    ctx.fillStyle = '#fff3b8';
    ctx.fillRect(sunX - 18, 72, 36, 36);
    ctx.fillStyle = '#ffe082';
    ctx.fillRect(sunX - 22, 78, 44, 24);

    // Drifting golden sunset clouds
    ctx.fillStyle = '#f29559';
    for (let i = 0; i < 6; i++) {
      const cx = Math.round(((i * 110 - camX * 0.1 + time * 3) % (LOGICAL_WIDTH + 90)) - 45);
      const cy = 28 + (i % 3) * 18;
      ctx.fillRect(cx, cy, 46, 6);
      ctx.fillRect(cx + 8, cy - 3, 28, 4);
    }
  }

  private drawOfficeZone(
    ctx: CanvasRenderingContext2D,
    time: number,
    sprites: SpriteBank,
  ): void {
    // Back wall
    ctx.fillStyle = '#4a3a47';
    ctx.fillRect(0, 0, OFFICE_END_X, Z_MIN);
    // Warm top ceiling molding
    ctx.fillStyle = '#332533';
    ctx.fillRect(0, 0, OFFICE_END_X, 16);
    // Lower wall trim
    ctx.fillStyle = '#6b5359';
    ctx.fillRect(0, Z_MIN - 12, OFFICE_END_X, 12);

    // Tall office windows showing sunset sky + volumetric sunbeams
    for (let wx = 48; wx < OFFICE_END_X - 160; wx += 220) {
      ctx.fillStyle = '#3b2633';
      ctx.fillRect(wx - 4, 22, 118, 86);
      // Warm glowing sunset panes
      ctx.fillStyle = '#e87f46';
      ctx.fillRect(wx, 26, 110, 32);
      ctx.fillStyle = '#f7b259';
      ctx.fillRect(wx, 58, 110, 26);
      ctx.fillStyle = '#ffe599';
      ctx.fillRect(wx, 84, 110, 20);
      // Window muntin bars
      ctx.fillStyle = '#47303e';
      ctx.fillRect(wx + 53, 26, 4, 78);
      ctx.fillRect(wx, 64, 110, 4);

      // Diagonal translucent sunset light shaft onto floor
      ctx.fillStyle = 'rgba(255, 206, 117, 0.11)';
      ctx.beginPath();
      ctx.moveTo(wx, 104);
      ctx.lineTo(wx + 110, 104);
      ctx.lineTo(wx + 185, LOGICAL_HEIGHT);
      ctx.lineTo(wx + 45, LOGICAL_HEIGHT);
      ctx.closePath();
      ctx.fill();
    }

    // Office floor tiles (2.5D perspective stripes)
    ctx.fillStyle = '#63535c';
    ctx.fillRect(0, Z_MIN, OFFICE_END_X, LOGICAL_HEIGHT - Z_MIN);
    ctx.fillStyle = '#574851';
    for (let y = Z_MIN + 14; y < LOGICAL_HEIGHT; y += 18) {
      ctx.fillRect(0, y, OFFICE_END_X, 2);
    }
    ctx.fillStyle = '#52434c';
    for (let x = 0; x < OFFICE_END_X; x += 48) {
      ctx.fillRect(x, Z_MIN, 2, LOGICAL_HEIGHT - Z_MIN);
    }

    // Cubicles, desks, towering homework stacks, monitors & shocked colleagues
    for (let dx = 110; dx < OFFICE_END_X - 180; dx += 240) {
      // Colleague peeking over cubicle
      const bob = Math.sin(time * 4 + dx) > 0 ? 0 : 1;
      const col = sprites.colleagueShocked;
      ctx.drawImage(col.canvas, dx + 26, Z_MIN - 46 + bob, col.logicalWidth, col.logicalHeight);

      // Cubicle partition
      ctx.fillStyle = '#8b7a82';
      ctx.fillRect(dx, Z_MIN - 34, 96, 32);
      ctx.fillStyle = '#a8969e';
      ctx.fillRect(dx, Z_MIN - 34, 96, 3);
      // Desk surface
      ctx.fillStyle = '#c49664';
      ctx.fillRect(dx - 4, Z_MIN - 14, 104, 14);
      ctx.fillStyle = '#996e43';
      ctx.fillRect(dx - 4, Z_MIN - 2, 104, 4);
      // Monitor
      ctx.fillStyle = '#24222b';
      ctx.fillRect(dx + 34, Z_MIN - 32, 26, 17);
      ctx.fillStyle = '#4a6b8a';
      ctx.fillRect(dx + 36, Z_MIN - 30, 22, 13);
      // Stacks of student homework/books
      ctx.fillStyle = '#f2ede4';
      ctx.fillRect(dx + 6, Z_MIN - 30, 18, 16);
      ctx.fillStyle = '#d6453a';
      ctx.fillRect(dx + 6, Z_MIN - 26, 18, 3);
      ctx.fillStyle = '#3a86ff';
      ctx.fillRect(dx + 6, Z_MIN - 20, 18, 3);
      // Thermos mug
      ctx.fillStyle = '#e8dfd1';
      ctx.fillRect(dx + 72, Z_MIN - 22, 5, 8);
    }

    // Zone 1 -> Zone 2 Exit Doorway sign ("走廊 →")
    ctx.fillStyle = '#5c3c2e';
    ctx.fillRect(OFFICE_END_X - 58, Z_MIN - 72, 52, 72);
    ctx.fillStyle = '#2a1d26';
    ctx.fillRect(OFFICE_END_X - 52, Z_MIN - 66, 40, 66);
    ctx.fillStyle = '#2d936c';
    ctx.fillRect(OFFICE_END_X - 52, Z_MIN - 88, 40, 12);
  }

  private drawHallwayZone(
    ctx: CanvasRenderingContext2D,
    time: number,
    props: StageProp[],
    sprites: SpriteBank,
  ): void {
    const x0 = OFFICE_END_X;
    const w = HALLWAY_END_X - OFFICE_END_X;

    // Cream upper corridor wall + warm wood wainscoting (matches video!)
    ctx.fillStyle = '#c9ae97';
    ctx.fillRect(x0, 0, w, Z_MIN - 42);
    ctx.fillStyle = '#8c5a3c';
    ctx.fillRect(x0, Z_MIN - 42, w, 42);
    ctx.fillStyle = '#694028';
    ctx.fillRect(x0, Z_MIN - 42, w, 3);
    ctx.fillStyle = '#472c24';
    ctx.fillRect(x0, 0, w, 14);

    // Long sunset corridor windows + red school building silhouette outside
    for (let wx = x0 + 80; wx < HALLWAY_END_X - 180; wx += 260) {
      ctx.fillStyle = '#54382c';
      ctx.fillRect(wx - 3, 24, 130, 68);
      ctx.fillStyle = '#f28f4b';
      ctx.fillRect(wx, 27, 124, 34);
      ctx.fillStyle = '#ffd17a';
      ctx.fillRect(wx, 61, 124, 28);
      // Distant opposite school wing
      ctx.fillStyle = '#994c48';
      ctx.fillRect(wx + 12, 48, 100, 41);
      ctx.fillStyle = '#ffcf7d';
      for (let bx = wx + 20; bx < wx + 104; bx += 18) {
        ctx.fillRect(bx, 56, 10, 12);
        ctx.fillRect(bx, 74, 10, 10);
      }
      ctx.fillStyle = '#4a3228';
      ctx.fillRect(wx + 60, 27, 4, 62);
    }

    // Classroom doors with peeking colleagues
    for (let cx = x0 + 210; cx < HALLWAY_END_X - 200; cx += 360) {
      ctx.fillStyle = '#6b442a';
      ctx.fillRect(cx, Z_MIN - 72, 44, 72);
      ctx.fillStyle = '#2d1e28';
      ctx.fillRect(cx + 6, Z_MIN - 66, 32, 66);
      const bob = Math.sin(time * 5 + cx) > 0 ? 0 : 1;
      const col = sprites.colleagueShocked;
      ctx.drawImage(col.canvas, cx + 10, Z_MIN - 42 + bob, col.logicalWidth, col.logicalHeight);
      // Door plaque
      ctx.fillStyle = '#2c5aa0';
      ctx.fillRect(cx + 8, Z_MIN - 84, 28, 10);
    }

    // Polished warm hallway floor
    ctx.fillStyle = '#877068';
    ctx.fillRect(x0, Z_MIN, w, LOGICAL_HEIGHT - Z_MIN);
    ctx.fillStyle = '#78615a';
    for (let y = Z_MIN + 16; y < LOGICAL_HEIGHT; y += 20) {
      ctx.fillRect(x0, y, w, 2);
    }
    ctx.fillStyle = 'rgba(255, 198, 105, 0.14)';
    ctx.fillRect(x0, Z_MIN + 6, w, 22);

    // Interactive Corridor Bulletin Board (near Wave 5 Form Director)
    const board = props.find((p) => p.kind === 'bulletinBoard');
    const bx = board ? board.x : 2060;
    if (board && board.state === 'broken') {
      // Smashed bulletin board on floor!
      ctx.fillStyle = '#5c3c26';
      ctx.fillRect(bx - 16, Z_MIN - 8, 56, 10);
      ctx.fillStyle = '#f8f9fa';
      ctx.fillRect(bx - 10, Z_MIN - 4, 12, 6);
      ctx.fillRect(bx + 14, Z_MIN - 6, 14, 5);
    } else {
      ctx.fillStyle = '#5c3c26';
      ctx.fillRect(bx - 24, Z_MIN - 68, 68, 44);
      ctx.fillStyle = '#c99768';
      ctx.fillRect(bx - 20, Z_MIN - 64, 60, 36);
      // Pinned notices
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx - 15, Z_MIN - 58, 14, 18);
      ctx.fillStyle = '#ffe599';
      ctx.fillRect(bx + 3, Z_MIN - 60, 16, 14);
      ctx.fillStyle = '#ffd6e0';
      ctx.fillRect(bx + 22, Z_MIN - 54, 14, 18);
    }

    // Glass Double Exit Doors at end of hallway (Wave 6 Dean crashes through!)
    const door = props.find((p) => p.kind === 'glassDoor');
    const gx = HALLWAY_END_X - 24;
    ctx.fillStyle = '#47363e';
    ctx.fillRect(gx - 6, 14, 34, Z_MIN - 14);
    if (door && door.state === 'broken') {
      // Shattered glass doorway opening straight into golden sunset!
      ctx.fillStyle = '#f7b259';
      ctx.fillRect(gx, 22, 24, Z_MIN - 22);
      ctx.fillStyle = '#c8f0ff';
      ctx.fillRect(gx, 22, 6, 12);
      ctx.fillRect(gx + 18, 36, 6, 16);
      ctx.fillRect(gx + 2, Z_MIN - 6, 8, 4);
      ctx.fillRect(gx + 14, Z_MIN - 4, 6, 4);
    } else {
      ctx.fillStyle = 'rgba(255, 214, 130, 0.72)';
      ctx.fillRect(gx, 22, 24, Z_MIN - 22);
      ctx.fillStyle = '#fff5d6';
      ctx.fillRect(gx + 4, 30, 4, 60);
      ctx.fillStyle = '#332830';
      ctx.fillRect(gx + 11, 22, 2, Z_MIN - 22);
    }
    // Green EXIT sign
    ctx.fillStyle = '#2b9348';
    ctx.fillRect(gx - 8, 13, 36, 10);
  }

  private drawGateZone(
    ctx: CanvasRenderingContext2D,
    time: number,
    props: StageProp[],
    sprites: SpriteBank,
    victoryMode: boolean,
  ): void {
    const x0 = HALLWAY_END_X;
    const w = WORLD_WIDTH - x0;

    // Distant twilight courtyard wall & trees
    ctx.fillStyle = '#5c414d';
    ctx.fillRect(x0, 126, w, 32);
    ctx.fillStyle = '#3d2a38';
    ctx.fillRect(x0, 124, w, 4);

    // Distant sunset silhouette trees
    ctx.fillStyle = '#473040';
    for (let tx = x0 + 30; tx < WORLD_WIDTH; tx += 90) {
      ctx.fillRect(tx, 96, 36, 30);
      ctx.fillRect(tx + 8, 86, 20, 12);
    }

    // Courtyard asphalt pavement with sunset reflection
    ctx.fillStyle = '#5c4f5c';
    ctx.fillRect(x0, Z_MIN, w, LOGICAL_HEIGHT - Z_MIN);
    ctx.fillStyle = '#6e5863';
    ctx.fillRect(x0, Z_MIN, w, 24);
    // Painted crosswalk / court lines
    ctx.fillStyle = '#d9bfa0';
    for (let lx = x0 + 60; lx < WORLD_WIDTH - 240; lx += 70) {
      ctx.fillRect(lx, Z_MIN + 46, 34, 4);
    }

    // Security Guard Booth (near school gate at x = 3220)
    const gateX = 3270;
    ctx.fillStyle = '#473a4f';
    ctx.fillRect(gateX - 78, Z_MIN - 68, 56, 68);
    ctx.fillStyle = '#6b536e';
    ctx.fillRect(gateX - 82, Z_MIN - 74, 64, 8);
    ctx.fillStyle = '#f2be6b'; // warm lit guard window
    ctx.fillRect(gateX - 70, Z_MIN - 56, 40, 24);
    ctx.fillStyle = '#2d2233';
    ctx.fillRect(gateX - 52, Z_MIN - 56, 2, 24);

    // Security guard standing outside booth (salutes on victory!)
    const guardSpr = victoryMode ? sprites.guardSalute : sprites.guardIdle;
    ctx.drawImage(
      guardSpr.canvas,
      gateX - 52,
      Z_MIN - 44,
      guardSpr.logicalWidth,
      guardSpr.logicalHeight,
    );

    // Cheering colleagues outside the school gate on victory!
    if (victoryMode) {
      const clap = Math.floor(time * 6) % 2 === 0 ? sprites.colleagueClap0 : sprites.colleagueClap1;
      ctx.drawImage(clap.canvas, gateX + 54, Z_MIN - 28, clap.logicalWidth, clap.logicalHeight);
      ctx.drawImage(clap.flipped, gateX + 92, Z_MIN - 22, clap.logicalWidth, clap.logicalHeight);
      ctx.drawImage(clap.canvas, gateX + 124, Z_MIN - 26, clap.logicalWidth, clap.logicalHeight);
    }

    // School Gate Pillar & Retractable Metallic Accordion Gate
    const gateProp = props.find((p) => p.kind === 'schoolGate');
    const openProgress = gateProp?.openProgress ?? 0;

    // Top gate arch banner ("阳光实验中学")
    ctx.fillStyle = '#59333c';
    ctx.fillRect(gateX - 10, 42, 24, Z_MIN - 42);
    ctx.fillStyle = '#733f48';
    ctx.fillRect(gateX - 86, 32, 118, 22);

    // Retractable accordion gate bars (retract upward/aside as openProgress -> 1)
    const gateHeight = Math.round((LOGICAL_HEIGHT - Z_MIN) * (1 - openProgress));
    if (gateHeight > 4) {
      ctx.fillStyle = '#adb5bd';
      ctx.fillRect(gateX, Z_MIN, 8, gateHeight);
      ctx.fillStyle = '#dee2e6';
      for (let gy = Z_MIN + 4; gy < Z_MIN + gateHeight - 4; gy += 10) {
        ctx.fillRect(gateX - 3, gy, 14, 3);
      }
      ctx.fillStyle = '#e63946';
      ctx.fillRect(gateX, Z_MIN - 4, 8, 5); // gate warning light
    }
  }

  /**
   * Renders crisp HD world signage text on the scaled display canvas.
   */
  public renderSigns(ctx: CanvasRenderingContext2D, camX: number): void {
    if (this.hasHighRes(false)) return;
    const startX = Math.floor(camX);
    const endX = startX + LOGICAL_WIDTH;

    ctx.save();
    ctx.translate(-Math.round(camX), 0);
    ctx.textAlign = 'center';

    if (startX < OFFICE_END_X) {
      ctx.fillStyle = '#e8fff4';
      ctx.font = 'bold 7.5px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText('走廊 →', OFFICE_END_X - 32, Z_MIN - 79);
    }

    if (endX > OFFICE_END_X - 40 && startX < HALLWAY_END_X + 40) {
      const x0 = OFFICE_END_X;
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 7px "PingFang SC", "Microsoft YaHei", sans-serif';
      for (let cx = x0 + 210; cx < HALLWAY_END_X - 200; cx += 360) {
        ctx.fillText('教室', cx + 22, Z_MIN - 76.5);
      }
      const gx = HALLWAY_END_X - 24;
      ctx.fillText('安全出口', gx + 10, 20.5);
    }

    if (endX > HALLWAY_END_X - 40) {
      const gateX = 3270;
      ctx.fillStyle = '#ffe599';
      ctx.font = 'bold 10px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText('阳光实验中学', gateX - 27, 46.5);
    }

    ctx.restore();
  }

  /**
   * 05:30 AM Pre-Dawn Playground & Red Running Track for Endless Morning Exercise Mode!
   */
  public renderDawnPlayground(
    ctx: CanvasRenderingContext2D,
    time: number,
    sprites: SpriteBank,
  ): void {
    // 1. Pre-dawn 05:30 sky bands (deep indigo -> twilight lavender -> misty rose horizon)
    const bands = [
      { y: 0, h: 26, c: '#121530' },
      { y: 26, h: 26, c: '#1f254d' },
      { y: 52, h: 28, c: '#393769' },
      { y: 80, h: 28, c: '#6e4e7d' },
      { y: 108, h: 26, c: '#b87082' },
      { y: 134, h: 24, c: '#f2ab88' },
    ];
    for (const b of bands) {
      ctx.fillStyle = b.c;
      ctx.fillRect(0, b.y, LOGICAL_WIDTH, b.h);
    }

    // Fading dawn crescent moon & twinkling pixel stars
    ctx.fillStyle = '#fff5cc';
    ctx.fillRect(68, 22, 12, 12);
    ctx.fillStyle = '#121530';
    ctx.fillRect(73, 20, 10, 10);

    const starCoords = [
      [34, 18], [116, 30], [164, 14], [218, 26], [288, 16], [352, 28], [422, 18], [456, 36],
    ];
    for (let i = 0; i < starCoords.length; i++) {
      const twinkle = Math.floor(time * 3 + i) % 3 !== 0;
      ctx.fillStyle = twinkle ? '#fff5cc' : '#8590c8';
      ctx.fillRect(starCoords[i][0], starCoords[i][1], 2, 2);
    }

    // Distant dark school building silhouette + dim glowing classrooms
    ctx.fillStyle = '#1f1d36';
    ctx.fillRect(0, 108, LOGICAL_WIDTH, 50);
    ctx.fillRect(16, 86, 130, 30);
    ctx.fillRect(334, 82, 130, 34);
    ctx.fillStyle = '#ffd166';
    for (let wx = 26; wx < 134; wx += 22) {
      ctx.fillRect(wx, 94, 10, 8);
    }
    for (let wx = 344; wx < 452; wx += 22) {
      ctx.fillRect(wx, 90, 10, 8);
    }

    // Central Flag-Raising Podium (升旗台) & Fluttering Red Flag
    const px = LOGICAL_WIDTH / 2;
    ctx.fillStyle = '#4e5470';
    ctx.fillRect(px - 48, Z_MIN - 26, 96, 26);
    ctx.fillStyle = '#6c7394';
    ctx.fillRect(px - 54, Z_MIN - 30, 108, 6);
    // Flagpole
    ctx.fillStyle = '#d8dee9';
    ctx.fillRect(px - 1, 36, 3, Z_MIN - 66);
    // Fluttering pixel flag
    const wave = Math.floor(time * 6) % 2;
    ctx.fillStyle = '#e63946';
    ctx.fillRect(px + 2, 40, 22, 14);
    ctx.fillRect(px + 14, 40 + wave, 10, 14);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(px + 5, 43, 3, 3);

    // Playground Broadcast Speakers (早操大喇叭!) pulsing with beats
    const speakerXs = [154, 326];
    const pulse = Math.floor(time * 5) % 2 === 0;
    for (const sx of speakerXs) {
      ctx.fillStyle = '#363b52';
      ctx.fillRect(sx - 2, 72, 4, Z_MIN - 72);
      ctx.fillStyle = '#ced4da';
      ctx.fillRect(sx - 8, 68, 16, 10);
      ctx.fillStyle = pulse ? '#ffe066' : '#495057';
      ctx.fillRect(sx - 6, 70, 4, 6);
      ctx.fillRect(sx + 2, 70, 4, 6);
    }

    // Sleepy/cheering colleagues standing near the podium
    const clap = Math.floor(time * 4) % 2 === 0 ? sprites.colleagueClap0 : sprites.colleagueClap1;
    ctx.drawImage(clap.canvas, px - 42, Z_MIN - 58, clap.logicalWidth, clap.logicalHeight);
    ctx.drawImage(clap.flipped, px + 18, Z_MIN - 58, clap.logicalWidth, clap.logicalHeight);

    // Red Athletics Running Track Floor (塑胶跑道!)
    ctx.fillStyle = '#8f3a43';
    ctx.fillRect(0, Z_MIN, LOGICAL_WIDTH, LOGICAL_HEIGHT - Z_MIN);
    ctx.fillStyle = '#7d3039';
    ctx.fillRect(0, Z_MIN + 28, LOGICAL_WIDTH, 28);
    ctx.fillRect(0, Z_MIN + 84, LOGICAL_WIDTH, 28);

    // Crisp white painted track lane lines
    ctx.fillStyle = 'rgba(255, 245, 232, 0.55)';
    for (let y = Z_MIN + 27; y < LOGICAL_HEIGHT; y += 28) {
      ctx.fillRect(0, y, LOGICAL_WIDTH, 2);
    }
    // Starting blocks / lane dashes
    ctx.fillStyle = 'rgba(255, 245, 232, 0.35)';
    for (let x = 40; x < LOGICAL_WIDTH; x += 80) {
      ctx.fillRect(x, Z_MIN + 12, 16, 2);
      ctx.fillRect(x, Z_MIN + 40, 16, 2);
      ctx.fillRect(x, Z_MIN + 68, 16, 2);
    }

    // Cool dawn morning mist gradient along top of track
    ctx.fillStyle = 'rgba(186, 212, 255, 0.08)';
    ctx.fillRect(0, Z_MIN - 8, LOGICAL_WIDTH, 20);
  }

  public renderDawnSigns(ctx: CanvasRenderingContext2D, time: number): void {
    if (this.hdBackdrops.dawn) {
      // Subtle animated broadcast beat notes near the floodlights
      const beats = ['♪ 一二三四！', '♪ 二二三四！', '♪ 换个方向！', '♪ 再来一次！'];
      const beatTxt = beats[Math.floor(time * 1.4) % beats.length];
      ctx.save();
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(168, 240, 255, 0.85)';
      ctx.font = 'bold 7.5px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(beatTxt, 86, 56);
      ctx.fillText(beatTxt, 336, 98);
      ctx.restore();
      return;
    }
    const px = LOGICAL_WIDTH / 2;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe599';
    ctx.font = 'bold 8px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('05:30 晨练操场', px, Z_MIN - 11);

    // Animated broadcast speaker beat lyrics!
    const beats = ['♪ 一二三四！', '♪ 二二三四！', '♪ 换个方向！', '♪ 再来一次！'];
    const beatTxt = beats[Math.floor(time * 1.4) % beats.length];
    ctx.fillStyle = '#a8f0ff';
    ctx.font = 'bold 7.5px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(beatTxt, 154, 62);
    ctx.fillText(beatTxt, 326, 62);
    ctx.restore();
  }
}
