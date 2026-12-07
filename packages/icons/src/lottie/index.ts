// The client's Lottie animations, as animation data for lottie-web. They are large, so import this entry lazily
// (`import('@discord-mana/icons/lottie')`) where they play.
import apps from './apps.json';
import gif from './gif.json';
import gift from './gift.json';
import sticker from './sticker.json';

/** The chat input's app launcher button. */
export const APP_LAUNCHER_ANIMATION: object = apps;
/** The chat input's GIF button. */
export const GIF_BUTTON_ANIMATION: object = gif;
/** The chat input's gift button. */
export const GIFT_BUTTON_ANIMATION: object = gift;
/** The chat input's sticker button. */
export const STICKER_BUTTON_ANIMATION: object = sticker;
