import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Button, Popout, Text } from '@discord-mana/components';
import { EmojiProvider, type EmojiSet } from '@discord-mana/emoji';
import { renderMessageMarkdown } from '@discord-mana/markdown';
import {
  EmojiIntention,
  EmojiPicker,
  Message,
  MessageListItem,
  MessageResolversContext,
  SKIN_TONE_SURROGATES,
  useMessageResolvers,
  type APIMessage,
  type APIReaction,
  type EmojiPickerEmojiReference,
  type EmojiPickerGuild,
  type EmojiPickerSelection,
  type MessageResolvers,
} from '@discord-mana/messages';
import type { Controls, StoryGroup } from '../../types';
import { BASE_MESSAGE, ChatList } from './message';

const ASSETS = `${window.location.origin}/messages`;

const GUILDS: EmojiPickerGuild[] = [
  {
    id: '1100000000000000000',
    name: 'Wumpus Club',
    emojis: [
      { id: '1400000000000000001', name: 'wumpus_wave' },
      { id: '1400000000000000002', name: 'party_blob', animated: true },
      { id: '1400000000000000003', name: 'wumpus_heart' },
    ],
  },
  {
    id: '1100000000000000002',
    name: 'Snowsgiving',
    emojis: [
      { id: '1400000000000000004', name: 'snowflake_spin' },
      { id: '1400000000000000005', name: 'cocoa' },
    ],
  },
];

const EMOJI_IMAGES: Record<string, string> = {
  '1400000000000000001': `${ASSETS}/icon.png`,
  '1400000000000000002': `${ASSETS}/small.png`,
  '1400000000000000003': `${ASSETS}/square.png`,
  '1400000000000000004': `${ASSETS}/thumbnail.png`,
  '1400000000000000005': `${ASSETS}/avatar.png`,
};

const FREQUENTLY_USED: EmojiPickerEmojiReference[] = [
  { name: '😂' },
  { id: '1400000000000000001', name: 'wumpus_wave' },
  { name: '🔥' },
  { name: '🎉' },
  { name: '✨' },
  { name: '😄' },
];

type SetOption = EmojiSet | 'none';

const SET_OPTIONS = [
  { label: 'Twemoji', value: 'twemoji' },
  { label: 'Noto', value: 'noto' },
  { label: 'Fluent', value: 'fluent' },
  { label: 'None (system font)', value: 'none' },
];

const SKIN_TONE_OPTIONS = [
  { label: 'None', value: '' },
  ...['Light', 'Medium-light', 'Medium', 'Medium dark', 'Dark'].map((label, index) => ({
    label,
    value: SKIN_TONE_SURROGATES[index],
  })),
];

/** Draws the emoji inside it with a set, or with the system's emoji font for `none`. */
const WithEmojiSet = ({ set, children }: { set: SetOption; children: ReactNode }) => {
  const parent = useMessageResolvers();
  const withoutSprites = useMemo(() => ({ ...parent, getEmojiSprite: undefined }), [parent]);
  return set === 'none' ? (
    <MessageResolversContext.Provider value={withoutSprites}>{children}</MessageResolversContext.Provider>
  ) : (
    <EmojiProvider set={set}>{children}</EmojiProvider>
  );
};

WithEmojiSet.displayName = 'WithEmojiSet';

const useCustomEmojiResolvers = () => {
  const parent = useMessageResolvers();
  return useMemo<MessageResolvers>(
    () => ({
      ...parent,
      getEmojiURL: (emoji) =>
        emoji.id != null ? (EMOJI_IMAGES[emoji.id] ?? null) : (parent.getEmojiURL?.(emoji) ?? null),
    }),
    [parent],
  );
};

interface EmojiPickerStoryProps {
  set: SetOption;
  skinTone: string;
  customEmoji: boolean;
  intention: number;
}

const controls: Controls = {
  set: { type: 'select', label: 'Emoji set', defaultValue: 'twemoji', options: SET_OPTIONS },
  skinTone: { type: 'select', label: 'Skin tone', defaultValue: '', options: SKIN_TONE_OPTIONS },
  customEmoji: {
    type: 'boolean',
    label: 'Custom emoji',
    hint: 'Server sections and frequently used emoji',
    defaultValue: true,
  },
  intention: {
    type: 'select',
    label: 'Opened for',
    defaultValue: EmojiIntention.CHAT,
    options: [
      { label: 'Chat', value: EmojiIntention.CHAT },
      { label: 'Reaction', value: EmojiIntention.REACTION },
    ],
  },
};

const EmojiPickerStory = ({ set, skinTone, customEmoji, intention }: EmojiPickerStoryProps) => {
  const resolvers = useCustomEmojiResolvers();
  const [selected, setSelected] = useState<EmojiPickerSelection | null>(null);
  const [tone, setTone] = useState(skinTone);
  const [lastSkinTone, setLastSkinTone] = useState(skinTone);
  if (skinTone !== lastSkinTone) {
    setLastSkinTone(skinTone);
    setTone(skinTone);
  }
  return (
    <WithEmojiSet set={set}>
      <MessageResolversContext.Provider value={resolvers}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'flex-start' }}>
          <EmojiPicker
            key={`${set}-${customEmoji}`}
            pickerIntention={intention as EmojiIntention}
            guildId={customEmoji ? GUILDS[0].id : null}
            guilds={customEmoji ? GUILDS : undefined}
            frequentlyUsedEmojis={customEmoji ? FREQUENTLY_USED : undefined}
            diversitySurrogate={tone}
            onDiversitySurrogateChange={setTone}
            onSelectEmoji={setSelected}
          />
          <Text variant="body-sm/normal" color="text-muted">
            {selected == null
              ? 'Pick an emoji (hold Shift to keep picking).'
              : `Picked ${selected.emoji.id != null ? `:${selected.emoji.name}:` : selected.emoji.name}${selected.willClose ? '' : ' (Shift)'}`}
          </Text>
        </div>
      </MessageResolversContext.Provider>
    </WithEmojiSet>
  );
};

EmojiPickerStory.displayName = 'EmojiPickerStory';

const SAMPLE_MESSAGE: APIMessage = {
  ...BASE_MESSAGE,
  content: 'Good morning! 👋 Coffee is ready ☕ and the build passed 🎉🚀\nWho is up for 🍕 later? 😄👍🏽❤️',
};

const SAMPLE_REACTIONS: APIReaction[] = [
  { emoji: { id: null, name: '👍' }, count: 4, me: true, count_details: { burst: 0, normal: 4 } },
  { emoji: { id: null, name: '😂' }, count: 2, me: false, count_details: { burst: 0, normal: 2 } },
  { emoji: { id: null, name: '🔥' }, count: 1, me: false, count_details: { burst: 0, normal: 1 } },
  { emoji: { id: null, name: '🇯🇵' }, count: 1, me: false, count_details: { burst: 0, normal: 1 } },
];

/** A message with emoji in its text and reactions, and a picker that adds reactions to it. */
const ReactionPickerStory = ({ set }: { set: SetOption }) => {
  const resolvers = useCustomEmojiResolvers();
  const [reactions, setReactions] = useState(SAMPLE_REACTIONS);
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLDivElement>(null);
  const message = useMemo(() => ({ ...SAMPLE_MESSAGE, reactions }), [reactions]);
  const addReaction = ({ emoji }: EmojiPickerSelection) =>
    setReactions((current) => {
      const key = emoji.id ?? emoji.name;
      const existing = current.find((reaction) => (reaction.emoji.id ?? reaction.emoji.name) === key);
      if (existing != null)
        return current.map((reaction) =>
          reaction === existing ? { ...reaction, me: true, count: reaction.count + (reaction.me ? 0 : 1) } : reaction,
        );
      return [
        ...current,
        {
          emoji: { id: emoji.id, name: emoji.name, animated: emoji.animated },
          count: 1,
          me: true,
          count_details: { burst: 0, normal: 1 },
        },
      ];
    });
  return (
    <WithEmojiSet set={set}>
      <MessageResolversContext.Provider value={resolvers}>
        <div style={{ width: '100%', maxWidth: 640 }}>
          <ChatList>
            <MessageListItem message={message}>
              <Message message={message} renderMarkdown={renderMessageMarkdown} />
            </MessageListItem>
          </ChatList>
          <div style={{ padding: '8px 16px 0 72px' }}>
            <Popout
              shouldShow={open}
              position="right"
              align="top"
              onRequestClose={() => setOpen(false)}
              targetElementRef={buttonRef}
              renderPopout={({ closePopout }) => (
                <EmojiPicker
                  pickerIntention={EmojiIntention.REACTION}
                  guildId={GUILDS[0].id}
                  guilds={GUILDS}
                  frequentlyUsedEmojis={FREQUENTLY_USED}
                  onSelectEmoji={addReaction}
                  closePopout={closePopout}
                />
              )}
            >
              {(props) => (
                <div ref={buttonRef} style={{ display: 'inline-block' }}>
                  <Button {...props} variant="secondary" size="sm" text="Add Reaction" onClick={() => setOpen(!open)} />
                </div>
              )}
            </Popout>
          </div>
        </div>
      </MessageResolversContext.Provider>
    </WithEmojiSet>
  );
};

ReactionPickerStory.displayName = 'ReactionPickerStory';

/** The same message and reactions drawn with each set. */
const EmojiSetsStory = () => {
  const message = useMemo(() => ({ ...SAMPLE_MESSAGE, reactions: SAMPLE_REACTIONS }), []);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, width: '100%', maxWidth: 640 }}>
      {SET_OPTIONS.map(({ label, value }) => (
        <section key={value}>
          <Text variant="heading-sm/semibold" style={{ padding: '0 16px 8px' }}>
            {label}
          </Text>
          <WithEmojiSet set={value as SetOption}>
            <ChatList>
              <MessageListItem message={message}>
                <Message message={message} renderMarkdown={renderMessageMarkdown} />
              </MessageListItem>
            </ChatList>
          </WithEmojiSet>
        </section>
      ))}
    </div>
  );
};

EmojiSetsStory.displayName = 'EmojiSetsStory';

interface PickerFixture {
  data: {
    picker_intention?: keyof typeof EmojiIntention;
    guild_id?: string;
    guilds?: EmojiPickerGuild[];
    frequently_used?: EmojiPickerEmojiReference[];
    diversity_surrogate?: string;
    emoji_urls?: Record<string, string>;
  };
  sample?: boolean;
}

const fixtureFiles = import.meta.glob<PickerFixture & PickerFixture['data']>(
  '../../../../../scripts/fixtures/emoji-picker/*.json',
  { eager: true, import: 'default' },
);
const fileName = (file: string) =>
  file
    .split('/')
    .pop()!
    .replace(/\.json$/, '');
const withAssets = <T,>(value: T): T => JSON.parse(JSON.stringify(value).replaceAll('{{assets}}', ASSETS));
const sampleData = Object.entries(fixtureFiles).find(([file]) => fileName(file) === '_sample')?.[1] as
  PickerFixture['data'] | undefined;
const pickerFixtures = Object.fromEntries(
  Object.entries(fixtureFiles)
    .filter(([file]) => !fileName(file).startsWith('_'))
    .map(([file, fixture]) => [
      `emoji-picker/${fileName(file)}`,
      withAssets({ ...(fixture.sample ? sampleData : null), ...fixture.data }),
    ]),
);

/** The fixtures scripts/compare-emoji-picker.mjs renders next to Discord's picker. */
const EmojiPickerFixtureStory = ({ fixture }: { fixture: string }) => {
  const data = pickerFixtures[fixture];
  const parent = useMessageResolvers();
  const resolvers = useMemo<MessageResolvers>(
    () => ({
      ...parent,
      getEmojiURL: ({ id, name }) => {
        const key = id ?? name;
        return key != null ? (data?.emoji_urls?.[key] ?? null) : null;
      },
    }),
    [parent, data],
  );
  if (data == null) return null;
  return (
    <MessageResolversContext.Provider value={resolvers}>
      <div style={{ width: 'fit-content' }}>
        <EmojiPicker
          key={fixture}
          pickerIntention={EmojiIntention[data.picker_intention ?? 'CHAT']}
          guildId={data.guild_id ?? null}
          guilds={data.guilds}
          frequentlyUsedEmojis={data.frequently_used}
          defaultDiversitySurrogate={data.diversity_surrogate ?? ''}
          showAddEmojiButton={false}
          onSelectEmoji={({ emoji, willClose }) => {
            window.__selectedEmoji = { id: emoji.id, name: emoji.name, willClose };
          }}
        />
      </div>
    </MessageResolversContext.Provider>
  );
};

EmojiPickerFixtureStory.displayName = 'EmojiPickerFixtureStory';

declare global {
  interface Window {
    __selectedEmoji?: { id: string | null; name: string; willClose: boolean };
  }
}

const group: StoryGroup = {
  title: 'Emoji',
  stories: [
    {
      name: 'Emoji Picker',
      id: 'emoji-picker',
      component: EmojiPickerStory,
      controls,
      docs: 'Search, hover an emoji for its names, pick a skin tone, or jump to a category from the rail.',
    },
    {
      name: 'Reaction Picker',
      id: 'reaction-picker',
      component: ReactionPickerStory,
      controls: { set: controls.set },
      docs: 'The picker in a popout, adding reactions to the message.',
    },
    {
      name: 'Emoji Sets',
      id: 'emoji-sets',
      component: EmojiSetsStory,
      docs: 'Twemoji, Noto and Fluent artwork from @discord-mana/emoji, and the system font without it.',
    },
    {
      name: 'Emoji Picker Fixtures',
      id: 'emoji-picker-fixtures',
      component: EmojiPickerFixtureStory,
      controls: {
        fixture: {
          type: 'select',
          label: 'Fixture',
          defaultValue: Object.keys(pickerFixtures)[0],
          options: Object.keys(pickerFixtures).map((name) => ({ label: name, value: name })),
        },
      },
      docs: "The fixtures scripts/compare-emoji-picker.mjs renders next to Discord's emoji picker.",
    },
  ],
};

export default group;
