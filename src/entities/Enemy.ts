import { ENEMY_PROFILES, GRAVITY, isNamedBoss, Z_MAX, Z_MIN } from '../game/constants';
import { BossProfile, EnemyKind, EnemyState, Projectile } from '../game/types';
import { EnemyPose, SpriteBank } from '../graphics/SpriteBank';

let nextEnemyId = 1;

export class Enemy {
  public readonly id: number;
  public readonly kind: EnemyKind;
  public readonly profile: BossProfile;
  public readonly isBoss: boolean;

  public x: number;
  public y = 0;
  public z: number;
  public vx = 0;
  public vy = 0;
  public vz = 0;
  public facing: 1 | -1 = -1;

  public hp: number;
  public maxHp: number;
  public state: EnemyState = 'intro';
  public stateTimer = 0.7;
  public animTime = 0;
  public flashTimer = 0;
  public attackCooldown = 0.8;
  public stunTimer = 0; // duct tape stun!
  public mutedTimer = 0; // yellow duct-tape silence seal (blocks projectiles!)
  public specialOverlayTimer = 0;
  public wallBounced = false;
  public spinAngle = 0;
  public isBeingPiledriven = false;
  public thrownHitIds: Set<number> = new Set();

  public speechText: string | null = null;
  public speechTimer = 0;
  public didAttackHit = false;
  public removed = false;
  public deathBlink = 0;
  public finisherExecuted = false;

  // Keeps enemies from stacking on exact same pixel
  private aiSlotOffset: number;

  constructor(kind: EnemyKind, x: number, z: number) {
    this.id = nextEnemyId++;
    this.kind = kind;
    this.profile = ENEMY_PROFILES[kind];
    this.isBoss = isNamedBoss(kind);
    this.x = x;
    this.z = z;
    this.hp = this.profile.maxHp;
    this.maxHp = this.profile.maxHp;
    this.aiSlotOffset = ((this.id % 3) - 1) * 14;
    this.say(this.profile.introLine, this.isBoss ? 3.2 : 1.6);
  }

  public say(text: string, duration = 2.0): void {
    this.speechText = text;
    this.speechTimer = duration;
  }

  public isFinisherReady(): boolean {
    if (!this.isBoss || this.state === 'defeated' || this.state === 'trashed') return false;
    return this.hp > 0 && this.hp <= this.maxHp * 0.32;
  }

  public canBeHit(): boolean {
    return (
      this.state !== 'knockdown' &&
      this.state !== 'thrown' &&
      this.state !== 'defeated' &&
      this.state !== 'trashed' &&
      this.state !== 'finisherVictim'
    );
  }

  public launchThrown(vx: number, vy: number, damage: number): void {
    this.hp = Math.max(0, this.hp - damage);
    this.flashTimer = 0.16;
    this.isBeingPiledriven = false;
    this.vx = vx;
    this.vy = vy;
    this.vz = 0;
    this.y = Math.max(this.y, 34);
    this.wallBounced = false;
    this.thrownHitIds = new Set();
    this.spinAngle = Math.sign(vx || 1) * 1.6;
    this.state = 'thrown';
    this.stateTimer = 1.1;
    if (this.profile.hurtLines.length > 0) {
      this.say(this.profile.hurtLines[this.id % this.profile.hurtLines.length], 1.4);
    }
  }

  public takeHit(
    damage: number,
    knockbackX: number,
    launchY: number,
    stunSeconds = 0,
    muteSeconds = 0,
  ): boolean {
    if (!this.canBeHit()) return false;
    this.hp = Math.max(0, this.hp - damage);
    this.flashTimer = 0.14;
    this.vx = knockbackX;
    this.vz = 0;
    this.wallBounced = false;

    if (stunSeconds > 0) {
      this.stunTimer = Math.max(this.stunTimer, stunSeconds);
      this.specialOverlayTimer = Math.max(this.specialOverlayTimer, stunSeconds);
    }
    if (muteSeconds > 0) {
      this.mutedTimer = Math.max(this.mutedTimer, muteSeconds);
      this.specialOverlayTimer = Math.max(this.specialOverlayTimer, muteSeconds);
      this.say('唔唔唔！(被禁言)', 1.5);
    }

    if (this.hp <= 0) {
      this.state = 'defeated';
      this.vy = Math.max(150, launchY);
      this.vx = knockbackX === 0 ? -this.facing * 170 : knockbackX * 1.15;
      this.stateTimer = 1.1;
      if (this.profile.hurtLines.length > 0) {
        this.say(this.profile.hurtLines[this.id % this.profile.hurtLines.length], 1.4);
      }
      return true;
    }

    if (launchY > 40) {
      this.state = 'knockdown';
      this.vy = launchY;
      this.stateTimer = 0.72;
    } else {
      this.state = 'hurt';
      this.stateTimer = Math.max(0.28, stunSeconds);
    }

    if (Math.random() < 0.35 && this.profile.hurtLines.length > 0) {
      this.say(this.profile.hurtLines[Math.floor(Math.random() * this.profile.hurtLines.length)], 1.2);
    }
    return true;
  }

  public update(
    dt: number,
    playerX: number,
    playerZ: number,
    minX: number,
    maxX: number,
    callbacks: {
      onMeleeAttack: (enemy: Enemy) => void;
      onSpawnProjectile: (proj: Projectile) => void;
      onWallBounce?: (enemy: Enemy) => void;
      onThrowLand?: (enemy: Enemy) => void;
    },
  ): void {
    this.animTime += dt;
    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);
    if (this.speechTimer > 0) {
      this.speechTimer -= dt;
      if (this.speechTimer <= 0) this.speechText = null;
    }
    if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    if (this.stunTimer > 0) this.stunTimer = Math.max(0, this.stunTimer - dt);
    if (this.mutedTimer > 0) this.mutedTimer = Math.max(0, this.mutedTimer - dt);
    if (this.specialOverlayTimer > 0) this.specialOverlayTimer = Math.max(0, this.specialOverlayTimer - dt);

    if (this.state === 'trashed') {
      // Permanently stuffed in the green trash bin!
      return;
    }

    if (this.state === 'grabbed' || this.state === 'finisherVictim') {
      return;
    }

    // Gravity & airborne knockback (with Double Dragon Wall Bounce & Final Fight Thrown Tumble!)
    if (this.y > 0 || this.vy > 0) {
      this.vy -= GRAVITY * dt;
      this.y += this.vy * dt;
      this.x += this.vx * dt;
      if (this.state === 'thrown') {
        this.spinAngle += Math.sign(this.vx || 1) * 14 * dt;
      }

      if (
        this.state !== 'defeated' &&
        !this.wallBounced &&
        (this.x <= minX + 16 || this.x >= maxX - 16) &&
        Math.abs(this.vx) > 120
      ) {
        this.wallBounced = true;
        this.x = this.x <= minX + 16 ? minX + 17 : maxX - 17;
        this.vx = -this.vx * 0.65;
        this.vy = Math.max(125, this.vy + 70);
        callbacks.onWallBounce?.(this);
      }

      if (this.y <= 0) {
        this.y = 0;
        if (this.state === 'thrown') {
          callbacks.onThrowLand?.(this);
          this.vy = 105;
          this.vx *= 0.45;
          this.state = this.hp <= 0 ? 'defeated' : 'knockdown';
          this.stateTimer = this.hp <= 0 ? 1.1 : 0.72;
        } else if (Math.abs(this.vy) > 95) {
          // Classic Double Dragon ground bounce!
          this.vy = Math.abs(this.vy) * 0.32;
          this.vx *= 0.55;
        } else {
          this.vy = 0;
          this.vx *= 0.2;
        }
      }
    }

    if (this.state === 'defeated') {
      if (this.y === 0) {
        this.vx *= Math.pow(0.01, dt);
        this.stateTimer -= dt;
        this.deathBlink += dt;
        if (this.stateTimer <= 0) {
          this.removed = true;
        }
      }
      return;
    }

    // Clamp non-defeated enemies inside locked arena
    this.x = Math.max(minX + 14, Math.min(maxX - 14, this.x));
    this.z = Math.max(Z_MIN, Math.min(Z_MAX, this.z));

    if (this.stateTimer > 0) {
      this.stateTimer -= dt;
      if (this.state === 'hurt' || this.state === 'knockdown') {
        this.x += this.vx * dt;
        this.vx *= Math.pow(0.002, dt);
      }
      if (this.stateTimer <= 0) {
        if (this.state === 'windup') {
          this.state = 'attack';
          this.stateTimer = 0.24;
          this.didAttackHit = false;
          if (this.profile.projectile && this.mutedTimer <= 0 && Math.abs(playerX - this.x) > 78) {
            this.fireProjectile(callbacks.onSpawnProjectile);
          } else {
            callbacks.onMeleeAttack(this);
          }
          return;
        }
        this.state = 'idle';
      }
      return;
    }

    // AI Decision Making (Double Dragon spacing!)
    const dx = playerX - this.x;
    const dz = playerZ - this.z;
    this.facing = dx >= 0 ? 1 : -1;

    const absDx = Math.abs(dx);
    const absDz = Math.abs(dz);
    const desiredX = playerX + (dx >= 0 ? -34 : 34);
    const desiredZ = Math.max(Z_MIN, Math.min(Z_MAX, playerZ + this.aiSlotOffset));

    // Ranged attack chance for projectile enemies (blocked while muted by yellow duct tape!)
    if (
      this.profile.projectile &&
      this.mutedTimer <= 0 &&
      this.attackCooldown === 0 &&
      absDx > 85 &&
      absDx < 220 &&
      absDz < 18
    ) {
      this.state = 'windup';
      this.stateTimer = 0.42;
      this.attackCooldown = this.isBoss ? 2.1 : 2.8;
      return;
    }

    // Melee attack when aligned on Z and close on X
    if (absDx <= this.profile.attackRange && absDz <= 16 && this.attackCooldown === 0) {
      this.state = 'windup';
      this.stateTimer = this.isBoss ? 0.36 : 0.44;
      this.attackCooldown = this.isBoss ? 1.25 : 1.75;
      return;
    }

    // Approach target flank point
    const moveDx = desiredX - this.x;
    const moveDz = desiredZ - this.z;
    const dist = Math.hypot(moveDx, moveDz);
    if (dist > 6) {
      this.state = 'approach';
      const spd = this.profile.speed;
      this.x += (moveDx / dist) * spd * dt;
      this.z += (moveDz / dist) * spd * 0.72 * dt;
    } else {
      this.state = 'idle';
    }
  }

  private fireProjectile(onSpawn: (proj: Projectile) => void): void {
    const kind = this.profile.projectile ?? 'chat';
    const textMap = {
      chat: '@老师 在吗?',
      paper: '迎检表!',
      report: '差6分!',
    };
    onSpawn({
      id: Math.floor(Math.random() * 1_000_000),
      x: this.x + this.facing * 16,
      y: 22,
      z: this.z,
      vx: this.facing * 145,
      vy: 0,
      kind,
      text: textMap[kind],
      damage: Math.max(6, Math.round(this.profile.attackDamage * 0.75)),
      life: 2.0,
      fromEnemy: true,
    });
  }

  public getPose(): EnemyPose {
    if (this.specialOverlayTimer > 0 && (this.kind === 'boss_snack_mom' || this.kind === 'boss_group_mom')) {
      return 'special';
    }
    switch (this.state) {
      case 'approach':
      case 'retreat':
        return Math.floor(this.animTime * 7) % 2 === 0 ? 'walk0' : 'walk1';
      case 'windup':
        return 'windup';
      case 'attack':
        return 'attack';
      case 'hurt':
      case 'grabbed':
      case 'finisherVictim':
        return 'hurt';
      case 'knockdown':
      case 'defeated':
        return 'knockdown';
      default:
        return 'idle';
    }
  }

  public render(ctx: CanvasRenderingContext2D, sprites: SpriteBank): void {
    if (this.state === 'trashed') return;
    if (this.state === 'defeated' && this.y === 0 && Math.floor(this.deathBlink * 18) % 2 === 0) {
      return;
    }

    // Ground shadow
    ctx.fillStyle = 'rgba(18, 10, 22, 0.38)';
    const shadowW = Math.max(12, 24 * this.profile.scale - this.y * 0.1);
    ctx.beginPath();
    ctx.ellipse(Math.round(this.x), Math.round(this.z), shadowW / 2, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    const pose = this.getPose();
    const spr = sprites.enemies[this.kind][pose];
    const img =
      this.flashTimer > 0
        ? this.facing === 1
          ? spr.flash
          : spr.flashFlipped
        : this.facing === 1
          ? spr.canvas
          : spr.flipped;

    const scale = this.profile.scale;
    const drawW = Math.round(spr.logicalWidth * scale);
    const drawH = Math.round(spr.logicalHeight * scale);
    const walkBob =
      sprites.externalReady && (pose === 'walk0' || pose === 'walk1') && Math.floor(this.animTime * 9) % 2 === 0
        ? -2
        : 0;
    const drawX = Math.round(this.x - spr.logicalAnchorX * scale);
    const drawY = Math.round(this.z - this.y - spr.logicalAnchorY * scale + walkBob);

    if (this.state === 'thrown' || this.isBeingPiledriven) {
      // Dramatic Final Fight airborne spin or upside-down piledriver hold!
      const rot = this.isBeingPiledriven ? Math.PI : this.spinAngle;
      ctx.save();
      ctx.translate(Math.round(this.x), Math.round(this.z - this.y - drawH * 0.42));
      ctx.rotate(rot);
      ctx.drawImage(img, -Math.round(drawW / 2), -Math.round(drawH / 2), drawW, drawH);
      ctx.restore();
    } else if (sprites.externalReady && (pose === 'knockdown' || this.state === 'defeated')) {
      ctx.save();
      ctx.translate(Math.round(this.x), Math.round(this.z - this.y - 10));
      ctx.rotate(-this.facing * 1.32);
      ctx.drawImage(
        img,
        -Math.round(spr.logicalAnchorX * scale),
        -Math.round(spr.logicalAnchorY * scale) + 12,
        drawW,
        drawH,
      );
      ctx.restore();
    } else {
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
    }
  }

  /**
   * Renders crisp HD overhead nameplate, mini HP bar, finisher badge, and comic speech bubble.
   */
  public renderOverlay(ctx: CanvasRenderingContext2D, sprites: SpriteBank): void {
    if (this.state === 'trashed' || this.state === 'defeated') return;

    const spr = sprites.enemies[this.kind].idle;
    const scale = this.profile.scale;
    const drawY = Math.round(this.z - this.y - spr.logicalAnchorY * scale);
    const topY = drawY - 4;
    const label = this.profile.name;

    ctx.font = 'bold 8px "PingFang SC", "Microsoft YaHei", sans-serif';
    const tw = Math.max(36, Math.ceil(ctx.measureText(label).width) + 10);
    const lx = Math.round(this.x - tw / 2);

    // Tag pill
    ctx.fillStyle = this.profile.tagColor;
    ctx.fillRect(lx, topY - 12, tw, 12);
    ctx.strokeStyle = '#140c18';
    ctx.lineWidth = 1;
    ctx.strokeRect(lx + 0.5, topY - 11.5, tw - 1, 11);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(label, Math.round(this.x), topY - 3);

    // Tiny overhead HP bar for minions
    if (!this.isBoss) {
      const bw = 28;
      ctx.fillStyle = '#1c121e';
      ctx.fillRect(Math.round(this.x - bw / 2), topY + 1, bw, 3.5);
      ctx.fillStyle = '#ff595e';
      ctx.fillRect(Math.round(this.x - bw / 2), topY + 1, Math.round(bw * (this.hp / this.maxHp)), 3.5);
    }

    // Flashing red "!" attack telegraph during windup (for Perfect Dodge timing!)
    if (this.state === 'windup') {
      const flash = Math.floor(this.animTime * 20) % 2 === 0;
      const wx = Math.round(this.x + this.facing * 12);
      const wy = topY - 14;
      ctx.fillStyle = flash ? '#ff2a4b' : '#ffd166';
      ctx.fillRect(wx - 6, wy - 9, 12, 11);
      ctx.strokeStyle = '#140c18';
      ctx.lineWidth = 1;
      ctx.strokeRect(wx - 5.5, wy - 8.5, 11, 10);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('!', wx, wy);
    }

    // Yellow Duct-Tape Muted Seal badge!
    if (this.mutedTimer > 0) {
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(Math.round(this.x - 19), topY - 24, 38, 10);
      ctx.strokeStyle = '#140c18';
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(this.x - 18.5), topY - 23.5, 37, 9);
      ctx.fillStyle = '#1c121e';
      ctx.font = 'bold 7px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('禁言封条', Math.round(this.x), topY - 16.5);
    }

    // Grabbed Final Fight Throw / Piledriver prompt badge!
    if (this.state === 'grabbed' && !this.isBeingPiledriven) {
      const gw = 132;
      const gx = Math.round(this.x - gw / 2);
      const gy = topY - 26;
      ctx.fillStyle = 'rgba(20, 14, 30, 0.94)';
      ctx.fillRect(gx, gy, gw, 12);
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 1;
      ctx.strokeRect(gx + 0.5, gy + 0.5, gw - 1, 11);
      ctx.fillStyle = '#ffe066';
      ctx.font = 'bold 7px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('抱住! J膝击 · ←→+J/K抱摔 · 跳打桩', Math.round(this.x), gy + 8.5);
    }

    // Finisher prompt blink when named boss is low HP!
    if (this.isFinisherReady() && Math.floor(this.animTime * 8) % 2 === 0) {
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(Math.round(this.x - 25), topY - 25, 50, 11);
      ctx.strokeStyle = '#1c121e';
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(this.x - 24.5), topY - 24.5, 49, 10);
      ctx.fillStyle = '#1c121e';
      ctx.font = 'bold 7.5px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText('按 L 终结!', Math.round(this.x), topY - 16.5);
    }

    // Comic speech bubble (high-contrast crisp text)
    if (this.speechText) {
      const sy = drawY - (this.state === 'grabbed' || this.isFinisherReady() ? 38 : 24);
      ctx.font = 'bold 8px "PingFang SC", "Microsoft YaHei", sans-serif';
      const measured = Math.ceil(ctx.measureText(this.speechText).width);
      const textW = Math.min(220, measured + 12);
      const bx = Math.round(this.x - textW / 2);
      ctx.fillStyle = 'rgba(255, 252, 244, 0.97)';
      ctx.fillRect(bx, sy - 13, textW, 14);
      ctx.strokeStyle = '#1c121e';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.5, sy - 12.5, textW - 1, 13);
      ctx.fillStyle = '#1a111f';
      ctx.textAlign = 'center';
      ctx.fillText(this.speechText, Math.round(this.x), sy - 3, 212);
    }
  }
}
