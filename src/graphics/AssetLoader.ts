import { EnemyKind, PickupKind, WeaponId } from '../game/types';

export type BackdropKey = 'office' | 'hallway' | 'gate' | 'dawn';
export type FxKey = 'hit_spark' | 'heavy_impact' | 'ko_explosion' | 'dust_puff';
export type PropAssetKey =
  | 'trash_bin_intact'
  | 'trash_bin_stuffed'
  | 'water_cooler_intact'
  | 'water_cooler_broken'
  | 'supply_box_intact'
  | 'supply_box_broken'
  | 'pickup_thermos'
  | 'pickup_coffee'
  | 'pickup_chalk'
  | 'weapon_fists'
  | 'weapon_snack'
  | 'weapon_exam'
  | 'weapon_tape'
  | 'weapon_pointer';

export interface LoadedAssets {
  titleKeyart?: HTMLImageElement;
  titleLogo?: HTMLImageElement;
  backgrounds: Partial<Record<BackdropKey, HTMLImageElement>>;
  teacherSheet?: HTMLImageElement;
  enemies: Partial<Record<EnemyKind, HTMLImageElement>>;
  portraits: Record<string, HTMLImageElement>;
  props: Partial<Record<PropAssetKey, HTMLImageElement>>;
  fx: Partial<Record<FxKey, HTMLImageElement>>;
}

export interface AssetLoadProgress {
  loaded: number;
  total: number;
  ratio: number;
  done: boolean;
}

const ASSET_BASE = './assets';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export const PICKUP_TO_ASSET: Record<PickupKind, PropAssetKey> = {
  thermos: 'pickup_thermos',
  coffee: 'pickup_coffee',
  chalk: 'pickup_chalk',
};

export const WEAPON_TO_ASSET: Record<WeaponId, PropAssetKey> = {
  fists: 'weapon_fists',
  snackBox: 'weapon_snack',
  examPapers: 'weapon_exam',
  ductTape: 'weapon_tape',
  giantPointer: 'weapon_pointer',
};

export async function loadAllGameAssets(
  onProgress?: (progress: AssetLoadProgress) => void,
): Promise<LoadedAssets> {
  const assets: LoadedAssets = {
    backgrounds: {},
    enemies: {},
    portraits: {},
    props: {},
    fx: {},
  };

  interface Task {
    url: string;
    assign: (img: HTMLImageElement) => void;
  }

  const tasks: Task[] = [
    {
      url: `${ASSET_BASE}/bg/title-keyart.jpg`,
      assign: (img) => {
        assets.titleKeyart = img;
      },
    },
    {
      url: `${ASSET_BASE}/ui/title-logo.png`,
      assign: (img) => {
        assets.titleLogo = img;
      },
    },
    {
      url: `${ASSET_BASE}/bg/office-bg.jpg`,
      assign: (img) => {
        assets.backgrounds.office = img;
      },
    },
    {
      url: `${ASSET_BASE}/bg/hallway-bg.jpg`,
      assign: (img) => {
        assets.backgrounds.hallway = img;
      },
    },
    {
      url: `${ASSET_BASE}/bg/gate-bg.jpg`,
      assign: (img) => {
        assets.backgrounds.gate = img;
      },
    },
    {
      url: `${ASSET_BASE}/bg/dawn-playground-bg.jpg`,
      assign: (img) => {
        assets.backgrounds.dawn = img;
      },
    },
    {
      url: `${ASSET_BASE}/sprites/teacher.png`,
      assign: (img) => {
        assets.teacherSheet = img;
      },
    },
  ];

  const enemyKinds: EnemyKind[] = [
    'minion_phone',
    'minion_paper',
    'minion_chat',
    'boss_snack_mom',
    'boss_blame_dad',
    'boss_group_mom',
    'boss_complaint_dad',
    'boss_form_director',
    'boss_dean',
    'boss_principal',
  ];
  for (const kind of enemyKinds) {
    tasks.push({
      url: `${ASSET_BASE}/sprites/${kind}.png`,
      assign: (img) => {
        assets.enemies[kind] = img;
      },
    });
  }

  const portraitKeys = [
    'teacher_normal',
    'teacher_hurt',
    'teacher_rage',
    'boss_snack_mom',
    'boss_blame_dad',
    'boss_group_mom',
    'boss_complaint_dad',
    'boss_form_director',
    'boss_dean',
    'boss_principal',
  ];
  for (const key of portraitKeys) {
    tasks.push({
      url: `${ASSET_BASE}/portraits/${key}.png`,
      assign: (img) => {
        assets.portraits[key] = img;
      },
    });
  }

  const propKeys: PropAssetKey[] = [
    'trash_bin_intact',
    'trash_bin_stuffed',
    'water_cooler_intact',
    'water_cooler_broken',
    'supply_box_intact',
    'supply_box_broken',
    'pickup_thermos',
    'pickup_coffee',
    'pickup_chalk',
    'weapon_fists',
    'weapon_snack',
    'weapon_exam',
    'weapon_tape',
    'weapon_pointer',
  ];
  for (const key of propKeys) {
    tasks.push({
      url: `${ASSET_BASE}/props/${key}.png`,
      assign: (img) => {
        assets.props[key] = img;
      },
    });
  }

  const fxKeys: FxKey[] = ['hit_spark', 'heavy_impact', 'ko_explosion', 'dust_puff'];
  for (const key of fxKeys) {
    tasks.push({
      url: `${ASSET_BASE}/fx/${key}.png`,
      assign: (img) => {
        assets.fx[key] = img;
      },
    });
  }

  const total = tasks.length;
  let loaded = 0;
  onProgress?.({ loaded: 0, total, ratio: 0, done: false });

  await Promise.all(
    tasks.map(async (t) => {
      const img = await loadImage(t.url);
      if (img) {
        t.assign(img);
      }
      loaded++;
      onProgress?.({
        loaded,
        total,
        ratio: loaded / Math.max(1, total),
        done: loaded >= total,
      });
    }),
  );

  return assets;
}
