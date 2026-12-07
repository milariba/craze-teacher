import { InputSnapshot } from '../game/types';

export class InputManager {
  private held = new Set<string>();
  private justPressed = new Set<string>();
  private touchHeld = new Set<string>();
  private touchJustPressed = new Set<string>();
  private joyDirs = new Set<'left' | 'right' | 'up' | 'down'>();
  private joyPointerId: number | null = null;
  private weaponDigitPressed: number | null = null;
  public touchWheelTogglePressed = false;

  private lastTapDir: 'left' | 'right' | null = null;
  private lastTapTime = 0;
  private doubleTapDash = false;

  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onBlurBound: () => void;

  constructor(private onMuteToggle?: () => void) {
    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
    this.onBlurBound = this.handleBlur.bind(this);
    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('blur', this.onBlurBound);
  }

  public destroy(): void {
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('blur', this.onBlurBound);
  }

  public bindTouchButtons(container: HTMLElement): void {
    const buttons = container.querySelectorAll<HTMLButtonElement>('[data-key]');
    buttons.forEach((btn) => {
      const key = btn.dataset.key!;
      const activePointers = new Set<number>();

      const down = (e: PointerEvent) => {
        e.preventDefault();
        if (btn.setPointerCapture) {
          try {
            btn.setPointerCapture(e.pointerId);
          } catch {
            // ignore synthetic event capture errors
          }
        }
        activePointers.add(e.pointerId);
        if (key === 'wheel') {
          this.touchWheelTogglePressed = true;
        } else {
          if (!this.touchHeld.has(key)) {
            this.touchJustPressed.add(key);
          }
          this.touchHeld.add(key);
        }
        btn.classList.add('active');
      };

      const up = (e: PointerEvent) => {
        e.preventDefault();
        activePointers.delete(e.pointerId);
        if (activePointers.size === 0) {
          this.touchHeld.delete(key);
          btn.classList.remove('active');
        }
      };

      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
    });
  }

  public bindVirtualJoystick(base: HTMLElement, knob: HTMLElement): void {
    const maxRadius = 38;
    const deadzone = 11;

    const updateStick = (clientX: number, clientY: number) => {
      const rect = base.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxRadius) {
        dx = (dx / dist) * maxRadius;
        dy = (dy / dist) * maxRadius;
      }
      knob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;

      this.joyDirs.clear();
      if (dx < -deadzone) this.joyDirs.add('left');
      if (dx > deadzone) this.joyDirs.add('right');
      if (dy < -deadzone) this.joyDirs.add('up');
      if (dy > deadzone) this.joyDirs.add('down');
    };

    const resetStick = () => {
      this.joyPointerId = null;
      this.joyDirs.clear();
      knob.style.transform = 'translate(0px, 0px)';
      base.classList.remove('active');
    };

    base.addEventListener('pointerdown', (e: PointerEvent) => {
      e.preventDefault();
      if (this.joyPointerId !== null) return;
      this.joyPointerId = e.pointerId;
      if (base.setPointerCapture) {
        try {
          base.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
      base.classList.add('active');
      updateStick(e.clientX, e.clientY);
    });

    base.addEventListener('pointermove', (e: PointerEvent) => {
      if (e.pointerId !== this.joyPointerId) return;
      e.preventDefault();
      updateStick(e.clientX, e.clientY);
    });

    const endStick = (e: PointerEvent) => {
      if (e.pointerId !== this.joyPointerId) return;
      e.preventDefault();
      resetStick();
    };
    base.addEventListener('pointerup', endStick);
    base.addEventListener('pointercancel', endStick);
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const code = e.code;
    if (
      [
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'Space',
        'Tab',
      ].includes(code)
    ) {
      e.preventDefault();
    }

    if (code === 'KeyM' && !e.repeat) {
      this.onMuteToggle?.();
      return;
    }

    if (!this.held.has(code)) {
      this.justPressed.add(code);

      // Double-tap Left/Right to dash (classic Double Dragon run!)
      if (code === 'ArrowRight' || code === 'KeyD') {
        const now = performance.now();
        if (this.lastTapDir === 'right' && now - this.lastTapTime < 260) {
          this.doubleTapDash = true;
        }
        this.lastTapDir = 'right';
        this.lastTapTime = now;
      } else if (code === 'ArrowLeft' || code === 'KeyA') {
        const now = performance.now();
        if (this.lastTapDir === 'left' && now - this.lastTapTime < 260) {
          this.doubleTapDash = true;
        }
        this.lastTapDir = 'left';
        this.lastTapTime = now;
      }

      if (code >= 'Digit1' && code <= 'Digit5') {
        this.weaponDigitPressed = Number(code.replace('Digit', ''));
      }
    }

    this.held.add(code);
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.held.delete(e.code);
  }

  private handleBlur(): void {
    this.held.clear();
    this.justPressed.clear();
    this.touchHeld.clear();
    this.touchJustPressed.clear();
    this.joyDirs.clear();
    this.joyPointerId = null;
    this.touchWheelTogglePressed = false;
  }

  private isDown(codes: string[], touchKey?: string): boolean {
    if (touchKey && this.touchHeld.has(touchKey)) return true;
    if (
      touchKey &&
      (touchKey === 'left' || touchKey === 'right' || touchKey === 'up' || touchKey === 'down') &&
      this.joyDirs.has(touchKey)
    ) {
      return true;
    }
    return codes.some((c) => this.held.has(c));
  }

  private wasPressed(codes: string[], touchKey?: string): boolean {
    if (touchKey && this.touchJustPressed.has(touchKey)) return true;
    return codes.some((c) => this.justPressed.has(c));
  }

  public poll(): InputSnapshot {
    const snap: InputSnapshot = {
      left: this.isDown(['KeyA', 'ArrowLeft'], 'left'),
      right: this.isDown(['KeyD', 'ArrowRight'], 'right'),
      up: this.isDown(['KeyW', 'ArrowUp'], 'up'),
      down: this.isDown(['KeyS', 'ArrowDown'], 'down'),
      punch: this.isDown(['KeyJ', 'KeyZ'], 'punch'),
      kick: this.isDown(['KeyK', 'KeyX'], 'kick'),
      jump: this.isDown(['Space'], 'jump'),
      dash: this.isDown(['ShiftLeft', 'ShiftRight'], 'dash'),
      finisher: this.isDown(['KeyL', 'KeyC'], 'finisher'),
      wheel: this.isDown(['KeyQ', 'Tab']),
      pause: this.isDown(['KeyP', 'Escape']),
      punchPressed: this.wasPressed(['KeyJ', 'KeyZ'], 'punch'),
      kickPressed: this.wasPressed(['KeyK', 'KeyX'], 'kick'),
      jumpPressed: this.wasPressed(['Space'], 'jump'),
      dashPressed:
        this.wasPressed(['ShiftLeft', 'ShiftRight'], 'dash') || this.doubleTapDash,
      finisherPressed: this.wasPressed(['KeyL', 'KeyC'], 'finisher'),
      wheelPressed: this.wasPressed(['KeyQ', 'Tab']) || this.touchWheelTogglePressed,
      pausePressed: this.wasPressed(['KeyP', 'Escape']),
      confirmPressed: this.wasPressed(['Enter', 'Space', 'KeyJ', 'KeyZ'], 'punch'),
      weaponDigit: this.weaponDigitPressed,
    };

    this.justPressed.clear();
    this.touchJustPressed.clear();
    this.doubleTapDash = false;
    this.weaponDigitPressed = null;
    this.touchWheelTogglePressed = false;
    return snap;
  }
}
