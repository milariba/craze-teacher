import {
  HALLWAY_END_X,
  LOGICAL_WIDTH,
  OFFICE_END_X,
  WAVES,
  WEAPONS,
  WORLD_WIDTH,
} from '../game/constants';
import { DestructibleProp, StageProp, WaveDef, WaveEnemySpawn, WeaponId, ZoneId } from '../game/types';
import { Enemy } from '../entities/Enemy';
import { Player } from '../entities/Player';

export interface StageCallbacks {
  onWaveStart: (wave: WaveDef) => void;
  onWaveClear: (wave: WaveDef) => void;
  onWantedChange: (stars: number, cleared: boolean) => void;
  onWeaponUnlocked: (weapon: WeaponId, label: string) => void;
  onVictoryStart: () => void;
  onTwistTrigger: () => void;
}

interface PendingSpawn {
  spawn: WaveEnemySpawn;
  baseX: number;
  timer: number;
}

export class StageManager {
  public camX = 0;
  public currentWaveIndex = 0;
  public waveActive = false;
  public arenaMinX = 0;
  public arenaMaxX = WORLD_WIDTH;
  public wantedStars = 0;
  public showGoArrow = false;
  public goBlinkTimer = 0;

  public wantedClearedTimer = 0;
  public toastText: string | null = null;
  public toastTimer = 0;

  // Cyber Steel-inspired Stage Briefing Card state (non-blocking & skippable)
  public activeBriefing: WaveDef | null = null;
  public briefingTimer = 0;
  public readonly briefingDuration = 2.2;

  public props: StageProp[] = [];
  public destructibles: DestructibleProp[] = [];
  public victoryActive = false;
  public victoryElapsed = 0;
  public showTwistAlert = false;
  public elapsedPlayTime = 0;

  private pendingSpawns: PendingSpawn[] = [];
  private twistFired = false;

  constructor() {
    this.reset();
  }

  public reset(): void {
    this.camX = 0;
    this.currentWaveIndex = 0;
    this.waveActive = false;
    this.arenaMinX = 0;
    this.arenaMaxX = 3250; // locked behind school gate until victory!
    this.wantedStars = 0;
    this.showGoArrow = false;
    this.goBlinkTimer = 0;
    this.wantedClearedTimer = 0;
    this.toastText = null;
    this.toastTimer = 0;
    this.activeBriefing = null;
    this.briefingTimer = 0;
    this.pendingSpawns = [];
    this.victoryActive = false;
    this.victoryElapsed = 0;
    this.showTwistAlert = false;
    this.twistFired = false;
    this.elapsedPlayTime = 0;

    this.props = [
      { id: 'bin', kind: 'trashBin', x: 1585, z: 198, state: 'intact' },
      { id: 'board', kind: 'bulletinBoard', x: 2045, z: 194, state: 'intact' },
      { id: 'door', kind: 'glassDoor', x: HALLWAY_END_X - 12, z: 194, state: 'intact' },
      { id: 'gate', kind: 'schoolGate', x: 3270, z: 194, state: 'intact', openProgress: 0 },
    ];

    // Destructible campus props firmly planted on the walkable floor lane (Z_MIN=194..Z_MAX=254)!
    this.destructibles = [
      { id: 'd1', kind: 'supplyBox', x: 320, z: 206, hp: 2, maxHp: 2, drop: 'coffee', shakeTimer: 0, broken: false },
      { id: 'd2', kind: 'waterCooler', x: 630, z: 200, hp: 2, maxHp: 2, drop: 'thermos', shakeTimer: 0, broken: false },
      { id: 'd3', kind: 'supplyBox', x: 1050, z: 236, hp: 2, maxHp: 2, drop: 'chalk', shakeTimer: 0, broken: false },
      { id: 'd4', kind: 'waterCooler', x: 1710, z: 202, hp: 2, maxHp: 2, drop: 'thermos', shakeTimer: 0, broken: false },
      { id: 'd5', kind: 'supplyBox', x: 2260, z: 236, hp: 2, maxHp: 2, drop: 'coffee', shakeTimer: 0, broken: false },
      { id: 'd6', kind: 'waterCooler', x: 2940, z: 204, hp: 2, maxHp: 2, drop: 'thermos', shakeTimer: 0, broken: false },
      { id: 'd7', kind: 'supplyBox', x: 3120, z: 240, hp: 2, maxHp: 2, drop: 'chalk', shakeTimer: 0, broken: false },
    ];
  }

  public getCurrentZone(playerX: number): ZoneId {
    if (playerX < OFFICE_END_X) return 'office';
    if (playerX < HALLWAY_END_X) return 'hallway';
    return 'gate';
  }

  public getZoneDisplayName(playerX: number): string {
    const z = this.getCurrentZone(playerX);
    if (z === 'office') return '场景 1/3 · 夕阳办公室';
    if (z === 'hallway') return '场景 2/3 · 教学楼走廊';
    return '场景 3/3 · 校门口操场';
  }

  public showToast(msg: string, duration = 2.6): void {
    this.toastText = msg;
    this.toastTimer = duration;
  }

  public notifyBossDefeated(
    enemy: Enemy,
    player: Player,
    callbacks: StageCallbacks,
  ): void {
    if (!enemy.isBoss) return;

    if (enemy.profile.unlocksWeapon) {
      const wid = enemy.profile.unlocksWeapon;
      if (player.unlockWeapon(wid)) {
        const label = `解锁道具「${WEAPONS[wid].name}」! 按 Q 打开轮盘`;
        this.showToast(label, 3.0);
        callbacks.onWeaponUnlocked(wid, label);
      }
    }

    if (enemy.profile.isFinalBoss) {
      this.wantedStars = 0;
      this.wantedClearedTimer = 3.2;
      callbacks.onWantedChange(0, true);
    } else if (enemy.profile.wantedAfter > this.wantedStars) {
      this.wantedStars = enemy.profile.wantedAfter;
      callbacks.onWantedChange(this.wantedStars, false);
    }
  }

  public update(
    dt: number,
    player: Player,
    enemies: Enemy[],
    callbacks: StageCallbacks,
  ): void {
    if (!this.victoryActive) {
      this.elapsedPlayTime += dt;
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastText = null;
    }
    if (this.briefingTimer > 0) {
      this.briefingTimer = Math.max(0, this.briefingTimer - dt);
      if (this.briefingTimer <= 0) {
        this.activeBriefing = null;
      }
    }
    if (this.wantedClearedTimer > 0) {
      this.wantedClearedTimer = Math.max(0, this.wantedClearedTimer - dt);
    }
    if (this.showGoArrow) {
      this.goBlinkTimer += dt;
    }
    for (const d of this.destructibles) {
      if (d.shakeTimer > 0) d.shakeTimer = Math.max(0, d.shakeTimer - dt);
    }

    // Handle Victory sequence & 2.5s Twist Alert!
    if (this.victoryActive) {
      this.victoryElapsed += dt;
      const gate = this.props.find((p) => p.kind === 'schoolGate');
      if (gate) {
        gate.state = 'open';
        gate.openProgress = Math.min(1, (gate.openProgress ?? 0) + dt * 0.85);
      }
      // Pan camera nicely toward sunset & open gate
      const targetCam = Math.min(WORLD_WIDTH - LOGICAL_WIDTH, 3030);
      this.camX += (targetCam - this.camX) * Math.min(1, dt * 2.5);
      if (this.victoryElapsed >= 2.5 && !this.twistFired) {
        this.twistFired = true;
        this.showTwistAlert = true;
        callbacks.onTwistTrigger();
      }
      return;
    }

    // Process delayed spawns within active wave
    for (let i = this.pendingSpawns.length - 1; i >= 0; i--) {
      const ps = this.pendingSpawns[i];
      ps.timer -= dt;
      if (ps.timer <= 0) {
        enemies.push(new Enemy(ps.spawn.kind, ps.baseX + ps.spawn.offsetX, ps.spawn.z));
        this.pendingSpawns.splice(i, 1);
      }
    }

    // Check if next wave should trigger
    if (!this.waveActive && this.currentWaveIndex < WAVES.length) {
      const nextWave = WAVES[this.currentWaveIndex];
      if (player.x >= nextWave.triggerX) {
        this.startWave(nextWave, player, enemies, callbacks);
      }
    }

    // Check if current wave is cleared
    if (this.waveActive) {
      const activeEnemies = enemies.filter(
        (e) => !e.removed && e.state !== 'defeated' && e.state !== 'trashed',
      );
      if (activeEnemies.length === 0 && this.pendingSpawns.length === 0) {
        const clearedWave = WAVES[this.currentWaveIndex];
        this.waveActive = false;
        this.currentWaveIndex += 1;

        // Heal a little between waves for crisp arcade pacing!
        player.hp = Math.min(player.maxHp, player.hp + 26);

        if (this.currentWaveIndex >= WAVES.length) {
          // Final boss Principal defeated -> Victory!
          this.victoryActive = true;
          this.showGoArrow = false;
          this.arenaMinX = 2700;
          this.arenaMaxX = WORLD_WIDTH;
          player.state = 'victory';
          callbacks.onWaveClear(clearedWave);
          callbacks.onVictoryStart();
          return;
        } else {
          this.arenaMinX = Math.max(0, this.camX);
          this.arenaMaxX = 3250;
          this.showGoArrow = true;
          this.goBlinkTimer = 0;
          callbacks.onWaveClear(clearedWave);
        }
      }
    }

    // Smooth camera tracking
    let targetCamX = player.x - LOGICAL_WIDTH * 0.36;
    if (this.waveActive) {
      const w = WAVES[this.currentWaveIndex];
      targetCamX = Math.max(w.lockMinX, Math.min(w.lockMaxX - LOGICAL_WIDTH, targetCamX));
    } else {
      targetCamX = Math.max(this.camX, Math.min(WORLD_WIDTH - LOGICAL_WIDTH, targetCamX));
      this.arenaMinX = Math.max(0, this.camX);
    }
    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 7);
  }

  public skipBriefing(): void {
    this.briefingTimer = 0;
    this.activeBriefing = null;
  }

  private startWave(
    wave: WaveDef,
    player: Player,
    enemies: Enemy[],
    callbacks: StageCallbacks,
  ): void {
    this.waveActive = true;
    this.showGoArrow = false;
    this.arenaMinX = wave.lockMinX;
    this.arenaMaxX = wave.lockMaxX;
    this.activeBriefing = wave;
    this.briefingTimer = this.briefingDuration;

    if (wave.unlocksWeaponOnStart) {
      const wid = wave.unlocksWeaponOnStart;
      player.unlockWeapon(wid);
      player.weapon = wid;
      const label = `校门口神器解锁：「${WEAPONS[wid].name}」已装备！`;
      this.showToast(label, 3.4);
      callbacks.onWeaponUnlocked(wid, label);
    }

    for (const sp of wave.spawns) {
      if (sp.delay && sp.delay > 0) {
        this.pendingSpawns.push({ spawn: sp, baseX: wave.lockMinX, timer: sp.delay });
      } else {
        enemies.push(new Enemy(sp.kind, wave.lockMinX + sp.offsetX, sp.z));
      }
    }

    callbacks.onWaveStart(wave);
  }

  public revivePlayerInWave(player: Player): void {
    player.hp = player.maxHp;
    player.rage = 50;
    player.state = 'idle';
    player.invulnTimer = 2.0;
    player.y = 0;
    player.vy = 0;
  }
}
