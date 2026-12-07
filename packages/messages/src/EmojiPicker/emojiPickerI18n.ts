import { createContext, useContext } from 'react';

// Strings the emoji picker renders, in the client's en-US wording. Apps can translate them through
// EmojiPickerI18nContext.
export const DEFAULT_EMOJI_PICKER_I18N = {
  SEARCH_PLACEHOLDER: 'Find the perfect emoji',
  SEARCH_REACTION_PLACEHOLDER: 'Find the perfect reaction',
  SEARCH_EMOJI: 'Search emoji',
  ADD_EMOJI: 'Add Emoji',
  FREQUENTLY_USED: 'Frequently Used',
  FAVORITES: 'Favorites',
  CATEGORY_NAMES: {
    people: 'People',
    nature: 'Nature',
    food: 'Food',
    activity: 'Activities',
    travel: 'Travel',
    objects: 'Objects',
    symbols: 'Symbols',
    flags: 'Flags',
  } as Record<string, string>,
  SCROLL_TO_UNICODE_EMOJI: 'Scroll to Unicode emoji',
  SKIN_TONE_NONE: 'None',
  SKIN_TONES: [
    'Light skin tone',
    'Medium-light skin tone',
    'Medium skin tone',
    'Medium dark skin tone',
    'Dark skin tone',
  ],
  SELECT_SKIN_TONE: (skinTone: string) => `Select emoji skin tone, ${skinTone}`,
  NO_SEARCH_RESULTS: 'No emoji match your search',
  RESULTS_UPDATED: 'Results updated.',
  EMOJI_FROM_GUILD: (names: string, guildName: string) => `${names} from ${guildName}`,
  /** The inspector's line under a custom emoji; the server's name is bold. */
  FROM_GUILD: 'from',
};

export type EmojiPickerI18n = typeof DEFAULT_EMOJI_PICKER_I18N;

export const EmojiPickerI18nContext = createContext<EmojiPickerI18n>(DEFAULT_EMOJI_PICKER_I18N);

EmojiPickerI18nContext.displayName = 'EmojiPickerI18nContext';

export const useEmojiPickerI18n = () => useContext(EmojiPickerI18nContext);
