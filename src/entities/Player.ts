import { GRAVITY, WEAPONS, Z_MAX, Z_MIN } from '../game/constants';
import { Hitbox, InputSnapshot, PlayerState, WeaponId } from '../game/types';
import { PlayerPose, SpriteBank } from '../graphics/SpriteBank';

export interface PlayerAfterimage {
  x: number;
  y: number;
  z: number;
  facing: 1 | -1;
  pose: PlayerPose;
  life: number;
  gold: boolean;
}

export class Player {
  public x = 90;
  public y = 0; // jump height above ground
  public z = 222; // walkable depth lane
  public vx = 0;
  public vy = 0;
  public vz = 0;
  public facing: 1 | -1 = 1;

  public hp = 120;
  public maxHp = 120;
  public rage = 25; // 0..100, triggers finishers!
  public maxRage = 100;

  public state: PlayerState = 'idle';
  public stateTimer = 0;
  public swingDuration = 0.28;
  public animTime = 0;
  public invulnTimer = 0;
  public flashTimer = 0;
  public dashCooldown = 0;
  public speedBuffTimer = 0; // 冰美式加速!
  public counterBuffTimer = 0; // 完美闪避反击增伤!
  public afterimages: PlayerAfterimage[] = [];
  private afterimageSpawnTimer = 0;

  public comboStep = 0; // 1, 2, 3
  public comboWindowTimer = 0;
  public grabTargetId: number | null = null;
  public grabKneeCount = 0;
  public grabCooldown = 0;
  public throwDir: 1 | -1 = 1;

  public weapon: WeaponId = 'fists';
  public unlockedWeapons: Set<WeaponId> = new Set(['fists']);

  public activeHitbox: Hitbox | null = null;

  public reset(): void {
    this.x = 90;
    this.y = 0;
    this.z = 222;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.facing = 1;
    this.hp = this.maxHp;
    this.rage = 30;
    this.state = 'idle';
    this.stateTimer = 0;
    this.invulnTimer = 0;
    this.flashTimer = 0;
    this.dashCooldown = 0;
    this.speedBuffTimer = 0;
    this.counterBuffTimer = 0;
    this.afterimages = [];
    this.afterimageSpawnTimer = 0;
    this.comboStep = 0;
    this.comboWindowTimer = 0;
    this.grabTargetId = null;
    this.grabKneeCount = 0;
    this.grabCooldown = 0;
    this.weapon = 'fists';
    this.unlockedWeapons = new Set(['fists']);
    this.activeHitbox = null;
  }

  public unlockWeapon(id: WeaponId): boolean {
    if (this.unlockedWeapons.has(id)) return false;
    this.unlockedWeapons.add(id);
    return true;
  }

  public addRage(amount: number): void {
    this.rage = Math.min(this.maxRage, this.rage + amount);
  }

  public takeDamage(amount: number, knockDir: 1 | -1): boolean {
    if (
      this.invulnTimer > 0 ||
      this.state === 'finisher' ||
      this.state === 'piledriver' ||
      this.state === 'grabThrow' ||
      this.state === 'dash' ||
      this.state === 'victory'
    ) {
      return false;
    }
    this.hp = Math.max(0, this.hp - amount);
    this.flashTimer = 0.14;
    this.invulnTimer = 0.45;
    this.activeHitbox = null;
    this.grabTargetId = null;
    this.vx = knockDir * 95;
    this.addRage(12); // getting annoyed by parents fuels rage faster!

    if (this.hp <= 0) {
      this.state = 'knockdown';
      this.stateTimer = 1.2;
      this.vy = 140;
    } else {
      this.state = 'hurt';
      this.stateTimer = 0.24;
    }
    return true;
  }

  public startGrab(enemyId: number): void {
    this.grabTargetId = enemyId;
    this.grabKneeCount = 0;
    this.state = 'grab';
    this.stateTimer = 1.65;
    this.invulnTimer = Math.max(this.invulnTimer, 0.35);
    this.vx = 0;
    this.vz = 0;
    this.activeHitbox = null;
  }

  public startFinisherPose(duration: number): void {
    this.state = 'finisher';
    this.stateTimer = duration;
    this.invulnTimer = duration + 0.3;
    this.vx = 0;
    this.vz = 0;
    this.activeHitbox = null;
    this.grabTargetId = null;
  }

  public update(
    dt: number,
    input: InputSnapshot,
    minX: number,
    maxX: number,
    callbacks: {
      onSwingSound: (heavy: boolean, weapon: WeaponId) => void;
      onJumpSound: () => void;
      onDashSound: () => void;
      onDashStart: () => void;
      onWeaponSpecial: (weapon: WeaponId) => void;
      onGrabKnee: (enemyId: number) => void;
      onGrabThrow: (enemyId: number, throwDir: 1 | -1) => void;
      onPiledriverStart?: (enemyId: number) => void;
      onPiledriverSlam?: (enemyId: number) => void;
      onTryFinisher: () => boolean;
    },
  ): void {
    this.animTime += dt;
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.grabCooldown > 0) this.grabCooldown = Math.max(0, this.grabCooldown - dt);
    if (this.speedBuffTimer > 0) this.speedBuffTimer = Math.max(0, this.speedBuffTimer - dt);
    if (this.counterBuffTimer > 0) this.counterBuffTimer = Math.max(0, this.counterBuffTimer - dt);
    if (this.comboWindowTimer > 0) {
      this.comboWindowTimer = Math.max(0, this.comboWindowTimer - dt);
      if (this.comboWindowTimer === 0) this.comboStep = 0;
    }

    // Update dash / perfect-dodge afterimages
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }
    if (this.state === 'dash' || this.counterBuffTimer > 0) {
      this.afterimageSpawnTimer -= dt;
      if (this.afterimageSpawnTimer <= 0) {
        this.afterimages.push({
          x: this.x,
          y: this.y,
          z: this.z,
          facing: this.facing,
          pose: this.getPose(),
          life: 0.22,
          gold: this.counterBuffTimer > 0,
        });
        this.afterimageSpawnTimer = 0.045;
      }
    }

    if (this.state === 'victory') {
      this.vx = 0;
      this.vz = 0;
      return;
    }

    // Final Fight Haggar Spinning Piledriver airborne motion!
    if (this.state === 'piledriver') {
      const grav = this.vy > 0 ? GRAVITY * 1.1 : GRAVITY * 1.6;
      this.vy -= grav * dt;
      this.y += this.vy * dt;
      this.x = Math.max(minX + 16, Math.min(maxX - 16, this.x + this.vx * dt));
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
        this.vx = 0;
        const target = this.grabTargetId;
        this.grabTargetId = null;
        this.grabCooldown = 0.7;
        this.state = 'grabThrow';
        this.stateTimer = 0.24;
        this.invulnTimer = 0.35;
        if (target !== null) {
          callbacks.onPiledriverSlam?.(target);
        }
      }
      return;
    }

    // State timer transitions
    if (this.stateTimer > 0) {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.activeHitbox = null;
        if (this.state === 'grab') {
          this.grabTargetId = null;
          this.grabCooldown = 0.6;
          this.state = 'idle';
        } else if (this.state === 'grabKnee') {
          if (this.grabTargetId !== null && this.grabKneeCount < 2) {
            this.state = 'grab';
            this.stateTimer = 1.1;
          } else if (this.grabTargetId !== null) {
            // Final Fight classic: 2 knees -> automatic Over-The-Shoulder Throw!
            const target = this.grabTargetId;
            const throwDir: 1 | -1 = input.left ? -1 : input.right ? 1 : this.facing;
            this.facing = throwDir;
            this.throwDir = throwDir;
            this.grabTargetId = null;
            this.grabCooldown = 0.65;
            this.state = 'grabThrow';
            this.stateTimer = 0.32;
            this.invulnTimer = 0.42;
            callbacks.onGrabThrow(target, throwDir);
          } else {
            this.grabTargetId = null;
            this.state = 'idle';
          }
        } else if (this.state !== 'knockdown' || this.hp > 0) {
          this.state = this.y > 0 ? 'jump' : 'idle';
        }
      }
    }

    // Grab state inputs (Authentic Final Fight Clinch: Knee x2 -> Auto Throw, Directional Throw, & Piledriver!)
    if (this.state === 'grab' && this.grabTargetId !== null) {
      if (input.finisherPressed && callbacks.onTryFinisher()) return;

      // Space / Jump -> Haggar Spinning Piledriver!
      if (input.jumpPressed) {
        const target = this.grabTargetId;
        this.state = 'piledriver';
        this.y = 2;
        this.vy = 325;
        this.vx = (input.left ? -1 : input.right ? 1 : this.facing) * 65;
        this.invulnTimer = 0.9;
        callbacks.onJumpSound();
        callbacks.onPiledriverStart?.(target);
        return;
      }

      // K key OR Directional (Left/Right) + J -> Instant Directional Over-The-Shoulder Throw!
      const holdingDir = input.left || input.right;
      if (input.kickPressed || (input.punchPressed && holdingDir)) {
        const target = this.grabTargetId;
        const throwDir: 1 | -1 = input.left ? -1 : input.right ? 1 : (this.facing === 1 ? -1 : 1);
        this.facing = throwDir;
        this.throwDir = throwDir;
        this.grabTargetId = null;
        this.grabCooldown = 0.65;
        this.state = 'grabThrow';
        this.stateTimer = 0.34;
        this.invulnTimer = 0.44;
        callbacks.onGrabThrow(target, throwDir);
        return;
      }

      // Neutral J -> Knee strike (x2 then auto shoulder throw!)
      if (input.punchPressed) {
        this.grabKneeCount += 1;
        this.state = 'grabKnee';
        this.stateTimer = 0.2;
        callbacks.onGrabKnee(this.grabTargetId);
        return;
      }
      return;
    }

    // Finisher, hurt, knockdown, or locked attacks
    const canAct =
      this.state === 'idle' ||
      this.state === 'walk' ||
      this.state === 'jump' ||
      ((this.state === 'attack1' || this.state === 'attack2') && this.stateTimer < 0.08);

    if (canAct) {
      // Finisher trigger
      if (input.finisherPressed && this.y === 0) {
        if (callbacks.onTryFinisher()) return;
      }

      // Dash dodge (with Perfect Dodge check!)
      if (input.dashPressed && this.dashCooldown === 0 && this.y === 0) {
        const dir = input.left ? -1 : input.right ? 1 : this.facing;
        this.facing = dir;
        this.state = 'dash';
        this.stateTimer = 0.21;
        this.dashCooldown = this.speedBuffTimer > 0 ? 0.34 : 0.48;
        this.invulnTimer = 0.26;
        this.vx = dir * (this.speedBuffTimer > 0 ? 310 : 275);
        this.vz = 0;
        this.activeHitbox = null;
        callbacks.onDashSound();
        callbacks.onDashStart();
        return;
      }

      // Jump
      if (input.jumpPressed && this.y === 0) {
        this.y = 1;
        this.vy = 295;
        this.state = 'jump';
        this.activeHitbox = null;
        callbacks.onJumpSound();
      }

      // Jump Kick (Double Dragon signature move!)
      if (this.y > 0 && (input.punchPressed || input.kickPressed) && this.state === 'jump') {
        this.state = 'jumpKick';
        this.stateTimer = 0.34;
        this.vx = this.facing * 150;
        this.spawnHitbox(18, 36, 26, 170, 95, 0.08, true);
        callbacks.onSwingSound(true, 'fists');
        return;
      }

      // Ground Punch / Weapon Attack
      if (input.punchPressed && this.y === 0) {
        if (this.weapon !== 'fists') {
          this.performWeaponSwing(callbacks.onSwingSound);
        } else {
          this.performPunchCombo(callbacks.onSwingSound);
        }
        return;
      }

      // Ground Heavy Kick OR Weapon Special (K key)
      if (input.kickPressed && this.y === 0) {
        if (this.weapon === 'snackBox' || this.weapon === 'examPapers') {
          this.state = 'weaponSwing';
          this.swingDuration = this.speedBuffTimer > 0 ? 0.22 : 0.28;
          this.stateTimer = this.swingDuration;
          this.vx = this.facing * 20;
          this.vz = 0;
          this.activeHitbox = null;
          callbacks.onWeaponSpecial(this.weapon);
          callbacks.onSwingSound(true, this.weapon);
          return;
        }
        if (this.weapon === 'giantPointer') {
          this.performWeaponSwing(callbacks.onSwingSound);
          return;
        }
        this.state = 'kick';
        this.stateTimer = this.speedBuffTimer > 0 ? 0.22 : 0.28;
        this.vx = this.facing * 45;
        this.vz = 0;
        this.spawnHitbox(22, 40, 28, 210, 120, 0.09, true);
        callbacks.onSwingSound(true, 'fists');
        return;
      }
    }

    // Free movement when idle / walk / jump
    if (this.state === 'idle' || this.state === 'walk' || this.state === 'jump') {
      const mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      const mz = (input.down ? 1 : 0) - (input.up ? 1 : 0);
      const haste = this.speedBuffTimer > 0 ? 1.42 : 1.0;
      const moveSpeedX = 128 * haste;
      const moveSpeedZ = 82 * haste;

      if (mx !== 0) this.facing = mx > 0 ? 1 : -1;
      this.vx = mx * moveSpeedX;
      this.vz = mz * moveSpeedZ;

      if (this.y === 0) {
        this.state = mx !== 0 || mz !== 0 ? 'walk' : 'idle';
      }
    } else if (this.state !== 'dash' && this.state !== 'jumpKick') {
      // Friction during attacks/hurt
      this.vx *= Math.pow(0.0015, dt);
      this.vz *= Math.pow(0.0015, dt);
    }

    // Integrate physics
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    if (this.y > 0 || this.vy > 0) {
      this.vy -= GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
        if (this.state === 'jump' || this.state === 'jumpKick') {
          this.state = 'idle';
          this.activeHitbox = null;
        }
      }
    }

    // Keep active hitbox synced with player position
    if (this.activeHitbox) {
      const reach = this.activeHitbox.width;
      this.activeHitbox.x = this.facing === 1 ? this.x + 8 : this.x - 8 - reach;
      this.activeHitbox.y = this.y;
      this.activeHitbox.z = this.z;
    }

    // Clamp to walkable arena bounds
    this.x = Math.max(minX + 18, Math.min(maxX - 18, this.x));
    this.z = Math.max(Z_MIN, Math.min(Z_MAX, this.z));
  }

  private performPunchCombo(onSwing: (heavy: boolean, weapon: WeaponId) => void): void {
    this.comboStep = (this.comboStep % 3) + 1;
    this.comboWindowTimer = 0.55;
    this.vx = this.facing * 32;
    this.vz = 0;

    if (this.comboStep === 1) {
      this.state = 'attack1';
      this.stateTimer = 0.19;
      this.spawnHitbox(11, 34, 24, 65, 0, 0.04, false);
      onSwing(false, 'fists');
    } else if (this.comboStep === 2) {
      this.state = 'attack2';
      this.stateTimer = 0.21;
      this.spawnHitbox(14, 36, 24, 90, 0, 0.05, false);
      onSwing(false, 'fists');
    } else {
      this.state = 'attack3';
      this.stateTimer = 0.29;
      this.spawnHitbox(20, 40, 30, 175, 130, 0.09, true);
      onSwing(true, 'fists');
    }
  }

  private performWeaponSwing(onSwing: (heavy: boolean, weapon: WeaponId) => void): void {
    const w = WEAPONS[this.weapon];
    this.state = 'weaponSwing';
    this.swingDuration = this.weapon === 'giantPointer' ? 0.34 : 0.26;
    this.stateTimer = this.swingDuration;
    this.vx = this.facing * 50;
    this.vz = 0;
    const dmg = 16 + w.damageBonus;
    const width = 36 + w.rangeBonus;
    const launch = this.weapon === 'giantPointer' ? 195 : 105;
    this.spawnHitbox(dmg, width, 32, w.knockback, launch, this.weapon === 'giantPointer' ? 0.12 : 0.08, true);
    onSwing(true, this.weapon);
  }

  private spawnHitbox(
    damage: number,
    width: number,
    height: number,
    knockbackX: number,
    launchY: number,
    hitstop: number,
    isHeavy: boolean,
  ): void {
    const critMult = this.counterBuffTimer > 0 ? 1.5 : 1.0;
    this.activeHitbox = {
      x: this.facing === 1 ? this.x + 8 : this.x - 8 - width,
      y: this.y,
      z: this.z,
      width,
      height,
      zDepth: 22,
      damage: Math.round(damage * critMult),
      knockbackX: knockbackX * this.facing,
      launchY,
      hitstop,
      isHeavy: isHeavy || this.counterBuffTimer > 0,
      weapon: this.weapon,
      hitIds: new Set<number>(),
    };
  }

  public getPose(): PlayerPose {
    switch (this.state) {
      case 'walk': {
        const idx = Math.floor(this.animTime * 9) % 4;
        return `walk${idx}` as PlayerPose;
      }
      case 'dash':
        return 'dash';
      case 'jump':
        return 'jump';
      case 'attack1':
        return 'punch1';
      case 'attack2':
        return 'punch2';
      case 'attack3':
        return 'punch3';
      case 'kick':
        return 'kick';
      case 'jumpKick':
        return 'jumpKick';
      case 'weaponSwing':
        return 'swing';
      case 'grab':
        return 'grab';
      case 'grabKnee':
        return 'grabKnee';
      case 'grabThrow':
        return 'punch3';
      case 'piledriver':
        return 'jumpKick';
      case 'finisher':
        return this.weapon === 'giantPointer' ? 'swing' : 'kick';
      case 'hurt':
        return 'hurt';
      case 'knockdown':
        return 'knockdown';
      case 'victory':
        return 'victory';
      default:
        return Math.floor(this.animTime * 2.4) % 2 === 0 ? 'idle' : 'idle1';
    }
  }

  public render(ctx: CanvasRenderingContext2D, sprites: SpriteBank): void {
    // Draw dash / perfect-dodge afterimages
    for (const a of this.afterimages) {
      const sprA = sprites.player[a.pose];
      const imgA = a.gold
        ? a.facing === 1
          ? sprA.flash
          : sprA.flashFlipped
        : a.facing === 1
          ? sprA.canvas
          : sprA.flipped;
      ctx.save();
      ctx.globalAlpha = Math.max(0.1, a.life * 2.1);
      ctx.drawImage(
        imgA,
        Math.round(a.x - sprA.logicalAnchorX),
        Math.round(a.z - a.y - sprA.logicalAnchorY),
        sprA.logicalWidth,
        sprA.logicalHeight,
      );
      ctx.restore();
    }

    // Caffeine speed-buff aura ring under feet!
    if (this.speedBuffTimer > 0) {
      ctx.strokeStyle = Math.floor(this.animTime * 14) % 2 === 0 ? '#7bdff2' : '#ffe066';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(Math.round(this.x), Math.round(this.z), 15, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Ground shadow
    ctx.fillStyle = 'rgba(18, 10, 22, 0.42)';
    const shadowW = Math.max(12, 24 - this.y * 0.12);
    ctx.beginPath();
    ctx.ellipse(Math.round(this.x), Math.round(this.z), shadowW / 2, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Blink ONLY during post-damage invulnerability (never during grab/throw/piledriver/finisher!)
    const isActionArmor =
      this.state === 'finisher' ||
      this.state === 'grab' ||
      this.state === 'grabKnee' ||
      this.state === 'grabThrow' ||
      this.state === 'piledriver' ||
      this.state === 'dash';
    if (this.invulnTimer > 0 && !isActionArmor && Math.floor(this.animTime * 22) % 2 === 0) {
      return;
    }

    const pose = this.getPose();
    const spr = sprites.player[pose];
    const img =
      this.flashTimer > 0
        ? this.facing === 1
          ? spr.flash
          : spr.flashFlipped
        : this.facing === 1
          ? spr.canvas
          : spr.flipped;

    const drawX = Math.round(this.x - spr.logicalAnchorX);
    const walkBob =
      sprites.externalReady && (pose === 'walk0' || pose === 'walk2')
        ? -2
        : sprites.externalReady && pose === 'idle1'
          ? -1
          : 0;
    const drawY = Math.round(this.z - this.y - spr.logicalAnchorY + walkBob);
    if (sprites.externalReady && pose === 'knockdown') {
      ctx.save();
      ctx.translate(Math.round(this.x), Math.round(this.z - this.y - 10));
      ctx.rotate(-this.facing * 1.35);
      ctx.drawImage(
        img,
        -spr.logicalAnchorX,
        -spr.logicalAnchorY + 12,
        spr.logicalWidth,
        spr.logicalHeight,
      );
      ctx.restore();
    } else {
      ctx.drawImage(img, drawX, drawY, spr.logicalWidth, spr.logicalHeight);
    }

    // Render equipped Nano Banana 3 pixel weapon gripped cleanly in front hand
    const showWeaponStates: PlayerState[] = ['idle', 'walk', 'weaponSwing', 'finisher'];
    if (this.weapon !== 'fists' && showWeaponStates.includes(this.state)) {
      this.drawHeldWeapon(ctx, sprites, pose, walkBob);
    }
  }

  private drawHeldWeapon(
    ctx: CanvasRenderingContext2D,
    sprites: SpriteBank,
    pose: PlayerPose,
    walkBob: number,
  ): void {
    const dir = this.facing;
    const isSwinging = this.state === 'weaponSwing' || this.state === 'finisher';
    const isWalking = pose === 'walk0' || pose === 'walk1' || pose === 'walk2' || pose === 'walk3';

    // Exact hand-grip anchor coordinates aligned to Nano Banana 3 teacher.png (68x68, anchorY=65)
    let handOffsetX = 11;
    let handOffsetY = 40;
    if (isSwinging) {
      handOffsetX = 22;
      handOffsetY = 42;
    } else if (isWalking) {
      handOffsetX = 11;
      handOffsetY = 32;
    }

    const handX = Math.round(this.x + dir * handOffsetX);
    const handY = Math.round(this.z - this.y - handOffsetY + walkBob);

    const progress = isSwinging
      ? Math.max(0, Math.min(1, 1 - this.stateTimer / Math.max(0.08, this.swingDuration)))
      : 0;
    // Snappy cubic ease-out for crisp arcade whip feel
    const eased = 1 - Math.pow(1 - progress, 3);
    const walkSway = isWalking ? Math.sin(this.animTime * 9) * 0.1 : 0;

    const icon = sprites.weaponIcons[this.weapon];
    ctx.save();
    ctx.translate(handX, handY);
    ctx.scale(dir, 1);
    ctx.imageSmoothingEnabled = true;

    if (this.weapon === 'giantPointer') {
      // Nano Banana 3 wooden pointer is diagonal bottom-left (grip) -> top-right (gold tip)
      const size = 44;
      const angle = isSwinging
        ? -1.1 + eased * 2.35 // overhead cock-back -> sweeping forward smash!
        : isWalking
          ? 0.25 + walkSway
          : -0.14 + Math.sin(this.animTime * 3) * 0.04;
      ctx.rotate(angle);
      // Pivot right on the bottom-left wooden grip handle (0.20, 0.80)
      ctx.drawImage(icon.canvas, -size * 0.2, -size * 0.8, size, size);
    } else if (this.weapon === 'examPapers') {
      const size = 23;
      const angle = isSwinging ? -0.95 + eased * 1.85 : isWalking ? 0.2 + walkSway : -0.1;
      ctx.rotate(angle);
      ctx.drawImage(icon.canvas, -size * 0.28, -size * 0.72, size, size);
    } else if (this.weapon === 'snackBox') {
      const size = 21;
      const angle = isSwinging ? -0.7 + eased * 1.3 : walkSway * 0.7;
      ctx.rotate(angle);
      ctx.drawImage(icon.canvas, -size * 0.45, -size * 0.55, size, size);
    } else if (this.weapon === 'ductTape') {
      const size = 18;
      const angle = isSwinging ? -0.6 + eased * 1.35 : walkSway * 0.6;
      ctx.rotate(angle);
      ctx.drawImage(icon.canvas, -size * 0.45, -size * 0.5, size, size);
    }

    ctx.restore();
  }
}
