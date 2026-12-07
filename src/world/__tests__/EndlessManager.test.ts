import { describe, expect, it, vi } from 'vitest';
import { Enemy } from '../../entities/Enemy';
import { Player } from '../../entities/Player';
import { EndlessManager } from '../EndlessManager';

describe('EndlessManager (05:30 Morning Exercise Mode)', () => {
  it('unlocks all 5 weapons on reset and spawns escalating waves with named bosses from wave 2', () => {
    const endless = new EndlessManager();
    const player = new Player();
    const enemies: Enemy[] = [];
    const onWaveStart = vi.fn();

    endless.reset(player);
    expect(player.unlockedWeapons.size).toBe(5);
    expect(endless.destructibles.length).toBe(2);

    // Advance past initial 0.6s rest timer -> Wave 1 starts
    endless.update(0.7, player, enemies, onWaveStart);
    expect(endless.waveNumber).toBe(1);
    expect(endless.waveTitle).toContain('第一节');
    expect(onWaveStart).toHaveBeenCalledWith(1);

    // Flush all Wave 1 spawns & clear them
    endless.update(2.0, player, enemies, onWaveStart);
    expect(enemies.length).toBeGreaterThanOrEqual(2);
    for (const e of enemies) {
      e.hp = 0;
      e.state = 'defeated';
    }

    // Rest break -> Wave 2 starts with a Named Boss!
    endless.update(0.1, player, enemies, onWaveStart);
    endless.update(1.5, player, enemies, onWaveStart);
    expect(endless.waveNumber).toBe(2);
    expect(endless.waveTitle).toContain('第二节');

    // Flush Wave 2 boss spawn
    endless.update(1.0, player, enemies, onWaveStart);
    const hasBoss = enemies.some((e) => e.isBoss && e.state !== 'defeated');
    expect(hasBoss).toBe(true);
  });

  it('tracks and updates best wave/score/combo records on defeat', () => {
    const endless = new EndlessManager();
    const player = new Player();
    endless.reset(player);
    endless.waveNumber = 5;

    const rec = endless.commitRecord(2450, 22);
    expect(rec.bestWave).toBeGreaterThanOrEqual(5);
    expect(rec.bestScore).toBeGreaterThanOrEqual(2450);
    expect(rec.bestCombo).toBeGreaterThanOrEqual(22);
  });
});
