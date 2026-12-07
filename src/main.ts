import './style.css';
import { GameEngine } from './game/GameEngine';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const btnEndless = document.getElementById('btn-endless') as HTMLButtonElement;
const btnAudio = document.getElementById('btn-audio') as HTMLButtonElement;
const btnTouch = document.getElementById('btn-touch') as HTMLButtonElement;
const btnHelp = document.getElementById('btn-help') as HTMLButtonElement;
const touchControls = document.getElementById('touch-controls') as HTMLDivElement;
const helpBar = document.getElementById('help-bar') as HTMLDivElement;

function syncAudioButton(muted: boolean): void {
  btnAudio.textContent = muted ? '🔇 音效: 关' : '🔊 音效: 开';
}

const engine = new GameEngine(canvas, syncAudioButton);
engine.input.bindTouchButtons(touchControls);

btnEndless.addEventListener('click', () => {
  engine.startEndlessMode();
});

btnAudio.addEventListener('click', () => {
  engine.sound.unlock();
  engine.sound.setMuted(!engine.sound.muted);
  syncAudioButton(engine.sound.muted);
});

let touchVisible = false;
if ('ontouchstart' in window && window.innerWidth < 900) {
  touchVisible = true;
  touchControls.classList.remove('hidden');
  btnTouch.textContent = '🎮 触屏键: 开';
}

btnTouch.addEventListener('click', () => {
  touchVisible = !touchVisible;
  touchControls.classList.toggle('hidden', !touchVisible);
  btnTouch.textContent = touchVisible ? '🎮 触屏键: 开' : '🎮 触屏键: 关';
});

btnHelp.addEventListener('click', () => {
  helpBar.classList.toggle('hidden');
});

// Expose debug handle on window for easy QA inspection
(window as unknown as { __CRAZE_TEACHER__: GameEngine }).__CRAZE_TEACHER__ = engine;

engine.start();
