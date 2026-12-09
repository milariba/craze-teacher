import { LOGICAL_WIDTH, Z_MAX, Z_MIN } from '../game/constants';
import { DestructibleProp, EndlessRecord, EnemyKind } from '../game/types';
import { Enemy } from '../entities/Enemy';
import { Player } from '../entities/Player';

const STORAGE_KEY = 'craze_teacher_endless_best_v1';

const EXERCISE_TITLES = [
  '第一节 · 伸展运动',
  '第二节 · 扩胸运动',
  '第三节 · 踢腿运动',
  '第四节 · 体转运动',
  '第五节 · 腹背运动',
  '第六节 · 跳跃运动',
  '第七节 · 整理运动',
  '第八节 · 终极加练',
];

const BOSS_ROTATION: EnemyKind[] = [
  'boss_snack_mom',
  'boss_blame_dad',
  'boss_group_mom',
  'boss_complaint_dad',
  'boss_form_director',
  'boss_dean',
  'boss_principal',
];

const MINION_POOL: EnemyKind[] = ['minion_phone', 'minion_paper', 'minion_chat'];

interface PendingEndlessSpawn {
  kind: EnemyKind;
  x: number;
  z: number;
  timer: number;
  hpScale: number;
}

export class EndlessManager {
  public readonly arenaMinX = 0;
  public readonly arenaMaxX = LOGICAL_WIDTH; // Single compact dawn playground arena!
  public waveNumber = 0;
  public waveTitle = '';
  public waveRestTimer = 0;
  public elapsedTime = 0;
  public wantedStars = 1;
  public bannerText: string | null = null;
  public bannerTimer = 0;
  public isNewRecord = false;
  public record: EndlessRecord = { bestWave: 0, bestScore: 0, bestCombo: 0 };

  public destructibles: DestructibleProp[] = [];
  private pending: PendingEndlessSpawn[] = [];

  constructor() {
    this.record = this.loadRecord();
  }

  public reset(player: Player): void {
    this.waveNumber = 0;
    this.waveTitle = EXERCISE_TITLES[0];
    this.waveRestTimer = 0.6;
    this.elapsedTime = 0;
    this.wantedStars = 1;
    this.bannerText = '05:30 早操开始！全武器已解锁！';
    this.bannerTimer = 2.6;
    this.isNewRecord = false;
    this.pending = [];
    this.record = this.loadRecord();

    // Unlock all 5 iconic weapons right away in Endless Mode!
    player.reset();
    player.x = LOGICAL_WIDTH / 2;
    player.z = 222;
    player.unlockWeapon('snackBox');
    player.unlockWeapon('examPapers');
    player.unlockWeapon('ductTape');
    player.unlockWeapon('giantPointer');
    player.rage = 50;

    this.respawnPlaygroundProps();
  }

  public getWaveTitle(wave: number): string {
    if (wave <= 0) return EXERCISE_TITLES[0];
    if (wave <= EXERCISE_TITLES.length) return EXERCISE_TITLES[wave - 1];
    return `第${wave}节 · 无限早操加练`;
  }

  private respawnPlaygroundProps(): void {
    this.destructibles = [
      {
        id: `e_cool_${this.waveNumber}`,
        kind: 'waterCooler',
        x: 74,
        z: 200,
        hp: 2,
        maxHp: 2,
        drop: 'thermos',
        shakeTimer: 0,
        broken: false,
      },
      {
        id: `e_box_${this.waveNumber}`,
        kind: 'supplyBox',
        x: 406,
        z: 226,
        hp: 2,
        maxHp: 2,
        drop: this.waveNumber % 2 === 0 ? 'coffee' : 'chalk',
        shakeTimer: 0,
        broken: false,
      },
    ];
  }

  public update(
    dt: number,
    player: Player,
    enemies: Enemy[],
    onWaveStart: (wave: number) => void,
  ): void {
    this.elapsedTime += dt;
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerText = null;
    }
    for (const d of this.destructibles) {
      if (d.shakeTimer > 0) d.shakeTimer = Math.max(0, d.shakeTimer - dt);
    }

    // Flush delayed spawns
    for (let i = this.pending.length - 1; i >= 0; i--) {
      const ps = this.pending[i];
      ps.timer -= dt;
      if (ps.timer <= 0) {
        const e = new Enemy(ps.kind, ps.x, ps.z);
        e.maxHp = Math.round(e.maxHp * ps.hpScale);
        e.hp = e.maxHp;
        enemies.push(e);
        this.pending.splice(i, 1);
      }
    }

    const alive = enemies.filter(
      (e) => !e.removed && e.state !== 'defeated' && e.state !== 'trashed',
    );
    if (alive.length === 0 && this.pending.length === 0) {
      if (this.waveRestTimer <= 0) {
        this.waveRestTimer = 1.35;
        if (this.waveNumber > 0) {
          // Small breath of recovery between calisthenics sets
          player.hp = Math.min(player.maxHp, player.hp + 22);
          this.bannerText = `完成第 ${this.waveNumber} 节！准备下一节早操...`;
          this.bannerTimer = 1.3;
        }
      } else {
        this.waveRestTimer -= dt;
        if (this.waveRestTimer <= 0) {
          this.startNextWave(enemies, onWaveStart);
        }
      }
    }
  }

  public startNextWave(enemies: Enemy[], onWaveStart: (wave: number) => void): void {
    this.waveNumber += 1;
    this.waveTitle = this.getWaveTitle(this.waveNumber);
    this.wantedStars = Math.min(5, Math.max(1, Math.ceil(this.waveNumber / 1.5)));
    this.bannerText = `${this.waveTitle} · 开练！`;
    this.bannerTimer = 2.2;

    // Refresh playground supply props every 2 waves
    if (this.waveNumber % 2 === 1) {
      this.respawnPlaygroundProps();
    }

    const hpScale = 1 + (this.waveNumber - 1) * 0.1;
    const minionCount = Math.min(6, 2 + Math.floor(this.waveNumber * 0.7));

    for (let i = 0; i < minionCount; i++) {
      const fromLeft = i % 2 === 0;
      const kind = MINION_POOL[(this.waveNumber + i) % MINION_POOL.length];
      const z = Z_MIN + 14 + ((i * 23 + this.waveNumber * 11) % (Z_MAX - Z_MIN - 24));
      this.pending.push({
        kind,
        x: fromLeft ? 22 : LOGICAL_WIDTH - 22,
        z,
        timer: i * 0.45,
        hpScale,
      });
    }

    // Spawn 1 Named Boss every wave starting from Wave 2 (and DOUBLE Bosses at Wave 6+!)
    if (this.waveNumber >= 2) {
      const boss1 = BOSS_ROTATION[(this.waveNumber - 2) % BOSS_ROTATION.length];
      this.pending.push({
        kind: boss1,
        x: LOGICAL_WIDTH - 24,
        z: 204,
        timer: 0.7,
        hpScale,
      });
    }
    if (this.waveNumber >= 6 && this.waveNumber % 2 === 0) {
      const boss2 = BOSS_ROTATION[(this.waveNumber + 2) % BOSS_ROTATION.length];
      this.pending.push({
        kind: boss2,
        x: 24,
        z: 208,
        timer: 1.4,
        hpScale,
      });
    }

    // Spawn Wave 1's first enemy right away so arena isn't empty on frame 1
    if (this.pending.length > 0 && this.pending[0].timer === 0) {
      const first = this.pending.shift()!;
      const e = new Enemy(first.kind, first.x, first.z);
      e.maxHp = Math.round(e.maxHp * first.hpScale);
      e.hp = e.maxHp;
      enemies.push(e);
    }

    onWaveStart(this.waveNumber);
  }

  public commitRecord(score: number, maxCombo: number): EndlessRecord {
    const prev = this.loadRecord();
    let improved = false;
    const next: EndlessRecord = {
      bestWave: Math.max(prev.bestWave, this.waveNumber),
      bestScore: Math.max(prev.bestScore, score),
      bestCombo: Math.max(prev.bestCombo, maxCombo),
    };
    if (
      this.waveNumber > prev.bestWave ||
      score > prev.bestScore ||
      maxCombo > prev.bestCombo
    ) {
      improved = true;
    }
    this.isNewRecord = improved;
    this.record = next;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      }
    } catch {
      // ignore storage errors in private/sandbox contexts
    }
    return next;
  }

  public loadRecord(): EndlessRecord {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<EndlessRecord>;
          return {
            bestWave: Number(parsed.bestWave) || 0,
            bestScore: Number(parsed.bestScore) || 0,
            bestCombo: Number(parsed.bestCombo) || 0,
          };
        }
      }
    } catch {
      // ignore parse errors
    }
    return { bestWave: 0, bestScore: 0, bestCombo: 0 };
  }
}
