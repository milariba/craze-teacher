import { EnemyKind } from '../game/types';
import {
  createPixelCanvas,
  pxCircle,
  pxDot,
  pxEllipse,
  pxPoly,
  pxRect,
} from './PixelCanvas';

export type TeacherMood = 'normal' | 'hurt' | 'rage';

function bakePortrait(drawFn: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const { canvas, ctx } = createPixelCanvas(48, 48);
  drawFn(ctx);
  return canvas;
}

function drawTeacherPortrait(ctx: CanvasRenderingContext2D, mood: TeacherMood): void {
  // Dramatic arcade portrait backdrop!
  if (mood === 'rage') {
    pxRect(ctx, 0, 0, 48, 48, '#590d22');
    // Fiery rage streaks behind teacher!
    pxPoly(ctx, [[0, 48], [10, 12], [20, 48]], '#a4161a');
    pxPoly(ctx, [[26, 48], [38, 8], [48, 48]], '#ba181b');
    pxPoly(ctx, [[12, 48], [24, 18], [36, 48]], '#ff7b00');
  } else if (mood === 'hurt') {
    pxRect(ctx, 0, 0, 48, 48, '#3d1c2e');
    pxRect(ctx, 0, 30, 48, 18, '#5c2638');
  } else {
    pxRect(ctx, 0, 0, 48, 48, '#2b2038');
    pxRect(ctx, 0, 28, 48, 20, '#4f3548');
    pxRect(ctx, 0, 38, 48, 10, '#804c4e'); // warm sunset glow!
  }

  // Shoulders (Sage green cardigan + white collar)
  pxEllipse(ctx, 24, 46, 20, 12, '#8da86e');
  pxEllipse(ctx, 14, 46, 10, 10, '#68824c');
  pxEllipse(ctx, 34, 45, 9, 9, '#b5cf91');
  pxPoly(ctx, [[17, 36], [31, 36], [24, 45]], '#ffffff');

  // Neck
  pxRect(ctx, 20, 31, 8, 8, '#e3ad86');

  // Low chestnut bun visible behind head
  pxCircle(ctx, 10, 26, 7, '#4a2b20');
  pxCircle(ctx, 11, 24, 4, '#6e4232');
  pxRect(ctx, 14, 22, 3, 7, '#e63946');

  // Rounded face
  pxEllipse(ctx, 25, 22, 12, 13, '#fad2b4');
  pxEllipse(ctx, 25, 30, 9, 5, '#e3ad86');
  pxEllipse(ctx, 25, 23, 11, 10, '#fad2b4');

  // Layered hair + bangs + sunset highlight
  pxEllipse(ctx, 24, 12, 13.5, 8.5, '#593629');
  pxPoly(ctx, [[11, 13], [16, 13], [16, 29], [12, 27]], '#4a2b20');
  pxPoly(ctx, [[34, 13], [38, 13], [37, 27], [34, 26]], '#4a2b20');
  pxEllipse(ctx, 27, 8, 7, 2.5, '#99654e'); // glossy hair rim
  // Bang strands
  pxPoly(ctx, [[14, 12], [22, 12], [19, 19]], '#593629');
  pxPoly(ctx, [[22, 12], [31, 12], [28, 18]], '#593629');

  // Cheek blush
  pxRect(ctx, 16, 26, 4, 2, '#f59b9b');
  pxRect(ctx, 30, 26, 4, 2, '#f59b9b');

  // Eyes & Expression!
  if (mood === 'rage') {
    // Glowing golden-flame anime eyes!
    pxRect(ctx, 17, 19, 6, 2, '#1b1022');
    pxRect(ctx, 27, 19, 6, 2, '#1b1022');
    pxRect(ctx, 17, 21, 6, 4, '#ffe066');
    pxRect(ctx, 27, 21, 6, 4, '#ffe066');
    pxRect(ctx, 19, 22, 2, 2, '#ffffff');
    pxRect(ctx, 29, 22, 2, 2, '#ffffff');
    // Fiery shout mouth
    pxEllipse(ctx, 25, 30, 4.5, 3, '#a4161a');
    pxRect(ctx, 22, 28, 6, 1.5, '#ffffff');
    // Popping anime anger vein on forehead!
    pxRect(ctx, 32, 14, 4, 1.5, '#ff2a4b');
    pxRect(ctx, 33, 13, 1.5, 4, '#ff2a4b');
  } else if (mood === 'hurt') {
    // Fierce clenched pain expression + anger vein
    pxRect(ctx, 17, 20, 6, 2, '#1b1022');
    pxRect(ctx, 27, 20, 6, 2, '#1b1022');
    pxRect(ctx, 18, 22, 5, 2, '#1b1022');
    pxRect(ctx, 27, 22, 5, 2, '#1b1022');
    pxRect(ctx, 21, 29, 8, 3, '#b53838');
    pxRect(ctx, 22, 29, 6, 1.5, '#ffffff');
    pxRect(ctx, 32, 14, 4, 1.5, '#ff4d6d');
    pxRect(ctx, 33, 13, 1.5, 4, '#ff4d6d');
  } else {
    // Sharp, confident teacher eyes with white shine
    pxRect(ctx, 17, 19, 6, 1.5, '#3d2218');
    pxRect(ctx, 27, 19, 6, 1.5, '#3d2218');
    pxRect(ctx, 17, 21, 6, 4, '#ffffff');
    pxRect(ctx, 27, 21, 6, 4, '#ffffff');
    pxRect(ctx, 19, 21, 3.5, 4, '#1b1022');
    pxRect(ctx, 29, 21, 3.5, 4, '#1b1022');
    pxDot(ctx, 21, 21, '#ffffff');
    pxDot(ctx, 31, 21, '#ffffff');
    // Confident slight smirk
    pxRect(ctx, 22, 29, 6, 1.5, '#c46464');
  }
}

function drawBossPortrait(ctx: CanvasRenderingContext2D, kind: EnemyKind): void {
  const configs: Partial<
    Record<
      EnemyKind,
      {
        bg: string;
        top: string;
        skin: string;
        hair: string;
        bald?: boolean;
        afro?: boolean;
        ponytail?: boolean;
        glasses?: boolean;
        tie?: string;
        goldButtons?: boolean;
      }
    >
  > = {
    boss_snack_mom: {
      bg: '#4d141c',
      top: '#d12c2c',
      skin: '#f2bf96',
      hair: '#1f1821',
      afro: true,
    },
    boss_blame_dad: {
      bg: '#162840',
      top: '#2a4266',
      skin: '#eeb68c',
      hair: '#3a343b',
      bald: true,
    },
    boss_group_mom: {
      bg: '#421238',
      top: '#c71f8c',
      skin: '#f8cda8',
      hair: '#1e1722',
      ponytail: true,
    },
    boss_complaint_dad: {
      bg: '#452b14',
      top: '#bd923c',
      skin: '#ebba92',
      hair: '#2a2220',
    },
    boss_form_director: {
      bg: '#152d4a',
      top: '#6ab6eb',
      skin: '#f2c8a4',
      hair: '#222028',
      glasses: true,
    },
    boss_dean: {
      bg: '#2c1845',
      top: '#5d6573',
      skin: '#e8b38b',
      hair: '#2a2526',
      tie: '#2b4299',
    },
    boss_principal: {
      bg: '#4a2e10',
      top: '#283352',
      skin: '#eebf96',
      hair: '#585863',
      bald: true,
      goldButtons: true,
    },
  };

  const c = configs[kind] ?? {
    bg: '#2c2233',
    top: '#6b7d91',
    skin: '#f2c39b',
    hair: '#2b252c',
  };

  pxRect(ctx, 0, 0, 48, 48, c.bg);
  // Comic diagonal speed band
  pxPoly(ctx, [[0, 32], [48, 12], [48, 48], [0, 48]], 'rgba(0,0,0,0.22)');

  // Shoulders
  pxEllipse(ctx, 24, 47, 22, 12, c.top);
  if (c.tie) {
    pxPoly(ctx, [[18, 36], [30, 36], [24, 47]], '#ffffff');
    pxRect(ctx, 22, 38, 4, 10, c.tie);
  }
  if (c.goldButtons) {
    pxCircle(ctx, 24, 41, 2, '#ffd166');
    pxCircle(ctx, 24, 46, 2, '#ffd166');
  }

  // Hair behind head
  if (c.afro) {
    pxCircle(ctx, 12, 18, 11, c.hair);
    pxCircle(ctx, 24, 11, 13, c.hair);
    pxCircle(ctx, 36, 18, 11, c.hair);
    pxCircle(ctx, 18, 9, 3, '#3d3342');
    pxCircle(ctx, 30, 10, 3, '#3d3342');
  } else if (c.ponytail) {
    pxEllipse(ctx, 37, 23, 6, 11, c.hair);
  }

  // Head
  pxEllipse(ctx, 24, 24, 12.5, 13, c.skin);

  if (c.bald) {
    pxEllipse(ctx, 21, 14, 5, 2.5, '#fff5e6'); // bald shine!
    pxRect(ctx, 11, 19, 3, 8, c.hair);
    pxRect(ctx, 34, 19, 3, 8, c.hair);
  } else if (!c.afro) {
    pxEllipse(ctx, 24, 13, 13, 7, c.hair);
  }

  // Eyes / Glasses
  if (c.glasses) {
    pxRect(ctx, 14, 20, 8, 6, '#1b1022');
    pxRect(ctx, 26, 20, 8, 6, '#1b1022');
    pxRect(ctx, 22, 22, 4, 2, '#1b1022');
    pxRect(ctx, 15, 21, 6, 4, '#c8f0ff');
    pxRect(ctx, 27, 21, 6, 4, '#c8f0ff');
    pxDot(ctx, 16, 21, '#ffffff');
    pxDot(ctx, 28, 21, '#ffffff');
  } else {
    pxRect(ctx, 15, 19, 7, 2, '#1b1022'); // fierce brows
    pxRect(ctx, 26, 19, 7, 2, '#1b1022');
    pxRect(ctx, 16, 22, 5, 3, '#ffffff');
    pxRect(ctx, 27, 22, 5, 3, '#ffffff');
    pxRect(ctx, 17, 22, 3, 3, '#1b1022');
    pxRect(ctx, 28, 22, 3, 3, '#1b1022');
  }

  // Angry shouting mouth!
  pxEllipse(ctx, 24, 31, 5, 3.5, '#9e1f1f');
  pxRect(ctx, 20, 29, 8, 1.5, '#ffffff');
}

export class PortraitBank {
  public teacher: Record<TeacherMood, HTMLCanvasElement | HTMLImageElement>;
  public bosses: Partial<Record<EnemyKind, HTMLCanvasElement | HTMLImageElement>> = {};

  constructor() {
    this.teacher = {
      normal: bakePortrait((ctx) => drawTeacherPortrait(ctx, 'normal')),
      hurt: bakePortrait((ctx) => drawTeacherPortrait(ctx, 'hurt')),
      rage: bakePortrait((ctx) => drawTeacherPortrait(ctx, 'rage')),
    };

    const bossKinds: EnemyKind[] = [
      'boss_snack_mom',
      'boss_blame_dad',
      'boss_group_mom',
      'boss_complaint_dad',
      'boss_form_director',
      'boss_dean',
      'boss_principal',
    ];
    for (const k of bossKinds) {
      this.bosses[k] = bakePortrait((ctx) => drawBossPortrait(ctx, k));
    }
  }

  public applyExternalPortraits(portraits: Record<string, HTMLImageElement>): void {
    if (portraits.teacher_normal) this.teacher.normal = portraits.teacher_normal;
    if (portraits.teacher_hurt) this.teacher.hurt = portraits.teacher_hurt;
    if (portraits.teacher_rage) this.teacher.rage = portraits.teacher_rage;
    const bossKinds: EnemyKind[] = [
      'boss_snack_mom',
      'boss_blame_dad',
      'boss_group_mom',
      'boss_complaint_dad',
      'boss_form_director',
      'boss_dean',
      'boss_principal',
    ];
    for (const k of bossKinds) {
      if (portraits[k]) {
        this.bosses[k] = portraits[k];
      }
    }
  }
}
