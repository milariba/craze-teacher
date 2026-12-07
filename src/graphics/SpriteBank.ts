import { EnemyKind, PickupKind, WeaponId } from '../game/types';
import { BakedSprite, bakeSprite, pxDot, pxRect } from './PixelCanvas';

export type PlayerPose =
  | 'idle'
  | 'walk0'
  | 'walk1'
  | 'walk2'
  | 'walk3'
  | 'dash'
  | 'jump'
  | 'punch1'
  | 'punch2'
  | 'punch3'
  | 'kick'
  | 'jumpKick'
  | 'grab'
  | 'grabKnee'
  | 'swing'
  | 'hurt'
  | 'knockdown'
  | 'victory';

export type EnemyPose = 'idle' | 'walk0' | 'walk1' | 'windup' | 'attack' | 'hurt' | 'knockdown' | 'special';

interface CharacterPalette {
  hair: string;
  hairShade: string;
  skin: string;
  skinShade: string;
  top: string;
  topShade: string;
  topAccent: string;
  pants: string;
  pantsShade: string;
  shoes: string;
  belly?: number; // extra width for heavier builds
  bald?: boolean;
  afro?: boolean;
  ponytail?: boolean;
  glasses?: boolean;
  tie?: string;
  prop?: 'phone' | 'papers' | 'report' | 'none';
}

const ENEMY_PALETTES: Record<EnemyKind, CharacterPalette> = {
  minion_phone: {
    hair: '#2b252c',
    hairShade: '#19141a',
    skin: '#f2c39b',
    skinShade: '#d99e73',
    top: '#6b7b8c',
    topShade: '#4a5766',
    topAccent: '#a2b2c2',
    pants: '#2c303a',
    pantsShade: '#1c1f26',
    shoes: '#d9d9d9',
    prop: 'phone',
  },
  minion_paper: {
    hair: '#3a2a24',
    hairShade: '#241815',
    skin: '#f4c7a1',
    skinShade: '#d9a176',
    top: '#7fa8d4',
    topShade: '#567ea8',
    topAccent: '#ffffff',
    pants: '#343c4a',
    pantsShade: '#212733',
    shoes: '#2b2b2b',
    glasses: true,
    prop: 'papers',
  },
  minion_chat: {
    hair: '#2c1e2f',
    hairShade: '#1b111d',
    skin: '#f7cdb0',
    skinShade: '#dca482',
    top: '#c95d8b',
    topShade: '#9a3e67',
    topAccent: '#ffd1e3',
    pants: '#2e2b42',
    pantsShade: '#1e1c2e',
    shoes: '#f0ece1',
    ponytail: true,
    prop: 'phone',
  },
  boss_snack_mom: {
    hair: '#1e181e',
    hairShade: '#0d090d',
    skin: '#f2bf96',
    skinShade: '#d6976c',
    top: '#c92a2a', // Red puffer vest!
    topShade: '#8f1919',
    topAccent: '#2b2b33', // Black sleeves
    pants: '#2d2e38',
    pantsShade: '#1b1c24',
    shoes: '#d63333',
    belly: 4,
    afro: true,
  },
  boss_blame_dad: {
    hair: '#3a343b',
    hairShade: '#241f24',
    skin: '#eeb68c',
    skinShade: '#cf8f63',
    top: '#2b4162', // Deep navy tracksuit
    topShade: '#1b2a42',
    topAccent: '#486591',
    pants: '#363b47',
    pantsShade: '#232730',
    shoes: '#302826',
    belly: 5,
    bald: true,
  },
  boss_group_mom: {
    hair: '#1e1821',
    hairShade: '#100c12',
    skin: '#f7cba8',
    skinShade: '#daa27c',
    top: '#c21e88', // Bright magenta sweater
    topShade: '#8a1260',
    topAccent: '#e655b3',
    pants: '#323a4f',
    pantsShade: '#202636',
    shoes: '#2c2c34',
    ponytail: true,
    prop: 'phone',
  },
  boss_complaint_dad: {
    hair: '#2a2220',
    hairShade: '#171110',
    skin: '#ebba92',
    skinShade: '#cc9368',
    top: '#b58d3d', // Khaki jacket
    topShade: '#826325',
    topAccent: '#2f2b2b',
    pants: '#2b2d36',
    pantsShade: '#1a1b22',
    shoes: '#33241d',
    belly: 3,
    prop: 'phone',
  },
  boss_form_director: {
    hair: '#222026',
    hairShade: '#111014',
    skin: '#f2c8a4',
    skinShade: '#d49f77',
    top: '#69b3e7', // Light blue shirt
    topShade: '#4287ba',
    topAccent: '#d9f0ff',
    pants: '#262933',
    pantsShade: '#161820',
    shoes: '#1e1a1a',
    glasses: true,
    prop: 'papers',
  },
  boss_dean: {
    hair: '#2a2526',
    hairShade: '#161213',
    skin: '#e8b38b',
    skinShade: '#c78c62',
    top: '#5c6370', // Grey formal suit
    topShade: '#3e434d',
    topAccent: '#e9ecef',
    pants: '#3a3f4a',
    pantsShade: '#262a33',
    shoes: '#1a1616',
    belly: 3,
    tie: '#2c3e8c',
  },
  boss_principal: {
    hair: '#4a4a52',
    hairShade: '#2d2d33',
    skin: '#eebf96',
    skinShade: '#cc956c',
    top: '#2a334d', // Dark Zhongshan/Mao suit
    topShade: '#192033',
    topAccent: '#465378',
    pants: '#1e2436',
    pantsShade: '#111521',
    shoes: '#1a1616',
    belly: 3,
    bald: true,
    prop: 'report',
  },
};

function drawTeacherFrame(ctx: CanvasRenderingContext2D, pose: PlayerPose): void {
  const cx = 24;
  const baseY = 50;

  if (pose === 'knockdown') {
    // Lying flat on ground
    pxRect(ctx, 8, baseY - 10, 12, 7, '#273454');
    pxRect(ctx, 4, baseY - 9, 5, 5, '#f8f9fa');
    pxRect(ctx, 20, baseY - 12, 13, 9, '#8da86e');
    pxRect(ctx, 22, baseY - 11, 10, 3, '#aec78c');
    pxRect(ctx, 33, baseY - 13, 9, 9, '#f8cfb0');
    pxRect(ctx, 36, baseY - 15, 7, 6, '#593629');
    pxRect(ctx, 42, baseY - 13, 4, 4, '#47291e'); // bun
    pxRect(ctx, 18, baseY - 5, 4, 4, '#ffd43b'); // duck keychain
    return;
  }

  let bobY = 0;
  let leanX = 0;
  let leftLegX = cx - 4;
  let rightLegX = cx + 1;
  let leftLegY = baseY - 14;
  let rightLegY = baseY - 14;
  let kicking = false;
  let highKick = false;

  if (pose === 'walk0' || pose === 'walk2') {
    bobY = -1;
    leftLegX = pose === 'walk0' ? cx - 6 : cx + 2;
    rightLegX = pose === 'walk0' ? cx + 3 : cx - 6;
  } else if (pose === 'walk1' || pose === 'walk3') {
    leftLegX = cx - 3;
    rightLegX = cx + 1;
  } else if (pose === 'dash') {
    leanX = 3;
    bobY = 2;
    leftLegX = cx - 8;
    rightLegX = cx + 5;
  } else if (pose === 'jump') {
    bobY = -3;
    leftLegY = baseY - 16;
    rightLegY = baseY - 18;
  } else if (pose === 'kick' || pose === 'jumpKick') {
    kicking = true;
    highKick = pose === 'kick';
    leanX = -2;
  } else if (pose === 'grabKnee') {
    leanX = 2;
    rightLegX = cx + 6;
    rightLegY = baseY - 21;
  } else if (pose === 'hurt') {
    leanX = -3;
    bobY = 1;
  } else if (pose === 'victory') {
    bobY = -1;
  }

  const ty = baseY - 30 + bobY;
  const tx = cx + leanX;

  // --- LEGS (Navy pants + crisp white sneakers) ---
  if (kicking) {
    // Supporting leg
    pxRect(ctx, cx - 5, baseY - 15, 5, 13, '#1b243d');
    pxRect(ctx, cx - 6, baseY - 3, 7, 3, '#f8f9fa');
    // High dramatic outstretched kicking leg (just like the video!)
    if (highKick) {
      pxRect(ctx, cx, baseY - 19, 8, 5, '#273454');
      pxRect(ctx, cx + 6, baseY - 24, 9, 5, '#273454');
      pxRect(ctx, cx + 14, baseY - 28, 6, 5, '#f8f9fa'); // white sneaker!
      pxRect(ctx, cx + 15, baseY - 27, 4, 2, '#dee2e6');
    } else {
      // Jump kick forward
      pxRect(ctx, cx + 1, baseY - 17, 13, 5, '#273454');
      pxRect(ctx, cx + 13, baseY - 18, 6, 5, '#f8f9fa');
    }
  } else {
    // Back leg
    pxRect(ctx, leftLegX, leftLegY, 4, 12, '#1b243d');
    pxRect(ctx, leftLegX, leftLegY + 11, 6, 3, '#e9ecef');
    // Front leg
    pxRect(ctx, rightLegX, rightLegY, 4, 12, '#273454');
    pxRect(ctx, rightLegX, rightLegY + 11, 6, 3, '#ffffff');
  }

  // --- TORSO (Sage green knit cardigan + white collar) ---
  pxRect(ctx, tx - 6, ty, 12, 16, '#8da86e');
  pxRect(ctx, tx - 6, ty + 1, 3, 14, '#6c8750'); // shadow side
  pxRect(ctx, tx + 2, ty + 1, 3, 12, '#aec78c'); // sunset rim highlight
  // White collar & belt
  pxRect(ctx, tx - 2, ty - 1, 5, 3, '#ffffff');
  pxRect(ctx, tx - 6, ty + 14, 12, 2, '#1b243d');

  // --- WHITE CANVAS TOTE BAG (slung behind/side) ---
  pxRect(ctx, tx - 9, ty + 6, 5, 11, '#f4efe6');
  pxRect(ctx, tx - 9, ty + 14, 5, 3, '#dcd2c0');
  pxRect(ctx, tx - 7, ty + 1, 2, 6, '#e6dfd3'); // strap

  // --- ICONIC YELLOW RUBBER DUCK KEYCHAIN at waist! ---
  const duckSway = pose === 'walk0' || pose === 'kick' || pose === 'dash' ? -2 : 0;
  pxRect(ctx, tx - 5 + duckSway, ty + 16, 4, 4, '#ffd43b');
  pxDot(ctx, tx - 2 + duckSway, ty + 17, '#ff7b00'); // orange duck beak
  pxDot(ctx, tx - 4 + duckSway, ty + 17, '#1c121e'); // tiny eye

  // --- HEAD (Low brown bun + warm skin + thin glasses) ---
  const hx = tx - 4;
  const hy = ty - 12;
  // Low hair bun at back
  pxRect(ctx, hx - 4, hy + 4, 4, 5, '#4a2b20');
  pxRect(ctx, hx - 3, hy + 5, 2, 3, '#6b4232');
  // Hair crown
  pxRect(ctx, hx - 1, hy, 10, 5, '#593629');
  pxRect(ctx, hx + 5, hy + 1, 4, 2, '#7d4f3d'); // sunset highlight on hair
  // Face
  pxRect(ctx, hx + 1, hy + 4, 8, 7, '#f8cfb0');
  pxRect(ctx, hx + 1, hy + 9, 7, 2, '#e3ad86');
  // Hair side lock
  pxRect(ctx, hx - 1, hy + 4, 3, 6, '#4a2b20');
  // Eye + determined brow
  if (pose === 'hurt') {
    pxRect(ctx, hx + 5, hy + 6, 3, 1, '#1c121e');
    pxRect(ctx, hx + 6, hy + 9, 2, 2, '#b53838'); // open mouth
  } else {
    pxRect(ctx, hx + 5, hy + 5, 3, 1, '#3d2218'); // angry brow
    pxDot(ctx, hx + 6, hy + 7, '#1c121e'); // eye
    pxDot(ctx, hx + 7, hy + 7, '#1c121e');
  }

  // --- FRONT ARM / ATTACK POSES ---
  if (pose === 'punch1') {
    // Quick jab forward
    pxRect(ctx, tx + 4, ty + 2, 11, 4, '#8da86e');
    pxRect(ctx, tx + 15, ty + 2, 4, 4, '#f8cfb0');
    pxRect(ctx, tx + 18, ty + 1, 2, 6, '#ffe599'); // punch impact streak
  } else if (pose === 'punch2') {
    // Power cross punch
    pxRect(ctx, tx + 4, ty + 3, 14, 4, '#aec78c');
    pxRect(ctx, tx + 17, ty + 2, 5, 5, '#f8cfb0');
  } else if (pose === 'punch3') {
    // Rising uppercut!
    pxRect(ctx, tx + 4, ty - 6, 5, 11, '#aec78c');
    pxRect(ctx, tx + 4, ty - 10, 5, 5, '#f8cfb0');
    pxRect(ctx, tx + 2, ty - 12, 8, 2, '#ffd166');
  } else if (pose === 'grab' || pose === 'grabKnee') {
    // Both arms reaching out grabbing opponent collar
    pxRect(ctx, tx + 4, ty + 2, 10, 4, '#8da86e');
    pxRect(ctx, tx + 13, ty + 2, 4, 4, '#f8cfb0');
  } else if (pose === 'swing') {
    // Heavy overhead/horizontal swing arm
    pxRect(ctx, tx + 3, ty + 1, 11, 4, '#aec78c');
    pxRect(ctx, tx + 13, ty + 1, 4, 4, '#f8cfb0');
  } else if (pose === 'victory') {
    // Fist raised triumphantly!
    pxRect(ctx, tx + 3, ty - 9, 4, 12, '#aec78c');
    pxRect(ctx, tx + 3, ty - 13, 4, 4, '#f8cfb0');
  } else if (pose === 'kick') {
    // Guard arms while kicking
    pxRect(ctx, tx - 5, ty + 3, 5, 6, '#6c8750');
    pxRect(ctx, tx + 2, ty + 3, 5, 5, '#aec78c');
  } else {
    // Standard Double Dragon fighting stance arm
    const armShift = pose === 'walk0' ? 2 : pose === 'walk2' ? -2 : 0;
    pxRect(ctx, tx + 2 + armShift, ty + 3, 5, 8, '#aec78c');
    pxRect(ctx, tx + 4 + armShift, ty + 9, 4, 3, '#f8cfb0');
  }
}

function drawEnemyFrame(
  ctx: CanvasRenderingContext2D,
  kind: EnemyKind,
  pose: EnemyPose,
): void {
  const pal = ENEMY_PALETTES[kind];
  const cx = 24;
  const baseY = 50;
  const belly = pal.belly ?? 0;

  if (pose === 'knockdown') {
    pxRect(ctx, 6, baseY - 10, 12, 7, pal.pants);
    pxRect(ctx, 3, baseY - 9, 5, 5, pal.shoes);
    pxRect(ctx, 18, baseY - 12 - Math.floor(belly / 2), 14, 10 + Math.floor(belly / 2), pal.top);
    pxRect(ctx, 32, baseY - 12, 9, 8, pal.skin);
    if (!pal.bald) pxRect(ctx, 35, baseY - 15, 7, 5, pal.hair);
    return;
  }

  let bobY = 0;
  let leanX = 0;
  let lLegX = cx - 5;
  let rLegX = cx + 1;

  if (pose === 'walk0') {
    bobY = -1;
    lLegX = cx - 7;
    rLegX = cx + 3;
  } else if (pose === 'walk1') {
    bobY = 0;
    lLegX = cx + 2;
    rLegX = cx - 6;
  } else if (pose === 'windup') {
    leanX = -3;
    bobY = 1;
  } else if (pose === 'attack') {
    leanX = 4;
  } else if (pose === 'hurt' || pose === 'special') {
    leanX = -3;
    bobY = -1;
  }

  const ty = baseY - 30 + bobY;
  const tx = cx + leanX;

  // --- LEGS ---
  pxRect(ctx, lLegX, baseY - 14, 5, 11, pal.pantsShade);
  pxRect(ctx, lLegX, baseY - 3, 6, 3, pal.shoes);
  pxRect(ctx, rLegX, baseY - 14, 5, 11, pal.pants);
  pxRect(ctx, rLegX, baseY - 3, 6, 3, pal.shoes);

  // --- TORSO ---
  const tw = 12 + belly;
  const leftTorso = tx - Math.floor(tw / 2);
  pxRect(ctx, leftTorso, ty, tw, 17, pal.top);
  pxRect(ctx, leftTorso, ty, 3, 16, pal.topShade);
  // Puffer vest ribs for Snack Mom
  if (kind === 'boss_snack_mom') {
    pxRect(ctx, leftTorso + 1, ty + 4, tw - 2, 1, '#8f1919');
    pxRect(ctx, leftTorso + 1, ty + 8, tw - 2, 1, '#8f1919');
    pxRect(ctx, leftTorso + 1, ty + 12, tw - 2, 1, '#8f1919');
    pxRect(ctx, leftTorso - 2, ty + 2, 3, 10, pal.topAccent); // black sleeve
  } else if (pal.tie) {
    // Formal suit lapel + tie for Dean
    pxRect(ctx, tx - 1, ty, 4, 8, pal.topAccent);
    pxRect(ctx, tx, ty + 1, 2, 10, pal.tie);
  } else if (kind === 'boss_principal') {
    // Zhongshan buttons
    pxDot(ctx, tx + 1, ty + 3, '#ffd166');
    pxDot(ctx, tx + 1, ty + 7, '#ffd166');
    pxDot(ctx, tx + 1, ty + 11, '#ffd166');
  } else {
    pxRect(ctx, tx + Math.floor(tw / 2) - 3, ty + 1, 2, 13, pal.topAccent);
  }

  // --- HEAD ---
  const hx = tx - 4;
  const hy = ty - 12;

  if (pal.afro) {
    // Iconic curly afro for Snack Mom
    pxRect(ctx, hx - 5, hy - 4, 18, 12, pal.hair);
    pxRect(ctx, hx - 3, hy - 6, 14, 4, pal.hair);
    pxDot(ctx, hx - 2, hy - 3, '#383038');
    pxDot(ctx, hx + 6, hy - 4, '#383038');
  } else if (pal.ponytail) {
    pxRect(ctx, hx - 5, hy + 1, 5, 9, pal.hairShade); // ponytail
    pxRect(ctx, hx - 1, hy - 1, 10, 5, pal.hair);
  } else if (pal.bald) {
    // Shiny bald dome with side fringe
    pxRect(ctx, hx, hy, 9, 4, pal.skin);
    pxRect(ctx, hx + 2, hy + 1, 3, 1, '#fff3e6'); // shiny scalp!
    pxRect(ctx, hx - 1, hy + 3, 2, 4, pal.hair);
  } else {
    pxRect(ctx, hx - 1, hy - 1, 10, 5, pal.hair);
    pxRect(ctx, hx - 1, hy + 3, 2, 5, pal.hairShade);
  }

  // Face
  pxRect(ctx, hx + 1, hy + 3, 8, 8, pal.skin);
  pxRect(ctx, hx + 1, hy + 9, 7, 2, pal.skinShade);

  // Glasses
  if (pal.glasses) {
    pxRect(ctx, hx + 4, hy + 5, 5, 3, '#22222c');
    pxRect(ctx, hx + 5, hy + 6, 3, 1, '#aee1ff');
  } else {
    pxRect(ctx, hx + 5, hy + 5, 3, 1, '#1c121e'); // angry brow
    pxDot(ctx, hx + 6, hy + 7, '#1c121e');
  }
  // Shouting mouth
  if (pose === 'attack' || pose === 'windup' || pose === 'hurt') {
    pxRect(ctx, hx + 5, hy + 9, 3, 2, '#992222');
  } else {
    pxRect(ctx, hx + 5, hy + 9, 3, 1, '#7a3b3b');
  }

  // --- SPECIAL VICTIM OVERLAYS (Iconic video moments!) ---
  if (pose === 'special' && kind === 'boss_snack_mom') {
    // Giant colorful Snack Box stuck over her head!
    pxRect(ctx, hx - 4, hy - 7, 17, 15, '#e63946');
    pxRect(ctx, hx - 2, hy - 5, 13, 11, '#ffd166');
    pxRect(ctx, hx, hy - 3, 9, 5, '#4cc9f0');
    pxRect(ctx, hx + 1, hy - 2, 7, 3, '#ffffff');
    pxRect(ctx, hx - 5, hy + 7, 19, 2, '#c9975b'); // cardboard flaps
  } else if (pose === 'special' && kind === 'boss_group_mom') {
    // Wide yellow duct tape slapped over her mouth!
    pxRect(ctx, hx, hy + 7, 11, 4, '#ffd43b');
    pxRect(ctx, hx + 1, hy + 8, 9, 1, '#fff3bf');
  }

  // --- ARMS & PROPS ---
  if (pose === 'attack') {
    pxRect(ctx, tx + 4, ty + 3, 12, 4, pal.top);
    pxRect(ctx, tx + 15, ty + 3, 4, 4, pal.skin);
  } else if (pose === 'windup') {
    pxRect(ctx, tx - 8, ty + 1, 6, 5, pal.topShade);
    pxRect(ctx, tx - 10, ty, 4, 4, pal.skin);
  } else {
    pxRect(ctx, tx + 3, ty + 4, 6, 7, pal.topShade);
    pxRect(ctx, tx + 6, ty + 9, 4, 3, pal.skin);
  }

  // Held props
  if (pal.prop === 'phone' && pose !== 'hurt' && pose !== 'special') {
    pxRect(ctx, tx + 9, ty - 2, 5, 8, '#1e1e26');
    pxRect(ctx, tx + 10, ty - 1, 3, 6, '#e8f6ff'); // bright glowing screen!
  } else if (pal.prop === 'papers' && pose !== 'hurt' && pose !== 'special') {
    // Towering stack of white forms (Form Director!)
    const stackH = kind === 'boss_form_director' ? 24 : 11;
    pxRect(ctx, tx + 7, ty + 10 - stackH, 9, stackH, '#f8f9fa');
    for (let y = ty + 10 - stackH + 2; y < ty + 10; y += 3) {
      pxRect(ctx, tx + 7, y, 9, 1, '#ced4da');
    }
  } else if (pal.prop === 'report' && pose !== 'hurt') {
    // Principal waving exam score report
    pxRect(ctx, tx + 9, ty - 8, 8, 11, '#ffffff');
    pxRect(ctx, tx + 10, ty - 6, 5, 1, '#e63946');
    pxRect(ctx, tx + 10, ty - 3, 6, 1, '#495057');
    pxRect(ctx, tx + 10, ty - 1, 4, 1, '#495057');
  }
}

export class SpriteBank {
  public player: Record<PlayerPose, BakedSprite>;
  public enemies: Record<EnemyKind, Record<EnemyPose, BakedSprite>>;
  public weaponIcons: Record<WeaponId, BakedSprite>;
  public duckBadge: BakedSprite;
  public trashBinIntact: BakedSprite;
  public trashBinStuffed: BakedSprite;
  public colleagueShocked: BakedSprite;
  public colleagueClap0: BakedSprite;
  public colleagueClap1: BakedSprite;
  public guardIdle: BakedSprite;
  public guardSalute: BakedSprite;
  public pickups: Record<PickupKind, BakedSprite>;
  public waterCoolerIntact: BakedSprite;
  public waterCoolerBroken: BakedSprite;
  public supplyBoxIntact: BakedSprite;
  public supplyBoxBroken: BakedSprite;

  constructor() {
    this.player = this.bakePlayerSprites();
    this.enemies = this.bakeEnemySprites();
    this.weaponIcons = this.bakeWeaponIcons();
    this.duckBadge = this.bakeDuckBadge();
    this.trashBinIntact = this.bakeTrashBin(false);
    this.trashBinStuffed = this.bakeTrashBin(true);
    this.colleagueShocked = this.bakeColleague('shocked');
    this.colleagueClap0 = this.bakeColleague('clap0');
    this.colleagueClap1 = this.bakeColleague('clap1');
    this.guardIdle = this.bakeGuard(false);
    this.guardSalute = this.bakeGuard(true);
    this.pickups = this.bakePickups();
    this.waterCoolerIntact = this.bakeWaterCooler(false);
    this.waterCoolerBroken = this.bakeWaterCooler(true);
    this.supplyBoxIntact = this.bakeSupplyBox(false);
    this.supplyBoxBroken = this.bakeSupplyBox(true);
  }

  private bakePlayerSprites(): Record<PlayerPose, BakedSprite> {
    const poses: PlayerPose[] = [
      'idle',
      'walk0',
      'walk1',
      'walk2',
      'walk3',
      'dash',
      'jump',
      'punch1',
      'punch2',
      'punch3',
      'kick',
      'jumpKick',
      'grab',
      'grabKnee',
      'swing',
      'hurt',
      'knockdown',
      'victory',
    ];
    const map = {} as Record<PlayerPose, BakedSprite>;
    for (const p of poses) {
      map[p] = bakeSprite(48, 56, 24, 50, (ctx) => drawTeacherFrame(ctx, p));
    }
    return map;
  }

  private bakeEnemySprites(): Record<EnemyKind, Record<EnemyPose, BakedSprite>> {
    const kinds = Object.keys(ENEMY_PALETTES) as EnemyKind[];
    const poses: EnemyPose[] = [
      'idle',
      'walk0',
      'walk1',
      'windup',
      'attack',
      'hurt',
      'knockdown',
      'special',
    ];
    const result = {} as Record<EnemyKind, Record<EnemyPose, BakedSprite>>;
    for (const k of kinds) {
      const m = {} as Record<EnemyPose, BakedSprite>;
      for (const p of poses) {
        m[p] = bakeSprite(48, 56, 24, 50, (ctx) => drawEnemyFrame(ctx, k, p));
      }
      result[k] = m;
    }
    return result;
  }

  private bakeWeaponIcons(): Record<WeaponId, BakedSprite> {
    return {
      fists: bakeSprite(20, 20, 10, 10, (ctx) => {
        pxRect(ctx, 5, 6, 10, 8, '#f8cfb0');
        pxRect(ctx, 5, 5, 3, 4, '#ffe5c8');
        pxRect(ctx, 8, 5, 3, 4, '#ffe5c8');
        pxRect(ctx, 11, 5, 3, 4, '#ffe5c8');
        pxRect(ctx, 4, 9, 4, 4, '#e3ad86');
      }),
      snackBox: bakeSprite(20, 20, 10, 10, (ctx) => {
        pxRect(ctx, 3, 4, 14, 12, '#e63946');
        pxRect(ctx, 5, 6, 10, 8, '#ffd166');
        pxRect(ctx, 7, 8, 6, 4, '#4cc9f0');
      }),
      examPapers: bakeSprite(20, 20, 10, 10, (ctx) => {
        pxRect(ctx, 5, 3, 10, 14, '#ffffff');
        pxRect(ctx, 6, 5, 7, 1, '#e63946');
        pxRect(ctx, 6, 8, 8, 1, '#495057');
        pxRect(ctx, 6, 11, 6, 1, '#495057');
        pxRect(ctx, 6, 14, 8, 1, '#495057');
      }),
      ductTape: bakeSprite(20, 20, 10, 10, (ctx) => {
        pxRect(ctx, 3, 5, 14, 10, '#ffd43b');
        pxRect(ctx, 5, 7, 10, 6, '#e09f1f');
        pxRect(ctx, 7, 8, 6, 4, '#2b2030');
      }),
      giantPointer: bakeSprite(20, 20, 10, 10, (ctx) => {
        for (let i = 0; i < 14; i++) {
          pxRect(ctx, 3 + i, 15 - i, 3, 3, i > 9 ? '#e8b374' : '#c98842');
        }
        pxRect(ctx, 14, 3, 3, 3, '#ffe5b8');
      }),
    };
  }

  private bakeDuckBadge(): BakedSprite {
    return bakeSprite(18, 18, 9, 9, (ctx) => {
      pxRect(ctx, 4, 8, 10, 6, '#ffd43b');
      pxRect(ctx, 5, 4, 7, 5, '#ffe066');
      pxRect(ctx, 11, 6, 4, 2, '#ff7b00'); // beak
      pxDot(ctx, 9, 6, '#1c121e'); // eye
      pxRect(ctx, 5, 3, 6, 2, '#22222c'); // little cap!
    });
  }

  private bakeTrashBin(stuffed: boolean): BakedSprite {
    return bakeSprite(34, 48, 17, 46, (ctx) => {
      if (stuffed) {
        // Complaint Dad's two legs sticking straight up out of the green bin!
        pxRect(ctx, 9, 4, 5, 16, '#2b2d36');
        pxRect(ctx, 19, 6, 5, 14, '#2b2d36');
        pxRect(ctx, 8, 2, 7, 3, '#3d281f'); // left shoe
        pxRect(ctx, 18, 4, 7, 3, '#3d281f'); // right shoe
      }
      // Big municipal green school trash bin
      pxRect(ctx, 5, 18, 24, 4, '#2b9348'); // rim
      pxRect(ctx, 7, 22, 20, 22, '#25803e'); // body
      pxRect(ctx, 10, 24, 2, 18, '#38b058'); // vertical ribs
      pxRect(ctx, 16, 24, 2, 18, '#38b058');
      pxRect(ctx, 22, 24, 2, 18, '#1b632f');
      pxRect(ctx, 8, 44, 4, 3, '#1e1e24'); // wheel
      pxRect(ctx, 22, 44, 4, 3, '#1e1e24');
    });
  }

  private bakeColleague(mode: 'shocked' | 'clap0' | 'clap1'): BakedSprite {
    return bakeSprite(26, 40, 13, 38, (ctx) => {
      pxRect(ctx, 8, 25, 4, 12, '#2b3245');
      pxRect(ctx, 14, 25, 4, 12, '#2b3245');
      pxRect(ctx, 7, 13, 12, 13, mode === 'shocked' ? '#5e81ac' : '#4a7c59');
      pxRect(ctx, 8, 3, 10, 10, '#f4c7a1');
      pxRect(ctx, 7, 2, 12, 4, '#2e2426');
      pxRect(ctx, 9, 6, 3, 2, '#1c121e'); // glasses
      pxRect(ctx, 14, 6, 3, 2, '#1c121e');
      if (mode === 'shocked') {
        pxRect(ctx, 11, 10, 3, 3, '#a82828'); // O mouth
        pxRect(ctx, 5, 14, 3, 7, '#f4c7a1'); // hands on cheeks
      } else {
        const yOff = mode === 'clap0' ? 0 : -4;
        pxRect(ctx, 5, 10 + yOff, 3, 6, '#f4c7a1');
        pxRect(ctx, 18, 10 + yOff, 3, 6, '#f4c7a1');
      }
    });
  }

  private bakeGuard(salute: boolean): BakedSprite {
    return bakeSprite(32, 50, 16, 48, (ctx) => {
      pxRect(ctx, 11, 33, 4, 14, '#1d2842');
      pxRect(ctx, 17, 33, 4, 14, '#1d2842');
      pxRect(ctx, 9, 17, 14, 17, '#27385c');
      // High-vis reflective vest stripes!
      pxRect(ctx, 10, 20, 12, 3, '#caff66');
      pxRect(ctx, 10, 26, 12, 3, '#caff66');
      // Head + Security cap
      pxRect(ctx, 11, 7, 10, 10, '#f0be96');
      pxRect(ctx, 9, 4, 14, 4, '#1b2640');
      pxRect(ctx, 14, 5, 4, 2, '#ffd166'); // cap badge
      pxDot(ctx, 13, 11, '#1c121e');
      pxDot(ctx, 18, 11, '#1c121e');
      if (salute) {
        pxRect(ctx, 21, 9, 5, 3, '#27385c');
        pxRect(ctx, 19, 7, 3, 3, '#f0be96');
      } else {
        pxRect(ctx, 7, 19, 3, 10, '#1d2842');
        pxRect(ctx, 22, 19, 3, 10, '#1d2842');
      }
    });
  }

  private bakePickups(): Record<PickupKind, BakedSprite> {
    return {
      // 枸杞保温杯 (Heals HP!)
      thermos: bakeSprite(20, 22, 10, 19, (ctx) => {
        pxRect(ctx, 7, 3, 6, 3, '#ced4da'); // steel cap
        pxRect(ctx, 6, 6, 8, 12, '#e63946'); // red goji thermos body!
        pxRect(ctx, 7, 7, 2, 10, '#ff858d'); // glossy highlight
        pxRect(ctx, 6, 15, 8, 3, '#a4161a'); // base
        pxDot(ctx, 10, 10, '#ffe066'); // goji badge
      }),
      // 冰美式 (Speed + Attack Haste!)
      coffee: bakeSprite(20, 22, 10, 19, (ctx) => {
        pxRect(ctx, 11, 2, 2, 6, '#52b788'); // green straw
        pxRect(ctx, 5, 6, 10, 2, '#f8f9fa'); // cup lid
        pxRect(ctx, 6, 8, 8, 10, '#5c3317'); // dark iced americano
        pxRect(ctx, 7, 9, 3, 3, '#b8e1ff'); // ice cubes!
        pxRect(ctx, 11, 10, 2, 2, '#d8f3ff');
        pxRect(ctx, 6, 13, 8, 3, '#e9c46a'); // paper sleeve
      }),
      // 粉笔盒 (Instant Rage + Score!)
      chalk: bakeSprite(20, 22, 10, 19, (ctx) => {
        pxRect(ctx, 4, 8, 12, 10, '#2a9d8f'); // classic green chalk box
        pxRect(ctx, 5, 9, 10, 3, '#e9f5db'); // white chalk sticks peeking out
        pxRect(ctx, 6, 6, 2, 4, '#ffffff');
        pxRect(ctx, 9, 5, 2, 5, '#ffd166');
        pxRect(ctx, 12, 6, 2, 4, '#ff758f');
      }),
    };
  }

  private bakeWaterCooler(broken: boolean): BakedSprite {
    return bakeSprite(28, 52, 14, 49, (ctx) => {
      if (broken) {
        // Knocked over cooler + water puddle!
        pxRect(ctx, 2, 43, 24, 5, '#4cc9f0');
        pxRect(ctx, 6, 36, 16, 10, '#ced4da');
        pxRect(ctx, 18, 34, 8, 7, '#7bdff2');
        return;
      }
      // Big blue water jug on top
      pxRect(ctx, 7, 4, 14, 15, '#7bdff2');
      pxRect(ctx, 9, 6, 3, 10, '#d0f4ff'); // highlight
      pxRect(ctx, 9, 2, 10, 3, '#48cae4');
      // Dispenser cabinet
      pxRect(ctx, 5, 19, 18, 30, '#e9ecef');
      pxRect(ctx, 5, 19, 4, 30, '#ced4da');
      pxRect(ctx, 8, 25, 12, 8, '#343a40'); // tap recess
      pxRect(ctx, 10, 27, 3, 3, '#e63946'); // hot tap
      pxRect(ctx, 15, 27, 3, 3, '#3a86ff'); // cold tap
    });
  }

  private bakeSupplyBox(broken: boolean): BakedSprite {
    return bakeSprite(28, 30, 14, 27, (ctx) => {
      if (broken) {
        pxRect(ctx, 3, 21, 22, 6, '#a87643');
        pxRect(ctx, 7, 19, 10, 4, '#d9a46c');
        return;
      }
      pxRect(ctx, 4, 7, 20, 20, '#c9935b');
      pxRect(ctx, 4, 7, 4, 20, '#9e6b3b');
      pxRect(ctx, 4, 7, 20, 4, '#e3b682');
      pxRect(ctx, 11, 7, 6, 20, '#ffd166'); // packing tape stripe!
      pxRect(ctx, 6, 14, 5, 4, '#e63946'); // fragile label
    });
  }
}
