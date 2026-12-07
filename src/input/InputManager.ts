import { InputSnapshot } from '../game/types';

export class InputManager {
  private held = new Set<string>();
  private justPressed = new Set<string>();
  private touchHeld = new Set<string>();
  private touchJustPressed = new Set<string>();
  private weaponDigitPressed: number | null = null;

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
      const down = (e: Event) => {
        e.preventDefault();
        if (!this.touchHeld.has(key)) {
          this.touchJustPressed.add(key);
        }
        this.touchHeld.add(key);
        btn.classList.add('active');
      };
      const up = (e: Event) => {
        e.preventDefault();
        this.touchHeld.delete(key);
        btn.classList.remove('active');
      };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointerleave', up);
      btn.addEventListener('pointercancel', up);
    });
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
  }

  private isDown(codes: string[], touchKey?: string): boolean {
    if (touchKey && this.touchHeld.has(touchKey)) return true;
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
      wheel: this.isDown(['KeyQ', 'Tab'], 'wheel'),
      pause: this.isDown(['KeyP', 'Escape']),
      punchPressed: this.wasPressed(['KeyJ', 'KeyZ'], 'punch'),
      kickPressed: this.wasPressed(['KeyK', 'KeyX'], 'kick'),
      jumpPressed: this.wasPressed(['Space'], 'jump'),
      dashPressed:
        this.wasPressed(['ShiftLeft', 'ShiftRight'], 'dash') || this.doubleTapDash,
      finisherPressed: this.wasPressed(['KeyL', 'KeyC'], 'finisher'),
      wheelPressed: this.wasPressed(['KeyQ', 'Tab'], 'wheel'),
      pausePressed: this.wasPressed(['KeyP', 'Escape']),
      confirmPressed: this.wasPressed(['Enter', 'Space', 'KeyJ', 'KeyZ'], 'punch'),
      weaponDigit: this.weaponDigitPressed,
    };

    this.justPressed.clear();
    this.touchJustPressed.clear();
    this.doubleTapDash = false;
    this.weaponDigitPressed = null;
    return snap;
  }
}
