import { LOGICAL_HEIGHT, LOGICAL_WIDTH, WEAPON_ORDER, WEAPONS } from '../game/constants';
import { InputSnapshot, WeaponId } from '../game/types';
import { SpriteBank } from '../graphics/SpriteBank';
import { Player } from '../entities/Player';

/**
 * GTA-style radial Weapon Wheel rendered in 16-bit pixel art.
 * Opening it slows game time to 0.2x (bullet time!).
 */
export class WeaponWheel {
  public isOpen = false;
  public hoveredIndex = 0;
  private prevWheelKey = false;
  private openedByTouch = false;
  private navCooldown = 0;

  public reset(): void {
    this.isOpen = false;
    this.hoveredIndex = 0;
    this.prevWheelKey = false;
    this.openedByTouch = false;
    this.navCooldown = 0;
  }

  public toggleTouchWheel(player: Player, onToggleSound: (open: boolean) => void): void {
    if (this.isOpen) {
      const chosen = WEAPON_ORDER[this.hoveredIndex];
      if (chosen && player.unlockedWeapons.has(chosen)) {
        player.weapon = chosen;
      }
      this.isOpen = false;
      this.openedByTouch = false;
      onToggleSound(false);
    } else {
      this.isOpen = true;
      this.openedByTouch = true;
      this.hoveredIndex = WEAPON_ORDER.indexOf(player.weapon);
      onToggleSound(true);
    }
  }

  /**
   * Lets mobile/mouse players tap directly on a wheel slice to equip that weapon!
   */
  public handlePointerTap(
    logicalX: number,
    logicalY: number,
    player: Player,
    onSelect: (weapon: WeaponId) => void,
  ): boolean {
    if (!this.isOpen) return false;

    const cx = LOGICAL_WIDTH / 2;
    const cy = LOGICAL_HEIGHT / 2;
    const dx = logicalX - cx;
    const dy = logicalY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist < 24 || dist > 86) {
      // Tapped center or outside -> close wheel
      this.isOpen = false;
      this.openedByTouch = false;
      return true;
    }

    const count = WEAPON_ORDER.length;
    const sliceAngle = (Math.PI * 2) / count;
    // Normalize angle so slice 0 is centered at -PI/2 (top)
    let angle = Math.atan2(dy, dx) + Math.PI / 2 + sliceAngle / 2;
    while (angle < 0) angle += Math.PI * 2;
    const idx = Math.floor(angle / sliceAngle) % count;
    this.hoveredIndex = idx;

    const chosen = WEAPON_ORDER[idx];
    if (chosen && player.unlockedWeapons.has(chosen)) {
      player.weapon = chosen;
      onSelect(chosen);
      this.isOpen = false;
      this.openedByTouch = false;
    }
    return true;
  }

  public update(
    realDt: number,
    input: InputSnapshot,
    player: Player,
    onSelect: (weapon: WeaponId) => void,
    onToggleSound: (open: boolean) => void,
  ): void {
    if (this.navCooldown > 0) this.navCooldown = Math.max(0, this.navCooldown - realDt);

    // Quick number keys 1-5 select immediately even without opening wheel
    if (input.weaponDigit !== null) {
      const idx = input.weaponDigit - 1;
      const wid = WEAPON_ORDER[idx];
      if (wid && player.unlockedWeapons.has(wid)) {
        player.weapon = wid;
        this.hoveredIndex = idx;
        onSelect(wid);
      }
    }

    // Touch toggle (wheelPressed without keyboard hold)
    if (input.wheelPressed && !input.wheel) {
      this.toggleTouchWheel(player, onToggleSound);
      return;
    }

    // Hold Q/Tab to open GTA wheel on desktop
    if (input.wheel && !this.prevWheelKey) {
      this.isOpen = true;
      this.openedByTouch = false;
      this.hoveredIndex = WEAPON_ORDER.indexOf(player.weapon);
      onToggleSound(true);
    } else if (!input.wheel && this.prevWheelKey && this.isOpen && !this.openedByTouch) {
      const chosen = WEAPON_ORDER[this.hoveredIndex];
      if (chosen && player.unlockedWeapons.has(chosen)) {
        player.weapon = chosen;
        onSelect(chosen);
      }
      this.isOpen = false;
      onToggleSound(false);
    }
    this.prevWheelKey = input.wheel;

    if (!this.isOpen) return;

    // Cycle weapon slot with Left/Right/Up/Down while wheel is open
    if (this.navCooldown === 0) {
      if (input.right || input.down) {
        this.hoveredIndex = (this.hoveredIndex + 1) % WEAPON_ORDER.length;
        this.navCooldown = 0.16;
      } else if (input.left || input.up) {
        this.hoveredIndex = (this.hoveredIndex + WEAPON_ORDER.length - 1) % WEAPON_ORDER.length;
        this.navCooldown = 0.16;
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, player: Player, sprites: SpriteBank): void {
    if (!this.isOpen) return;

    const cx = LOGICAL_WIDTH / 2;
    const cy = LOGICAL_HEIGHT / 2;
    const outerR = 64;
    const innerR = 28;

    // Dim backdrop for dramatic GTA bullet-time feel
    ctx.fillStyle = 'rgba(14, 9, 20, 0.56)';
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    const count = WEAPON_ORDER.length;
    const sliceAngle = (Math.PI * 2) / count;

    for (let i = 0; i < count; i++) {
      const wid = WEAPON_ORDER[i];
      const unlocked = player.unlockedWeapons.has(wid);
      const selected = i === this.hoveredIndex;
      const startA = -Math.PI / 2 + i * sliceAngle - sliceAngle / 2;
      const endA = startA + sliceAngle;

      ctx.beginPath();
      ctx.arc(cx, cy, selected ? outerR + 4 : outerR, startA + 0.04, endA - 0.04);
      ctx.arc(cx, cy, innerR, endA - 0.04, startA + 0.04, true);
      ctx.closePath();

      if (selected) {
        ctx.fillStyle = unlocked ? 'rgba(255, 214, 102, 0.92)' : 'rgba(120, 90, 105, 0.78)';
      } else {
        ctx.fillStyle = unlocked ? 'rgba(38, 28, 48, 0.88)' : 'rgba(22, 16, 28, 0.72)';
      }
      ctx.fill();
      ctx.strokeStyle = selected ? '#ffffff' : '#6c5066';
      ctx.lineWidth = selected ? 2 : 1;
      ctx.stroke();

      // Draw pixel weapon icon at slice midpoint
      const midA = (startA + endA) / 2;
      const ix = Math.round(cx + Math.cos(midA) * ((outerR + innerR) / 2));
      const iy = Math.round(cy + Math.sin(midA) * ((outerR + innerR) / 2));
      const icon = sprites.weaponIcons[wid];

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      if (!unlocked) ctx.globalAlpha = 0.28;
      ctx.drawImage(
        icon.canvas,
        Math.round(ix - icon.logicalAnchorX),
        Math.round(iy - icon.logicalAnchorY),
        icon.logicalWidth,
        icon.logicalHeight,
      );
      ctx.restore();

      // Slot number badge
      ctx.fillStyle = selected ? '#1c121e' : '#cbb8c8';
      ctx.font = 'bold 6px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${i + 1}`, ix + 10, iy - 6);
    }

    // Center info hub
    ctx.beginPath();
    ctx.arc(cx, cy, innerR - 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(20, 12, 28, 0.94)';
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const hoveredId = WEAPON_ORDER[this.hoveredIndex];
    const unlocked = player.unlockedWeapons.has(hoveredId);
    const def = WEAPONS[hoveredId];

    ctx.textAlign = 'center';
    ctx.fillStyle = unlocked ? '#ffe066' : '#a896a6';
    ctx.font = 'bold 9px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(unlocked ? def.shortName : '未解锁', cx, cy - 1);

    ctx.fillStyle = '#f0e4f0';
    ctx.font = 'bold 7px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(unlocked ? '点击扇区装备' : '击败头目解锁', cx, cy + 11);

    // Bottom detail caption
    if (unlocked) {
      ctx.fillStyle = 'rgba(20, 12, 28, 0.94)';
      ctx.fillRect(cx - 122, cy + outerR + 10, 244, 20);
      ctx.strokeStyle = '#ffd166';
      ctx.strokeRect(cx - 122, cy + outerR + 10, 244, 20);
      ctx.fillStyle = '#fff5d6';
      ctx.font = 'bold 8.5px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(`${def.name} — ${def.description}`, cx, cy + outerR + 23);
    }
  }
}
