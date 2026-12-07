import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { MessageResolversContext, useMessageResolvers, type MessageResolvers } from '@discord-mana/messages';

/** The emoji artwork sets of emoji-sprites. */
export const EMOJI_SETS = ['twemoji', 'noto', 'fluent'] as const;

export type EmojiSet = (typeof EMOJI_SETS)[number];

/** The resolvers that give unicode emoji their artwork. */
export type EmojiResolvers = Required<Pick<MessageResolvers, 'getEmojiSprite'>>;

const SHEETS = {
  twemoji: () => import('./sheets/twemoji'),
  noto: () => import('./sheets/noto'),
  fluent: () => import('./sheets/fluent'),
} satisfies Record<EmojiSet, unknown>;

const loading = new Map<EmojiSet, Promise<EmojiResolvers>>();
const loaded = new Map<EmojiSet, EmojiResolvers>();

/**
 * Loads a set's emoji lookup (the emoji data is a separate chunk) and returns resolvers to merge into
 * `MessageResolvers`. Calling it early also preloads the set for `EmojiProvider`.
 */
export const loadEmojiResolvers = (set: EmojiSet = 'twemoji'): Promise<EmojiResolvers> => {
  let promise = loading.get(set);
  if (promise == null) {
    promise = Promise.all([import('./sprites'), SHEETS[set]()]).then(([{ createGetEmojiSprite }, sheets]) => {
      const resolvers = { getEmojiSprite: createGetEmojiSprite(sheets.default) };
      loaded.set(set, resolvers);
      return resolvers;
    });
    loading.set(set, promise);
  }
  return promise;
};

/** A set's resolvers, or `null` until they have loaded (at once when they already have). */
export const useEmojiResolvers = (set: EmojiSet = 'twemoji') => {
  const [, setVersion] = useState(0);
  const resolvers = loaded.get(set) ?? null;
  useEffect(() => {
    if (resolvers != null) return;
    let current = true;
    void loadEmojiResolvers(set).then(() => {
      if (current) setVersion((version) => version + 1);
    });
    return () => {
      current = false;
    };
  }, [set, resolvers]);
  return resolvers;
};

export interface EmojiProviderProps {
  /** The artwork unicode emoji are drawn with. */
  set?: EmojiSet;
  children?: ReactNode;
}

/**
 * Draws every unicode emoji inside it (messages, markdown, reactions, the chat input, profiles, the emoji picker)
 * with a set's artwork instead of the system's emoji font. Emoji show as text until the set has loaded.
 */
export const EmojiProvider = ({ set = 'twemoji', children }: EmojiProviderProps) => {
  const parent = useMessageResolvers();
  const resolvers = useEmojiResolvers(set);
  const value = useMemo(() => (resolvers != null ? { ...parent, ...resolvers } : parent), [parent, resolvers]);
  return <MessageResolversContext.Provider value={value}>{children}</MessageResolversContext.Provider>;
};

EmojiProvider.displayName = 'EmojiProvider';
