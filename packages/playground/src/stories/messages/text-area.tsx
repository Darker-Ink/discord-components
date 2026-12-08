import { useMemo, useRef, useState } from 'react';
import { Text } from '@discord-mana/components';
import {
  ChannelTextArea,
  ChannelTextAreaButtons,
  ChatInputTypes,
  type ChannelTextAreaHandle,
  type ChatInputTypeName,
  type SubmitCommand,
} from '@discord-mana/slate';
import type { Controls, StoryGroup } from '../../types';
import {
  SAMPLE_COMMAND_DATA,
  SAMPLE_EDITOR_DATA,
  createEditorResolvers,
  type EditorFixtureData,
} from './text-area-data';

// Fixtures shared with scripts/compare-slate.mjs: the same data renders Discord's chat input there.
interface SlateFixture {
  sample?: boolean;
  commands?: boolean;
  data: EditorFixtureData & {
    type?: ChatInputTypeName;
    value?: string;
    placeholder?: string;
    disabled?: boolean;
    maxCharacterCount?: number;
    /** Room above the input for the command picker. */
    offsetTop?: number;
  };
}

const fixtureFiles = import.meta.glob<SlateFixture>('../../../../../scripts/fixtures/slate/*.json', {
  eager: true,
  import: 'default',
});

const ASSETS = `${window.location.origin}/messages`;
const withAssets = <T,>(value: T): T => JSON.parse(JSON.stringify(value).replaceAll('{{assets}}', ASSETS));
const fileName = (file: string) =>
  file
    .split('/')
    .pop()!
    .replace(/\.json$/, '');
const sample = Object.entries(fixtureFiles).find(([file]) => fileName(file) === '_sample')?.[1] as unknown as
  EditorFixtureData | undefined;
const commandData = Object.entries(fixtureFiles).find(([file]) => fileName(file) === '_commands')?.[1] as unknown as
  EditorFixtureData | undefined;

const fixtures = Object.fromEntries(
  Object.entries(fixtureFiles)
    .filter(([file]) => !fileName(file).startsWith('_'))
    .map(
      ([file, fixture]) =>
        [
          `slate/${fileName(file)}`,
          withAssets({
            ...(fixture.sample ? sample : null),
            ...(fixture.commands ? commandData : null),
            ...fixture.data,
          }),
        ] as const,
    )
    .sort(([a], [b]) => a.localeCompare(b)),
) as Record<string, SlateFixture['data']>;

declare global {
  interface Window {
    __slateValue?: string;
  }
}

/**
 * The input's buttons for the stories: the playground has no upload, GIF, sticker, gift or app pickers, so only
 * the emoji button shows, and it adds an emoji where the picker would.
 */
export const useStoryInputButtons = (typeName: ChatInputTypeName, disabled = false) => {
  const ref = useRef<ChannelTextAreaHandle>(null);
  return {
    ref,
    renderAttachButton: () => null,
    renderButtons: () => (
      <ChannelTextAreaButtons
        type={ChatInputTypes[typeName]}
        disabled={disabled}
        showGiftButton={false}
        showAllButtons={false}
        showAppLauncher={false}
        onEmojiClick={() => {
          ref.current?.insertEmoji({ emoji: { name: 'fire', surrogates: '🔥' }, addSpace: true });
          ref.current?.focus();
        }}
      />
    ),
  };
};

const TextAreaFixture = ({ fixture }: { fixture: string }) => {
  const data = fixtures[fixture];
  const resolvers = useMemo(() => createEditorResolvers(data ?? {}), [data]);
  if (data == null) return null;
  window.__slateValue ??= data.value ?? '';
  return (
    <div style={{ width: '100%', maxWidth: 640, paddingTop: data.offsetTop }}>
      <ChannelTextArea
        key={fixture}
        type={data.type ?? 'NORMAL'}
        defaultValue={data.value ?? ''}
        onChange={(value) => {
          window.__slateValue = value;
        }}
        onSubmit={() => ({ shouldClear: true, shouldRefocus: true })}
        guildId={data.guild_id}
        channelId={data.channel_id}
        resolvers={resolvers}
        applicationCommands={data.application_commands ?? null}
        applications={data.applications ?? null}
        placeholder={data.placeholder ?? 'Message #general'}
        accessibilityLabel={data.placeholder ?? 'Message #general'}
        disabled={data.disabled ?? false}
        maxCharacterCount={data.maxCharacterCount}
      />
    </div>
  );
};

TextAreaFixture.displayName = 'TextAreaFixture';

// Where the client uses each input type, as the option's label.
const TYPE_LABELS: Record<ChatInputTypeName, string> = {
  NORMAL: 'Chat',
  OVERLAY: 'Game overlay',
  OVERLAY_INLINE_REPLY: 'Game overlay reply',
  SIDEBAR: 'Thread sidebar',
  EDIT: 'Edit message',
  FORM: 'Form',
  VOICE_CHANNEL_STATUS: 'Voice channel status',
  THREAD_CREATION: 'New thread',
  USER_PROFILE: 'Profile message box',
  USER_PROFILE_REPLY: 'Profile status reply',
  PROFILE_BIO_INPUT: 'Profile bio',
  GENERIC_RICH_TEXTAREA: 'Rich text area',
  CUSTOM_GIFT: 'Gift message',
  RULES_INPUT: 'Server rules',
  CREATE_FORUM_POST: 'New forum post',
  CREATE_GAME_INVITE_POST_DESCRIPTION: 'Game invite description',
  CREATE_ANNOUNCEMENT_POST: 'New announcement post',
  CREATE_POLL: 'Poll',
  FORUM_CHANNEL_GUIDELINES: 'Forum guidelines',
  CHANNEL_TOPIC: 'Channel topic',
  ATOMIC_REACTOR_REPLY_INPUT: 'Inline reply',
  FORWARD_MESSAGE_INPUT: 'Forward message',
  SHARE_CUSTOM_CLIENT_THEME_INPUT: 'Share a theme',
  GUILD_ROOM: 'Server room',
};

const TYPE_OPTIONS = (Object.keys(ChatInputTypes) as ChatInputTypeName[]).map((name) => ({
  label: TYPE_LABELS[name],
  value: name,
}));

const controls: Controls = {
  type: { type: 'select', label: 'Input type', defaultValue: 'NORMAL', options: TYPE_OPTIONS },
  placeholder: { type: 'text', label: 'Placeholder', defaultValue: 'Message #general' },
  value: { type: 'text', label: 'Initial value', defaultValue: '' },
  disabled: { type: 'boolean', label: 'Disabled', defaultValue: false },
  previewMarkdown: { type: 'boolean', label: 'Preview markdown while typing', defaultValue: true },
  maxCharacterCount: {
    type: 'number',
    label: 'Max length',
    hint: 'The count shows once you get close to it',
    defaultValue: 2000,
    minValue: 1,
  },
  highlighted: { type: 'boolean', label: 'Highlighted', defaultValue: false },
  commands: { type: 'boolean', label: 'Slash commands', defaultValue: true },
  commandsLoading: {
    type: 'boolean',
    label: 'Commands loading',
    hint: 'The command picker shows placeholder rows',
    defaultValue: false,
  },
};

interface ChatInputStoryProps {
  type: ChatInputTypeName;
  placeholder: string;
  value: string;
  disabled: boolean;
  previewMarkdown: boolean;
  maxCharacterCount: number;
  highlighted: boolean;
  commands: boolean;
  commandsLoading: boolean;
}

// What a sent command looks like: its name, the options' values as the API's interaction options and its files.
const describeCommand = ({ command, options, attachments }: SubmitCommand) =>
  `/${command.displayName} ${JSON.stringify(options)}${
    attachments.length > 0
      ? ` ${JSON.stringify(attachments.map(({ id, filename, file }) => ({ id, filename, size: file.size })))}`
      : ''
  }`;

const ChatInputStory = ({
  type,
  placeholder,
  value,
  disabled,
  previewMarkdown,
  maxCharacterCount,
  highlighted,
  commands,
  commandsLoading,
}: ChatInputStoryProps) => {
  const resolvers = useMemo(() => createEditorResolvers({ ...SAMPLE_EDITOR_DATA, ...SAMPLE_COMMAND_DATA }), []);
  const [text, setText] = useState(value);
  const [sent, setSent] = useState<string[]>([]);
  const buttons = useStoryInputButtons(type, disabled);
  return (
    <div style={{ width: '100%', maxWidth: 640, display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 500 }}>
      <ChannelTextArea
        {...buttons}
        key={value}
        type={type}
        defaultValue={value}
        onChange={setText}
        onSubmit={(message, command) =>
          setSent((previous) => [...previous, command != null ? describeCommand(command) : JSON.stringify(message)])
        }
        guildId={SAMPLE_EDITOR_DATA.guild_id}
        channelId={SAMPLE_EDITOR_DATA.channel_id}
        resolvers={resolvers}
        applicationCommands={commands ? SAMPLE_COMMAND_DATA.application_commands : null}
        applications={commands ? SAMPLE_COMMAND_DATA.applications : null}
        applicationCommandsLoading={commandsLoading}
        placeholder={placeholder}
        disabled={disabled}
        previewMarkdown={previewMarkdown}
        maxCharacterCount={maxCharacterCount}
        highlighted={highlighted}
      />
      <Text variant="mono-md/normal" color="text-muted">
        {JSON.stringify(text)}
      </Text>
      {sent.map((message, index) => (
        <Text key={index} variant="mono-md/normal">
          sent: {message}
        </Text>
      ))}
    </div>
  );
};

ChatInputStory.displayName = 'ChatInputStory';

const EditMessageStory = ({ value }: { value: string }) => {
  const resolvers = useMemo(() => createEditorResolvers(SAMPLE_EDITOR_DATA), []);
  const [status, setStatus] = useState<string | null>(null);
  // Escape cancels: the input starts over from the message.
  const [edits, setEdits] = useState(0);
  const buttons = useStoryInputButtons('EDIT');
  return (
    <div style={{ width: '100%', maxWidth: 640, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <ChannelTextArea
        {...buttons}
        key={`${value}:${edits}`}
        type="EDIT"
        defaultValue={value}
        onSubmit={(saved) => setStatus(`saved: ${JSON.stringify(saved)}`)}
        onKeyDown={(event) => {
          if (event.key !== 'Escape') return;
          setEdits((count) => count + 1);
          setStatus('canceled');
        }}
        guildId={SAMPLE_EDITOR_DATA.guild_id}
        channelId={SAMPLE_EDITOR_DATA.channel_id}
        resolvers={resolvers}
        placeholder="Edit message"
      />
      <Text variant="body-xs/normal" color="text-muted">
        escape to cancel • enter to save
      </Text>
      {status != null ? (
        <Text variant="mono-md/normal" color="text-muted">
          {status}
        </Text>
      ) : null}
    </div>
  );
};

EditMessageStory.displayName = 'EditMessageStory';

const group: StoryGroup = {
  title: 'Text Area',
  stories: [
    {
      name: 'Chat Input',
      id: 'chat-input',
      component: ChatInputStory,
      controls,
      docs: 'The chat bar: type markdown, @mentions, #channels, :emoji: and /commands. The value is message text (`<@id>`, `<:name:id>`); a sent command also comes with its options.',
    },
    {
      name: 'Edit Message',
      id: 'edit-message-input',
      component: EditMessageStory,
      controls: {
        value: {
          type: 'text',
          label: 'Message',
          defaultValue: 'Hey <@1000000000000000001>, **check** <#1200000000000000001> :fire:',
        },
      },
      docs: 'The edit-message input (type EDIT): no attach button, emoji button only; its mentions turn into pills when it opens.',
    },
    {
      name: 'Chat Input Fixtures',
      id: 'text-area-fixtures',
      component: TextAreaFixture,
      controls: {
        fixture: {
          type: 'select',
          label: 'Fixture',
          defaultValue: Object.keys(fixtures)[0],
          options: Object.keys(fixtures).map((name) => ({ label: name, value: name })),
        },
      },
      docs: "The fixtures scripts/compare-slate.mjs types into, next to Discord's chat input.",
    },
  ],
};

export default group;
