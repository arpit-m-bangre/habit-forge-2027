export type BuddyId =
  | 'yuzu'
  | 'mochi'
  | 'taro'
  | 'pipo'
  | 'sora'
  | 'bibo'
  | 'kero'
  | 'sprout'
  | 'owl';

export interface EyeSpot {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export interface BuddyAliveRig {
  blinkMode: 'eyelids' | 'visor' | 'serene';
  leftEye?: EyeSpot;
  rightEye?: EyeSpot;
  lidColorVar?: string;
  steam: { x: number; y: number };
  lamp: { x: number; y: number };
}

export interface BuddyCharacter {
  id: BuddyId;
  name: string;
  species: string;
  vibe: string;
  renderMode: 'image' | 'svg_sprout' | 'svg_owl';
  imageFile?: string;
  aliveRig?: BuddyAliveRig;
}

export const BUDDY_SETTING_KEY = 'buddy_character_v1';
export const DEFAULT_BUDDY_ID: BuddyId = 'yuzu';

export const BUDDY_CHARACTERS: readonly BuddyCharacter[] = [
  {
    id: 'yuzu',
    name: 'Yuzu',
    species: 'Zen Capybara',
    vibe: 'Zero-stress calm focus',
    renderMode: 'image',
    imageFile: 'buddies/yuzu.webp',
    aliveRig: {
      blinkMode: 'serene',
      steam: { x: 65.5, y: 53 },
      lamp: { x: 33, y: 42 },
    },
  },
  {
    id: 'mochi',
    name: 'Mochi',
    species: 'Kyoto Shiba Inu',
    vibe: 'Loyal daily study pup',
    renderMode: 'image',
    imageFile: 'buddies/mochi.webp',
    aliveRig: {
      blinkMode: 'eyelids',
      leftEye: { x: 50.5, y: 32.0, rx: 3.1, ry: 3.2 },
      rightEye: { x: 58.0, y: 32.4, rx: 3.1, ry: 3.2 },
      lidColorVar: 'var(--lid-mochi)',
      steam: { x: 37, y: 44 },
      lamp: { x: 36, y: 33 },
    },
  },
  {
    id: 'taro',
    name: 'Taro',
    species: 'Kyoto Study Cat',
    vibe: 'Cozy lo-fi desk scholar',
    renderMode: 'image',
    imageFile: 'buddies/taro.webp',
    aliveRig: {
      blinkMode: 'eyelids',
      leftEye: { x: 48.0, y: 34.0, rx: 2.8, ry: 2.9 },
      rightEye: { x: 56.4, y: 34.4, rx: 2.8, ry: 2.9 },
      lidColorVar: 'var(--lid-taro)',
      steam: { x: 35.5, y: 44 },
      lamp: { x: 36, y: 33 },
    },
  },
  {
    id: 'pipo',
    name: 'Pipo',
    species: 'Red Panda Cub',
    vibe: 'Warm playful grind buddy',
    renderMode: 'image',
    imageFile: 'buddies/pipo.webp',
    aliveRig: {
      blinkMode: 'eyelids',
      leftEye: { x: 45.5, y: 32.5, rx: 2.8, ry: 2.9 },
      rightEye: { x: 53.5, y: 32.5, rx: 2.8, ry: 2.9 },
      lidColorVar: 'var(--lid-pipo)',
      steam: { x: 70, y: 49 },
      lamp: { x: 34.5, y: 42 },
    },
  },
  {
    id: 'sora',
    name: 'Sora',
    species: 'Baby Kitsune Fox',
    vibe: 'Sharp quiet problem solver',
    renderMode: 'image',
    imageFile: 'buddies/sora.webp',
    aliveRig: {
      blinkMode: 'eyelids',
      leftEye: { x: 48.4, y: 36.4, rx: 2.6, ry: 2.7 },
      rightEye: { x: 56.0, y: 36.8, rx: 2.6, ry: 2.7 },
      lidColorVar: 'var(--lid-sora)',
      steam: { x: 36.5, y: 46 },
      lamp: { x: 35.5, y: 37 },
    },
  },
  {
    id: 'bibo',
    name: 'Bibo',
    species: 'Matcha Desk Bot',
    vibe: 'Calm engineering co-pilot',
    renderMode: 'image',
    imageFile: 'buddies/bibo.webp',
    aliveRig: {
      blinkMode: 'visor',
      leftEye: { x: 43.5, y: 36.2, rx: 3.4, ry: 2.8 },
      rightEye: { x: 51.4, y: 36.2, rx: 3.4, ry: 2.8 },
      lidColorVar: 'var(--lid-bibo)',
      steam: { x: 63, y: 47 },
      lamp: { x: 64, y: 39 },
    },
  },
  {
    id: 'kero',
    name: 'Kero',
    species: 'Matcha Zen Frog',
    vibe: 'Unhurried steady rhythm',
    renderMode: 'image',
    imageFile: 'buddies/kero.webp',
    aliveRig: {
      blinkMode: 'serene',
      steam: { x: 76, y: 40 },
      lamp: { x: 60.5, y: 26 },
    },
  },
  {
    id: 'sprout',
    name: 'Kavi Sprout',
    species: 'Forest Leaf Spirit',
    vibe: 'Blooms as study hours grow',
    renderMode: 'svg_sprout',
  },
  {
    id: 'owl',
    name: 'Kavi Owl',
    species: 'Classic Scholarly Owl',
    vibe: 'Original eye-tracking buddy',
    renderMode: 'svg_owl',
  },
] as const;

const BUDDY_ID_SET = new Set<string>(BUDDY_CHARACTERS.map((b) => b.id));

export function parseBuddyId(raw?: string | null): BuddyId {
  if (raw && BUDDY_ID_SET.has(raw)) {
    return raw as BuddyId;
  }
  return DEFAULT_BUDDY_ID;
}

export function getBuddyById(id: BuddyId): BuddyCharacter {
  return BUDDY_CHARACTERS.find((b) => b.id === id) ?? BUDDY_CHARACTERS[0]!;
}

export function resolveBuddyImageUrl(imageFile: string): string {
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${imageFile}`;
}
