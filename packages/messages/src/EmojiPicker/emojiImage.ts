import type { CSSProperties } from 'react';
import { getEmojiSpriteStyle } from '../Emoji/Emoji';
import type { EmojiSprite, MessageResolvers } from '../MessageComponents/resolvers';

export type UnicodeEmojiImage =
  { type: 'url'; url: string } | { type: 'sprite'; sprite: EmojiSprite; style: CSSProperties } | null;

/** A sprite tile drawn at a known size, in pixels like the client's grid. */
export const getSpriteTileStyle = ({ url, column, row, columns, rows }: EmojiSprite, size: number): CSSProperties => ({
  backgroundImage: `url('${url}')`,
  backgroundPosition: `${-column * size}px ${-row * size}px`,
  backgroundSize: `${columns * size}px ${rows * size}px`,
  height: size,
  width: size,
});

/**
 * Where the picker draws a unicode emoji from. The client has artwork for every emoji: its grid uses sprite sheets
 * and the rest image files. Here the app's `getEmojiURL` or `getEmojiSprite` resolvers provide it, in the client's
 * order for the place, and without either the emoji is drawn as text.
 */
export const getUnicodeEmojiImage = (
  resolvers: MessageResolvers,
  surrogates: string,
  size: number,
  preferSprite = false,
): UnicodeEmojiImage => {
  const sprite = (): UnicodeEmojiImage => {
    const tile = resolvers.getEmojiSprite?.({ name: surrogates });
    return tile != null ? { type: 'sprite', sprite: tile, style: getEmojiSpriteStyle(tile) } : null;
  };
  const url = (): UnicodeEmojiImage => {
    const value = resolvers.getEmojiURL?.({ name: surrogates, size });
    return value != null && value !== '' ? { type: 'url', url: value } : null;
  };
  return preferSprite ? (sprite() ?? url()) : (url() ?? sprite());
};
