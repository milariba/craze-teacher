import './style.css';
import { GameEngine } from './game/GameEngine';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const btnEndless = document.getElementById('btn-endless') as HTMLButtonElement;
const btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
const btnMusic = document.getElementById('btn-music') as HTMLButtonElement;
const btnSfx = document.getElementById('btn-sfx') as HTMLButtonElement;
const btnFullscreen = document.getElementById('btn-fullscreen') as HTMLButtonElement;
const btnTouch = document.getElementById('btn-touch') as HTMLButtonElement;
const btnHelp = document.getElementById('btn-help') as HTMLButtonElement;
const touchControls = document.getElementById('touch-controls') as HTMLDivElement;
const helpBar = document.getElementById('help-bar') as HTMLDivElement;
const joystickBase = document.getElementById('joystick-base') as HTMLDivElement;
const joystickKnob = document.getElementById('joystick-knob') as HTMLDivElement;
const tbtnFinisher = document.getElementById('tbtn-finisher') as HTMLButtonElement;
const tbtnWeaponName = document.getElementById('tbtn-weapon-name') as HTMLElement;
const weaponQuickbar = document.getElementById('weapon-quickbar') as HTMLDivElement;

function syncMusicButton(muted: boolean): void {
  btnMusic.textContent = muted ? '🔇🎵' : '🎵';
  btnMusic.style.opacity = muted ? '0.6' : '1';
}

function syncSfxButton(muted: boolean): void {
  btnSfx.textContent = muted ? '🔇' : '🔊';
  btnSfx.style.opacity = muted ? '0.6' : '1';
}

let lastWeaponLabel = '';
let lastFinisherReady = false;
let lastUnlockedCount = 0;

function syncWeaponQuickbar(): void {
  const buttons = weaponQuickbar.querySelectorAll<HTMLButtonElement>('[data-weapon]');
  buttons.forEach((b) => {
    const wid = b.dataset.weapon as typeof engine.player.weapon;
    const unlocked = engine.player.unlockedWeapons.has(wid);
    b.classList.toggle('locked', !unlocked);
    b.classList.toggle('active', engine.player.weapon === wid);
  });
}

const engine = new GameEngine(canvas, syncMusicButton, (ui) => {
  if (ui.weaponLabel !== lastWeaponLabel || engine.player.unlockedWeapons.size !== lastUnlockedCount) {
    lastWeaponLabel = ui.weaponLabel;
    lastUnlockedCount = engine.player.unlockedWeapons.size;
    tbtnWeaponName.textContent = ui.weaponLabel;
    syncWeaponQuickbar();
  }
  if (ui.finisherReady !== lastFinisherReady) {
    lastFinisherReady = ui.finisherReady;
    tbtnFinisher.classList.toggle('ready', ui.finisherReady);
  }
});

weaponQuickbar.querySelectorAll<HTMLButtonElement>('[data-weapon]').forEach((b) => {
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    engine.sound.unlock();
    const wid = b.dataset.weapon as typeof engine.player.weapon;
    if (engine.player.unlockedWeapons.has(wid)) {
      engine.player.weapon = wid;
      engine.sound.playWheelToggle(false);
      syncWeaponQuickbar();
    }
  });
});

engine.input.bindTouchButtons(touchControls);
engine.input.bindVirtualJoystick(joystickBase, joystickKnob);

// Ensure Web Audio unlocks cleanly on very first mobile touch anywhere
const unlockOnce = () => {
  engine.sound.unlock();
};
window.addEventListener('pointerdown', unlockOnce, { once: true });

btnEndless.addEventListener('click', () => {
  engine.startEndlessMode();
});

btnPause.addEventListener('click', () => {
  engine.togglePause();
  btnPause.textContent = engine.mode === 'paused' ? '▶' : '⏸';
});

btnMusic.addEventListener('click', () => {
  engine.sound.unlock();
  engine.sound.setMusicMuted(!engine.sound.musicMuted);
  syncMusicButton(engine.sound.musicMuted);
});

btnSfx.addEventListener('click', () => {
  engine.sound.unlock();
  engine.sound.setSfxMuted(!engine.sound.sfxMuted);
  syncSfxButton(engine.sound.sfxMuted);
});

let touchVisible = false;
const isMobileDevice =
  ('ontouchstart' in window || navigator.maxTouchPoints > 0) && window.innerWidth <= 920;
if (isMobileDevice) {
  touchVisible = true;
  touchControls.classList.remove('hidden');
  btnTouch.textContent = '🎮 触屏键: 开';
}

btnFullscreen.addEventListener('click', () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
});

document.addEventListener('fullscreenchange', () => {
  btnFullscreen.textContent = document.fullscreenElement ? '⛶ 退出全屏' : '⛶ 全屏';
});

btnTouch.addEventListener('click', () => {
  touchVisible = !touchVisible;
  touchControls.classList.toggle('hidden', !touchVisible);
  btnTouch.textContent = touchVisible ? '🎮 触屏: 开' : '🎮 触屏: 关';
});

btnHelp.addEventListener('click', () => {
  helpBar.classList.toggle('hidden');
});

// Prevent double-tap zoom & long-press menu on mobile browsers / WeChat
document.addEventListener('contextmenu', (e) => {
  if (window.innerWidth <= 920) e.preventDefault();
});

// Expose debug handle on window for easy QA inspection
(window as unknown as { __CRAZE_TEACHER__: GameEngine }).__CRAZE_TEACHER__ = engine;

engine.start();
