import type { SpriteSheet } from 'emoji-sprites/types';

// Each sheet is a file of emoji-sprites, which the app's bundler emits as an asset; only the sheets a page shows
// are downloaded.
const sheets: Record<SpriteSheet, string> = {
  base: new URL('emoji-sprites/sprites/fluentui-emoji/base.webp', import.meta.url).href,
  'skin/1': new URL('emoji-sprites/sprites/fluentui-emoji/skin/1.webp', import.meta.url).href,
  'skin/2': new URL('emoji-sprites/sprites/fluentui-emoji/skin/2.webp', import.meta.url).href,
  'skin/3': new URL('emoji-sprites/sprites/fluentui-emoji/skin/3.webp', import.meta.url).href,
  'skin/4': new URL('emoji-sprites/sprites/fluentui-emoji/skin/4.webp', import.meta.url).href,
  'skin/5': new URL('emoji-sprites/sprites/fluentui-emoji/skin/5.webp', import.meta.url).href,
  'skin/6': new URL('emoji-sprites/sprites/fluentui-emoji/skin/6.webp', import.meta.url).href,
};

export default sheets;
