import { LOGICAL_HEIGHT, LOGICAL_WIDTH, WEAPONS, WORLD_WIDTH } from '../game/constants';
import { EndlessRecord, GameMode, PlayStyle } from '../game/types';
import { CombatSystem } from '../combat/CombatSystem';
import { Enemy } from '../entities/Enemy';
import { Player } from '../entities/Player';
import { PortraitBank, TeacherMood } from '../graphics/PortraitBank';
import { SpriteBank } from '../graphics/SpriteBank';
import { EndlessManager } from '../world/EndlessManager';
import { StageManager } from '../world/StageManager';

export class HudRenderer {
  public renderTitle(
    ctx: CanvasRenderingContext2D,
    time: number,
    sprites: SpriteBank,
    selectedStyle: PlayStyle,
    endlessRecord: EndlessRecord,
  ): void {
    // Rich sunset arcade backdrop
    const bands = [
      { y: 0, h: 40, c: '#261433' },
      { y: 40, h: 40, c: '#542547' },
      { y: 80, h: 42, c: '#a63e45' },
      { y: 122, h: 44, c: '#e07241' },
      { y: 166, h: 44, c: '#f7b259' },
      { y: 210, h: 60, c: '#2c1e2e' },
    ];
    for (const b of bands) {
      ctx.fillStyle = b.c;
      ctx.fillRect(0, b.y, LOGICAL_WIDTH, b.h);
    }

    // Setting pixel sun behind title
    ctx.fillStyle = '#ffe599';
    ctx.fillRect(LOGICAL_WIDTH / 2 - 42, 112, 84, 54);
    ctx.fillStyle = '#fff5cc';
    ctx.fillRect(LOGICAL_WIDTH / 2 - 32, 120, 64, 42);

    // School skyline silhouette
    ctx.fillStyle = '#241629';
    ctx.fillRect(0, 186, LOGICAL_WIDTH, 28);
    ctx.fillRect(28, 152, 86, 36);
    ctx.fillRect(362, 148, 92, 40);
    // Warm lit classroom windows
    ctx.fillStyle = '#ffd166';
    for (let x = 38; x < 104; x += 16) {
      ctx.fillRect(x, 160, 8, 9);
      ctx.fillRect(x, 173, 8, 8);
    }
    for (let x = 372; x < 444; x += 16) {
      ctx.fillRect(x, 156, 8, 9);
      ctx.fillRect(x, 170, 8, 8);
    }

    // Hero 32-bit Hi-Bit pixel teacher doing dynamic kick pose on left, Principal on right!
    const heroPose = Math.floor(time * 2.5) % 2 === 0 ? 'kick' : 'punch3';
    const heroSpr = sprites.player[heroPose];
    ctx.drawImage(
      heroSpr.canvas,
      74,
      128,
      heroSpr.logicalWidth * 1.48,
      heroSpr.logicalHeight * 1.48,
    );

    const bossSpr = sprites.enemies.boss_principal.attack;
    ctx.drawImage(
      bossSpr.flipped,
      332,
      128,
      bossSpr.logicalWidth * 1.48,
      bossSpr.logicalHeight * 1.48,
    );

    // Arcade Title Logo
    ctx.textAlign = 'center';
    ctx.font = '900 26px "PingFang SC", "Microsoft YaHei", monospace';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#180c1c';
    ctx.strokeText('发疯的老师', LOGICAL_WIDTH / 2, 62);
    ctx.fillStyle = '#ffe066';
    ctx.fillText('发疯的老师', LOGICAL_WIDTH / 2, 62);

    // Subtitle Ribbon
    ctx.fillStyle = '#d62828';
    ctx.fillRect(LOGICAL_WIDTH / 2 - 96, 72, 192, 20);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(LOGICAL_WIDTH / 2 - 96, 72, 192, 20);
    ctx.fillStyle = '#fff8e8';
    ctx.font = 'bold 10px "PingFang SC", "Microsoft YaHei", monospace';
    ctx.fillText('任务：按时下班 · 16-BIT 双截龙版', LOGICAL_WIDTH / 2, 86);

    // Stars row
    this.drawStars(ctx, LOGICAL_WIDTH / 2 - 36, 102, 5, time);

    // Two selectable Mode Cards (Story vs 05:30 Endless Morning Exercise!)
    const pulse = 0.8 + 0.2 * Math.sin(time * 5);
    const storySel = selectedStyle === 'story';
    const endlessSel = selectedStyle === 'endless';

    // Left Card: Story Mode
    ctx.save();
    ctx.globalAlpha = storySel ? pulse : 0.84;
    ctx.fillStyle = storySel ? 'rgba(34, 20, 44, 0.95)' : 'rgba(20, 12, 28, 0.82)';
    ctx.fillRect(34, 204, 198, 34);
    ctx.strokeStyle = storySel ? '#ffe066' : '#6c4d66';
    ctx.lineWidth = storySel ? 2 : 1;
    ctx.strokeRect(34, 204, 198, 34);
    ctx.textAlign = 'center';
    ctx.fillStyle = storySel ? '#ffe066' : '#e6d6e2';
    ctx.font = 'bold 10px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(storySel ? '▶ [1] 主线：按时下班' : '[1] 主线：按时下班', 133, 219);
    ctx.fillStyle = '#cbb8c8';
    ctx.font = 'bold 7.5px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('3大夕阳场景 · 7位原版头目', 133, 232);
    ctx.restore();

    // Right Card: 05:30 Morning Exercise Endless Mode
    ctx.save();
    ctx.globalAlpha = endlessSel ? pulse : 0.84;
    ctx.fillStyle = endlessSel ? 'rgba(22, 30, 62, 0.96)' : 'rgba(18, 22, 42, 0.84)';
    ctx.fillRect(248, 204, 198, 34);
    ctx.strokeStyle = endlessSel ? '#7bdff2' : '#4a5a85';
    ctx.lineWidth = endlessSel ? 2 : 1;
    ctx.strokeRect(248, 204, 198, 34);
    ctx.textAlign = 'center';
    ctx.fillStyle = endlessSel ? '#a8f0ff' : '#cbd9f0';
    ctx.font = 'bold 10px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(endlessSel ? '▶ [2] 05:30 早操无尽' : '[2] 05:30 早操无尽', 347, 219);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 7.5px "PingFang SC", "Microsoft YaHei", sans-serif';
    const recText =
      endlessRecord.bestWave > 0
        ? `最高: 第${endlessRecord.bestWave}节 · ${endlessRecord.bestScore}分`
        : '全武器解锁 · 黎明操场生存';
    ctx.fillText(recText, 347, 232);
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#e6d6e2';
    ctx.font = 'bold 7.5px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(
      '方向键/1/2切换模式 · ENTER/点击开打 · Shift极限闪避 · Q武器轮盘',
      LOGICAL_WIDTH / 2,
      254,
    );
  }

  public renderInGameHud(
    ctx: CanvasRenderingContext2D,
    mode: GameMode,
    playStyle: PlayStyle,
    time: number,
    player: Player,
    enemies: Enemy[],
    combat: CombatSystem,
    stage: StageManager,
    endless: EndlessManager,
    sprites: SpriteBank,
    portraits: PortraitBank,
  ): void {
    const isEndless = playStyle === 'endless';
    // --- TOP-LEFT: 32-bit Dynamic Teacher Portrait + HP + Rage ("发疯槽") ---
    ctx.fillStyle = 'rgba(20, 12, 26, 0.9)';
    ctx.fillRect(8, 7, 152, 40);
    ctx.strokeStyle = player.rage >= player.maxRage ? '#ffd166' : '#7e5973';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(8.5, 7.5, 151, 39);

    // Dynamic 3-mood Teacher Bust Portrait!
    const mood: TeacherMood =
      player.rage >= player.maxRage
        ? 'rage'
        : player.hp <= player.maxHp * 0.35 || player.flashTimer > 0
          ? 'hurt'
          : 'normal';
    const portraitImg = portraits.teacher[mood];
    ctx.drawImage(portraitImg, 11, 10, 34, 34);
    ctx.strokeStyle = mood === 'rage' ? '#ffe066' : '#9c6f87';
    ctx.lineWidth = 1;
    ctx.strokeRect(11.5, 10.5, 33, 33);

    // HP bar (Green like GTA!)
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff5e0';
    ctx.font = 'bold 8px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`班主任   分数: ${combat.score}`, 49, 18);

    const hpW = 104;
    ctx.fillStyle = '#2a1c2e';
    ctx.fillRect(49, 21, hpW, 8);
    const hpRatio = Math.max(0, player.hp / player.maxHp);
    ctx.fillStyle = hpRatio > 0.3 ? '#52b788' : '#e63946';
    ctx.fillRect(49, 21, Math.round(hpW * hpRatio), 8);
    ctx.fillStyle = '#95d5b2';
    ctx.fillRect(49, 21, Math.round(hpW * hpRatio), 2);

    // Rage ("发疯槽") bar
    ctx.fillStyle = '#2a1c2e';
    ctx.fillRect(49, 32, hpW, 9);
    const rageRatio = player.rage / player.maxRage;
    const rageFull = player.rage >= player.maxRage;
    const rageFlash = rageFull && Math.floor(time * 10) % 2 === 0;
    ctx.fillStyle = rageFlash ? '#fff3bf' : '#f77f00';
    ctx.fillRect(49, 32, Math.round(hpW * rageRatio), 9);
    ctx.fillStyle = rageFlash ? '#1b1022' : '#ffffff';
    ctx.font = 'bold 7px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(rageFull ? '发疯满槽！按 L 终结' : '发疯槽', 52, 39);

    // Active Buff Pills below player HUD (冰美式极速 / 极限反击暴击)
    let buffY = 51;
    if (player.speedBuffTimer > 0) {
      ctx.fillStyle = 'rgba(20, 44, 62, 0.9)';
      ctx.fillRect(8, buffY, 84, 13);
      ctx.strokeStyle = '#7bdff2';
      ctx.strokeRect(8.5, buffY + 0.5, 83, 12);
      ctx.fillStyle = '#a8f0ff';
      ctx.font = 'bold 7px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(`☕ 冰美式极速 ${player.speedBuffTimer.toFixed(1)}s`, 12, buffY + 9);
      buffY += 15;
    }
    if (player.counterBuffTimer > 0) {
      ctx.fillStyle = 'rgba(58, 36, 12, 0.92)';
      ctx.fillRect(8, buffY, 84, 13);
      ctx.strokeStyle = '#ffe066';
      ctx.strokeRect(8.5, buffY + 0.5, 83, 12);
      ctx.fillStyle = '#ffe066';
      ctx.font = 'bold 7px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText('⚡ 极限反击 1.5×暴击', 12, buffY + 9);
    }

    // --- TOP-CENTER: Objective Banner (Story vs 05:30 Endless vs Red Twist!) ---
    if (isEndless) {
      ctx.fillStyle = 'rgba(18, 26, 56, 0.9)';
      ctx.fillRect(LOGICAL_WIDTH / 2 - 84, 7, 168, 18);
      ctx.strokeStyle = '#7bdff2';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(LOGICAL_WIDTH / 2 - 83.5, 7.5, 167, 17);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#a8f0ff';
      ctx.font = 'bold 9px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(`🌅 05:30 早操 · ${endless.waveTitle}`, LOGICAL_WIDTH / 2, 19.5);

      ctx.fillStyle = 'rgba(16, 20, 42, 0.82)';
      ctx.fillRect(LOGICAL_WIDTH / 2 - 66, 27, 132, 12);
      ctx.fillStyle = '#ffe599';
      ctx.font = 'bold 7.5px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(
        `最高纪录: 第${Math.max(endless.record.bestWave, endless.waveNumber)}节 · ${Math.max(endless.record.bestScore, combat.score)}分`,
        LOGICAL_WIDTH / 2,
        35.5,
      );
    } else if (stage.showTwistAlert) {
      const flash = Math.floor(time * 8) % 2 === 0;
      ctx.fillStyle = flash ? '#d90429' : '#9b001c';
      ctx.fillRect(LOGICAL_WIDTH / 2 - 96, 7, 192, 22);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(LOGICAL_WIDTH / 2 - 96, 7, 192, 22);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText('⚠ 新任务：明日 05:30 早操', LOGICAL_WIDTH / 2, 21.5);
    } else {
      ctx.fillStyle = 'rgba(20, 12, 26, 0.86)';
      ctx.fillRect(LOGICAL_WIDTH / 2 - 68, 7, 136, 18);
      ctx.strokeStyle = '#946b82';
      ctx.lineWidth = 1;
      ctx.strokeRect(LOGICAL_WIDTH / 2 - 67.5, 7.5, 135, 17);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff0c4';
      ctx.font = 'bold 9.5px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText('任务：按时下班', LOGICAL_WIDTH / 2, 19.5);

      // Crisp zone indicator pill beneath objective
      ctx.fillStyle = 'rgba(20, 12, 26, 0.72)';
      ctx.fillRect(LOGICAL_WIDTH / 2 - 54, 27, 108, 12);
      ctx.fillStyle = '#ffe599';
      ctx.font = 'bold 7.5px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(stage.getZoneDisplayName(player.x), LOGICAL_WIDTH / 2, 35.5);
    }

    // --- TOP-RIGHT: GTA 5-Star Wanted Level ---
    this.drawStars(ctx, LOGICAL_WIDTH - 84, 11, isEndless ? endless.wantedStars : stage.wantedStars, time);

    // --- RIGHT-MID: Combo Counter & Double Dragon "GO! →" Arrow ---
    if (combat.comboCount >= 2) {
      ctx.textAlign = 'right';
      ctx.font = '900 14px "PingFang SC", "Microsoft YaHei", monospace';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#180c1c';
      const txt = `连击 × ${combat.comboCount}`;
      ctx.strokeText(txt, LOGICAL_WIDTH - 12, 54);
      ctx.fillStyle = combat.comboCount >= 10 ? '#ff595e' : '#ffd166';
      ctx.fillText(txt, LOGICAL_WIDTH - 12, 54);
    }

    if (stage.showGoArrow && Math.floor(stage.goBlinkTimer * 5) % 2 === 0) {
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(LOGICAL_WIDTH - 68, 72, 56, 20);
      ctx.strokeStyle = '#1a0f1f';
      ctx.lineWidth = 2;
      ctx.strokeRect(LOGICAL_WIDTH - 68, 72, 56, 20);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#c1121f';
      ctx.font = '900 11px monospace';
      ctx.fillText('GO! ▶', LOGICAL_WIDTH - 40, 86);
    }

    // --- BOTTOM-LEFT: Mini Radar (Story) OR Endless Wave Counter ---
    const rx = 10;
    const ry = LOGICAL_HEIGHT - 22;
    const rw = 96;
    ctx.fillStyle = 'rgba(18, 11, 24, 0.86)';
    ctx.fillRect(rx, ry, rw, 14);
    ctx.strokeStyle = isEndless ? '#7bdff2' : '#6e4c64';
    ctx.lineWidth = 1;
    ctx.strokeRect(rx + 0.5, ry + 0.5, rw - 1, 13);

    if (isEndless) {
      const em = Math.floor(endless.elapsedTime / 60);
      const es = Math.floor(endless.elapsedTime % 60)
        .toString()
        .padStart(2, '0');
      ctx.textAlign = 'center';
      ctx.fillStyle = '#a8f0ff';
      ctx.font = 'bold 7.5px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(`第 ${endless.waveNumber} 节 · 坚持 ${em}:${es}`, rx + rw / 2, ry + 10);
    } else {
      // Zone ticks on radar
      ctx.fillStyle = '#47314a';
      ctx.fillRect(rx + 4, ry + 6, rw - 8, 2);
      // Player yellow arrow dot
      const pxRatio = Math.max(0, Math.min(1, player.x / (WORLD_WIDTH - 240)));
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(rx + 4 + Math.round((rw - 12) * pxRatio), ry + 4, 4, 6);
      // Active enemies red dots
      ctx.fillStyle = '#ff4d6d';
      for (const e of enemies) {
        if (e.state === 'defeated' || e.state === 'trashed') continue;
        const exRatio = Math.max(0, Math.min(1, e.x / (WORLD_WIDTH - 240)));
        ctx.fillRect(rx + 4 + Math.round((rw - 12) * exRatio), ry + 5, 3, 4);
      }
      // Exit green marker
      ctx.fillStyle = '#52b788';
      ctx.fillRect(rx + rw - 7, ry + 3, 3, 8);
    }

    // --- BOTTOM-RIGHT: Equipped Weapon & Duck Badge ---
    const wx = LOGICAL_WIDTH - 96;
    const wy = LOGICAL_HEIGHT - 30;
    ctx.fillStyle = 'rgba(18, 11, 24, 0.9)';
    ctx.fillRect(wx, wy, 88, 24);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 1;
    ctx.strokeRect(wx + 0.5, wy + 0.5, 87, 23);
    const wIcon = sprites.weaponIcons[player.weapon];
    ctx.drawImage(wIcon.canvas, wx + 3, wy + 2);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 8.5px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(WEAPONS[player.weapon].shortName, wx + 26, wy + 11.5);
    ctx.fillStyle = '#e0cfe0';
    ctx.font = 'bold 7px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('Q 武器轮盘', wx + 26, wy + 20.5);

    // --- BOTTOM-CENTER: Active Named Boss HP Bar WITH 32-bit Boss Portrait! ---
    const boss = enemies.find(
      (e) => e.isBoss && e.state !== 'defeated' && e.state !== 'trashed' && !e.removed,
    );
    if (boss) {
      const bw = 166;
      const boxW = bw + 36;
      const boxX = Math.round(LOGICAL_WIDTH / 2 - boxW / 2);
      const by = LOGICAL_HEIGHT - 28;
      ctx.fillStyle = 'rgba(20, 10, 22, 0.93)';
      ctx.fillRect(boxX, by - 12, boxW, 28);
      ctx.strokeStyle = boss.profile.tagColor;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(boxX + 0.5, by - 11.5, boxW - 1, 27);

      const bossPort = portraits.bosses[boss.kind];
      if (bossPort) {
        ctx.drawImage(bossPort, boxX + 3, by - 9, 22, 22);
        ctx.strokeStyle = boss.profile.tagColor;
        ctx.lineWidth = 1;
        ctx.strokeRect(boxX + 3.5, by - 8.5, 21, 21);
      }

      const bx = boxX + 30;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 8.5px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(boss.profile.name, bx, by - 1);
      if (boss.isFinisherReady()) {
        ctx.textAlign = 'right';
        ctx.fillStyle = '#ffd166';
        ctx.fillText('残血！按 L 专属处决', bx + bw, by - 1);
      }

      ctx.fillStyle = '#2d1a24';
      ctx.fillRect(bx, by + 3, bw, 8);
      const ratio = Math.max(0, boss.hp / boss.maxHp);
      ctx.fillStyle = boss.profile.tagColor;
      ctx.fillRect(bx, by + 3, Math.round(bw * ratio), 8);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(bx, by + 3, Math.round(bw * ratio), 2);
    }

    // --- TOAST NOTIFICATIONS (Weapon unlock / Wanted Cleared / Endless Wave Banner) ---
    const toast = isEndless ? endless.bannerText : stage.toastText;
    if (!isEndless && stage.wantedClearedTimer > 0) {
      ctx.textAlign = 'center';
      ctx.font = '900 14px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#0e1f14';
      ctx.strokeText('通缉已解除', LOGICAL_WIDTH / 2, 66);
      ctx.fillStyle = '#6bff95';
      ctx.fillText('通缉已解除', LOGICAL_WIDTH / 2, 66);
    } else if (toast) {
      ctx.fillStyle = isEndless ? 'rgba(18, 28, 58, 0.92)' : 'rgba(24, 14, 34, 0.92)';
      ctx.fillRect(LOGICAL_WIDTH / 2 - 132, 44, 264, 18);
      ctx.strokeStyle = isEndless ? '#7bdff2' : '#ffd166';
      ctx.strokeRect(LOGICAL_WIDTH / 2 - 132, 44, 264, 18);
      ctx.textAlign = 'center';
      ctx.fillStyle = isEndless ? '#a8f0ff' : '#ffe599';
      ctx.font = 'bold 8.5px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(toast, LOGICAL_WIDTH / 2, 56);
    }

    // --- FINISHER COMIC CUT-IN BANNER (Dual 32-bit Arcade Portraits!) ---
    if (combat.cutInTimer > 0 && combat.cutInText) {
      ctx.fillStyle = 'rgba(14, 6, 20, 0.86)';
      ctx.fillRect(0, 92, LOGICAL_WIDTH, 56);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(0, 92, LOGICAL_WIDTH, 2);
      ctx.fillRect(0, 146, LOGICAL_WIDTH, 2);

      // Left: Raging Teacher Cut-In Portrait!
      ctx.drawImage(portraits.teacher.rage, 36, 97, 46, 46);
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(36, 97, 46, 46);

      // Right: Target Boss Cut-In Portrait!
      const bossPort = combat.cutInBossKind ? portraits.bosses[combat.cutInBossKind] : null;
      if (bossPort) {
        ctx.drawImage(bossPort, LOGICAL_WIDTH - 82, 97, 46, 46);
        ctx.strokeStyle = '#ff595e';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(LOGICAL_WIDTH - 82, 97, 46, 46);
      }

      ctx.textAlign = 'center';
      ctx.font = '900 21px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#180c1c';
      ctx.strokeText(combat.cutInText, LOGICAL_WIDTH / 2, 122);
      ctx.fillStyle = '#ffe066';
      ctx.fillText(combat.cutInText, LOGICAL_WIDTH / 2, 122);

      if (combat.cutInSub) {
        ctx.fillStyle = '#fff0d6';
        ctx.font = 'bold 9px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText(combat.cutInSub, LOGICAL_WIDTH / 2, 138);
      }
    }

    // --- OVERLAYS: PAUSE / GAME OVER / VICTORY ---
    if (mode === 'paused') {
      this.renderOverlayBox(ctx, '游戏暂停', '按 P / ESC 继续战斗', '#ffd166');
    } else if (mode === 'gameover') {
      if (isEndless) {
        this.renderEndlessGameOver(ctx, combat, endless);
      } else {
        this.renderOverlayBox(
          ctx,
          '加班警告！差点被留堂',
          '按 ENTER / J 在当前区域原地满血反击！',
          '#ff595e',
        );
      }
    } else if (mode === 'victory') {
      this.renderVictoryOverlay(ctx, combat, stage);
    }
  }

  private renderEndlessGameOver(
    ctx: CanvasRenderingContext2D,
    combat: CombatSystem,
    endless: EndlessManager,
  ): void {
    ctx.fillStyle = 'rgba(10, 14, 32, 0.78)';
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    ctx.fillStyle = '#182040';
    ctx.fillRect(LOGICAL_WIDTH / 2 - 142, 62, 284, 146);
    ctx.strokeStyle = '#7bdff2';
    ctx.lineWidth = 2;
    ctx.strokeRect(LOGICAL_WIDTH / 2 - 142, 62, 284, 146);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#a8f0ff';
    ctx.font = '900 16px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('🌅 05:30 早操考勤结算', LOGICAL_WIDTH / 2, 88);

    if (endless.isNewRecord) {
      ctx.fillStyle = '#ffe066';
      ctx.font = 'bold 9.5px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText('🏆 恭喜刷新最高早操生存纪录！', LOGICAL_WIDTH / 2, 105);
    }

    const mins = Math.floor(endless.elapsedTime / 60);
    const secs = Math.floor(endless.elapsedTime % 60)
      .toString()
      .padStart(2, '0');

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9.5px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(
      `本局坚持: 第 ${endless.waveNumber} 节   得分: ${combat.score}   最高连击: ${combat.maxCombo}`,
      LOGICAL_WIDTH / 2,
      128,
    );
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 8.5px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(
      `生存耗时: ${mins}:${secs}   历史最高: 第 ${endless.record.bestWave} 节 / ${endless.record.bestScore} 分`,
      LOGICAL_WIDTH / 2,
      146,
    );

    ctx.fillStyle = 'rgba(30, 52, 92, 0.95)';
    ctx.fillRect(LOGICAL_WIDTH / 2 - 110, 162, 220, 22);
    ctx.strokeStyle = '#ffe066';
    ctx.strokeRect(LOGICAL_WIDTH / 2 - 110, 162, 220, 22);
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 9.5px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('▶ 按 ENTER / J / 点击 立刻再来一节早操！', LOGICAL_WIDTH / 2, 176.5);

    ctx.fillStyle = '#b6c2e0';
    ctx.font = 'bold 7.5px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('按 ESC 返回标题界面', LOGICAL_WIDTH / 2, 198);
  }

  private renderVictoryOverlay(
    ctx: CanvasRenderingContext2D,
    combat: CombatSystem,
    stage: StageManager,
  ): void {
    // Classic GTA golden mission passed bar!
    ctx.fillStyle = 'rgba(16, 10, 20, 0.74)';
    ctx.fillRect(0, 86, LOGICAL_WIDTH, 92);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(0, 86, LOGICAL_WIDTH, 2);
    ctx.fillRect(0, 176, LOGICAL_WIDTH, 2);

    ctx.textAlign = 'center';
    ctx.font = '900 22px "PingFang SC", "Microsoft YaHei", monospace';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#1c1010';
    ctx.strokeText('任务完成', LOGICAL_WIDTH / 2, 114);
    ctx.fillStyle = '#ffd166';
    ctx.fillText('任务完成', LOGICAL_WIDTH / 2, 114);

    ctx.fillStyle = '#fff8e8';
    ctx.font = 'bold 11px "PingFang SC", "Microsoft YaHei", monospace';
    ctx.fillText('今日准时下班', LOGICAL_WIDTH / 2, 132);

    const mins = Math.floor(stage.elapsedPlayTime / 60);
    const secs = Math.floor(stage.elapsedPlayTime % 60)
      .toString()
      .padStart(2, '0');
    const grade =
      combat.score >= 3800 ? 'S' : combat.score >= 2800 ? 'A' : combat.score >= 1800 ? 'B' : 'C';

    ctx.fillStyle = '#ffd6a5';
    ctx.font = 'bold 8px "PingFang SC", monospace';
    ctx.fillText(
      `总分: ${combat.score}   最高连击: ${combat.maxCombo}   耗时: ${mins}:${secs}   评级: ${grade}`,
      LOGICAL_WIDTH / 2,
      150,
    );

    if (stage.showTwistAlert) {
      ctx.fillStyle = '#ff6b6b';
      ctx.font = 'bold 9px "PingFang SC", monospace';
      ctx.fillText('（提醒你回到现实：明天 05:30 还有早操...）', LOGICAL_WIDTH / 2, 166);
    }

    if (stage.victoryElapsed > 1.2) {
      if (stage.showTwistAlert) {
        // Two buttons: Replay Story OR Jump straight into 05:30 Endless Mode!
        ctx.fillStyle = 'rgba(22, 14, 30, 0.92)';
        ctx.fillRect(46, 192, 178, 24);
        ctx.strokeStyle = '#ffe066';
        ctx.strokeRect(46, 192, 178, 24);
        ctx.fillStyle = '#ffe066';
        ctx.font = 'bold 9px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText('▶ 按 ENTER 再刷主线', 135, 207.5);

        ctx.fillStyle = 'rgba(176, 20, 42, 0.95)';
        ctx.fillRect(242, 192, 194, 24);
        ctx.strokeStyle = '#7bdff2';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(242, 192, 194, 24);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText('🌅 按 L / 2 开打 05:30 早操无尽!', 339, 207.5);
      } else {
        ctx.fillStyle = 'rgba(22, 14, 30, 0.9)';
        ctx.fillRect(LOGICAL_WIDTH / 2 - 84, 192, 168, 22);
        ctx.strokeStyle = '#ffe066';
        ctx.strokeRect(LOGICAL_WIDTH / 2 - 84, 192, 168, 22);
        ctx.fillStyle = '#ffe066';
        ctx.font = 'bold 9px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText('▶ 按 ENTER / J 再爽一次', LOGICAL_WIDTH / 2, 206);
      }
    }
  }

  private renderOverlayBox(
    ctx: CanvasRenderingContext2D,
    title: string,
    sub: string,
    accent: string,
  ): void {
    ctx.fillStyle = 'rgba(12, 7, 18, 0.68)';
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    ctx.fillStyle = '#201329';
    ctx.fillRect(LOGICAL_WIDTH / 2 - 120, 95, 240, 74);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(LOGICAL_WIDTH / 2 - 120, 95, 240, 74);

    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = '900 16px "PingFang SC", "Microsoft YaHei", monospace';
    ctx.fillText(title, LOGICAL_WIDTH / 2, 126);

    ctx.fillStyle = '#f8f0df';
    ctx.font = 'bold 9px "PingFang SC", "Microsoft YaHei", monospace';
    ctx.fillText(sub, LOGICAL_WIDTH / 2, 150);
  }

  private drawStars(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    filledCount: number,
    time: number,
  ): void {
    for (let i = 0; i < 5; i++) {
      const sx = x + i * 15;
      const active = i < filledCount;
      const blink = active && filledCount >= 4 && Math.floor(time * 8 + i) % 2 === 0;
      ctx.fillStyle = active ? (blink ? '#fff5cc' : '#ffd166') : 'rgba(90, 72, 94, 0.55)';
      // Crisp pixel star silhouette
      ctx.fillRect(sx + 4, y, 2, 10);
      ctx.fillRect(sx, y + 4, 10, 2);
      ctx.fillRect(sx + 2, y + 2, 6, 6);
    }
  }
}
