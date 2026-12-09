import { FxKey } from '../graphics/AssetLoader';

export interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  w?: number;
  h?: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
  flutter?: boolean;
}

export interface SpriteFx {
  kind: FxKey;
  x: number;
  y: number;
  z: number;
  size: number;
  elapsed: number;
  duration: number;
  frames: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  subtext?: string;
  color: string;
  stroke: string;
  life: number;
  maxLife: number;
  scale: number;
  vy: number;
}

export class ParticleSystem {
  public particles: Particle[] = [];
  public texts: FloatingText[] = [];
  public spriteFx: SpriteFx[] = [];

  public reset(): void {
    this.particles = [];
    this.texts = [];
    this.spriteFx = [];
  }

  public spawnSpriteFx(
    kind: FxKey,
    x: number,
    y: number,
    z: number,
    size = 38,
    duration = 0.24,
  ): void {
    this.spriteFx.push({
      kind,
      x,
      y,
      z,
      size,
      elapsed: 0,
      duration,
      frames: 4,
    });
  }

  public spawnHitSpark(x: number, y: number, z: number, heavy: boolean): void {
    this.spawnSpriteFx(
      heavy ? 'heavy_impact' : 'hit_spark',
      x,
      y,
      z,
      heavy ? 52 : 34,
      heavy ? 0.28 : 0.2,
    );
    const count = heavy ? 10 : 5;
    const colors = heavy
      ? ['#fff8d6', '#ffd166', '#ff7b00', '#ff3b3b']
      : ['#ffffff', '#ffe599', '#ffad5a'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = (heavy ? 120 : 75) + Math.random() * 80;
      this.particles.push({
        x,
        y,
        z,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd + 30,
        vz: (Math.random() - 0.5) * 20,
        size: heavy ? 3 : 2,
        color: colors[i % colors.length],
        life: 0.22 + Math.random() * 0.14,
        maxLife: 0.36,
        gravity: 260,
      });
    }
  }

  public spawnSnackExplosion(x: number, y: number, z: number): void {
    this.spawnSpriteFx('ko_explosion', x, y + 6, z, 62, 0.36);
    const colors = ['#e63946', '#ffd166', '#06d6a0', '#4cc9f0', '#f77f00', '#b5179e'];
    for (let i = 0; i < 28; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 16,
        y: y + Math.random() * 14,
        z: z + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 210,
        vy: 90 + Math.random() * 140,
        vz: (Math.random() - 0.5) * 45,
        size: 4,
        w: 4 + (i % 3),
        h: 3 + (i % 2),
        color: colors[i % colors.length],
        life: 1.1 + Math.random() * 0.5,
        maxLife: 1.6,
        gravity: 420,
      });
    }
  }

  public spawnPaperStorm(x: number, y: number, z: number, count = 24): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 24,
        y: y + Math.random() * 20,
        z: z + (Math.random() - 0.5) * 16,
        vx: (Math.random() - 0.5) * 180,
        vy: 60 + Math.random() * 130,
        vz: (Math.random() - 0.5) * 35,
        size: 5,
        w: 6,
        h: 4,
        color: i % 5 === 0 ? '#ffe599' : '#f8f9fa',
        life: 1.4 + Math.random() * 0.7,
        maxLife: 2.1,
        gravity: 95,
        flutter: true,
      });
    }
  }

  public spawnTapeBurst(x: number, y: number, z: number): void {
    for (let i = 0; i < 14; i++) {
      this.particles.push({
        x,
        y: y + 10,
        z,
        vx: (Math.random() - 0.5) * 160,
        vy: 50 + Math.random() * 90,
        vz: (Math.random() - 0.5) * 30,
        size: 4,
        w: 7,
        h: 3,
        color: i % 2 === 0 ? '#ffd43b' : '#f59f00',
        life: 0.7 + Math.random() * 0.4,
        maxLife: 1.1,
        gravity: 240,
      });
    }
  }

  public spawnGlassShatter(x: number, y: number, z: number): void {
    const colors = ['#e0fbff', '#a8e6ff', '#ffffff', '#7bdff2'];
    for (let i = 0; i < 32; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + Math.random() * 44,
        z: z + (Math.random() - 0.5) * 18,
        vx: 70 + Math.random() * 220,
        vy: 40 + Math.random() * 150,
        vz: (Math.random() - 0.5) * 55,
        size: 3,
        w: 3 + (i % 3),
        h: 2 + (i % 3),
        color: colors[i % colors.length],
        life: 0.8 + Math.random() * 0.5,
        maxLife: 1.3,
        gravity: 480,
      });
    }
  }

  public spawnVictorySparkles(camX: number): void {
    if (this.particles.length > 140) return;
    for (let i = 0; i < 2; i++) {
      this.particles.push({
        x: camX + Math.random() * 480,
        y: 120 + Math.random() * 80,
        z: 190 + Math.random() * 50,
        vx: (Math.random() - 0.5) * 24,
        vy: -18 - Math.random() * 20,
        vz: 0,
        size: 2,
        color: Math.random() > 0.4 ? '#ffe066' : '#fff3bf',
        life: 1.2 + Math.random() * 0.8,
        maxLife: 2.0,
        gravity: -12,
      });
    }
  }

  public spawnText(
    x: number,
    y: number,
    text: string,
    color = '#ffe066',
    scale = 1,
    life = 1.2,
  ): void {
    this.texts.push({
      x,
      y,
      text,
      color,
      stroke: '#1a0f1f',
      life,
      maxLife: life,
      scale,
      vy: -28,
    });
  }

  public update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.flutter) {
        p.vx += Math.sin(p.life * 14) * 140 * dt;
      }
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < 0) {
        p.y = 0;
        p.vy = -p.vy * 0.35;
        p.vx *= 0.6;
        p.vz *= 0.6;
      }
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.texts.splice(i, 1);
        continue;
      }
      t.y += t.vy * dt;
      t.vy *= 0.94;
    }

    for (let i = this.spriteFx.length - 1; i >= 0; i--) {
      const fx = this.spriteFx[i];
      fx.elapsed += dt;
      if (fx.elapsed >= fx.duration) {
        this.spriteFx.splice(i, 1);
      }
    }
  }

  public renderParticles(
    ctx: CanvasRenderingContext2D,
    camX: number,
    fxBank?: Partial<Record<FxKey, HTMLImageElement>>,
  ): void {
    ctx.save();
    ctx.translate(-Math.round(camX), 0);

    for (const p of this.particles) {
      const alpha = Math.min(1, p.life / Math.min(0.25, p.maxLife));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      const drawX = Math.round(p.x);
      const drawY = Math.round(p.z - p.y);
      ctx.fillRect(drawX, drawY, p.w ?? p.size, p.h ?? p.size);
    }

    // Crisp multi-frame Nano Banana 3 impact FX strips at contact points!
    if (fxBank) {
      ctx.globalAlpha = 1;
      for (const fx of this.spriteFx) {
        const img = fxBank[fx.kind];
        if (!img || img.naturalWidth < 64) continue;
        const progress = Math.min(0.999, fx.elapsed / fx.duration);
        const frameIdx = Math.floor(progress * fx.frames);
        const fw = Math.floor(img.naturalWidth / fx.frames);
        const fh = img.naturalHeight;
        const dx = Math.round(fx.x - fx.size / 2);
        const dy = Math.round(fx.z - fx.y - fx.size / 2);
        ctx.drawImage(img, frameIdx * fw, 0, fw, fh, dx, dy, fx.size, fx.size);
      }
    }

    ctx.restore();
  }

  public renderTexts(ctx: CanvasRenderingContext2D, camX: number): void {
    ctx.save();
    ctx.translate(-Math.round(camX), 0);

    ctx.textAlign = 'center';
    for (const t of this.texts) {
      const alpha = Math.min(1, t.life / 0.35);
      ctx.globalAlpha = alpha;
      const fontSize = Math.round(10.5 * t.scale);
      ctx.font = `900 ${fontSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.lineWidth = 2.6;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = t.stroke;
      ctx.strokeText(t.text, Math.round(t.x), Math.round(t.y));
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, Math.round(t.x), Math.round(t.y));
    }

    ctx.restore();
  }
}
