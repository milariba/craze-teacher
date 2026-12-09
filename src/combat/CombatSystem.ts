import { WEAPONS, Z_HIT_TOLERANCE } from '../game/constants';
import { DestructibleProp, Hitbox, PickupItem, PickupKind, Projectile, StageProp, WeaponId } from '../game/types';
import { ParticleSystem } from '../effects/ParticleSystem';
import { Enemy } from '../entities/Enemy';
import { Player } from '../entities/Player';

export interface CombatEvents {
  onHit: (heavy: boolean, weapon: Hitbox['weapon']) => void;
  onFinisher: (bossKind: Enemy['kind']) => void;
  onEnemyDefeated: (enemy: Enemy, wasFinisher: boolean) => void;
  onPlayerHurt: () => void;
  onScreenShake: (intensity: number, duration: number) => void;
  onHitstop: (duration: number) => void;
  onPerfectDodge?: () => void;
  onDeflect?: () => void;
  onPropBreak?: () => void;
  onPickup?: (kind: PickupKind) => void;
  onComboMilestone?: (combo: number) => void;
  onGrab?: () => void;
  onSlam?: () => void;
  onTapeMute?: () => void;
}

export class CombatSystem {
  public comboCount = 0;
  public maxCombo = 0;
  public comboTimer = 0;
  public score = 0;
  public projectiles: Projectile[] = [];
  public pickups: PickupItem[] = [];
  public perfectDodgeSlowTimer = 0;
  public cutInText: string | null = null;
  public cutInSub: string | null = null;
  public cutInBossKind: Enemy['kind'] | null = null;
  public cutInTimer = 0;
  private lastMilestone = 0;
  private nextItemId = 1;

  public reset(): void {
    this.comboCount = 0;
    this.maxCombo = 0;
    this.comboTimer = 0;
    this.score = 0;
    this.projectiles = [];
    this.pickups = [];
    this.perfectDodgeSlowTimer = 0;
    this.cutInText = null;
    this.cutInSub = null;
    this.cutInBossKind = null;
    this.cutInTimer = 0;
    this.lastMilestone = 0;
  }

  public addCombo(amount = 1, onMilestone?: (combo: number) => void): void {
    this.comboCount += amount;
    if (this.comboCount > this.maxCombo) this.maxCombo = this.comboCount;
    this.comboTimer = 2.6;
    const milestone = Math.floor(this.comboCount / 10) * 10;
    if (milestone >= 10 && milestone > this.lastMilestone) {
      this.lastMilestone = milestone;
      onMilestone?.(milestone);
    }
  }

  public addScore(points: number): void {
    this.score += points;
  }

  public isHitInRange(hitbox: Hitbox, enemy: Enemy): boolean {
    if (Math.abs(hitbox.z - enemy.z) > Math.max(hitbox.zDepth, Z_HIT_TOLERANCE)) {
      return false;
    }
    const enemyHalfW = 14 * enemy.profile.scale;
    const enemyLeft = enemy.x - enemyHalfW;
    const enemyRight = enemy.x + enemyHalfW;
    const boxLeft = hitbox.x;
    const boxRight = hitbox.x + hitbox.width;
    if (boxRight < enemyLeft || boxLeft > enemyRight) {
      return false;
    }
    const enemyTop = enemy.y + 44 * enemy.profile.scale;
    const boxBottom = hitbox.y;
    const boxTop = hitbox.y + hitbox.height + 18;
    return boxTop >= enemy.y && boxBottom <= enemyTop;
  }

  public spawnPickup(kind: PickupKind, x: number, z: number, startY = 36): void {
    this.pickups.push({
      id: this.nextItemId++,
      kind,
      x,
      y: startY,
      z,
      vy: 145,
      life: 16,
      bobPhase: Math.random() * Math.PI * 2,
    });
  }

  public spawnWeaponSpecial(player: Player, weapon: WeaponId, particles: ParticleSystem): void {
    if (weapon === 'snackBox') {
      // Double Dragon style thrown piercing Snack Box crate!
      this.projectiles.push({
        id: this.nextItemId++,
        x: player.x + player.facing * 18,
        y: 22,
        z: player.z,
        vx: player.facing * 235,
        vy: 15,
        kind: 'snackBox',
        text: '零食大礼包!',
        damage: 26,
        life: 1.4,
        fromEnemy: false,
        pierce: true,
        hitIds: new Set<number>(),
      });
      particles.spawnSnackExplosion(player.x + player.facing * 18, 22, player.z);
    } else if (weapon === 'examPapers') {
      // 3-way fan of fluttering exam papers!
      const zSpreads = [-16, 0, 16];
      for (const dz of zSpreads) {
        this.projectiles.push({
          id: this.nextItemId++,
          x: player.x + player.facing * 16,
          y: 22,
          z: Math.max(158, Math.min(246, player.z + dz)),
          vx: player.facing * 245,
          vy: 0,
          kind: 'examFan',
          text: '模拟卷!',
          damage: 16,
          life: 1.0,
          fromEnemy: false,
          pierce: false,
          hitIds: new Set<number>(),
        });
      }
      particles.spawnPaperStorm(player.x + player.facing * 16, 22, player.z, 14);
    }
  }

  public checkPerfectDodge(
    player: Player,
    enemies: Enemy[],
    particles: ParticleSystem,
    events: CombatEvents,
  ): boolean {
    let danger = false;
    for (const e of enemies) {
      if (e.state === 'windup' || e.state === 'attack') {
        if (Math.abs(e.x - player.x) < 78 && Math.abs(e.z - player.z) < 28) {
          danger = true;
          break;
        }
      }
    }
    if (!danger) {
      for (const p of this.projectiles) {
        if (p.fromEnemy && Math.abs(p.x - player.x) < 48 && Math.abs(p.z - player.z) < 22) {
          danger = true;
          break;
        }
      }
    }
    if (!danger) return false;

    this.perfectDodgeSlowTimer = 0.42;
    player.addRage(35);
    player.counterBuffTimer = 2.6;
    this.addScore(100);
    particles.spawnHitSpark(player.x, 26, player.z, true);
    particles.spawnText(player.x, player.z - 52, '极限闪避! +35发疯', '#ffe066', 1.2, 1.3);
    events.onPerfectDodge?.();
    events.onScreenShake(3, 0.1);
    return true;
  }

  public update(
    dt: number,
    player: Player,
    enemies: Enemy[],
    props: StageProp[],
    destructibles: DestructibleProp[],
    particles: ParticleSystem,
    events: CombatEvents,
  ): void {
    // Combo decay
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.comboCount = 0;
        this.lastMilestone = 0;
      }
    }
    if (this.perfectDodgeSlowTimer > 0) {
      this.perfectDodgeSlowTimer = Math.max(0, this.perfectDodgeSlowTimer - dt);
    }
    if (this.cutInTimer > 0) {
      this.cutInTimer = Math.max(0, this.cutInTimer - dt);
      if (this.cutInTimer === 0) {
        this.cutInText = null;
        this.cutInSub = null;
        this.cutInBossKind = null;
      }
    }

    // 1. Auto-clinch grab when walking closely into an enemy (Final Fight style — works with any weapon!)
    if (
      player.state === 'walk' &&
      player.y === 0 &&
      player.grabTargetId === null &&
      player.grabCooldown <= 0
    ) {
      for (const e of enemies) {
        if (
          (e.state === 'idle' || e.state === 'approach' || e.state === 'hurt') &&
          Math.abs(player.x - e.x) < 25 &&
          Math.abs(player.z - e.z) < 15
        ) {
          player.facing = e.x >= player.x ? 1 : -1;
          player.startGrab(e.id);
          e.state = 'grabbed';
          e.isBeingPiledriven = false;
          e.facing = player.facing === 1 ? -1 : 1;
          e.x = player.x + player.facing * 18;
          e.z = player.z;
          e.say('喂！松开我衣领！', 1.1);
          particles.spawnHitSpark(e.x, 30, e.z, false);
          events.onGrab?.();
          break;
        }
      }
    }

    // Keep grabbed enemy pinned in front of player (or carried upside-down during Haggar Piledriver!)
    if (player.grabTargetId !== null) {
      const grabbed = enemies.find((e) => e.id === player.grabTargetId);
      if (!grabbed || grabbed.state === 'defeated' || grabbed.removed) {
        player.grabTargetId = null;
        if (player.state === 'grab' || player.state === 'piledriver') player.state = 'idle';
      } else if (player.state === 'piledriver') {
        grabbed.isBeingPiledriven = true;
        grabbed.x = player.x + player.facing * 10;
        grabbed.y = player.y + 8;
        grabbed.z = player.z;
      } else {
        grabbed.isBeingPiledriven = false;
        grabbed.x = player.x + player.facing * 18;
        grabbed.y = 0;
        grabbed.z = player.z;
      }
    }

    // 1b. Live Final Fight Human-Bowling collision for airborne thrown enemies!
    for (const thrown of enemies) {
      if (thrown.state !== 'thrown') continue;
      const dir: 1 | -1 = thrown.vx >= 0 ? 1 : -1;
      for (const other of enemies) {
        if (
          other.id === thrown.id ||
          thrown.thrownHitIds.has(other.id) ||
          !other.canBeHit()
        ) {
          continue;
        }
        if (Math.abs(other.x - thrown.x) < 28 && Math.abs(other.z - thrown.z) < 22) {
          thrown.thrownHitIds.add(other.id);
          if (other.takeHit(16, dir * 195, 130)) {
            this.addCombo(1, events.onComboMilestone);
            this.addScore(100);
            player.addRage(8);
            particles.spawnHitSpark(other.x, 26, other.z, true);
            particles.spawnText(other.x, other.z - 46, '保龄球撞飞 +100', '#ffe066', 1.05, 0.9);
            events.onHit(true, 'fists');
            events.onScreenShake(4, 0.12);
            if (other.hp <= 0) {
              this.handleEnemyDefeat(other, false, props, particles, events);
            }
          }
        }
      }
    }

    // 2. Player active hitbox vs enemies, destructible props, AND Giant Pointer projectile deflection!
    if (player.activeHitbox) {
      const hb = player.activeHitbox;

      // 2a. Giant Pointer baseball deflection of enemy projectiles!
      if (hb.weapon === 'giantPointer') {
        for (const p of this.projectiles) {
          if (
            p.fromEnemy &&
            p.x >= hb.x - 10 &&
            p.x <= hb.x + hb.width + 10 &&
            Math.abs(p.z - hb.z) <= 26
          ) {
            p.fromEnemy = false;
            p.reflected = true;
            p.vx = -p.vx * 2.2;
            p.damage = 30;
            p.life = 1.6;
            p.text = '全垒打反弹!';
            p.hitIds = new Set<number>();
            this.addScore(150);
            this.addCombo(1, events.onComboMilestone);
            player.addRage(18);
            particles.spawnHitSpark(p.x, 24, p.z, true);
            particles.spawnText(p.x, p.z - 42, '全垒打反弹 +150', '#ffe066', 1.15, 1.2);
            events.onDeflect?.();
            events.onHitstop(0.08);
            events.onScreenShake(5, 0.14);
          }
        }
      }

      // 2b. Destructible scene props (water coolers & supply boxes!)
      for (const prop of destructibles) {
        if (prop.broken) continue;
        const propKey = -1000 - destructibles.indexOf(prop);
        if (hb.hitIds.has(propKey)) continue;
        if (
          Math.abs(hb.z - prop.z) <= 22 &&
          hb.x + hb.width >= prop.x - 14 &&
          hb.x <= prop.x + 14
        ) {
          hb.hitIds.add(propKey);
          prop.hp -= 1;
          prop.shakeTimer = 0.2;
          particles.spawnHitSpark(prop.x, 22, prop.z, false);
          events.onHit(false, hb.weapon);
          if (prop.hp <= 0) {
            prop.broken = true;
            this.spawnPickup(prop.drop, prop.x, prop.z, 20);
            if (prop.kind === 'waterCooler') {
              particles.spawnGlassShatter(prop.x, 16, prop.z);
            } else {
              particles.spawnPaperStorm(prop.x, 18, prop.z, 12);
            }
            particles.spawnText(prop.x, prop.z - 40, '砸出补给!', '#7bdff2', 1.0, 1.0);
            events.onPropBreak?.();
            events.onScreenShake(3.5, 0.12);
          }
        }
      }

      // 2c. Hit enemies
      for (const e of enemies) {
        if (hb.hitIds.has(e.id) || !e.canBeHit()) continue;
        if (this.isHitInRange(hb, e)) {
          hb.hitIds.add(e.id);
          const stun = hb.weapon === 'ductTape' ? 0.75 : 0;
          const mute = hb.weapon === 'ductTape' ? 5.0 : 0;
          const didHit = e.takeHit(hb.damage, hb.knockbackX, hb.launchY, stun, mute);
          if (didHit) {
            if (player.counterBuffTimer > 0) {
              player.counterBuffTimer = 0;
              particles.spawnText(e.x, e.z - 54, '极限反击暴击!', '#ffe066', 1.15, 0.9);
            }
            this.addCombo(1, events.onComboMilestone);
            player.addRage(hb.isHeavy ? 14 : 9);
            particles.spawnHitSpark(e.x, e.y + 24, e.z, hb.isHeavy);
            if (hb.weapon === 'snackBox') particles.spawnSnackExplosion(e.x, e.y + 24, e.z);
            if (hb.weapon === 'examPapers') particles.spawnPaperStorm(e.x, e.y + 24, e.z, 10);
            if (hb.weapon === 'ductTape') {
              particles.spawnTapeBurst(e.x, e.y + 24, e.z);
              events.onTapeMute?.();
            }

            events.onHit(hb.isHeavy, hb.weapon);
            events.onHitstop(hb.hitstop);
            events.onScreenShake(hb.isHeavy ? 4.5 : 2, hb.isHeavy ? 0.14 : 0.08);

            if (e.hp <= 0) {
              this.handleEnemyDefeat(e, false, props, particles, events);
            }
          }
        }
      }
    }

    // 3. Projectiles (both enemy attacks AND player weapon specials / reflected balls!)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.fromEnemy) {
        if (
          Math.abs(p.x - player.x) < 16 &&
          Math.abs(p.z - player.z) < 14 &&
          player.y < 32
        ) {
          const knockDir: 1 | -1 = p.vx >= 0 ? 1 : -1;
          if (player.takeDamage(p.damage, knockDir)) {
            particles.spawnHitSpark(player.x, 22, player.z, false);
            events.onPlayerHurt();
            events.onScreenShake(3, 0.12);
          }
          this.projectiles.splice(i, 1);
        }
      } else {
        // Player thrown snackBox / examFan / reflected projectile hits enemies!
        let consumed = false;
        for (const e of enemies) {
          if (!e.canBeHit()) continue;
          if (p.hitIds?.has(e.id)) continue;
          if (Math.abs(p.x - e.x) < 22 && Math.abs(p.z - e.z) < 20) {
            p.hitIds?.add(e.id);
            const kb = (p.vx >= 0 ? 1 : -1) * (p.kind === 'snackBox' || p.reflected ? 210 : 120);
            const launch = p.kind === 'snackBox' || p.reflected ? 135 : 0;
            if (e.takeHit(p.damage, kb, launch)) {
              this.addCombo(1, events.onComboMilestone);
              player.addRage(10);
              particles.spawnHitSpark(e.x, 24, e.z, true);
              if (p.kind === 'snackBox') particles.spawnSnackExplosion(e.x, 24, e.z);
              if (p.kind === 'examFan') particles.spawnPaperStorm(e.x, 24, e.z, 8);
              events.onHit(true, p.kind === 'snackBox' ? 'snackBox' : 'examPapers');
              events.onScreenShake(3.5, 0.1);
              if (e.hp <= 0) {
                this.handleEnemyDefeat(e, false, props, particles, events);
              }
            }
            if (!p.pierce) {
              consumed = true;
              break;
            }
          }
        }
        if (consumed) {
          this.projectiles.splice(i, 1);
        }
      }
    }

    // 4. Update & collect ground pickups (枸杞保温杯 / 冰美式 / 粉笔盒!)
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const item = this.pickups[i];
      item.life -= dt;
      item.bobPhase += dt * 5;
      if (item.y > 0 || item.vy > 0) {
        item.vy -= 560 * dt;
        item.y += item.vy * dt;
        if (item.y <= 0) {
          item.y = 0;
          item.vy = Math.abs(item.vy) > 60 ? Math.abs(item.vy) * 0.35 : 0;
        }
      }
      if (item.life <= 0) {
        this.pickups.splice(i, 1);
        continue;
      }

      if (Math.abs(item.x - player.x) < 22 && Math.abs(item.z - player.z) < 18 && player.y < 24) {
        if (item.kind === 'thermos') {
          player.hp = Math.min(player.maxHp, player.hp + 45);
          particles.spawnText(player.x, player.z - 44, '枸杞保温杯 +45 HP!', '#6bff95', 1.1, 1.3);
        } else if (item.kind === 'coffee') {
          player.speedBuffTimer = 8.0;
          particles.spawnText(player.x, player.z - 44, '冰美式! 极速8秒!', '#7bdff2', 1.15, 1.3);
        } else {
          player.addRage(40);
          this.addScore(150);
          particles.spawnText(player.x, player.z - 44, '粉笔盒 +40发疯 +150', '#ffe066', 1.1, 1.3);
        }
        events.onPickup?.(item.kind);
        this.pickups.splice(i, 1);
      }
    }
  }

  public executeGrabKnee(
    player: Player,
    enemy: Enemy,
    particles: ParticleSystem,
    events: CombatEvents,
    props: StageProp[],
  ): void {
    const didHit = enemy.takeHit(15, 0, 0);
    if (!didHit) return;
    enemy.state = enemy.hp > 0 ? 'grabbed' : 'defeated';
    this.addCombo(1);
    player.addRage(12);
    particles.spawnHitSpark(enemy.x, 20, enemy.z, true);
    events.onHit(true, 'fists');
    events.onHitstop(0.06);
    events.onScreenShake(3, 0.1);
    if (enemy.hp <= 0) {
      player.grabTargetId = null;
      this.handleEnemyDefeat(enemy, false, props, particles, events);
    }
  }

  public executeGrabThrow(
    player: Player,
    enemy: Enemy,
    allEnemies: Enemy[],
    particles: ParticleSystem,
    events: CombatEvents,
    props: StageProp[],
    throwDir: 1 | -1 = player.facing,
  ): void {
    const critMult = player.counterBuffTimer > 0 ? 1.5 : 1.0;
    const dmg = Math.round(26 * critMult);
    const isBackThrow = throwDir !== enemy.facing;

    enemy.x = player.x + throwDir * 12;
    enemy.launchThrown(throwDir * 305, 178, dmg);
    this.addCombo(1, events.onComboMilestone);
    this.addScore(150);
    player.addRage(18);

    particles.spawnSpriteFx('dust_puff', player.x, 4, player.z, 40, 0.26);
    particles.spawnHitSpark(enemy.x, 38, enemy.z, true);
    particles.spawnText(
      player.x,
      player.z - 54,
      isBackThrow ? '过肩背摔! +150' : '过肩抱摔! +150',
      '#ffe066',
      1.2,
      1.15,
    );
    events.onHit(true, 'fists');
    events.onHitstop(0.08);
    events.onScreenShake(5, 0.16);

    // Immediate close-range sweep for stacked enemies right next to the throw arc
    for (const other of allEnemies) {
      if (
        other.id !== enemy.id &&
        !enemy.thrownHitIds.has(other.id) &&
        other.canBeHit() &&
        Math.abs(other.z - enemy.z) < 22 &&
        Math.abs(other.x - (player.x + throwDir * 30)) < 34
      ) {
        enemy.thrownHitIds.add(other.id);
        other.takeHit(14, throwDir * 185, 120);
        this.addCombo(1, events.onComboMilestone);
        this.addScore(80);
        if (other.hp <= 0) {
          this.handleEnemyDefeat(other, false, props, particles, events);
        }
      }
    }

    if (enemy.hp <= 0) {
      this.handleEnemyDefeat(enemy, false, props, particles, events);
    }
  }

  public handleThrowLand(
    enemy: Enemy,
    particles: ParticleSystem,
    events: CombatEvents,
  ): void {
    particles.spawnSpriteFx('dust_puff', enemy.x, 4, enemy.z, 48, 0.3);
    particles.spawnHitSpark(enemy.x, 12, enemy.z, true);
    events.onSlam?.();
    events.onScreenShake(6, 0.18);
  }

  public startPiledriver(enemy: Enemy, particles: ParticleSystem): void {
    enemy.isBeingPiledriven = true;
    enemy.say('救命！要倒栽葱啦！', 1.1);
    particles.spawnSpriteFx('dust_puff', enemy.x, 4, enemy.z, 44, 0.28);
  }

  public executePiledriverSlam(
    player: Player,
    enemy: Enemy,
    allEnemies: Enemy[],
    particles: ParticleSystem,
    events: CombatEvents,
    props: StageProp[],
  ): void {
    enemy.isBeingPiledriven = false;
    enemy.y = 0;
    enemy.x = player.x + player.facing * 14;
    enemy.z = player.z;
    enemy.state = 'idle';
    enemy.takeHit(34, player.facing * 120, 155);

    this.addCombo(1, events.onComboMilestone);
    this.addScore(250);
    player.addRage(24);

    particles.spawnSpriteFx('ko_explosion', enemy.x, 14, enemy.z, 74, 0.36);
    particles.spawnSpriteFx('dust_puff', enemy.x, 4, enemy.z, 64, 0.34);
    particles.spawnText(player.x, player.z - 58, '旋风打桩抱摔! +250', '#ff9f1c', 1.3, 1.3);
    events.onSlam?.();
    events.onHitstop(0.11);
    events.onScreenShake(8, 0.24);

    // Final Fight Haggar Piledriver shockwave blasts all nearby enemies!
    for (const other of allEnemies) {
      if (other.id !== enemy.id && other.canBeHit()) {
        const dx = other.x - enemy.x;
        const dz = other.z - enemy.z;
        if (Math.abs(dx) < 82 && Math.abs(dz) < 38) {
          const pushDir: 1 | -1 = dx >= 0 ? 1 : -1;
          other.takeHit(18, pushDir * 175, 145);
          this.addCombo(1, events.onComboMilestone);
          this.addScore(100);
          particles.spawnHitSpark(other.x, 22, other.z, true);
          if (other.hp <= 0) {
            this.handleEnemyDefeat(other, false, props, particles, events);
          }
        }
      }
    }

    if (enemy.hp <= 0) {
      this.handleEnemyDefeat(enemy, false, props, particles, events);
    }
  }

  /**
   * Attempts to trigger an iconic video finisher (L key) on the closest eligible enemy!
   */
  public tryExecuteFinisher(
    player: Player,
    enemies: Enemy[],
    props: StageProp[],
    particles: ParticleSystem,
    events: CombatEvents,
  ): boolean {
    let bestTarget: Enemy | null = null;
    let bestDist = Infinity;

    for (const e of enemies) {
      if (e.state === 'defeated' || e.state === 'trashed' || e.removed) continue;
      const dist = Math.hypot(e.x - player.x, (e.z - player.z) * 1.6);
      const eligible = e.isFinisherReady() || player.rage >= player.maxRage;
      if (eligible && dist < 95 && dist < bestDist) {
        bestDist = dist;
        bestTarget = e;
      }
    }

    if (!bestTarget) return false;

    const target = bestTarget;
    const isBossKill = target.isFinisherReady() || target.hp <= 75;
    if (!target.isFinisherReady()) {
      player.rage = 0; // Spend full rage bar!
    } else {
      player.rage = Math.max(0, player.rage - 35);
    }

    player.facing = target.x >= player.x ? 1 : -1;
    player.startFinisherPose(0.45);
    target.finisherExecuted = true;

    // Bespoke video finisher choreography per Boss!
    let extraCombo = 3;
    let launchX = player.facing * 280;
    let launchY = 175;

    switch (target.kind) {
      case 'boss_snack_mom':
        target.specialOverlayTimer = 1.6;
        particles.spawnSnackExplosion(target.x, 30, target.z);
        break;
      case 'boss_blame_dad':
        particles.spawnPaperStorm(target.x, 26, target.z, 34);
        break;
      case 'boss_group_mom':
        target.specialOverlayTimer = 1.6;
        particles.spawnTapeBurst(target.x, 28, target.z);
        target.say('唔唔唔！！', 1.4);
        break;
      case 'boss_complaint_dad': {
        // Stuff him head-first into the green hallway trash bin!
        const bin = props.find((p) => p.kind === 'trashBin');
        if (bin && isBossKill) {
          bin.state = 'stuffed';
          target.x = bin.x;
          target.z = bin.z;
          target.hp = 0;
          target.state = 'trashed';
          particles.spawnHitSpark(bin.x, 28, bin.z, true);
        }
        break;
      }
      case 'boss_form_director': {
        extraCombo = 5;
        particles.spawnPaperStorm(target.x, 28, target.z, 40);
        const board = props.find((p) => p.kind === 'bulletinBoard');
        if (board && isBossKill) board.state = 'broken';
        break;
      }
      case 'boss_dean': {
        // Iconic 18-hit flurry kicking Dean straight through the glass exit doors!
        extraCombo = 18;
        launchX = 340;
        launchY = 165;
        const door = props.find((p) => p.kind === 'glassDoor');
        if (door && isBossKill) {
          door.state = 'broken';
          particles.spawnGlassShatter(door.x, 12, target.z);
        }
        break;
      }
      case 'boss_principal': {
        // Giant wooden pointer home-run over the retractable school gate!
        extraCombo = 3;
        player.weapon = 'giantPointer';
        launchX = 390;
        launchY = 230;
        particles.spawnPaperStorm(target.x, 28, target.z, 28);
        break;
      }
      default:
        particles.spawnHitSpark(target.x, 26, target.z, true);
        break;
    }

    this.addCombo(extraCombo, events.onComboMilestone);
    particles.spawnHitSpark(target.x, 26, target.z, true);
    events.onFinisher(target.kind);
    events.onHitstop(0.16);
    events.onScreenShake(7.5, 0.25);

    // Comic Cut-in Banner for named boss finishers!
    if (target.isBoss) {
      this.cutInText = target.profile.finisherLabel.split(' ')[0] + '！';
      this.cutInSub = `班主任专属处决 · ${target.profile.name}`;
      this.cutInBossKind = target.kind;
      this.cutInTimer = 0.78;
    }

    if (target.state !== 'trashed') {
      const dmg = isBossKill ? target.hp + 10 : 65;
      target.takeHit(dmg, launchX, launchY);
    }

    if (target.hp <= 0) {
      this.handleEnemyDefeat(target, true, props, particles, events);
    } else {
      particles.spawnText(target.x, target.z - 54, `发疯暴击!`, '#ff9f1c', 1.25, 1.0);
    }

    return true;
  }

  private handleEnemyDefeat(
    enemy: Enemy,
    wasFinisher: boolean,
    props: StageProp[],
    particles: ParticleSystem,
    events: CombatEvents,
  ): void {
    // Trigger environmental props even if defeated via normal combo!
    if (enemy.kind === 'boss_complaint_dad') {
      const bin = props.find((p) => p.kind === 'trashBin');
      if (bin && bin.state === 'intact') {
        bin.state = 'stuffed';
        enemy.state = 'trashed';
      }
    } else if (enemy.kind === 'boss_form_director') {
      const board = props.find((p) => p.kind === 'bulletinBoard');
      if (board) board.state = 'broken';
      particles.spawnPaperStorm(enemy.x, 24, enemy.z, 26);
    } else if (enemy.kind === 'boss_dean') {
      const door = props.find((p) => p.kind === 'glassDoor');
      if (door && door.state !== 'broken') {
        door.state = 'broken';
        particles.spawnGlassShatter(door.x, 12, enemy.z);
      }
    } else if (enemy.kind === 'boss_snack_mom') {
      particles.spawnSnackExplosion(enemy.x, 26, enemy.z);
    }

    const bonus = wasFinisher ? Math.round(enemy.profile.score * 0.5) : 0;
    this.addScore(enemy.profile.score + bonus);

    const popupColor = enemy.isBoss ? '#ffe066' : '#a8e6cf';
    particles.spawnText(
      enemy.x,
      enemy.z - 48,
      enemy.profile.finisherLabel,
      popupColor,
      enemy.isBoss ? 1.35 : 1.0,
      1.6,
    );

    events.onEnemyDefeated(enemy, wasFinisher);
  }

  public getWeaponLabel(id: Player['weapon']): string {
    return WEAPONS[id].name;
  }
}
