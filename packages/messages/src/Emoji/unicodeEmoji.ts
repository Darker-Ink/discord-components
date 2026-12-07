import emojiData from './emojiData.json';

// The client's unicode emoji helpers: shortcode <-> surrogate lookups, splitting text into text and emoji runs, and
// the emoji of each picker category with their skin tone variants.

/** The picker's unicode categories, in order. */
export const UNICODE_EMOJI_CATEGORIES = [
  'people',
  'nature',
  'food',
  'activity',
  'travel',
  'objects',
  'symbols',
  'flags',
] as const;

export type UnicodeEmojiCategory = (typeof UNICODE_EMOJI_CATEGORIES)[number];

/** The skin tone modifiers, light to dark. */
export const SKIN_TONE_SURROGATES = ['🏻', '🏼', '🏽', '🏾', '🏿'] as const;

interface EmojiTable {
  emojis: [names: string, surrogates: string][];
  categories: Record<UnicodeEmojiCategory, [start: number, end: number]>;
  /** Variants of an emoji by skin tone (light to dark), by the emoji's index. */
  diversity: Record<string, (number | null)[]>;
  /** Emoji of two people, whose variants don't replace them in the picker's grid. */
  multiDiversity: number[];
  extraNames: Record<string, number>;
  extraSurrogates: Record<string, number>;
}

const table = emojiData as unknown as EmojiTable;

let nameToEmoji: Map<string, number> | null = null;
let surrogateToEmoji: Map<string, number> | null = null;

const buildMaps = () => {
  nameToEmoji = new Map();
  surrogateToEmoji = new Map();
  table.emojis.forEach(([names, surrogates], index) => {
    for (const name of names.split(',')) nameToEmoji!.set(name, index);
    if (!surrogateToEmoji!.has(surrogates)) surrogateToEmoji!.set(surrogates, index);
  });
  for (const [name, index] of Object.entries(table.extraNames)) nameToEmoji.set(name, index);
  for (const [surrogate, index] of Object.entries(table.extraSurrogates)) surrogateToEmoji.set(surrogate, index);
};

const indexByName = (name: string) => {
  if (nameToEmoji == null) buildMaps();
  return nameToEmoji!.get(name);
};

const indexBySurrogate = (surrogate: string) => {
  if (surrogateToEmoji == null) buildMaps();
  return surrogateToEmoji!.get(surrogate);
};

const byName = (name: string) => {
  const index = indexByName(name);
  return index == null ? null : table.emojis[index];
};

const bySurrogate = (surrogate: string) => {
  const index = indexBySurrogate(surrogate);
  return index == null ? null : table.emojis[index];
};

const firstName = (emoji: [string, string]) => emoji[0].split(',')[0];

export const EMOJI_NAME_RE = /^:([^\s:]+?(?:::skin-tone-\d)?):/;
export const EMOJI_NAME_AND_DIVERSITY_RE = /^:([^\s:]+?(?:::skin-tone-\d)?):/;

// The client's regex verbatim: its classes list combining marks and variation selectors on purpose.
const HAS_UNICODE_OR_EMOJI_RE =
  // eslint-disable-next-line no-misleading-character-class
  /[‍\ud800-\udfff̀-ͯ︠-︯⃐-⃿︎️✋⭐✨⚡⛅⛄☔☕⚽⚾⛳⛵⚓⛽⛲⛺⛪⌚⏰⌛⏳⛎♈♉♊♋♌♍♎♏♐♑♒♓✊❌⭕⛔❗❕❓❔✅❎♿⏩⏪⏫⏬➕➖➗➰➿⚪⚫◾◽⬛⬜⚧]/;

// Splits a string into grapheme-like symbols (emoji with modifiers, flags and ZWJ sequences stay together).
const SYMBOL_RE =
  /\ud83c[\udffb-\udfff](?=\ud83c[\udffb-\udfff])|(?:[^\ud800-\udfff][̀-ͯ︠-︯⃐-⃿]?|[̀-ͯ︠-︯⃐-⃿]|(?:\ud83c[\udde6-\uddff]){2}|[\ud800-\udbff][\udc00-\udfff]|[\ud800-\udfff])[︎️]?(?:[̀-ͯ︠-︯⃐-⃿]|\ud83c[\udffb-\udfff])?(?:‍(?:[^\ud800-\udfff]|(?:\ud83c[\udde6-\uddff]){2}|[\ud800-\udbff][\udc00-\udfff])[︎️]?(?:[̀-ͯ︠-︯⃐-⃿]|\ud83c[\udffb-\udfff])?)*/g;

export const contentHasUnicodeOrEmoji = (text: string) => HAS_UNICODE_OR_EMOJI_RE.test(text);

export type InlineEmojiPart = { type: 'text'; text: string } | { type: 'emoji'; surrogate: string; emojiName: string };

const toPart = (symbol: string): InlineEmojiPart => {
  const emoji = bySurrogate(symbol);
  return emoji != null
    ? { type: 'emoji', surrogate: symbol, emojiName: `:${firstName(emoji)}:` }
    : { type: 'text', text: symbol };
};

const CANCEL_TAG = String.fromCodePoint(917631);
const BLACK_FLAG = String.fromCodePoint(127988);
const TAG_LETTER_RE = /^[\u{E0061}-\u{E007A}]$/u;

/** Splits text into runs of plain text and known unicode emojis (subdivision flags included). */
export const findInlineEmojisFromSurrogates = (text: string, force?: boolean): InlineEmojiPart[] => {
  if (force !== true && !contentHasUnicodeOrEmoji(text)) return [{ type: 'text', text }];
  let flag = '';
  const parts: InlineEmojiPart[] = [];
  const symbols = text.match(SYMBOL_RE) ?? [];
  for (let i = 0; i < symbols.length; i++) {
    let symbol = symbols[i];
    if (flag !== '') {
      if (symbol === CANCEL_TAG) {
        symbol = flag + symbol;
        flag = '';
      } else if (TAG_LETTER_RE.test(symbol)) {
        flag += symbol;
        continue;
      } else {
        parts.push(toPart(flag));
        flag = '';
      }
    } else if (symbol === BLACK_FLAG) {
      flag = symbol;
      continue;
    }
    const part = toPart(symbol);
    const last = parts[parts.length - 1];
    if (last != null && part.type === 'text' && last.type === 'text') {
      last.text += part.text;
      continue;
    }
    parts.push(part);
  }
  if (flag !== '') parts.push(toPart(flag));
  return parts;
};

export const convertNameToSurrogate = (name: string, fallback = '') => byName(name)?.[1] ?? fallback;

export const convertSurrogateToName = (surrogate: string, colons = true, fallback = '') => {
  const emoji = bySurrogate(surrogate);
  const name = emoji != null ? firstName(emoji) : fallback;
  return colons ? `:${name}:` : name;
};

export const translateSurrogatesToInlineEmoji = (text: string) =>
  findInlineEmojisFromSurrogates(text)
    .map((part) => (part.type === 'text' ? part.text : part.emojiName))
    .join('');

export const translateInlineEmojiToSurrogates = (text: string) =>
  text.replace(EMOJI_NAME_AND_DIVERSITY_RE, (match, name: string) => convertNameToSurrogate(name, match));

/** A unicode emoji as the picker lists it (the client's unicode emoji record). */
export interface UnicodeEmoji {
  /** The emoji's shortcodes, e.g. `["thumbsup", "+1", "thumbup"]`. */
  names: string[];
  /** The first shortcode. */
  uniqueName: string;
  surrogates: string;
  /** Whether the picker shows the emoji in the chosen skin tone. */
  hasDiversity: boolean;
  /** Whether the emoji shows two people (the picker keeps them untoned). */
  hasMultiDiversity: boolean;
  /** The variants by skin tone surrogate (`🏻`…`🏿`). */
  diversityChildren: Partial<Record<string, UnicodeEmoji>>;
}

const records = new Map<number, UnicodeEmoji>();
const multiDiversity = new Set(table.multiDiversity);

const recordAt = (index: number): UnicodeEmoji => {
  let record = records.get(index);
  if (record != null) return record;
  const [names, surrogates] = table.emojis[index];
  const children = table.diversity[index];
  const list = names.split(',');
  const hasMultiDiversity = multiDiversity.has(index);
  record = {
    names: list,
    uniqueName: list[0],
    surrogates,
    hasDiversity: children != null && !hasMultiDiversity,
    hasMultiDiversity,
    diversityChildren: {},
  };
  records.set(index, record);
  children?.forEach((child, tone) => {
    if (child != null) record!.diversityChildren[SKIN_TONE_SURROGATES[tone]] = recordAt(child);
  });
  return record;
};

/** A unicode emoji by its shortcode (`thumbsup`, `thumbsup::skin-tone-2`). */
export const getUnicodeEmojiByName = (name: string) => {
  const index = indexByName(name);
  return index == null ? null : recordAt(index);
};

/** A unicode emoji by its characters. */
export const getUnicodeEmojiBySurrogates = (surrogates: string) => {
  const index = indexBySurrogate(surrogates);
  return index == null ? null : recordAt(index);
};

const byCategory = new Map<UnicodeEmojiCategory, UnicodeEmoji[]>();

/** The unicode emoji of a picker category, in the client's order. */
export const getUnicodeEmojisByCategory = (category: UnicodeEmojiCategory) => {
  let list = byCategory.get(category);
  if (list == null) {
    const [start, end] = table.categories[category];
    list = Array.from({ length: end - start }, (_, i) => recordAt(start + i));
    byCategory.set(category, list);
  }
  return list;
};

/** Every unicode emoji the picker lists (skin tone variants are reached through their emoji). */
export const forEachUnicodeEmoji = (callback: (emoji: UnicodeEmoji) => void) => {
  for (const category of UNICODE_EMOJI_CATEGORIES) getUnicodeEmojisByCategory(category).forEach(callback);
};

/**
 * The emoji in a skin tone (`🏻`…`🏿`, or `''` for none), like the client's default diversity child: only emoji of one
 * person take the tone.
 */
export const getEmojiWithSkinTone = (emoji: UnicodeEmoji, skinTone: string) =>
  (emoji.hasDiversity && skinTone !== '' ? emoji.diversityChildren[skinTone] : null) ?? emoji;
