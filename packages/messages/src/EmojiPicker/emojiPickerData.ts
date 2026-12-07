import { useMemo } from 'react';
import {
  UNICODE_EMOJI_CATEGORIES,
  forEachUnicodeEmoji,
  getUnicodeEmojiByName,
  getUnicodeEmojiBySurrogates,
  getUnicodeEmojisByCategory,
  type UnicodeEmoji,
  type UnicodeEmojiCategory,
} from '../Emoji/unicodeEmoji';

/** What the picker is for (the client's emoji intentions): it decides which custom emoji can be used. */
export const EmojiIntention = {
  REACTION: 0,
  STATUS: 1,
  COMMUNITY_CONTENT: 2,
  CHAT: 3,
  GUILD_STICKER_RELATED_EMOJI: 4,
  GUILD_ROLE_BENEFIT_EMOJI: 5,
  SOUNDBOARD: 6,
  VOICE_CHANNEL_TOPIC: 7,
  GIFT: 8,
  AUTO_SUGGESTION: 9,
  POLLS: 10,
  PROFILE: 11,
  GUILD_PROFILE: 12,
  DEFAULT_REACT_EMOJI: 13,
  NO_CUSTOM_EMOJI: 14,
  TYPING_INDICATOR: 15,
} as const;

export type EmojiIntention = (typeof EmojiIntention)[keyof typeof EmojiIntention];

// Intentions that only allow the current server's emoji.
const GUILD_ONLY_INTENTIONS = new Set<EmojiIntention>([2, 4, 5, 6, 8]);

/** Whether emoji of other servers can be used. */
export const canUseExternalEmoji = (intention: EmojiIntention) => !GUILD_ONLY_INTENTIONS.has(intention);

const canUseCustomEmoji = (intention: EmojiIntention) =>
  intention !== EmojiIntention.GUILD_PROFILE && intention !== EmojiIntention.NO_CUSTOM_EMOJI;

/** Emoji sizes of the picker's grid. */
export const EmojiSize = { MEDIUM: 40, LARGE: 48 } as const;

export type EmojiSize = (typeof EmojiSize)[keyof typeof EmojiSize];

export const EmojiCategoryTypes = {
  GUILD: 'GUILD',
  UNICODE: 'UNICODE',
  RECENT: 'RECENT',
  CUSTOM: 'CUSTOM',
  SEARCH_RESULTS: 'SEARCH_RESULTS',
  FAVORITES: 'FAVORITES',
} as const;

export type EmojiCategoryType = (typeof EmojiCategoryTypes)[keyof typeof EmojiCategoryTypes];

export const EmojiCategories = {
  RECENT: 'recent',
  FAVORITES: 'favorites',
  CUSTOM: 'custom',
  PEOPLE: 'people',
  NATURE: 'nature',
  FOOD: 'food',
  ACTIVITY: 'activity',
  TRAVEL: 'travel',
  OBJECTS: 'objects',
  SYMBOLS: 'symbols',
  FLAGS: 'flags',
} as const;

export type EmojiCategory = (typeof EmojiCategories)[keyof typeof EmojiCategories];

/** A server's custom emoji, as the API returns it. */
export interface APIGuildEmoji {
  id: string;
  name: string;
  animated?: boolean;
  /** `false` when the server lost the boost level it needs for the emoji. */
  available?: boolean;
}

/** A server and its custom emoji, for the picker's server sections. */
export interface EmojiPickerGuild {
  id: string;
  name: string;
  /** The server's icon hash. */
  icon?: string | null;
  emojis: APIGuildEmoji[];
}

/** A custom emoji as the picker lists it. */
export interface EmojiPickerCustomEmoji {
  id: string;
  /** Unique within the picker: duplicates get `~1`, `~2`… like the client. */
  name: string;
  originalName?: string;
  animated: boolean;
  available: boolean;
  guildId: string;
  allNamesString: string;
}

export type EmojiPickerEmoji = UnicodeEmoji | EmojiPickerCustomEmoji;

export const isUnicodeEmoji = (emoji: EmojiPickerEmoji): emoji is UnicodeEmoji => 'surrogates' in emoji;

/** The emoji's names for labels (`:thumbsup: :+1:`). */
export const getEmojiNames = (emoji: EmojiPickerEmoji) =>
  isUnicodeEmoji(emoji)
    ? emoji.names.length > 1
      ? `:${emoji.names.join(': :')}:`
      : `:${emoji.uniqueName}:`
    : emoji.allNamesString;

/** An emoji the app remembers, for the frequently used section: `name` is the unicode emoji itself. */
export interface EmojiPickerEmojiReference {
  id?: string | null;
  name: string;
}

/** A category in the side rail. */
export type EmojiPickerCategory =
  | { type: 'RECENT'; id: 'recent'; name: string }
  | { type: 'GUILD'; guild: EmojiPickerGuild }
  | { type: 'UNICODE'; id: UnicodeEmojiCategory; name: UnicodeEmojiCategory };

/** A section of the grid. */
export interface EmojiPickerSectionDescriptor {
  type: EmojiCategoryType;
  sectionId: string;
  categoryId?: string;
  guild?: EmojiPickerGuild;
  count: number;
  isNitroLocked: boolean;
}

export interface EmojiGridItem {
  type: 0;
  emoji: EmojiPickerEmoji;
  size: number;
  isDisabled: boolean;
  rowIndex: number;
  columnIndex: number;
  visibleRowIndex: number;
  category: EmojiCategoryType;
}

/** The custom emoji of the picker's servers, named and grouped like the client's emoji store. */
export const useCustomEmoji = (guilds: EmojiPickerGuild[], guildId: string | null) =>
  useMemo(() => {
    const counts = new Map<string, number>();
    forEachUnicodeEmoji((emoji) => counts.set(emoji.uniqueName, 1));
    const byGuild = new Map<string, EmojiPickerCustomEmoji[]>();
    const byId = new Map<string, EmojiPickerCustomEmoji>();
    const ordered = [...guilds].sort((a, b) => Number(b.id === guildId) - Number(a.id === guildId));
    for (const guild of ordered) {
      const list: EmojiPickerCustomEmoji[] = [];
      for (const emoji of guild.emojis) {
        const count = counts.get(emoji.name) ?? 0;
        counts.set(emoji.name, count + 1);
        const name = count > 0 ? `${emoji.name}~${count}` : emoji.name;
        const record: EmojiPickerCustomEmoji = {
          id: emoji.id,
          name,
          ...(count > 0 ? { originalName: emoji.name } : null),
          animated: emoji.animated ?? false,
          available: emoji.available ?? true,
          guildId: guild.id,
          allNamesString: `:${name}:`,
        };
        list.push(record);
        byId.set(record.id, record);
      }
      byGuild.set(guild.id, list);
    }
    return { byGuild, byId, all: ordered.flatMap((guild) => byGuild.get(guild.id) ?? []) };
  }, [guilds, guildId]);

export type CustomEmojiIndex = ReturnType<typeof useCustomEmoji>;

/** The app's frequently used emoji as picker emoji. */
export const resolveEmojiReferences = (references: EmojiPickerEmojiReference[], custom: CustomEmojiIndex) =>
  references
    .map((reference) =>
      reference.id != null
        ? custom.byId.get(reference.id)
        : (getUnicodeEmojiBySurrogates(reference.name) ?? getUnicodeEmojiByName(reference.name.replace(/^:|:$/g, ''))),
    )
    .filter((emoji): emoji is EmojiPickerEmoji => emoji != null);

const isUsable = (emoji: EmojiPickerEmoji, intention: EmojiIntention, guildId: string | null) => {
  if (isUnicodeEmoji(emoji)) return true;
  if (!canUseCustomEmoji(intention)) return false;
  return canUseExternalEmoji(intention) || emoji.guildId === guildId;
};

/** The categories of the side rail (the client's `useEmojiCategories`). */
export const useEmojiCategories = ({
  intention,
  guildId,
  guilds,
  custom,
  frequentlyUsed,
  showOnlyUnicode,
  recentName,
}: {
  intention: EmojiIntention;
  guildId: string | null;
  guilds: EmojiPickerGuild[];
  custom: CustomEmojiIndex;
  frequentlyUsed: EmojiPickerEmoji[];
  showOnlyUnicode: boolean;
  recentName: string;
}) =>
  useMemo((): EmojiPickerCategory[] => {
    const unicode = UNICODE_EMOJI_CATEGORIES.map((id) => ({ type: 'UNICODE' as const, id, name: id }));
    if (showOnlyUnicode) return unicode;
    const categories: EmojiPickerCategory[] = [];
    if (frequentlyUsed.some((emoji) => isUsable(emoji, intention, guildId)))
      categories.push({ type: 'RECENT', id: 'recent', name: recentName });
    const guildCategories: EmojiPickerCategory[] = [];
    for (const guild of guilds) {
      const emojis = (custom.byGuild.get(guild.id) ?? []).filter((emoji) => isUsable(emoji, intention, guildId));
      if (emojis.length === 0) continue;
      if (guild.id === guildId) guildCategories.unshift({ type: 'GUILD', guild });
      else guildCategories.push({ type: 'GUILD', guild });
    }
    categories.push(...guildCategories, ...unicode);
    return categories;
  }, [intention, guildId, guilds, custom, frequentlyUsed, showOnlyUnicode, recentName]);

export interface EmojiSearchResults {
  unlocked: EmojiPickerEmoji[];
  locked: EmojiPickerEmoji[];
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The client's emoji search: names containing the query, best matches first. */
export const searchEmojis = ({
  query,
  custom,
  intention,
  guildId,
  showOnlyUnicode,
}: {
  query: string;
  custom: CustomEmojiIndex;
  intention: EmojiIntention;
  guildId: string | null;
  showOnlyUnicode: boolean;
}): EmojiSearchResults => {
  const normalized = query.toLowerCase().replaceAll(/[ _]/g, '');
  const contains = new RegExp(escapeRegExp(normalized), 'i');
  const matches = (name: string) => contains.test(name.replaceAll('_', ''));
  const results: EmojiPickerEmoji[] = [];
  forEachUnicodeEmoji((emoji) => {
    if (emoji.names.some(matches)) results.push(emoji);
  });
  if (!showOnlyUnicode)
    for (const emoji of custom.all) if (matches(emoji.name) && isUsable(emoji, intention, guildId)) results.push(emoji);
  const lower = query.toLowerCase();
  const escaped = escapeRegExp(lower);
  const prefix = new RegExp(`^${escaped}`, 'i');
  const word = new RegExp(`(^|_|[A-Z])${escaped}s?([A-Z]|_|$)`);
  const score = (emoji: EmojiPickerEmoji) => {
    const name = isUnicodeEmoji(emoji) ? emoji.names[0] : emoji.name;
    const lowerName = name.toLowerCase();
    return (
      1 +
      4 * Number(lowerName === lower) +
      (word.test(lowerName) || word.test(name) ? 2 : 0) +
      Number(prefix.test(name))
    );
  };
  const nameOf = (emoji: EmojiPickerEmoji) => (isUnicodeEmoji(emoji) ? emoji.names[0] : emoji.name);
  const unlocked = results
    .map((emoji, index) => ({ emoji, index, score: score(emoji), name: nameOf(emoji) }))
    .sort((a, b) => b.score - a.score || (a.name < b.name ? -1 : a.name > b.name ? 1 : a.index - b.index))
    .map(({ emoji }) => emoji);
  return { unlocked, locked: [] };
};

/** Lays the sections out in rows that fit the grid's width (the client's `useEmojiGrid`). */
export const useEmojiGrid = ({
  gridWidth,
  intention,
  guildId,
  guilds,
  custom,
  frequentlyUsed,
  searchResults,
  collapsedSections,
  emojiPaddingHorizontal,
  emojiSpriteSize,
  showOnlyUnicode,
}: {
  gridWidth: number | undefined;
  intention: EmojiIntention;
  guildId: string | null;
  guilds: EmojiPickerGuild[];
  custom: CustomEmojiIndex;
  frequentlyUsed: EmojiPickerEmoji[];
  searchResults: EmojiSearchResults | null;
  collapsedSections: Set<string>;
  emojiPaddingHorizontal: number;
  emojiSpriteSize: number;
  showOnlyUnicode: boolean;
}) =>
  useMemo(() => {
    const rowCountBySection: number[] = [];
    const sectionDescriptors: EmojiPickerSectionDescriptor[] = [];
    const emojiGrid: EmojiGridItem[][] = [];
    const columnCounts: number[] = [];
    let visibleRowIndex = 0;
    let rowIndex = 0;
    if (gridWidth != null) {
      const columns = Math.floor(gridWidth / (emojiSpriteSize + 2 * emojiPaddingHorizontal));
      const addSection = (
        emojis: EmojiPickerEmoji[],
        descriptor: Omit<EmojiPickerSectionDescriptor, 'count'> & { count?: number },
      ) => {
        const collapsed = collapsedSections.has(descriptor.sectionId);
        const rows = Math.ceil(emojis.length / columns);
        for (let row = 0; row < rows; row++) {
          const items = emojis.slice(row * columns, row * columns + columns).map((emoji, column): EmojiGridItem => ({
            type: 0,
            emoji,
            size: emojiSpriteSize,
            isDisabled: !isUnicodeEmoji(emoji) && !emoji.available,
            rowIndex,
            columnIndex: column,
            visibleRowIndex,
            category: descriptor.type,
          }));
          if (!collapsed) {
            columnCounts.push(items.length);
            emojiGrid.push(items);
            visibleRowIndex++;
          }
          rowIndex++;
        }
        sectionDescriptors.push({ ...descriptor, count: emojis.length });
        rowCountBySection.push(collapsed ? 0 : rows);
      };
      if (searchResults != null) {
        if (searchResults.unlocked.length !== 0)
          addSection(searchResults.unlocked, {
            type: 'SEARCH_RESULTS',
            sectionId: 'SEARCH_RESULTS',
            isNitroLocked: false,
          });
      } else {
        const categories: string[] = showOnlyUnicode
          ? [...UNICODE_EMOJI_CATEGORIES]
          : [
              EmojiCategories.RECENT,
              ...(custom.all.length > 0 ? [EmojiCategories.CUSTOM] : []),
              ...UNICODE_EMOJI_CATEGORIES,
            ];
        for (const category of categories) {
          if (category === EmojiCategories.CUSTOM) {
            const addGuild = (guild: EmojiPickerGuild) => {
              const emojis = (custom.byGuild.get(guild.id) ?? []).filter((emoji) =>
                isUsable(emoji, intention, guildId),
              );
              if (emojis.length === 0) return;
              addSection(emojis, {
                categoryId: category,
                guild,
                type: 'GUILD',
                sectionId: guild.id,
                isNitroLocked: false,
              });
            };
            const current = guilds.find((guild) => guild.id === guildId);
            if (current != null) addGuild(current);
            if (canUseExternalEmoji(intention)) for (const guild of guilds) if (guild !== current) addGuild(guild);
          } else if (category === EmojiCategories.RECENT) {
            addSection(
              frequentlyUsed.filter((emoji) => isUsable(emoji, intention, guildId)),
              { categoryId: category, type: 'RECENT', sectionId: 'RECENT', isNitroLocked: false },
            );
          } else {
            addSection(getUnicodeEmojisByCategory(category as UnicodeEmojiCategory), {
              categoryId: category,
              type: 'UNICODE',
              sectionId: category,
              isNitroLocked: false,
            });
          }
        }
      }
    }
    return { columnCounts, emojiGrid, rowCountBySection, sectionDescriptors };
  }, [
    gridWidth,
    intention,
    guildId,
    guilds,
    custom,
    frequentlyUsed,
    searchResults,
    collapsedSections,
    emojiPaddingHorizontal,
    emojiSpriteSize,
    showOnlyUnicode,
  ]);
