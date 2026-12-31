import { describe, expect, it } from 'vitest';
import {
  BUDDY_CHARACTERS,
  DEFAULT_BUDDY_ID,
  getBuddyById,
  parseBuddyId,
  resolveBuddyImageUrl,
} from '../src/domain/buddies.ts';

describe('9-Character Buddy Registry', () => {
  it('exposes exactly 9 unique buddies (7 3D clay with calibrated alive rigs + 2 interactive SVG)', () => {
    expect(BUDDY_CHARACTERS).toHaveLength(9);
    const ids = new Set(BUDDY_CHARACTERS.map((b) => b.id));
    expect(ids.size).toBe(9);
    const imageBuddies = BUDDY_CHARACTERS.filter((b) => b.renderMode === 'image');
    expect(imageBuddies).toHaveLength(7);
    expect(BUDDY_CHARACTERS.filter((b) => b.renderMode !== 'image')).toHaveLength(2);

    for (const buddy of imageBuddies) {
      expect(buddy.aliveRig).toBeDefined();
      expect(buddy.aliveRig?.steam.x).toBeGreaterThan(0);
      expect(buddy.aliveRig?.lamp.x).toBeGreaterThan(0);
      if (buddy.aliveRig?.blinkMode === 'eyelids' || buddy.aliveRig?.blinkMode === 'visor') {
        expect(buddy.aliveRig.leftEye).toBeDefined();
        expect(buddy.aliveRig.rightEye).toBeDefined();
        expect(buddy.aliveRig.lidColorVar).toMatch(/^var\(--lid-/);
      }
    }
  });

  it('safely parses valid buddy IDs and falls back to default for unknown values', () => {
    expect(parseBuddyId('mochi')).toBe('mochi');
    expect(parseBuddyId('owl')).toBe('owl');
    expect(parseBuddyId('sprout')).toBe('sprout');
    expect(parseBuddyId('unknown_id')).toBe(DEFAULT_BUDDY_ID);
    expect(parseBuddyId(undefined)).toBe(DEFAULT_BUDDY_ID);
  });

  it('resolves metadata and subpath-safe image URLs', () => {
    const yuzu = getBuddyById('yuzu');
    expect(yuzu.name).toBe('Yuzu');
    expect(yuzu.imageFile).toBe('buddies/yuzu.webp');
    expect(resolveBuddyImageUrl(yuzu.imageFile!)).toMatch(/buddies\/yuzu\.webp$/);
  });
});
