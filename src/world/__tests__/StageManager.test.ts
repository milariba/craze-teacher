import { describe, expect, it, vi } from 'vitest';
import { WAVES } from '../../game/constants';
import { Enemy } from '../../entities/Enemy';
import { Player } from '../../entities/Player';
import { StageCallbacks, StageManager } from '../StageManager';

function makeCallbacks(): StageCallbacks {
  return {
    onWaveStart: vi.fn(),
    onWaveClear: vi.fn(),
    onWantedChange: vi.fn(),
    onWeaponUnlocked: vi.fn(),
    onVictoryStart: vi.fn(),
    onTwistTrigger: vi.fn(),
  };
}

describe('StageManager', () => {
  it('triggers wave 1, raises wanted stars on boss defeat, unlocks weapon, and shows GO arrow', () => {
    const stage = new StageManager();
    const player = new Player();
    const enemies: Enemy[] = [];
    const cbs = makeCallbacks();

    player.x = WAVES[0].triggerX + 5;
    stage.update(0.5, player, enemies, cbs);
    expect(stage.waveActive).toBe(true);
    expect(cbs.onWaveStart).toHaveBeenCalledTimes(1);

    // Advance enough to spawn delayed boss_snack_mom
    stage.update(0.5, player, enemies, cbs);
    const boss = enemies.find((e) => e.kind === 'boss_snack_mom');
    expect(boss).toBeDefined();

    // Defeat all enemies in wave 1
    for (const e of enemies) {
      e.hp = 0;
      e.state = 'defeated';
      stage.notifyBossDefeated(e, player, cbs);
    }

    expect(stage.wantedStars).toBe(1);
    expect(player.unlockedWeapons.has('snackBox')).toBe(true);

    stage.update(0.016, player, enemies, cbs);
    expect(stage.waveActive).toBe(false);
    expect(stage.currentWaveIndex).toBe(1);
    expect(stage.showGoArrow).toBe(true);
  });

  it('unlocks giantPointer on final wave, clears wanted stars on Principal defeat, and fires 05:30 twist at 2.5s', () => {
    const stage = new StageManager();
    const player = new Player();
    const enemies: Enemy[] = [];
    const cbs = makeCallbacks();

    // Jump straight to final wave (index 6)
    stage.currentWaveIndex = WAVES.length - 1;
    player.x = WAVES[WAVES.length - 1].triggerX + 10;
    stage.update(0.016, player, enemies, cbs);

    expect(stage.waveActive).toBe(true);
    expect(player.unlockedWeapons.has('giantPointer')).toBe(true);
    expect(player.weapon).toBe('giantPointer');

    // Spawn delayed Principal
    stage.update(0.8, player, enemies, cbs);
    const principal = enemies.find((e) => e.kind === 'boss_principal');
    expect(principal).toBeDefined();

    // Simulate 5 stars before defeating Principal
    stage.wantedStars = 5;
    for (const e of enemies) {
      e.hp = 0;
      e.state = 'defeated';
      stage.notifyBossDefeated(e, player, cbs);
    }

    expect(stage.wantedStars).toBe(0);
    expect(stage.wantedClearedTimer).toBeGreaterThan(0);

    stage.update(0.016, player, enemies, cbs);
    expect(stage.victoryActive).toBe(true);
    expect(cbs.onVictoryStart).toHaveBeenCalledTimes(1);
    expect(stage.showTwistAlert).toBe(false);

    // Advance 2.6s into victory sequence -> 05:30 morning exercise twist triggers!
    stage.update(2.6, player, enemies, cbs);
    expect(stage.showTwistAlert).toBe(true);
    expect(cbs.onTwistTrigger).toHaveBeenCalledTimes(1);
    const gate = stage.props.find((p) => p.kind === 'schoolGate');
    expect(gate?.state).toBe('open');
    expect(gate?.openProgress).toBeGreaterThan(0.9);
  });

  it('activates Stage Briefing Card on wave start and supports instant skip', () => {
    const stage = new StageManager();
    const player = new Player();
    const enemies: Enemy[] = [];
    const cbs = makeCallbacks();

    player.x = WAVES[0].triggerX + 2;
    stage.update(0.016, player, enemies, cbs);
    expect(stage.activeBriefing?.id).toBe(1);
    expect(stage.briefingTimer).toBeGreaterThan(0);

    stage.skipBriefing();
    expect(stage.activeBriefing).toBeNull();
    expect(stage.briefingTimer).toBe(0);
  });
});
