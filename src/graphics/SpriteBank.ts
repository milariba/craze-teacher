import { EnemyKind, PickupKind, WeaponId } from '../game/types';
import {
  FxKey,
  LoadedAssets,
  PICKUP_TO_ASSET,
  WEAPON_TO_ASSET,
} from './AssetLoader';
import {
  BakedSprite,
  bakeSprite,
  bakeSpriteFromRegion,
  pxCapsule,
  pxCircle,
  pxDot,
  pxEllipse,
  pxPoly,
  pxRect,
} from './PixelCanvas';

export type PlayerPose =
  | 'idle'
  | 'idle1'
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
  hairHi: string;
  skin: string;
  skinShade: string;
  top: string;
  topShade: string;
  topAccent: string;
  pants: string;
  pantsShade: string;
  shoes: string;
  belly?: number;
  bald?: boolean;
  afro?: boolean;
  ponytail?: boolean;
  glasses?: boolean;
  tie?: string;
  prop?: 'phone' | 'recPhone' | 'papers' | 'report' | 'none';
  female?: boolean;
}

const ENEMY_PALETTES: Record<EnemyKind, CharacterPalette> = {
  minion_phone: {
    hair: '#2b252c',
    hairShade: '#19141a',
    hairHi: '#4a414d',
    skin: '#f2c39b',
    skinShade: '#d49a6f',
    top: '#6b7d91',
    topShade: '#4a5a6b',
    topAccent: '#a8bdd4',
    pants: '#2c313d',
    pantsShade: '#1b1f29',
    shoes: '#e6e6e6',
    prop: 'phone',
  },
  minion_paper: {
    hair: '#3a2a24',
    hairShade: '#241815',
    hairHi: '#61483f',
    skin: '#f5c9a4',
    skinShade: '#d9a176',
    top: '#7faad8',
    topShade: '#537ea8',
    topAccent: '#ffffff',
    pants: '#343d4d',
    pantsShade: '#202733',
    shoes: '#2b2828',
    glasses: true,
    prop: 'papers',
  },
  minion_chat: {
    hair: '#2c1e2f',
    hairShade: '#1b111d',
    hairHi: '#543b59',
    skin: '#f7cfb2',
    skinShade: '#dca482',
    top: '#cf5b8d',
    topShade: '#9a3b65',
    topAccent: '#ffd1e3',
    pants: '#2e2b45',
    pantsShade: '#1e1c30',
    shoes: '#f4efe6',
    ponytail: true,
    female: true,
    prop: 'phone',
  },
  boss_snack_mom: {
    hair: '#1f1821',
    hairShade: '#0d090f',
    hairHi: '#3d3342',
    skin: '#f2bf96',
    skinShade: '#d49468',
    top: '#d12c2c', // Red quilted puffer vest!
    topShade: '#8f1818',
    topAccent: '#262630', // Black hoodie sleeves
    pants: '#2b2d38',
    pantsShade: '#1a1b24',
    shoes: '#e03535',
    belly: 6,
    afro: true,
    female: true,
  },
  boss_blame_dad: {
    hair: '#3a343b',
    hairShade: '#241f24',
    hairHi: '#59525c',
    skin: '#eeb68c',
    skinShade: '#cc8c60',
    top: '#2a4266', // Deep navy tracksuit
    topShade: '#1a2b45',
    topAccent: '#dbe7f5', // Sporty white side stripe
    pants: '#363c4a',
    pantsShade: '#222630',
    shoes: '#362a26',
    belly: 7,
    bald: true,
  },
  boss_group_mom: {
    hair: '#1e1722',
    hairShade: '#100c14',
    hairHi: '#42354a',
    skin: '#f8cda8',
    skinShade: '#daa078',
    top: '#c71f8c', // Bright magenta knit sweater
    topShade: '#8a1260',
    topAccent: '#f274c6',
    pants: '#313a52',
    pantsShade: '#1f2638',
    shoes: '#2d2d38',
    ponytail: true,
    female: true,
    prop: 'phone',
  },
  boss_complaint_dad: {
    hair: '#2a2220',
    hairShade: '#171110',
    hairHi: '#4d3e3a',
    skin: '#ebba92',
    skinShade: '#cc9166',
    top: '#bd923c', // Khaki collared jacket
    topShade: '#856422',
    topAccent: '#2f2b2b',
    pants: '#2b2d36',
    pantsShade: '#1a1b22',
    shoes: '#38271f',
    belly: 4,
    prop: 'recPhone',
  },
  boss_form_director: {
    hair: '#222028',
    hairShade: '#111014',
    hairHi: '#454252',
    skin: '#f2c8a4',
    skinShade: '#d49d74',
    top: '#6ab6eb', // Crisp light blue shirt
    topShade: '#4187ba',
    topAccent: '#e3f4ff',
    pants: '#252936',
    pantsShade: '#161821',
    shoes: '#1f1b1b',
    glasses: true,
    prop: 'papers',
  },
  boss_dean: {
    hair: '#2a2526',
    hairShade: '#161213',
    hairHi: '#4d4648',
    skin: '#e8b38b',
    skinShade: '#c4895e',
    top: '#5d6573', // Tailored grey formal suit
    topShade: '#3d434f',
    topAccent: '#f1f3f5',
    pants: '#3a404d',
    pantsShade: '#252a33',
    shoes: '#1c1717',
    belly: 4,
    tie: '#2b4299',
  },
  boss_principal: {
    hair: '#585863',
    hairShade: '#383842',
    hairHi: '#8a8a99',
    skin: '#eebf96',
    skinShade: '#cc936a',
    top: '#283352', // Dignified dark Zhongshan suit
    topShade: '#182036',
    topAccent: '#ffd166', // Gold buttons
    pants: '#1d2438',
    pantsShade: '#111624',
    shoes: '#1a1616',
    belly: 5,
    bald: true,
    prop: 'report',
  },
};

/**
 * 32-bit Hi-Bit 96x112 Teacher Character (River City Girls / Scott Pilgrim arcade proportion!)
 * Anchor: (48, 100) -> maps cleanly to 48x56 logical units at exact 2x physical pixels!
 */
function drawTeacherFrame(ctx: CanvasRenderingContext2D, pose: PlayerPose): void {
  const cx = 48;
  const baseY = 100;

  if (pose === 'knockdown') {
    // Organic supine knockdown pose
    pxCapsule(ctx, 18, baseY - 10, 40, baseY - 12, 5, '#273559');
    pxEllipse(ctx, 13, baseY - 10, 6, 4, '#f8f9fa'); // white sneaker
    pxEllipse(ctx, 50, baseY - 13, 14, 9, '#8da86e'); // sage cardigan torso
    pxEllipse(ctx, 52, baseY - 15, 11, 4, '#b5cf91'); // sunset rim
    pxCircle(ctx, 70, baseY - 15, 9, '#fad2b4'); // head
    pxEllipse(ctx, 73, baseY - 19, 8, 5, '#593629'); // hair
    pxCircle(ctx, 81, baseY - 15, 5, '#47291e'); // bun
    pxRect(ctx, 68, baseY - 15, 4, 2, '#1b1022'); // dizzy eye
    pxCircle(ctx, 39, baseY - 6, 4, '#ffd43b'); // yellow duck keychain!
    pxDot(ctx, 43, baseY - 6, '#ff7b00');
    return;
  }

  // Articulated pose kinematics
  let bobY = 0;
  let leanX = 0;
  let hipY = baseY - 32;
  let kicking = false;
  let highKick = false;

  let bKneeX = cx - 6;
  let bKneeY = baseY - 17;
  let bFootX = cx - 8;
  let bFootY = baseY - 4;

  let fKneeX = cx + 5;
  let fKneeY = baseY - 17;
  let fFootX = cx + 6;
  let fFootY = baseY - 4;

  if (pose === 'idle1') {
    bobY = -2;
  } else if (pose === 'walk0') {
    bobY = -2;
    bKneeX = cx - 10;
    bKneeY = baseY - 18;
    bFootX = cx - 15;
    bFootY = baseY - 6;
    fKneeX = cx + 9;
    fKneeY = baseY - 19;
    fFootX = cx + 13;
    fFootY = baseY - 5;
  } else if (pose === 'walk1') {
    bobY = 0;
    bKneeX = cx - 3;
    bFootX = cx - 4;
    fKneeX = cx + 3;
    fFootX = cx + 4;
  } else if (pose === 'walk2') {
    bobY = -2;
    bKneeX = cx + 8;
    bKneeY = baseY - 18;
    bFootX = cx + 12;
    bFootY = baseY - 6;
    fKneeX = cx - 9;
    fKneeY = baseY - 18;
    fFootX = cx - 14;
    fFootY = baseY - 5;
  } else if (pose === 'walk3') {
    bobY = 0;
    bKneeX = cx + 2;
    bFootX = cx + 3;
    fKneeX = cx - 3;
    fFootX = cx - 4;
  } else if (pose === 'dash') {
    leanX = 6;
    bobY = 4;
    bKneeX = cx - 12;
    bFootX = cx - 22;
    bFootY = baseY - 7;
    fKneeX = cx + 11;
    fFootX = cx + 16;
    fFootY = baseY - 4;
  } else if (pose === 'jump') {
    bobY = -5;
    bKneeX = cx - 8;
    bKneeY = baseY - 22;
    bFootX = cx - 12;
    bFootY = baseY - 12;
    fKneeX = cx + 9;
    fKneeY = baseY - 26;
    fFootX = cx + 6;
    fFootY = baseY - 14;
  } else if (pose === 'kick' || pose === 'jumpKick') {
    kicking = true;
    highKick = pose === 'kick';
    leanX = highKick ? -5 : -3;
    bobY = highKick ? -1 : -3;
  } else if (pose === 'grabKnee') {
    leanX = 4;
    fKneeX = cx + 15;
    fKneeY = baseY - 34;
    fFootX = cx + 10;
    fFootY = baseY - 20;
  } else if (pose === 'hurt') {
    leanX = -6;
    bobY = 2;
  } else if (pose === 'punch1' || pose === 'punch2') {
    leanX = 4;
  } else if (pose === 'punch3') {
    leanX = 3;
    bobY = -4;
  } else if (pose === 'victory') {
    bobY = -2;
  }

  const ty = baseY - 60 + bobY;
  const tx = cx + leanX;
  hipY = ty + 28;

  // --- BACK ARM (for depth!) ---
  if (pose === 'kick' || pose === 'punch1' || pose === 'punch2') {
    pxCapsule(ctx, tx - 6, ty + 6, tx - 14, ty + 15, 4, '#68824c');
    pxCircle(ctx, tx - 15, ty + 17, 3.5, '#e3ad86');
  }

  // --- WHITE CANVAS TOTE BAG (slung smoothly at back hip) ---
  const bagX = tx - 15;
  const bagY = ty + 15;
  pxCapsule(ctx, tx - 8, ty + 3, bagX + 3, bagY + 4, 2, '#e6dfd1'); // shoulder strap
  pxPoly(
    ctx,
    [
      [bagX - 5, bagY],
      [bagX + 6, bagY + 1],
      [bagX + 7, bagY + 19],
      [bagX - 6, bagY + 18],
    ],
    '#f4efe6',
  );
  pxPoly(
    ctx,
    [
      [bagX - 6, bagY + 12],
      [bagX + 7, bagY + 13],
      [bagX + 7, bagY + 19],
      [bagX - 6, bagY + 18],
    ],
    '#d9cebc',
  );

  // --- LEGS (Articulated tailored navy trousers + detailed white sneakers!) ---
  if (kicking) {
    // Supporting standing leg
    pxCapsule(ctx, tx - 4, hipY, cx - 8, baseY - 17, 4.5, '#192340');
    pxCapsule(ctx, cx - 8, baseY - 17, cx - 9, baseY - 5, 4, '#192340');
    pxEllipse(ctx, cx - 7, baseY - 3, 7, 3.5, '#f1f3f5');
    pxRect(ctx, cx - 13, baseY - 1, 13, 2, '#ced4da');

    if (highKick) {
      // Dramatic high side-kick straight from the video!
      pxCapsule(ctx, tx + 2, hipY - 2, tx + 18, hipY - 14, 5, '#273559');
      pxCapsule(ctx, tx + 18, hipY - 14, tx + 32, hipY - 25, 4.2, '#273559');
      pxCapsule(ctx, tx + 4, hipY - 4, tx + 28, hipY - 22, 1.8, '#3f5387'); // highlight seam
      // Crisp white sneaker pointing up-right!
      pxEllipse(ctx, tx + 36, hipY - 29, 7, 4.5, '#ffffff');
      pxRect(ctx, tx + 33, hipY - 26, 7, 2, '#ced4da');
    } else {
      // Flying Double Dragon jump kick!
      pxCapsule(ctx, tx + 2, hipY - 2, tx + 26, hipY - 4, 4.8, '#273559');
      pxEllipse(ctx, tx + 31, hipY - 5, 7, 4.5, '#ffffff');
      pxRect(ctx, tx + 28, hipY - 2, 7, 2, '#ced4da');
    }
  } else {
    // Back leg
    pxCapsule(ctx, tx - 3, hipY, bKneeX, bKneeY, 4.5, '#1a2442');
    pxCapsule(ctx, bKneeX, bKneeY, bFootX, bFootY, 3.8, '#1a2442');
    pxEllipse(ctx, bFootX + 2, bFootY + 1, 6.5, 3, '#dee2e6');
    pxRect(ctx, bFootX - 3, bFootY + 3, 12, 1.5, '#adb5bd');

    // Front leg
    pxCapsule(ctx, tx + 3, hipY, fKneeX, fKneeY, 4.6, '#273559');
    pxCapsule(ctx, fKneeX, fKneeY, fFootX, fFootY, 4, '#273559');
    pxCapsule(ctx, tx + 4, hipY + 1, fKneeX + 1, fKneeY, 1.4, '#3d5185'); // sunlit highlight
    pxEllipse(ctx, fFootX + 2, fFootY + 1, 7, 3.2, '#ffffff');
    pxRect(ctx, fFootX - 3, fFootY + 3, 13, 1.5, '#ced4da');
  }

  // --- TORSO (Tapered Sage-Green Knit Cardigan + White Shirt Collar + Belt) ---
  pxPoly(
    ctx,
    [
      [tx - 11, ty + 2],
      [tx + 11, ty + 2],
      [tx + 9, ty + 28],
      [tx - 10, ty + 28],
    ],
    '#8da86e',
  );
  // Shadow left side & warm sunset rim right side
  pxPoly(
    ctx,
    [
      [tx - 11, ty + 2],
      [tx - 4, ty + 3],
      [tx - 5, ty + 28],
      [tx - 10, ty + 28],
    ],
    '#68824c',
  );
  pxPoly(
    ctx,
    [
      [tx + 5, ty + 2],
      [tx + 11, ty + 2],
      [tx + 9, ty + 27],
      [tx + 4, ty + 27],
    ],
    '#b5cf91',
  );
  // Subtle cardigan knit center line & buttons
  pxRect(ctx, tx + 1, ty + 8, 1, 18, '#68824c');
  pxDot(ctx, tx + 2, ty + 11, '#f4efe6');
  pxDot(ctx, tx + 2, ty + 17, '#f4efe6');
  pxDot(ctx, tx + 2, ty + 23, '#f4efe6');
  // Crisp white shirt V-collar
  pxPoly(
    ctx,
    [
      [tx - 5, ty],
      [tx + 6, ty],
      [tx + 2, ty + 8],
    ],
    '#ffffff',
  );
  // Navy belt + gold buckle
  pxRect(ctx, tx - 10, ty + 26, 20, 4, '#1b243d');
  pxRect(ctx, tx + 1, ty + 26, 4, 4, '#ffd166');

  // --- ICONIC Q-CUTE YELLOW RUBBER DUCK KEYCHAIN at waist! ---
  const duckSway = pose === 'walk0' || pose === 'kick' || pose === 'dash' ? -4 : pose === 'walk2' ? 2 : 0;
  const dx = tx - 8 + duckSway;
  const dy = ty + 33;
  pxRect(ctx, dx + 1, dy - 5, 1, 4, '#ced4da'); // silver keychain link
  pxEllipse(ctx, dx, dy + 2, 5, 4, '#ffd43b'); // duck body
  pxCircle(ctx, dx + 1, dy - 2, 3.8, '#ffe066'); // duck head
  pxRect(ctx, dx + 4, dy - 2, 3, 2, '#ff7b00'); // orange beak!
  pxDot(ctx, dx + 2, dy - 3, '#1b1022'); // cute eye
  pxDot(ctx, dx - 1, dy + 1, '#fff3bf'); // belly shine

  // --- HEAD (Rounded Anime-Arcade Face + Layered Chestnut Hair + Low Bun) ---
  const hx = tx + 1;
  const hy = ty - 12;

  // Neck
  pxRect(ctx, hx - 3, hy + 8, 6, 5, '#e0a680');

  // Plump rounded low hair bun behind head + scrunchy
  pxCircle(ctx, hx - 12, hy + 2, 6, '#4a2b20');
  pxCircle(ctx, hx - 11, hy, 3.5, '#6e4232');
  pxRect(ctx, hx - 8, hy - 1, 2, 6, '#d6453a'); // cute red hair tie!

  // Main rounded head / face
  pxEllipse(ctx, hx, hy, 9.5, 10, '#fad2b4');
  // Chin / jaw shading
  pxEllipse(ctx, hx - 1, hy + 6, 7.5, 4, '#e3ad86');
  pxEllipse(ctx, hx, hy + 1, 8.5, 7, '#fad2b4');

  // Layered chestnut hair crown + bangs + side framing lock
  pxEllipse(ctx, hx - 1, hy - 6, 10.5, 6.5, '#593629');
  pxPoly(
    ctx,
    [
      [hx - 11, hy - 5],
      [hx - 4, hy - 6],
      [hx - 5, hy + 7],
      [hx - 10, hy + 5],
    ],
    '#4a2b20',
  );
  // Warm golden sunset hair rim highlight!
  pxEllipse(ctx, hx + 3, hy - 9, 5.5, 2.2, '#8f5d47');
  pxRect(ctx, hx + 4, hy - 6, 5, 3, '#6e4232'); // swooping bangs

  // Expressive anime-arcade face details!
  // Soft cheek blush
  pxRect(ctx, hx + 1, hy + 3, 3, 2, '#f5a0a0');

  if (pose === 'hurt') {
    // Squinting > < hurt eye + open mouth
    pxRect(ctx, hx + 3, hy - 1, 4, 1.5, '#1b1022');
    pxRect(ctx, hx + 3, hy + 1, 4, 1.5, '#1b1022');
    pxEllipse(ctx, hx + 5, hy + 5, 2.5, 2.5, '#b53838');
  } else if (pose === 'victory') {
    // Happy curved winking eye + bright smile!
    pxRect(ctx, hx + 3, hy - 1, 5, 2, '#1b1022');
    pxRect(ctx, hx + 4, hy + 4, 4, 2, '#d64545');
  } else {
    // Fierce determined teacher eye (white sclera + dark iris + specular gleam!)
    pxRect(ctx, hx + 2, hy - 3, 6, 2, '#3d2218'); // angled determined brow
    pxRect(ctx, hx + 3, hy - 1, 5, 4, '#ffffff');
    pxRect(ctx, hx + 4, hy - 1, 3.5, 4, '#1b1022');
    pxDot(ctx, hx + 6, hy - 1, '#ffffff'); // crisp eye shine!
    // Thin chic glasses rim hint
    pxRect(ctx, hx + 2, hy + 3, 6, 1, '#9c7d6b');
    // Fighting grit mouth during attacks, calm mouth on idle
    if (pose === 'punch1' || pose === 'punch2' || pose === 'punch3' || pose === 'kick' || pose === 'swing') {
      pxRect(ctx, hx + 4, hy + 5, 4, 2, '#b53838');
      pxRect(ctx, hx + 5, hy + 5, 2, 1, '#ffffff'); // clenched teeth!
    } else {
      pxRect(ctx, hx + 4, hy + 5, 3, 1.5, '#c26d6d');
    }
  }

  // --- FRONT ARTICULATED ARM ---
  const shX = tx + 5;
  const shY = ty + 6;
  if (pose === 'punch1') {
    pxCapsule(ctx, shX, shY, shX + 20, shY, 4.2, '#8da86e');
    pxCapsule(ctx, shX, shY - 2, shX + 18, shY - 2, 1.6, '#b5cf91');
    pxCircle(ctx, shX + 24, shY, 4.8, '#fad2b4');
  } else if (pose === 'punch2') {
    pxCapsule(ctx, shX, shY + 1, shX + 25, shY + 2, 4.4, '#b5cf91');
    pxCircle(ctx, shX + 29, shY + 2, 5.2, '#fad2b4');
  } else if (pose === 'punch3') {
    // Rising Shoryuken Uppercut!
    pxCapsule(ctx, shX, shY, shX + 6, shY - 12, 4.2, '#b5cf91');
    pxCapsule(ctx, shX + 6, shY - 12, shX + 5, shY - 24, 4.2, '#8da86e');
    pxCircle(ctx, shX + 5, shY - 28, 5, '#fad2b4');
  } else if (pose === 'grab' || pose === 'grabKnee') {
    pxCapsule(ctx, shX, shY, shX + 18, shY + 2, 4, '#8da86e');
    pxCircle(ctx, shX + 21, shY + 2, 4.2, '#fad2b4');
  } else if (pose === 'swing') {
    pxCapsule(ctx, shX, shY, shX + 18, shY - 2, 4.2, '#b5cf91');
    pxCircle(ctx, shX + 21, shY - 2, 4.5, '#fad2b4');
  } else if (pose === 'victory') {
    // Triumphant fist pump to the sunset sky!
    pxCapsule(ctx, shX, shY, shX + 8, shY - 12, 4, '#b5cf91');
    pxCapsule(ctx, shX + 8, shY - 12, shX + 5, shY - 26, 3.8, '#8da86e');
    pxCircle(ctx, shX + 5, shY - 30, 4.5, '#fad2b4');
  } else if (pose === 'kick') {
    // Martial arts guard arm bent at elbow
    pxCapsule(ctx, shX - 2, shY, shX + 4, shY + 9, 3.8, '#b5cf91');
    pxCapsule(ctx, shX + 4, shY + 9, shX + 11, shY + 3, 3.6, '#8da86e');
    pxCircle(ctx, shX + 13, shY + 2, 3.8, '#fad2b4');
  } else {
    // Classic Double Dragon fighting guard with subtle stride swing
    const swing = pose === 'walk0' ? 5 : pose === 'walk2' ? -5 : pose === 'idle1' ? 1 : 0;
    const elbX = shX - 1 + swing * 0.5;
    const elbY = shY + 11;
    const fistX = elbX + 8 + swing;
    const fistY = elbY - 3;
    pxCapsule(ctx, shX, shY, elbX, elbY, 3.8, '#8da86e');
    pxCapsule(ctx, elbX, elbY, fistX, fistY, 3.6, '#b5cf91');
    pxCircle(ctx, fistX + 2, fistY, 3.8, '#fad2b4');
  }
}

/**
 * 32-bit Hi-Bit 96x112 Enemy & Named Boss Sprites!
 */
function drawEnemyFrame(
  ctx: CanvasRenderingContext2D,
  kind: EnemyKind,
  pose: EnemyPose,
): void {
  const pal = ENEMY_PALETTES[kind];
  const cx = 48;
  const baseY = 100;
  const belly = pal.belly ?? 0;

  if (pose === 'knockdown') {
    pxCapsule(ctx, 14, baseY - 10, 38, baseY - 12, 5.5, pal.pants);
    pxEllipse(ctx, 10, baseY - 10, 6, 4, pal.shoes);
    pxEllipse(ctx, 50, baseY - 13 - belly * 0.4, 15 + belly * 0.5, 10 + belly * 0.4, pal.top);
    pxCircle(ctx, 71, baseY - 15, 9.5, pal.skin);
    if (pal.afro) {
      pxCircle(ctx, 77, baseY - 18, 11, pal.hair);
    } else if (!pal.bald) {
      pxEllipse(ctx, 74, baseY - 20, 8, 5, pal.hair);
    }
    return;
  }

  let bobY = 0;
  let leanX = 0;
  let bFootX = cx - 9;
  let fFootX = cx + 8;
  let bKneeX = cx - 7;
  let fKneeX = cx + 6;

  if (pose === 'walk0') {
    bobY = -2;
    bKneeX = cx - 10;
    bFootX = cx - 15;
    fKneeX = cx + 10;
    fFootX = cx + 14;
  } else if (pose === 'walk1') {
    bobY = -1;
    bKneeX = cx + 8;
    bFootX = cx + 12;
    fKneeX = cx - 9;
    fFootX = cx - 13;
  } else if (pose === 'windup') {
    leanX = -6;
    bobY = 2;
  } else if (pose === 'attack') {
    leanX = 8;
    bobY = -1;
  } else if (pose === 'hurt' || pose === 'special') {
    leanX = -6;
    bobY = -2;
  }

  const ty = baseY - 60 + bobY;
  const tx = cx + leanX;
  const hipY = ty + 30;

  // --- LEGS ---
  pxCapsule(ctx, tx - 5, hipY, bKneeX, baseY - 16, 5.2, pal.pantsShade);
  pxCapsule(ctx, bKneeX, baseY - 16, bFootX, baseY - 4, 4.5, pal.pantsShade);
  pxEllipse(ctx, bFootX + 2, baseY - 3, 7, 3.5, pal.shoes);

  pxCapsule(ctx, tx + 4, hipY, fKneeX, baseY - 16, 5.4, pal.pants);
  pxCapsule(ctx, fKneeX, baseY - 16, fFootX, baseY - 4, 4.6, pal.pants);
  pxEllipse(ctx, fFootX + 2, baseY - 3, 7.5, 3.5, pal.shoes);

  // --- TORSO (Custom silhouettes per Boss!) ---
  const rx = 12 + belly;
  if (belly >= 4) {
    // Round, imposing heavy silhouette (Snack Mom, Blame Dad, Complaint Dad, Dean, Principal)
    pxEllipse(ctx, tx, ty + 15, rx, 17, pal.top);
    pxEllipse(ctx, tx - 4, ty + 16, rx - 3, 15, pal.topShade);
    pxEllipse(ctx, tx + 2, ty + 14, rx - 2, 15, pal.top);
  } else {
    // Slim / tailored silhouette (Group Mom, Form Director, Minions)
    pxPoly(
      ctx,
      [
        [tx - 12, ty + 2],
        [tx + 12, ty + 2],
        [tx + 10, ty + 30],
        [tx - 10, ty + 30],
      ],
      pal.top,
    );
    pxPoly(
      ctx,
      [
        [tx - 12, ty + 2],
        [tx - 4, ty + 3],
        [tx - 5, ty + 30],
        [tx - 10, ty + 30],
      ],
      pal.topShade,
    );
  }

  // Signature Outfit Details!
  if (kind === 'boss_snack_mom') {
    // Quilted horizontal puffer ribs + center zipper + black inner hoodie
    for (let y = ty + 7; y <= ty + 25; y += 6) {
      pxRect(ctx, tx - rx + 2, y, rx * 2 - 4, 2, '#8f1818');
    }
    pxRect(ctx, tx + 1, ty + 2, 2, 28, '#262630');
    pxEllipse(ctx, tx - rx + 1, ty + 10, 4, 8, pal.topAccent); // black sleeve shoulder
  } else if (kind === 'boss_blame_dad') {
    // Tracksuit zipper + white sporty sleeve stripe
    pxRect(ctx, tx + 2, ty + 2, 2, 28, '#1a2b45');
    pxRect(ctx, tx - rx + 4, ty + 6, 3, 18, pal.topAccent);
  } else if (kind === 'boss_dean') {
    // Crisp formal suit V-shirt & diagonal navy tie!
    pxPoly(
      ctx,
      [
        [tx - 4, ty + 1],
        [tx + 7, ty + 1],
        [tx + 2, ty + 17],
      ],
      pal.topAccent,
    );
    pxRect(ctx, tx + 1, ty + 3, 3, 16, pal.tie ?? '#2b4299');
  } else if (kind === 'boss_principal') {
    // Zhongshan suit collar + 4 shiny gold buttons + pocket badge
    pxRect(ctx, tx - 5, ty - 1, 12, 4, '#182036');
    for (let by = ty + 6; by <= ty + 24; by += 6) {
      pxCircle(ctx, tx + 3, by, 1.5, pal.topAccent);
    }
    pxRect(ctx, tx - 7, ty + 9, 5, 3, '#e63946'); // school badge!
  } else if (kind === 'boss_form_director') {
    // Crisp white shirt collar + chest pocket with red pen
    pxRect(ctx, tx - 4, ty, 10, 3, '#ffffff');
    pxRect(ctx, tx - 6, ty + 10, 6, 6, '#4187ba');
    pxRect(ctx, tx - 4, ty + 8, 2, 4, '#e63946'); // red grading pen
  } else if (kind === 'boss_complaint_dad') {
    // Open khaki jacket showing dark shirt underneath
    pxRect(ctx, tx - 1, ty + 2, 6, 26, '#2f2b2b');
  }

  // --- HEAD & SIGNATURE HAIRSTYLES ---
  const hx = tx + 1;
  const hy = ty - 12;

  if (pal.afro) {
    // Big fluffy curly afro cloud for Snack Mom!
    pxCircle(ctx, hx - 9, hy - 6, 9, pal.hair);
    pxCircle(ctx, hx, hy - 11, 10, pal.hair);
    pxCircle(ctx, hx + 9, hy - 6, 8.5, pal.hair);
    pxCircle(ctx, hx - 10, hy + 2, 7.5, pal.hair);
    pxCircle(ctx, hx - 4, hy - 12, 3, pal.hairHi);
    pxCircle(ctx, hx + 5, hy - 11, 2.5, pal.hairHi);
  } else if (pal.ponytail) {
    // Dynamic swaying ponytail for Group Mom / Chat Minion!
    const sway = pose === 'walk0' || pose === 'attack' ? -5 : 0;
    pxCapsule(ctx, hx - 9, hy - 3, hx - 17 + sway, hy + 10, 4.2, pal.hairShade);
    pxCapsule(ctx, hx - 10, hy - 2, hx - 15 + sway, hy + 6, 2.5, pal.hair);
    pxRect(ctx, hx - 10, hy - 4, 3, 4, '#ffd166'); // hair band
  }

  // Rounded head oval
  pxEllipse(ctx, hx, hy, 10, 10.5, pal.skin);
  pxEllipse(ctx, hx - 2, hy + 5, 8, 4.5, pal.skinShade);
  pxEllipse(ctx, hx, hy + 1, 9, 7.5, pal.skin);

  if (pal.bald) {
    // Shiny bald dome with crisp specular highlight + side hair fringe!
    pxEllipse(ctx, hx + 2, hy - 7, 4, 2, '#fff5e6');
    pxEllipse(ctx, hx - 9, hy - 1, 3.5, 6, pal.hair);
  } else if (!pal.afro) {
    pxEllipse(ctx, hx - 1, hy - 7, 10.5, 6, pal.hair);
    pxEllipse(ctx, hx + 3, hy - 9, 5, 2, pal.hairHi);
    pxRect(ctx, hx - 10, hy - 5, 4, 8, pal.hairShade);
  }

  // Facial Expressions!
  if (pal.glasses) {
    pxRect(ctx, hx + 2, hy - 3, 8, 5, '#1b1022');
    pxRect(ctx, hx + 3, hy - 2, 6, 3, '#c8f0ff');
    pxDot(ctx, hx + 4, hy - 2, '#ffffff'); // anime glasses glint!
  } else {
    pxRect(ctx, hx + 2, hy - 4, 7, 2, '#1b1022'); // thick angry brow
    pxRect(ctx, hx + 3, hy - 2, 5, 3.5, '#ffffff');
    pxRect(ctx, hx + 5, hy - 2, 3, 3.5, '#1b1022');
  }

  // Mouth (shouting angrily on windup/attack!)
  if (pose === 'attack' || pose === 'windup' || pose === 'hurt') {
    pxEllipse(ctx, hx + 5, hy + 5, 3.5, 3, '#a62626');
    pxRect(ctx, hx + 3, hy + 3, 4, 1.5, '#ffffff'); // shouting teeth
  } else {
    pxRect(ctx, hx + 4, hy + 5, 4, 2, '#8a3d3d');
  }

  // --- SPECIAL VICTIM OVERLAYS (Iconic video scenes in 32-bit Hi-Bit!) ---
  if (pose === 'special' && kind === 'boss_snack_mom') {
    // Detailed colorful "大零食箱" cardboard box jammed over her head!
    pxRect(ctx, hx - 14, hy - 18, 28, 25, '#e63946');
    pxRect(ctx, hx - 11, hy - 15, 22, 19, '#ffd166');
    pxRect(ctx, hx - 8, hy - 12, 16, 10, '#4cc9f0');
    pxRect(ctx, hx - 6, hy - 10, 12, 5, '#ffffff');
    pxPoly(
      ctx,
      [
        [hx - 17, hy + 7],
        [hx + 17, hy + 7],
        [hx + 14, hy + 11],
        [hx - 14, hy + 11],
      ],
      '#c9935b',
    );
  } else if (pose === 'special' && kind === 'boss_group_mom') {
    // Wide glossy yellow duct tape slapped over her mouth!
    pxRect(ctx, hx - 2, hy + 2, 16, 7, '#ffd43b');
    pxRect(ctx, hx, hy + 4, 12, 2, '#fff3bf');
    pxDot(ctx, hx + 3, hy + 1, '#7bdff2'); // shocked tear drop!
  }

  // --- ARMS & SIGNATURE PROPS ---
  const shX = tx + 6;
  const shY = ty + 7;
  if (pose === 'attack') {
    pxCapsule(ctx, shX, shY, shX + 22, shY + 1, 4.5, pal.top);
    pxCircle(ctx, shX + 26, shY + 1, 5, pal.skin);
  } else if (pose === 'windup') {
    pxCapsule(ctx, tx - 6, shY, tx - 18, shY - 6, 4.5, pal.topShade);
    pxCircle(ctx, tx - 21, shY - 7, 4.8, pal.skin);
  } else {
    pxCapsule(ctx, shX, shY, shX + 7, shY + 11, 4.2, pal.topShade);
    pxCircle(ctx, shX + 9, shY + 13, 4.2, pal.skin);
  }

  // Detailed held props
  if ((pal.prop === 'phone' || pal.prop === 'recPhone') && pose !== 'hurt' && pose !== 'special') {
    pxRect(ctx, shX + 9, ty - 8, 9, 15, '#1e1e28');
    pxRect(ctx, shX + 11, ty - 6, 5, 11, '#e8f6ff'); // glowing screen
    if (pal.prop === 'recPhone') {
      pxCircle(ctx, shX + 13, ty - 3, 1.5, '#ff2a4b'); // blinking REC red dot!
    } else {
      pxRect(ctx, shX + 12, ty - 3, 3, 3, '#52b788'); // WeChat green bubble!
    }
  } else if (pal.prop === 'papers' && pose !== 'hurt' && pose !== 'special') {
    const stackH = kind === 'boss_form_director' ? 46 : 22;
    const tilt = pose === 'walk0' ? 2 : pose === 'walk1' ? -1 : 0;
    pxRect(ctx, shX + 8 + tilt, ty + 16 - stackH, 17, stackH, '#f8f9fa');
    for (let y = ty + 16 - stackH + 4; y < ty + 16; y += 5) {
      pxRect(ctx, shX + 8 + tilt, y, 17, 1.5, '#ced4da');
    }
  } else if (pal.prop === 'report' && pose !== 'hurt') {
    // Principal waving exam score report with bold red X!
    pxRect(ctx, shX + 10, ty - 18, 15, 20, '#ffffff');
    pxRect(ctx, shX + 12, ty - 15, 11, 2, '#e63946');
    pxRect(ctx, shX + 12, ty - 10, 9, 2, '#495057');
    pxRect(ctx, shX + 12, ty - 6, 10, 2, '#495057');
    pxRect(ctx, shX + 16, ty - 3, 5, 3, '#e63946');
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
  public fx: Partial<Record<FxKey, HTMLImageElement>> = {};
  public externalReady = false;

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

  /**
   * Upgrades procedural sprites to Nano Banana 3 transparent pixel sprite strips.
   * Any missing asset gracefully keeps its procedural fallback.
   */
  public applyExternalAssets(assets: LoadedAssets): void {
    this.fx = { ...assets.fx };

    // 1. Hero Teacher 8-frame strip: [idle, walk0, walk1, punch, kick, jumpKick, hurt, victory]
    if (assets.teacherSheet && assets.teacherSheet.naturalWidth >= 512) {
      const img = assets.teacherSheet;
      const fw = Math.floor(img.naturalWidth / 8);
      const fh = img.naturalHeight;
      const slice = (idx: number) =>
        bakeSpriteFromRegion(img, idx * fw, 0, fw, fh, 68, 68, 34, 65);
      const fIdle = slice(0);
      const fWalk0 = slice(1);
      const fWalk1 = slice(2);
      const fPunch = slice(3);
      const fKick = slice(4);
      const fJumpKick = slice(5);
      const fHurt = slice(6);
      const fVictory = slice(7);

      this.player = {
        idle: fIdle,
        idle1: fIdle,
        walk0: fWalk0,
        walk1: fIdle,
        walk2: fWalk1,
        walk3: fIdle,
        dash: fJumpKick,
        jump: fJumpKick,
        punch1: fPunch,
        punch2: fPunch,
        punch3: fPunch,
        kick: fKick,
        jumpKick: fJumpKick,
        grab: fIdle,
        grabKnee: fKick,
        swing: fPunch,
        hurt: fHurt,
        knockdown: fHurt,
        victory: fVictory,
      };
      this.externalReady = true;
    }

    // 2. Bosses (4-frame strips) & Minions (3-frame strips)
    const enemyKinds = Object.keys(this.enemies) as EnemyKind[];
    for (const kind of enemyKinds) {
      const img = assets.enemies[kind];
      if (!img || img.naturalWidth < 256) continue;
      const isMinion = kind.startsWith('minion_');
      const isPrincipal = kind === 'boss_principal';
      const framesCount = isMinion ? 3 : 4;
      const fw = Math.floor(img.naturalWidth / framesCount);
      const fh = img.naturalHeight;
      const logicalSize = isPrincipal ? 80 : isMinion ? 64 : 70;
      const anchorX = Math.round(logicalSize / 2);
      const anchorY = logicalSize - 3;
      const slice = (idx: number) =>
        bakeSpriteFromRegion(img, idx * fw, 0, fw, fh, logicalSize, logicalSize, anchorX, anchorY);

      if (isMinion) {
        const fWalk = slice(0);
        const fAtk = slice(1);
        const fHurt = slice(2);
        this.enemies[kind] = {
          idle: fWalk,
          walk0: fWalk,
          walk1: fWalk,
          windup: fWalk,
          attack: fAtk,
          hurt: fHurt,
          knockdown: fHurt,
          special: fHurt,
        };
      } else {
        const fIdle = slice(0);
        const fWalk = slice(1);
        const fAtk = slice(2);
        const fHurt = slice(3);
        this.enemies[kind] = {
          idle: fIdle,
          walk0: fWalk,
          walk1: fIdle,
          windup: fIdle,
          attack: fAtk,
          hurt: fHurt,
          knockdown: fHurt,
          special: fHurt,
        };
      }
    }

    // 3. Props, Pickups & Weapon Icons
    const p = assets.props;
    const single = (
      img: HTMLImageElement | undefined,
      lw: number,
      lh: number,
      ax: number,
      ay: number,
    ): BakedSprite | null => {
      if (!img || img.naturalWidth < 16) return null;
      return bakeSpriteFromRegion(img, 0, 0, img.naturalWidth, img.naturalHeight, lw, lh, ax, ay);
    };

    this.trashBinIntact = single(p.trash_bin_intact, 42, 42, 21, 40) ?? this.trashBinIntact;
    this.trashBinStuffed = single(p.trash_bin_stuffed, 42, 50, 21, 48) ?? this.trashBinStuffed;
    this.waterCoolerIntact = single(p.water_cooler_intact, 42, 50, 21, 48) ?? this.waterCoolerIntact;
    this.waterCoolerBroken = single(p.water_cooler_broken, 42, 42, 21, 40) ?? this.waterCoolerBroken;
    this.supplyBoxIntact = single(p.supply_box_intact, 36, 36, 18, 34) ?? this.supplyBoxIntact;
    this.supplyBoxBroken = single(p.supply_box_broken, 36, 30, 18, 28) ?? this.supplyBoxBroken;

    (['thermos', 'coffee', 'chalk'] as PickupKind[]).forEach((k) => {
      const loaded = single(p[PICKUP_TO_ASSET[k]], 24, 24, 12, 21);
      if (loaded) this.pickups[k] = loaded;
    });

    (['fists', 'snackBox', 'examPapers', 'ductTape', 'giantPointer'] as WeaponId[]).forEach((w) => {
      const loaded = single(p[WEAPON_TO_ASSET[w]], 26, 26, 13, 13);
      if (loaded) this.weaponIcons[w] = loaded;
    });
  }

  private bakePlayerSprites(): Record<PlayerPose, BakedSprite> {
    const poses: PlayerPose[] = [
      'idle',
      'idle1',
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
      map[p] = bakeSprite(96, 112, 48, 100, (ctx) => drawTeacherFrame(ctx, p), true, 2);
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
        m[p] = bakeSprite(96, 112, 48, 100, (ctx) => drawEnemyFrame(ctx, k, p), true, 2);
      }
      result[k] = m;
    }
    return result;
  }

  private bakeWeaponIcons(): Record<WeaponId, BakedSprite> {
    return {
      fists: bakeSprite(20, 20, 10, 10, (ctx) => {
        pxEllipse(ctx, 10, 11, 5.5, 4.5, '#fad2b4');
        pxRect(ctx, 5, 5, 3, 4, '#ffe5c8');
        pxRect(ctx, 8, 5, 3, 4, '#ffe5c8');
        pxRect(ctx, 11, 5, 3, 4, '#ffe5c8');
        pxRect(ctx, 4, 10, 4, 4, '#e3ad86');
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
        pxEllipse(ctx, 10, 10, 7, 5, '#ffd43b');
        pxEllipse(ctx, 10, 10, 5, 3, '#e09f1f');
        pxEllipse(ctx, 10, 10, 3, 2, '#2b2030');
      }),
      giantPointer: bakeSprite(20, 20, 10, 10, (ctx) => {
        pxCapsule(ctx, 4, 16, 16, 4, 2, '#c98842');
        pxCapsule(ctx, 12, 8, 16, 4, 1.5, '#ffe5b8');
      }),
    };
  }

  private bakeDuckBadge(): BakedSprite {
    return bakeSprite(24, 24, 12, 12, (ctx) => {
      pxEllipse(ctx, 11, 15, 7, 5, '#ffd43b');
      pxCircle(ctx, 11, 9, 5, '#ffe066');
      pxRect(ctx, 15, 9, 5, 3, '#ff7b00'); // beak
      pxCircle(ctx, 12, 8, 1.2, '#1b1022'); // eye
      pxDot(ctx, 12, 7, '#ffffff');
      pxEllipse(ctx, 10, 5, 5, 2, '#22222c'); // cute cap
    });
  }

  private bakeTrashBin(stuffed: boolean): BakedSprite {
    return bakeSprite(
      68,
      96,
      34,
      92,
      (ctx) => {
        if (stuffed) {
          // Complaint Dad's kicking legs sticking straight up out of the green bin!
          pxCapsule(ctx, 24, 38, 22, 12, 5, '#2b2d36');
          pxCapsule(ctx, 44, 38, 46, 15, 5, '#2b2d36');
          pxEllipse(ctx, 20, 9, 7, 4, '#3d281f');
          pxEllipse(ctx, 48, 12, 7, 4, '#3d281f');
        }
        // Detailed green municipal school bin
        pxRect(ctx, 10, 36, 48, 8, '#2b9348');
        pxRect(ctx, 10, 36, 48, 3, '#52b788');
        pxPoly(
          ctx,
          [
            [14, 44],
            [54, 44],
            [50, 88],
            [18, 88],
          ],
          '#25803e',
        );
        pxRect(ctx, 22, 48, 4, 36, '#38b058');
        pxRect(ctx, 32, 48, 4, 36, '#38b058');
        pxRect(ctx, 42, 48, 4, 36, '#1b632f');
        pxCircle(ctx, 20, 90, 4, '#1e1e26');
        pxCircle(ctx, 48, 90, 4, '#1e1e26');
      },
      true,
      2,
    );
  }

  private bakeColleague(mode: 'shocked' | 'clap0' | 'clap1'): BakedSprite {
    return bakeSprite(
      52,
      80,
      26,
      76,
      (ctx) => {
        pxCapsule(ctx, 21, 52, 20, 72, 4, '#2b3245');
        pxCapsule(ctx, 31, 52, 32, 72, 4, '#2b3245');
        pxPoly(
          ctx,
          [
            [15, 28],
            [37, 28],
            [35, 54],
            [17, 54],
          ],
          mode === 'shocked' ? '#5e81ac' : '#4a7c59',
        );
        pxCircle(ctx, 26, 17, 9, '#f5c9a4');
        pxEllipse(ctx, 26, 11, 10, 5.5, '#2e2426');
        // Glasses
        pxRect(ctx, 19, 15, 6, 4, '#1b1022');
        pxRect(ctx, 27, 15, 6, 4, '#1b1022');
        pxRect(ctx, 20, 16, 4, 2, '#d0f4ff');
        pxRect(ctx, 28, 16, 4, 2, '#d0f4ff');
        if (mode === 'shocked') {
          pxCircle(ctx, 26, 22, 2.5, '#a82828'); // shocked O mouth!
          pxCircle(ctx, 16, 23, 3.5, '#f5c9a4'); // hands on cheeks
          pxCircle(ctx, 36, 23, 3.5, '#f5c9a4');
        } else {
          const yOff = mode === 'clap0' ? 0 : -6;
          pxCapsule(ctx, 16, 32, 12, 22 + yOff, 3.5, '#f5c9a4');
          pxCapsule(ctx, 36, 32, 40, 22 + yOff, 3.5, '#f5c9a4');
          pxRect(ctx, 23, 21, 6, 2.5, '#c94c4c'); // big smile!
        }
      },
      true,
      2,
    );
  }

  private bakeGuard(salute: boolean): BakedSprite {
    return bakeSprite(
      64,
      100,
      32,
      96,
      (ctx) => {
        pxCapsule(ctx, 26, 66, 25, 92, 4.5, '#1d2842');
        pxCapsule(ctx, 38, 66, 39, 92, 4.5, '#1d2842');
        pxEllipse(ctx, 32, 50, 14, 17, '#27385c');
        // Reflective high-vis vest stripes
        pxRect(ctx, 20, 41, 24, 5, '#caff66');
        pxRect(ctx, 20, 52, 24, 5, '#caff66');
        pxCircle(ctx, 32, 24, 9.5, '#f0be96');
        pxEllipse(ctx, 32, 15, 13, 4.5, '#1b2640'); // security cap
        pxRect(ctx, 29, 13, 6, 3, '#ffd166');
        pxDot(ctx, 28, 24, '#1b1022');
        pxDot(ctx, 36, 24, '#1b1022');
        if (salute) {
          pxCapsule(ctx, 43, 38, 48, 24, 4, '#27385c');
          pxCapsule(ctx, 48, 24, 40, 17, 3.5, '#f0be96');
        } else {
          pxCapsule(ctx, 18, 38, 16, 56, 4, '#1d2842');
          pxCapsule(ctx, 46, 38, 48, 56, 4, '#1d2842');
        }
      },
      true,
      2,
    );
  }

  private bakePickups(): Record<PickupKind, BakedSprite> {
    return {
      thermos: bakeSprite(20, 22, 10, 19, (ctx) => {
        pxRect(ctx, 7, 3, 6, 3, '#ced4da');
        pxRect(ctx, 6, 6, 8, 12, '#e63946');
        pxRect(ctx, 7, 7, 2, 10, '#ff858d');
        pxRect(ctx, 6, 15, 8, 3, '#a4161a');
        pxDot(ctx, 10, 10, '#ffe066');
      }),
      coffee: bakeSprite(20, 22, 10, 19, (ctx) => {
        pxRect(ctx, 11, 2, 2, 6, '#52b788');
        pxRect(ctx, 5, 6, 10, 2, '#f8f9fa');
        pxRect(ctx, 6, 8, 8, 10, '#5c3317');
        pxRect(ctx, 7, 9, 3, 3, '#b8e1ff');
        pxRect(ctx, 11, 10, 2, 2, '#d8f3ff');
        pxRect(ctx, 6, 13, 8, 3, '#e9c46a');
      }),
      chalk: bakeSprite(20, 22, 10, 19, (ctx) => {
        pxRect(ctx, 4, 8, 12, 10, '#2a9d8f');
        pxRect(ctx, 5, 9, 10, 3, '#e9f5db');
        pxRect(ctx, 6, 6, 2, 4, '#ffffff');
        pxRect(ctx, 9, 5, 2, 5, '#ffd166');
        pxRect(ctx, 12, 6, 2, 4, '#ff758f');
      }),
    };
  }

  private bakeWaterCooler(broken: boolean): BakedSprite {
    return bakeSprite(28, 52, 14, 49, (ctx) => {
      if (broken) {
        pxEllipse(ctx, 14, 45, 12, 3, '#4cc9f0');
        pxRect(ctx, 6, 36, 16, 10, '#ced4da');
        pxRect(ctx, 18, 34, 8, 7, '#7bdff2');
        return;
      }
      pxRect(ctx, 7, 4, 14, 15, '#7bdff2');
      pxRect(ctx, 9, 6, 3, 10, '#d0f4ff');
      pxRect(ctx, 9, 2, 10, 3, '#48cae4');
      pxRect(ctx, 5, 19, 18, 30, '#e9ecef');
      pxRect(ctx, 5, 19, 4, 30, '#ced4da');
      pxRect(ctx, 8, 25, 12, 8, '#343a40');
      pxRect(ctx, 10, 27, 3, 3, '#e63946');
      pxRect(ctx, 15, 27, 3, 3, '#3a86ff');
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
      pxRect(ctx, 11, 7, 6, 20, '#ffd166');
      pxRect(ctx, 6, 14, 5, 4, '#e63946');
    });
  }
}
