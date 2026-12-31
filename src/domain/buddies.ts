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

export interface BuddyCharacter {
  id: BuddyId;
  name: string;
  species: string;
  vibe: string;
  renderMode: 'image' | 'svg_sprout' | 'svg_owl';
  imageFile?: string;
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
  },
  {
    id: 'mochi',
    name: 'Mochi',
    species: 'Kyoto Shiba Inu',
    vibe: 'Loyal daily study pup',
    renderMode: 'image',
    imageFile: 'buddies/mochi.webp',
  },
  {
    id: 'taro',
    name: 'Taro',
    species: 'Kyoto Study Cat',
    vibe: 'Cozy lo-fi desk scholar',
    renderMode: 'image',
    imageFile: 'buddies/taro.webp',
  },
  {
    id: 'pipo',
    name: 'Pipo',
    species: 'Red Panda Cub',
    vibe: 'Warm playful grind buddy',
    renderMode: 'image',
    imageFile: 'buddies/pipo.webp',
  },
  {
    id: 'sora',
    name: 'Sora',
    species: 'Baby Kitsune Fox',
    vibe: 'Sharp quiet problem solver',
    renderMode: 'image',
    imageFile: 'buddies/sora.webp',
  },
  {
    id: 'bibo',
    name: 'Bibo',
    species: 'Matcha Desk Bot',
    vibe: 'Calm engineering co-pilot',
    renderMode: 'image',
    imageFile: 'buddies/bibo.webp',
  },
  {
    id: 'kero',
    name: 'Kero',
    species: 'Matcha Zen Frog',
    vibe: 'Unhurried steady rhythm',
    renderMode: 'image',
    imageFile: 'buddies/kero.webp',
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
