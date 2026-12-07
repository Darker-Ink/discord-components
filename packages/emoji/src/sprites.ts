import type { EmojiSprite } from '@discord-mana/messages';
import { findByName, findBySurrogate } from 'emoji-sprites/lookup';
import { meta } from 'emoji-sprites/meta';
import { tilePosition } from 'emoji-sprites/sprites';
import type { Emoji, SpriteSheet } from 'emoji-sprites/types';

const VARIATION_SELECTOR = /️/g;

// Text with an emoji's characters, or a shortcode (`thumbsup`, `:thumbsup:`).
const findEmoji = (name: string): Emoji | undefined =>
  findBySurrogate(name) ??
  findBySurrogate(name.replace(VARIATION_SELECTOR, '')) ??
  findBySurrogate(`${name}️`) ??
  findByName(name);

/** Looks emoji up on a set's sprite sheets (by sheet name). */
export const createGetEmojiSprite = (sheets: Record<SpriteSheet, string>) => {
  const cache = new Map<string, EmojiSprite | null>();
  return ({ name }: { name: string }): EmojiSprite | null => {
    let sprite = cache.get(name);
    if (sprite !== undefined) return sprite;
    const emoji = findEmoji(name);
    const tile = emoji != null ? tilePosition(emoji) : null;
    if (tile == null) sprite = null;
    else {
      const grid = tile.sheet === 'base' ? meta.base : meta.skin;
      sprite = {
        url: sheets[tile.sheet],
        column: tile.x / tile.size,
        row: tile.y / tile.size,
        columns: grid.cols,
        rows: grid.rows,
      };
    }
    cache.set(name, sprite);
    return sprite;
  };
};
