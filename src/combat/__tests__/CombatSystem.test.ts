import { describe, expect, it, vi } from 'vitest';
import { CombatEvents, CombatSystem } from '../CombatSystem';
import { ParticleSystem } from '../../effects/ParticleSystem';
import { Enemy } from '../../entities/Enemy';
import { Player } from '../../entities/Player';
import { DestructibleProp, Hitbox, StageProp } from '../../game/types';

function makeEvents(): CombatEvents {
  return {
    onHit: vi.fn(),
    onFinisher: vi.fn(),
    onEnemyDefeated: vi.fn(),
    onPlayerHurt: vi.fn(),
    onScreenShake: vi.fn(),
    onHitstop: vi.fn(),
  };
}

describe('CombatSystem', () => {
  it('checks 2.5D X and Z depth tolerance accurately', () => {
    const combat = new CombatSystem();
    const enemy = new Enemy('boss_snack_mom', 150, 200);
    const hb: Hitbox = {
      x: 130,
      y: 0,
      z: 205,
      width: 36,
      height: 30,
      zDepth: 20,
      damage: 15,
      knockbackX: 120,
      launchY: 0,
      hitstop: 0.05,
      isHeavy: false,
      weapon: 'fists',
      hitIds: new Set(),
    };

    expect(combat.isHitInRange(hb, enemy)).toBe(true);

    // Move enemy outside Z-lane depth tolerance
    enemy.z = 240;
    expect(combat.isHitInRange(hb, enemy)).toBe(false);
  });

  it('tracks combo count, maxCombo, and decays combo after timeout', () => {
    const combat = new CombatSystem();
    const player = new Player();
    const particles = new ParticleSystem();
    const events = makeEvents();

    combat.addCombo(5);
    combat.addCombo(3);
    expect(combat.comboCount).toBe(8);
    expect(combat.maxCombo).toBe(8);

    // Advance past combo decay timer (2.6s)
    combat.update(3.0, player, [], [], [], particles, events);
    expect(combat.comboCount).toBe(0);
    expect(combat.maxCombo).toBe(8);
  });

  it('triggers bespoke Complaint Dad trash-bin finisher when boss is low HP', () => {
    const combat = new CombatSystem();
    const player = new Player();
    player.x = 1540;
    player.z = 175;

    const dad = new Enemy('boss_complaint_dad', 1580, 175);
    dad.hp = 20; // below 32% finisher threshold
    expect(dad.isFinisherReady()).toBe(true);

    const props: StageProp[] = [
      { id: 'bin', kind: 'trashBin', x: 1585, z: 168, state: 'intact' },
    ];
    const particles = new ParticleSystem();
    const events = makeEvents();

    const triggered = combat.tryExecuteFinisher(player, [dad], props, particles, events);
    expect(triggered).toBe(true);
    expect(props[0].state).toBe('stuffed');
    expect(dad.state).toBe('trashed');
    expect(combat.score).toBe(600); // 400 base + 50% finisher bonus
    expect(events.onFinisher).toHaveBeenCalledWith('boss_complaint_dad');
  });

  it('shatters glass door and adds 18-hit combo on Dean finisher', () => {
    const combat = new CombatSystem();
    const player = new Player();
    player.x = 2480;
    player.z = 200;

    const dean = new Enemy('boss_dean', 2520, 200);
    dean.hp = 30;
    const props: StageProp[] = [
      { id: 'door', kind: 'glassDoor', x: 2568, z: 158, state: 'intact' },
    ];
    const particles = new ParticleSystem();
    const events = makeEvents();

    const triggered = combat.tryExecuteFinisher(player, [dean], props, particles, events);
    expect(triggered).toBe(true);
    expect(props[0].state).toBe('broken');
    expect(combat.comboCount).toBe(18);
    expect(combat.score).toBe(1200); // 800 + 400 finisher bonus
    expect(combat.cutInText).toBe('绩效免谈！');
  });

  it('triggers Perfect Dodge slow-mo, +35 rage, and counter buff when dodging near windup enemy', () => {
    const combat = new CombatSystem();
    const player = new Player();
    player.x = 200;
    player.z = 200;
    player.rage = 20;

    const enemy = new Enemy('boss_snack_mom', 240, 200);
    enemy.state = 'windup';
    const particles = new ParticleSystem();
    const events = makeEvents();

    const triggered = combat.checkPerfectDodge(player, [enemy], particles, events);
    expect(triggered).toBe(true);
    expect(combat.perfectDodgeSlowTimer).toBeGreaterThan(0.3);
    expect(player.rage).toBe(55);
    expect(player.counterBuffTimer).toBeGreaterThan(2.0);
  });

  it('reflects enemy projectiles with Giant Pointer and awards +150 score', () => {
    const combat = new CombatSystem();
    const player = new Player();
    player.x = 300;
    player.z = 200;
    player.weapon = 'giantPointer';
    player.activeHitbox = {
      x: 308,
      y: 0,
      z: 200,
      width: 72,
      height: 32,
      zDepth: 22,
      damage: 34,
      knockbackX: 280,
      launchY: 195,
      hitstop: 0.12,
      isHeavy: true,
      weapon: 'giantPointer',
      hitIds: new Set(),
    };
    combat.projectiles.push({
      id: 99,
      x: 340,
      y: 22,
      z: 200,
      vx: -145,
      vy: 0,
      kind: 'report',
      text: '差6分!',
      damage: 12,
      life: 1.5,
      fromEnemy: true,
    });

    const particles = new ParticleSystem();
    const events = makeEvents();
    combat.update(0.016, player, [], [], [], particles, events);

    expect(combat.projectiles[0].fromEnemy).toBe(false);
    expect(combat.projectiles[0].reflected).toBe(true);
    expect(combat.projectiles[0].vx).toBeGreaterThan(250);
    expect(combat.score).toBe(150);
  });

  it('smashes destructible water cooler into a thermos pickup that heals player HP', () => {
    const combat = new CombatSystem();
    const player = new Player();
    player.x = 600;
    player.z = 170;
    player.hp = 60;
    player.activeHitbox = {
      x: 608,
      y: 0,
      z: 170,
      width: 40,
      height: 28,
      zDepth: 22,
      damage: 15,
      knockbackX: 100,
      launchY: 0,
      hitstop: 0.05,
      isHeavy: false,
      weapon: 'fists',
      hitIds: new Set(),
    };
    const destructibles: DestructibleProp[] = [
      { id: 'd2', kind: 'waterCooler', x: 630, z: 170, hp: 1, maxHp: 2, drop: 'thermos', shakeTimer: 0, broken: false },
    ];
    const particles = new ParticleSystem();
    const events = makeEvents();

    combat.update(0.016, player, [], [], destructibles, particles, events);
    expect(destructibles[0].broken).toBe(true);
    expect(combat.pickups.length).toBe(1);
    expect(combat.pickups[0].kind).toBe('thermos');

    // Walk onto pickup to heal +45 HP
    player.x = 630;
    player.activeHitbox = null;
    combat.update(0.016, player, [], [], destructibles, particles, events);
    expect(combat.pickups.length).toBe(0);
    expect(player.hp).toBe(105);
  });

  it('executes Final Fight directional shoulder throw with live human-bowling collisions', () => {
    const combat = new CombatSystem();
    const player = new Player();
    player.x = 200;
    player.z = 220;
    player.facing = 1;

    const victim = new Enemy('minion_phone', 218, 220);
    victim.state = 'grabbed';
    const bystander = new Enemy('minion_paper', 275, 220);
    bystander.state = 'idle';
    const initialBystanderHp = bystander.hp;

    const particles = new ParticleSystem();
    const events = makeEvents();

    combat.executeGrabThrow(player, victim, [victim, bystander], particles, events, [], 1);
    expect(victim.state).toBe('thrown');
    expect(victim.vx).toBeGreaterThan(250);

    // Advance physics frames until thrown victim bowls into bystander
    for (let i = 0; i < 18; i++) {
      victim.update(0.016, player.x, player.z, 0, 600, {
        onMeleeAttack: () => {},
        onSpawnProjectile: () => {},
      });
      combat.update(0.016, player, [victim, bystander], [], [], particles, events);
    }

    expect(bystander.hp).toBeLessThan(initialBystanderHp);
    expect(combat.comboCount).toBeGreaterThanOrEqual(2);
  });

  it('executes Final Fight Haggar Spinning Piledriver slam with AoE shockwave', () => {
    const combat = new CombatSystem();
    const player = new Player();
    player.x = 220;
    player.z = 220;
    player.facing = 1;

    const victim = new Enemy('boss_blame_dad', 238, 220);
    const nearby = new Enemy('minion_phone', 275, 224);
    const victimHp0 = victim.hp;
    const nearbyHp0 = nearby.hp;

    const particles = new ParticleSystem();
    const events = makeEvents();

    combat.executePiledriverSlam(player, victim, [victim, nearby], particles, events, []);
    expect(victim.hp).toBe(victimHp0 - 34);
    expect(nearby.hp).toBeLessThan(nearbyHp0);
    expect(combat.score).toBeGreaterThanOrEqual(350);
  });
});
