/** The placeholder an expression picker shows while an image loads, by theme. */
export const EXPRESSION_PICKER_IMAGE_LOADING = {
  light: new URL('../assets/emoji-picker/image-loading-light.png', import.meta.url).href,
  dark: new URL('../assets/emoji-picker/image-loading-dark.png', import.meta.url).href,
};

/** The chat input's emoji button faces (a 20×4 sprite) and the mask that shapes them. */
export const CHAT_INPUT_EMOJI_SPRITE = new URL('../assets/chat-input/emoji-sprite.png', import.meta.url).href;
export const CHAT_INPUT_EMOJI_SPRITE_MASK = new URL('../assets/chat-input/emoji-sprite-mask.png', import.meta.url).href;

/** The file with an upload arrow in a command's empty attachment option. */
export const CHAT_INPUT_UPLOAD_FILE = new URL('../assets/chat-input/upload-file.svg', import.meta.url).href;

/** The "GIF" tag on GIF media. */
export const GIF_TAG = new URL('../assets/message/gif-tag.svg', import.meta.url).href;

/** The dither pattern that fades the highlight of messages from official Discord accounts. */
export const GUILD_OFFICIAL_MESSAGE_DITHER = new URL(
  '../assets/message/guild-official-message-dither.png',
  import.meta.url,
).href;

/** The magnifying glass the client shows when a settings search (e.g. of permissions) finds nothing, by theme. */
export const SEARCH_EMPTY_STATE = {
  light: new URL('../assets/empty-state/no-results-light.svg', import.meta.url).href,
  dark: new URL('../assets/empty-state/no-results-dark.svg', import.meta.url).href,
};
