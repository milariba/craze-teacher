export type GameMode = 'title' | 'playing' | 'paused' | 'gameover' | 'victory';

export type PlayStyle = 'story' | 'endless';

export interface EndlessRecord {
  bestWave: number;
  bestScore: number;
  bestCombo: number;
}

export type WeaponId =
  | 'fists'
  | 'snackBox'
  | 'examPapers'
  | 'ductTape'
  | 'giantPointer';

export type EnemyKind =
  | 'minion_phone'
  | 'minion_paper'
  | 'minion_chat'
  | 'boss_snack_mom'
  | 'boss_blame_dad'
  | 'boss_group_mom'
  | 'boss_complaint_dad'
  | 'boss_form_director'
  | 'boss_dean'
  | 'boss_principal';

export type PlayerState =
  | 'idle'
  | 'walk'
  | 'dash'
  | 'jump'
  | 'attack1'
  | 'attack2'
  | 'attack3'
  | 'kick'
  | 'jumpKick'
  | 'weaponSwing'
  | 'grab'
  | 'grabKnee'
  | 'grabThrow'
  | 'piledriver'
  | 'finisher'
  | 'hurt'
  | 'knockdown'
  | 'victory';

export type EnemyState =
  | 'intro'
  | 'idle'
  | 'approach'
  | 'retreat'
  | 'windup'
  | 'attack'
  | 'hurt'
  | 'grabbed'
  | 'thrown'
  | 'knockdown'
  | 'finisherVictim'
  | 'defeated'
  | 'trashed'; // Complaint Dad stuffed head-first into green trash bin!

export type ZoneId = 'office' | 'hallway' | 'gate';

export interface WeaponDef {
  id: WeaponId;
  name: string;
  shortName: string;
  damageBonus: number;
  rangeBonus: number;
  knockback: number;
  description: string;
  color: string;
  accent: string;
}

export interface BossProfile {
  kind: EnemyKind;
  name: string;
  tagColor: string;
  zone: ZoneId;
  maxHp: number;
  score: number;
  finisherLabel: string;
  introLine: string;
  hurtLines: string[];
  wantedAfter: number; // 0-5 (0 means cleared after Principal!)
  unlocksWeapon?: WeaponId;
  isFinalBoss?: boolean;
  speed: number;
  attackDamage: number;
  attackRange: number;
  projectile?: 'chat' | 'paper' | 'report';
  scale: number;
}

export interface WaveEnemySpawn {
  kind: EnemyKind;
  offsetX: number; // relative to wave camera left
  z: number;
  delay?: number; // seconds after wave start
}

export interface WaveDef {
  id: number;
  zone: ZoneId;
  stageTitle: string;
  stageSubtitle: string;
  tacticalTip: string;
  triggerX: number;
  lockMinX: number;
  lockMaxX: number;
  bossKind: EnemyKind;
  unlocksWeaponOnStart?: WeaponId;
  spawns: WaveEnemySpawn[];
}

export interface Hitbox {
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  zDepth: number;
  damage: number;
  knockbackX: number;
  launchY: number;
  hitstop: number;
  isHeavy: boolean;
  isFinisher?: boolean;
  weapon: WeaponId;
  hitIds: Set<number>;
}

export type PickupKind = 'thermos' | 'coffee' | 'chalk';

export interface PickupItem {
  id: number;
  kind: PickupKind;
  x: number;
  y: number;
  z: number;
  vy: number;
  life: number;
  bobPhase: number;
}

export interface DestructibleProp {
  id: string;
  kind: 'waterCooler' | 'supplyBox';
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  drop: PickupKind;
  shakeTimer: number;
  broken: boolean;
}

export interface Projectile {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  kind: 'chat' | 'paper' | 'report' | 'snackBox' | 'examFan';
  text: string;
  damage: number;
  life: number;
  fromEnemy: boolean;
  pierce?: boolean;
  hitIds?: Set<number>;
  reflected?: boolean;
}

export interface StageProp {
  id: string;
  kind: 'trashBin' | 'bulletinBoard' | 'glassDoor' | 'schoolGate';
  x: number;
  z: number;
  state: 'intact' | 'stuffed' | 'broken' | 'open';
  openProgress?: number; // 0..1 for retractable gate
}

export interface InputSnapshot {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  punch: boolean;
  kick: boolean;
  jump: boolean;
  dash: boolean;
  finisher: boolean;
  wheel: boolean;
  pause: boolean;
  punchPressed: boolean;
  kickPressed: boolean;
  jumpPressed: boolean;
  dashPressed: boolean;
  finisherPressed: boolean;
  wheelPressed: boolean;
  pausePressed: boolean;
  confirmPressed: boolean;
  weaponDigit: number | null; // 1..5
}
