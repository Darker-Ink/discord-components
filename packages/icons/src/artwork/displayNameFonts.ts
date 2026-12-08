// The fonts of display name styles as the client ships them, renamed by Discord. All but Pricedown name the SIL Open
// Font License 1.1 in their metadata; Pricedown ("Pricedown For Discord") is Typodermic Fonts' and names no license.

/** Display name style fonts by the family the client declares them under, with the weight of each file. */
export const DISPLAY_NAME_FONTS = {
  Sakura: { weight: 400, url: new URL('../assets/fonts/display-names/sakura.woff2', import.meta.url).href },
  Jellybean: { weight: 400, url: new URL('../assets/fonts/display-names/jellybean.woff2', import.meta.url).href },
  Medieval: { weight: 400, url: new URL('../assets/fonts/display-names/medieval.woff2', import.meta.url).href },
  Modern: { weight: 500, url: new URL('../assets/fonts/display-names/modern.woff2', import.meta.url).href },
  '8Bit': { weight: 400, url: new URL('../assets/fonts/display-names/8bit.woff2', import.meta.url).href },
  Vampyre: { weight: 400, url: new URL('../assets/fonts/display-names/vampyre.woff2', import.meta.url).href },
  Tempo: { weight: 600, url: new URL('../assets/fonts/display-names/tempo.woff2', import.meta.url).href },
  'Monkey Bars': {
    weight: 700,
    url: new URL('../assets/fonts/display-names/monkey-bars.woff2', import.meta.url).href,
  },
  Mainframe: { weight: 700, url: new URL('../assets/fonts/display-names/mainframe.woff2', import.meta.url).href },
  Headbang: { weight: 400, url: new URL('../assets/fonts/display-names/headbang.woff2', import.meta.url).href },
  Journal: { weight: 700, url: new URL('../assets/fonts/display-names/journal.woff2', import.meta.url).href },
  Pricedown: { weight: 700, url: new URL('../assets/fonts/display-names/pricedown.woff2', import.meta.url).href },
} as const;
