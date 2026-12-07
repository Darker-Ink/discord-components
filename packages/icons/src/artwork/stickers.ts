/**
 * The first frames of the stickers the client offers under joins and role subscription purchases, by sticker id and
 * canvas width. Lottie stickers have a frame per width; APNG stickers use one frame at both.
 */
export const STICKER_FRAMES: Record<string, Record<number, string>> = {
  '749054660769218631': {
    24: new URL('../assets/stickers/749054660769218631@24.png', import.meta.url).href,
    48: new URL('../assets/stickers/749054660769218631@48.png', import.meta.url).href,
  },
  '751606379340365864': {
    24: new URL('../assets/stickers/751606379340365864@24.png', import.meta.url).href,
    48: new URL('../assets/stickers/751606379340365864@48.png', import.meta.url).href,
  },
  '754108890559283200': {
    24: new URL('../assets/stickers/754108890559283200@24.png', import.meta.url).href,
    48: new URL('../assets/stickers/754108890559283200@48.png', import.meta.url).href,
  },
  '816087792291282944': {
    24: new URL('../assets/stickers/816087792291282944@24.png', import.meta.url).href,
    48: new URL('../assets/stickers/816087792291282944@48.png', import.meta.url).href,
  },
  '819128604311027752': {
    24: new URL('../assets/stickers/819128604311027752@24.png', import.meta.url).href,
    48: new URL('../assets/stickers/819128604311027752@48.png', import.meta.url).href,
  },
  '781291131828699156': {
    24: new URL('../assets/stickers/781291131828699156.png', import.meta.url).href,
    48: new URL('../assets/stickers/781291131828699156.png', import.meta.url).href,
  },
  '781323471249604648': {
    24: new URL('../assets/stickers/781323471249604648.png', import.meta.url).href,
    48: new URL('../assets/stickers/781323471249604648.png', import.meta.url).href,
  },
  '781324642736144424': {
    24: new URL('../assets/stickers/781324642736144424.png', import.meta.url).href,
    48: new URL('../assets/stickers/781324642736144424.png', import.meta.url).href,
  },
  '781323769960202280': {
    24: new URL('../assets/stickers/781323769960202280.png', import.meta.url).href,
    48: new URL('../assets/stickers/781323769960202280.png', import.meta.url).href,
  },
  '781324722394103808': {
    24: new URL('../assets/stickers/781324722394103808.png', import.meta.url).href,
    48: new URL('../assets/stickers/781324722394103808.png', import.meta.url).href,
  },
  '813951723822645278': {
    24: new URL('../assets/stickers/813951723822645278.png', import.meta.url).href,
    48: new URL('../assets/stickers/813951723822645278.png', import.meta.url).href,
  },
};
