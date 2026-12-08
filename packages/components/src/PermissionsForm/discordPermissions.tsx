import type { ReactNode } from 'react';
import { Anchor } from '../Anchor';
import { PermissionWarning } from './PermissionWarning';
import type { Permission, PermissionSection } from './types';

const bit = (n: number) => 1n << BigInt(n);

/** Discord's permission flags, as the client defines them. */
export const DiscordPermissionFlags = {
  CREATE_INSTANT_INVITE: bit(0),
  KICK_MEMBERS: bit(1),
  BAN_MEMBERS: bit(2),
  ADMINISTRATOR: bit(3),
  MANAGE_CHANNELS: bit(4),
  MANAGE_GUILD: bit(5),
  CHANGE_NICKNAME: bit(26),
  MANAGE_NICKNAMES: bit(27),
  MANAGE_ROLES: bit(28),
  MANAGE_WEBHOOKS: bit(29),
  MANAGE_GUILD_EXPRESSIONS: bit(30),
  CREATE_GUILD_EXPRESSIONS: bit(43),
  VIEW_AUDIT_LOG: bit(7),
  VIEW_CHANNEL: bit(10),
  VIEW_GUILD_ANALYTICS: bit(19),
  VIEW_CREATOR_MONETIZATION_ANALYTICS: bit(41),
  MODERATE_MEMBERS: bit(40),
  USE_EMBEDDED_ACTIVITIES: bit(39),
  USE_EXTERNAL_APPS: bit(50),
  SEND_MESSAGES: bit(11),
  SEND_TTS_MESSAGES: bit(12),
  MANAGE_MESSAGES: bit(13),
  EMBED_LINKS: bit(14),
  ATTACH_FILES: bit(15),
  READ_MESSAGE_HISTORY: bit(16),
  MENTION_EVERYONE: bit(17),
  USE_EXTERNAL_EMOJIS: bit(18),
  ADD_REACTIONS: bit(6),
  USE_APPLICATION_COMMANDS: bit(31),
  MANAGE_THREADS: bit(34),
  CREATE_PUBLIC_THREADS: bit(35),
  CREATE_PRIVATE_THREADS: bit(36),
  USE_EXTERNAL_STICKERS: bit(37),
  SEND_MESSAGES_IN_THREADS: bit(38),
  SEND_VOICE_MESSAGES: bit(46),
  SEND_POLLS: bit(49),
  PIN_MESSAGES: bit(51),
  BYPASS_SLOWMODE: bit(52),
  MANAGE_OFFICIAL_MESSAGES: bit(53),
  CONNECT: bit(20),
  SPEAK: bit(21),
  MUTE_MEMBERS: bit(22),
  DEAFEN_MEMBERS: bit(23),
  MOVE_MEMBERS: bit(24),
  USE_VAD: bit(25),
  PRIORITY_SPEAKER: bit(8),
  STREAM: bit(9),
  USE_SOUNDBOARD: bit(42),
  USE_EXTERNAL_SOUNDS: bit(45),
  SET_VOICE_CHANNEL_STATUS: bit(48),
  REQUEST_TO_SPEAK: bit(32),
  MANAGE_EVENTS: bit(33),
  CREATE_EVENTS: bit(44),
} as const;

export type DiscordPermissionName = keyof typeof DiscordPermissionFlags;

/**
 * The permissions the client labels "Elevated": they need two-factor authentication when the server requires
 * it for moderation.
 */
export const DISCORD_ELEVATED_PERMISSIONS: readonly DiscordPermissionName[] = [
  'KICK_MEMBERS',
  'BAN_MEMBERS',
  'ADMINISTRATOR',
  'MANAGE_CHANNELS',
  'MANAGE_GUILD',
  'MANAGE_ROLES',
  'MANAGE_MESSAGES',
  'MANAGE_THREADS',
  'MODERATE_MEMBERS',
];

export type DiscordChannelType =
  | 'GUILD_TEXT'
  | 'GUILD_VOICE'
  | 'GUILD_CATEGORY'
  | 'GUILD_ANNOUNCEMENT'
  | 'GUILD_STAGE_VOICE'
  | 'GUILD_FORUM'
  | 'GUILD_MEDIA';

export interface DiscordPermission extends Permission {
  id: DiscordPermissionName;
  flag: bigint;
  elevated: boolean;
}

export interface DiscordPermissionSectionsOptions {
  /** A channel's overwrites instead of a role's server permissions. */
  channelType?: DiscordChannelType;
  /** Overwrites for @everyone, whose View Channel and Connect descriptions explain how to make a channel private. */
  everyone?: boolean;
  /** Community servers also list Server Insights and the Stage channel permissions. */
  community?: boolean;
  /** Servers that can sell subscriptions also list Server Subscription Insights. */
  creatorMonetization?: boolean;
  /** Verified servers also list Manage Official Messages. */
  verified?: boolean;
  /** Stage channels with video list Video too. */
  stageVideo?: boolean;
  /** Warn in a forum's Create Posts description, as the client does while the overwrite denies it. */
  createPostsDisabled?: boolean;
  /** Warn in a voice channel's Send Messages description. */
  sendMessagesDisabled?: boolean;
  /** Warn in a voice channel's Read Message History description. */
  readMessageHistoryDisabled?: boolean;
  /** Makes the "Push to Talk (Priority)" keybind in Priority Speaker's description a link. */
  onPriorityKeybindClick?: () => void;
  /** Adds the client's "Enable AutoMod" link to the chat sections of voice, Stage, forum and media channels. */
  onSetUpAutomod?: () => void;
  /** The help center locale of the description links. */
  helpCenterLocale?: string;
}

interface PermissionText {
  title: string;
  description: ReactNode;
}

type PermissionTexts = Partial<Record<DiscordPermissionName, PermissionText>>;

const helpCenterArticle = (locale: string, id: string) => `https://support.discord.com/hc/${locale}/articles/${id}`;

const getServerPermissionTexts = ({
  helpCenterLocale = 'en-us',
  onPriorityKeybindClick,
}: DiscordPermissionSectionsOptions): PermissionTexts => {
  const SOUNDBOARD_ARTICLE_URL = helpCenterArticle(helpCenterLocale, '12612888127767');
  return {
    VIEW_CHANNEL: {
      title: 'View Channels',
      description: 'Allows members to view channels by default (excluding private channels).',
    },
    MANAGE_CHANNELS: { title: 'Manage Channels', description: 'Allows members to create, edit, or delete channels.' },
    MANAGE_ROLES: {
      title: 'Manage Roles',
      description:
        'Allows members to create new roles and edit or delete roles lower than their highest role. Also allows members to change permissions of individual channels that they have access to.',
    },
    MANAGE_GUILD_EXPRESSIONS: {
      title: 'Manage Expressions',
      description: 'Allows members to edit or remove custom emoji, stickers, and sounds in this server.',
    },
    CREATE_GUILD_EXPRESSIONS: {
      title: 'Create Expressions',
      description: 'Allows members to add custom emoji, stickers, and sounds in this server.',
    },
    VIEW_AUDIT_LOG: {
      title: 'View Audit Log',
      description: 'Allows members to view a record of who made which changes in this server.',
    },
    VIEW_GUILD_ANALYTICS: {
      title: 'View Server Insights',
      description:
        'Allows members to view Server Insights, which shows data on community growth, engagement, and more. This will allow them to see certain data about channel activity, even for channels they cannot access.',
    },
    VIEW_CREATOR_MONETIZATION_ANALYTICS: {
      title: 'View Server Subscription Insights',
      description:
        'Allows members to view Server Subscription Insights, which shows data on revenue, subscribers, and free trials.',
    },
    MANAGE_WEBHOOKS: {
      title: 'Manage Webhooks',
      description:
        'Allows members to create, edit, or delete webhooks, which can post messages from other apps or sites into this server.',
    },
    MANAGE_GUILD: {
      title: 'Manage Server',
      description:
        "Allow members to change this server's name, switch regions, view all invites, add apps to this server and create and update AutoMod rules.",
    },
    CREATE_INSTANT_INVITE: {
      title: 'Create Invite',
      description: 'Allows members to invite new people to this server.',
    },
    CHANGE_NICKNAME: {
      title: 'Change Nickname',
      description: 'Allows members to change their own nickname, a custom name for just this server.',
    },
    MANAGE_NICKNAMES: {
      title: 'Manage Nicknames',
      description: 'Allows members to change the nicknames of other members.',
    },
    KICK_MEMBERS: {
      title: 'Kick, Approve, and Reject Members',
      description:
        'Kick will remove other members from this server. Kicked members will be able to rejoin if they have another invite. If the server enables Member Requirements, this permission enables the ability to approve or reject members who request to join.',
    },
    BAN_MEMBERS: {
      title: 'Ban Members',
      description:
        'Allows members to permanently ban and delete the message history of other members from this server.',
    },
    MODERATE_MEMBERS: {
      title: 'Timeout Members',
      description:
        'When you put a user in timeout they will not be able to send messages in chat, reply within threads, react to messages, or speak in voice or Stage channels.',
    },
    SEND_MESSAGES: {
      title: 'Send Messages and Create Posts',
      description: 'Allow members to send messages in text channels and create posts in forum channels.',
    },
    EMBED_LINKS: {
      title: 'Embed Links',
      description: 'Allows links that members share to show embedded content in text channels.',
    },
    ATTACH_FILES: { title: 'Attach Files', description: 'Allows members to upload files or media in text channels.' },
    ADD_REACTIONS: {
      title: 'Add Reactions',
      description:
        'Allows members to add new emoji reactions to a message. If this permission is disabled, members can still react using any existing reactions on a message.',
    },
    USE_EXTERNAL_EMOJIS: {
      title: 'Use External Emoji',
      description: 'Allows members to use emoji from other servers, if they’re a Discord Nitro member.',
    },
    USE_EXTERNAL_STICKERS: {
      title: 'Use External Stickers',
      description: 'Allows members to use stickers from other servers, if they’re a Discord Nitro member.',
    },
    MENTION_EVERYONE: {
      title: 'Mention @everyone, @here, and All Roles',
      description:
        'Allows members to use @everyone (everyone in the server) or @here (only online members in that channel). They can also @mention all roles, even if the role’s “Allow anyone to mention this role” permission is disabled.',
    },
    MANAGE_MESSAGES: {
      title: 'Manage Messages',
      description: 'Allows members to delete or remove embeds from messages by other members.',
    },
    PIN_MESSAGES: { title: 'Pin Messages', description: 'Allows members to pin or unpin any message.' },
    BYPASS_SLOWMODE: {
      title: 'Bypass Slowmode',
      description: 'Allows members to send messages without being affected by slowmode.',
    },
    MANAGE_OFFICIAL_MESSAGES: {
      title: 'Manage Official Messages',
      description: 'Allows members to mark or unmark messages as official.',
    },
    READ_MESSAGE_HISTORY: {
      title: 'Read Message History',
      description:
        'Allows members to read previous messages sent in channels. If this permission is disabled, members only see messages sent when they are online. This does not fully apply to threads and forum posts.',
    },
    SEND_TTS_MESSAGES: {
      title: 'Send Text-to-Speech Messages',
      description:
        'Allows members to send text-to-speech messages by starting a message with /tts. These messages can be heard by anyone focused on the channel.',
    },
    USE_APPLICATION_COMMANDS: {
      title: 'Use Application Commands',
      description:
        'Allows members to use commands from applications, including slash commands and context menu commands.',
    },
    USE_EXTERNAL_APPS: {
      title: 'Use External Apps',
      description:
        'Allows apps that members have added to their account to post messages. When disabled, the messages will be private.',
    },
    SEND_VOICE_MESSAGES: { title: 'Send Voice Messages', description: 'Allows members to send voice messages.' },
    SEND_POLLS: { title: 'Create Polls', description: 'Allows members to create polls.' },
    CONNECT: { title: 'Connect', description: 'Allows members to join voice channels and hear others.' },
    SPEAK: {
      title: 'Speak',
      description:
        'Allows members to talk in voice channels. If this permission is disabled, members are default muted until somebody with the “Mute Members” permission un-mutes them.',
    },
    STREAM: {
      title: 'Video',
      description: 'Allows members to share their video, screen share, or stream a game in this server.',
    },
    USE_EMBEDDED_ACTIVITIES: { title: 'Use Activities', description: 'Allows members to use Activities.' },
    USE_SOUNDBOARD: {
      title: 'Use Soundboard',
      description: (
        <>
          {'Allows members to send sounds from server soundboard. '}
          <Anchor href={SOUNDBOARD_ARTICLE_URL}>{'Learn more.'}</Anchor>
        </>
      ),
    },
    USE_EXTERNAL_SOUNDS: {
      title: 'Use External Sounds',
      description: "Allows members to use sounds from other servers, if they're a Discord Nitro member.",
    },
    USE_VAD: {
      title: 'Use Voice Activity',
      description:
        'Allows members to speak in voice channels by simply talking. If this permission is disabled, members are required to use Push-to-talk. Good for controlling background noise or noisy members.',
    },
    PRIORITY_SPEAKER: {
      title: 'Priority Speaker',
      description: (
        <>
          {
            'Allows members to be more easily heard in voice channels. When activated, the volume of others without this permission will be automatically lowered. Priority Speaker is activated by using the '
          }
          <strong>
            <Anchor onClick={onPriorityKeybindClick}>{'Push to Talk (Priority)'}</Anchor>
          </strong>
          {' keybind.'}
        </>
      ),
    },
    MUTE_MEMBERS: {
      title: 'Mute Members',
      description: 'Allows members to mute other members in voice channels for everyone.',
    },
    DEAFEN_MEMBERS: {
      title: 'Deafen Members',
      description:
        'Allows members to deafen other members in voice channels, which means they won’t be able to speak or hear others.',
    },
    MOVE_MEMBERS: {
      title: 'Move Members',
      description:
        'Allows members to disconnect or move other members between voice channels that the member with this permission has access to.',
    },
    REQUEST_TO_SPEAK: {
      title: 'Request to Speak',
      description: 'Allow requests to speak in Stage channels. Stage moderators manually approve or deny each request.',
    },
    ADMINISTRATOR: {
      title: 'Administrator',
      description: (
        <>
          {
            'Members with this permission will have every permission and will also bypass all channel specific permissions or restrictions (for example, these members would get access to all private channels). '
          }
          <strong>{'This is a dangerous permission to grant'}</strong>
          {'.'}
        </>
      ),
    },
    MANAGE_EVENTS: { title: 'Manage Events', description: 'Allows members to edit and cancel events.' },
    CREATE_EVENTS: { title: 'Create Events', description: 'Allows members to create events.' },
    MANAGE_THREADS: {
      title: 'Manage Threads and Posts',
      description:
        'Allows members to rename, delete, close, and turn on slow mode for threads and posts. They can also view private threads.',
    },
    CREATE_PUBLIC_THREADS: {
      title: 'Create Public Threads',
      description: 'Allow members to create threads that everyone in a channel can view.',
    },
    CREATE_PRIVATE_THREADS: {
      title: 'Create Private Threads',
      description: 'Allow members to create invite-only threads.',
    },
    SEND_MESSAGES_IN_THREADS: {
      title: 'Send Messages in Threads and Posts',
      description: 'Allow members to send messages in threads and in posts on forum channels.',
    },
    SET_VOICE_CHANNEL_STATUS: {
      title: 'Set Voice Channel Status',
      description: 'Allows members to create and edit voice channel status.',
    },
  };
};

const getChannelPermissionTexts = (
  type: DiscordChannelType,
  everyone: boolean,
  options: DiscordPermissionSectionsOptions,
): PermissionTexts => {
  const { helpCenterLocale = 'en-us', onPriorityKeybindClick } = options;
  const SOUNDBOARD_ARTICLE_URL = helpCenterArticle(helpCenterLocale, '12612888127767');
  const ANNOUNCEMENT_CHANNELS_ARTICLE_URL = helpCenterArticle(helpCenterLocale, '360032008192');
  const threadsOnly = type === 'GUILD_FORUM' || type === 'GUILD_MEDIA';
  return {
    VIEW_CHANNEL: {
      title: type === 'GUILD_CATEGORY' ? 'View Channels' : 'View Channel',
      description: (() => {
        if (everyone)
          switch (type) {
            case 'GUILD_CATEGORY':
              return 'Allows members to view these channels by default. Disabling this for @everyone will make text channels private. Disabling this and the Connect permission for @everyone will make voice channels private.';
            case 'GUILD_VOICE':
            case 'GUILD_STAGE_VOICE':
              return 'Allows members to view this channel by default. Disabling this and the Connect permission for @everyone will make this channel private.';
            default:
              return 'Allows members to view this channel by default. Disabling this for @everyone will make this channel private.';
          }
        return type === 'GUILD_CATEGORY'
          ? 'Allows members to view these channels by default.'
          : 'Allows members to view this channel by default.';
      })(),
    },
    MANAGE_CHANNELS: {
      title: type === 'GUILD_CATEGORY' ? 'Manage Channels' : 'Manage Channel',
      description: (() => {
        switch (type) {
          case 'GUILD_CATEGORY':
            return 'Allows members to change these channels’ name, description, and text / voice settings. They can also delete these channels.';
          case 'GUILD_VOICE':
            return 'Allows members to change this channel’s name, description, and voice settings. They can also delete the channel.';
          case 'GUILD_STAGE_VOICE':
            return '(Required for Stage moderator) Allow members to set a topic to start the Stage and enable or disable requests to speak. They can also delete the Stage channel.';
          default:
            return 'Allows members to change this channel’s name, description, and text settings. They can also delete the channel.';
        }
      })(),
    },
    MANAGE_ROLES: {
      title: 'Manage Permissions',
      description: (() => {
        switch (type) {
          case 'GUILD_CATEGORY':
            return 'Allows members to change these channels’ permissions.';
          case 'GUILD_STAGE_VOICE':
            return "Allow members to change this channel's permissions.";
          default:
            return 'Allows members to change this channel’s permissions.';
        }
      })(),
    },
    MANAGE_WEBHOOKS: {
      title: 'Manage Webhooks',
      description:
        type === 'GUILD_CATEGORY'
          ? 'Allows members to create, edit, or delete webhooks in these channels, which can post messages from other apps or sites.'
          : 'Allows members to create, edit, or delete webhooks in this channel, which can post messages from other apps or sites.',
    },
    CREATE_INSTANT_INVITE: {
      title: 'Create Invite',
      description: (() => {
        switch (type) {
          case 'GUILD_CATEGORY':
            return 'Allows members to invite new people to this server via a direct invite link to these channels.';
          case 'GUILD_VOICE':
          case 'GUILD_STAGE_VOICE':
            return 'Allows members to invite new people to this server via a direct invite link to this channel. The recipient will automatically join the voice channel if they have permission to connect.';
          default:
            return 'Allows members to invite new people to this server via a direct invite link to this channel.';
        }
      })(),
    },
    SEND_MESSAGES: {
      title: threadsOnly
        ? 'Create Posts'
        : type === 'GUILD_CATEGORY'
          ? 'Send Messages and Create Posts'
          : 'Send Messages',
      description: (() => {
        switch (type) {
          case 'GUILD_CATEGORY':
            return 'Allow members to send messages and create posts in these channels.';
          case 'GUILD_FORUM':
            return options.createPostsDisabled ? (
              <>
                {'Allow members to create posts in this channel.\n'}
                <PermissionWarning>{'We recommend you keep this permission enabled.'}</PermissionWarning>
                {
                  '\nCommunities that let all members post have more success keeping their servers active and engaging members.'
                }
              </>
            ) : (
              'Allow members to create posts in this channel.'
            );
          case 'GUILD_MEDIA':
            return 'Allow members to create posts in this channel.';
          case 'GUILD_ANNOUNCEMENT':
            return (
              <>
                {'Allows members to publish their own messages to all servers following this '}
                <Anchor href={ANNOUNCEMENT_CHANNELS_ARTICLE_URL}>{'Announcement Channel'}</Anchor>
                {'.'}
              </>
            );
          case 'GUILD_VOICE':
            return options.sendMessagesDisabled ? (
              <>
                {'Allows members to send messages in this channel.\n'}
                <PermissionWarning>{'We recommend you keep this permission enabled.'}</PermissionWarning>
                {
                  "\nKeeping Send Messages enabled allows your members to participate in conversations when they're unable to speak, either because of their environment or comfort level."
                }
              </>
            ) : (
              'Allows members to send messages in this channel.'
            );
          default:
            return 'Allows members to send messages in this channel.';
        }
      })(),
    },
    EMBED_LINKS: {
      title: 'Embed Links',
      description:
        type === 'GUILD_CATEGORY'
          ? 'Allows links that members share to show embedded content in these channels.'
          : 'Allows links that members share to show embedded content in this channel.',
    },
    ATTACH_FILES: {
      title: 'Attach Files',
      description:
        type === 'GUILD_CATEGORY'
          ? 'Allows members to upload files or media in these channels.'
          : 'Allows members to upload files or media in this channel.',
    },
    ADD_REACTIONS: {
      title: 'Add Reactions',
      description: (() => {
        switch (type) {
          case 'GUILD_CATEGORY':
            return 'Allows members to add new emoji reactions to a message in these channels. If this permission is disabled, members can still react using any existing reactions on a message.';
          case 'GUILD_VOICE':
            return 'Allows members to add new emoji reactions to a message in this channel and send reactions in voice channels. If this permission is disabled, members can still react using any existing reactions on a message.';
          default:
            return 'Allows members to add new emoji reactions to a message in this channel. If this permission is disabled, members can still react using any existing reactions on a message.';
        }
      })(),
    },
    USE_EXTERNAL_EMOJIS: {
      title: 'Use External Emoji',
      description:
        type === 'GUILD_CATEGORY'
          ? 'Allows members to use emoji from other servers in these channels, if they’re a Discord Nitro member.'
          : 'Allows members to use emoji from other servers in this channel, if they’re a Discord Nitro member.',
    },
    USE_EXTERNAL_STICKERS: {
      title: 'Use External Stickers',
      description:
        type === 'GUILD_CATEGORY'
          ? 'Allows members to use stickers from other servers in these channels, if they’re a Discord Nitro member.'
          : 'Allows members to use stickers from other servers in this channel, if they’re a Discord Nitro member.',
    },
    MENTION_EVERYONE: {
      title:
        type === 'GUILD_STAGE_VOICE'
          ? 'Mention @everyone when a Stage starts'
          : 'Mention @everyone, @here, and All Roles',
      description:
        type === 'GUILD_CATEGORY'
          ? 'Allows members to use @everyone or @here (only online members) in these channels. They can also @mention all roles in these channels, even if the role’s “Allow anyone to mention this role” permission is disabled.'
          : type === 'GUILD_STAGE_VOICE'
            ? 'Allow Stage Moderators with this role to notify @everyone when a Stage starts. This is the same permission as Mention @everyone, @here, and All Roles.'
            : 'Allows members to use @everyone or @here (only online members) in this channel. They can also @mention all roles in this channel, even if the role’s “Allow anyone to mention this role” permission is disabled.',
    },
    MANAGE_MESSAGES: {
      title: 'Manage Messages',
      description: (() => {
        switch (type) {
          case 'GUILD_CATEGORY':
            return 'Allows members to delete or remove embeds from messages by other members in these channels.';
          case 'GUILD_ANNOUNCEMENT':
            return (
              <>
                {
                  'Allows members to delete or remove embeds from messages by other members in this channel. They can also publish messages by other members to all servers that follow this '
                }
                <Anchor href={ANNOUNCEMENT_CHANNELS_ARTICLE_URL}>{'Announcement Channel'}</Anchor>
                {'.'}
              </>
            );
          default:
            return 'Allows members to delete or remove embeds from messages by other members in this channel.';
        }
      })(),
    },
    PIN_MESSAGES: {
      title: 'Pin Messages',
      description:
        type === 'GUILD_CATEGORY'
          ? 'Allows members to pin or unpin any message in these channels.'
          : 'Allows members to pin or unpin any message in this channel.',
    },
    BYPASS_SLOWMODE: {
      title: 'Bypass Slowmode',
      description:
        type === 'GUILD_CATEGORY'
          ? 'Allows members to send messages in these channels without being affected by slowmode.'
          : 'Allows members to send messages in this channel without being affected by slowmode.',
    },
    MANAGE_OFFICIAL_MESSAGES: {
      title: 'Manage Official Messages',
      description:
        type === 'GUILD_CATEGORY'
          ? 'Allows members to mark or unmark messages as official in these channels.'
          : 'Allows members to mark or unmark messages as official in this channel.',
    },
    READ_MESSAGE_HISTORY: {
      title: threadsOnly ? 'Read Post History' : 'Read Message History',
      description: (() => {
        switch (type) {
          case 'GUILD_CATEGORY':
            return 'Allows members to read previous messages sent in these channels. If this permission is disabled, members only see messages sent when they are online.';
          case 'GUILD_VOICE':
            return options.readMessageHistoryDisabled ? (
              <>
                {
                  'Allows members to read previous messages sent in this channel. If this permission is disabled, members only see messages sent when they are online.\n'
                }
                <PermissionWarning>{'We recommend you keep this permission enabled.'}</PermissionWarning>
                {
                  '\nKeeping Read Message History enabled gives your members context in ongoing conversations so that they can participate, leading to a more engaged community. Members can also refer back to previously shared links and memes.'
                }
              </>
            ) : (
              'Allows members to read previous messages sent in this channel. If this permission is disabled, members only see messages sent when they are online.'
            );
          case 'GUILD_FORUM':
          case 'GUILD_MEDIA':
            return 'Allows members to read previous messages and posts created in this channel. If this permission is disabled, members only see messages and posts created when they are online.';
          default:
            return 'Allows members to read previous messages sent in this channel. If this permission is disabled, members only see messages sent when they are online.';
        }
      })(),
    },
    SEND_TTS_MESSAGES: {
      title: 'Send Text-to-Speech Messages',
      description:
        type === 'GUILD_CATEGORY'
          ? 'Allows members to send text-to-speech messages in these channels by starting a message with /tts. These messages can be heard by anyone focused on that channel.'
          : 'Allows members to send text-to-speech messages in this channel by starting a message with /tts. These messages can be heard by anyone focused on this channel.',
    },
    USE_APPLICATION_COMMANDS: {
      title: 'Use Application Commands',
      description:
        type === 'GUILD_CATEGORY'
          ? 'Allows members to use commands from applications in these channels, including slash commands and context menu commands.'
          : 'Allows members to use commands from applications in this channel, including slash commands and context menu commands.',
    },
    SEND_VOICE_MESSAGES: {
      title: 'Send Voice Messages',
      description:
        type === 'GUILD_CATEGORY'
          ? 'Allows members to send voice messages in these channels. Requires the "Attach Files" permission as well.'
          : 'Allows members to send voice messages in this channel. Requires the "Attach Files" permission as well.',
    },
    SEND_POLLS: {
      title: 'Create Polls',
      description:
        type === 'GUILD_CATEGORY'
          ? 'Allows members to create polls in these channels.'
          : 'Allows members to create polls in this channel.',
    },
    CONNECT: {
      title: 'Connect',
      description: (() => {
        if (everyone)
          switch (type) {
            case 'GUILD_CATEGORY':
              return 'Allows members to join these voice channels and hear others. Disabling this and the View Channel permissions for @everyone will make these channels private.';
            case 'GUILD_STAGE_VOICE':
              return 'Allow members to join this Stage channel as the audience. Disabling this and the View Channel permissions for @everyone will make this channel private.';
            default:
              return 'Allows members to join this voice channel and hear others. Disabling this and the View Channel permissions for @everyone will make this channel private.';
          }
        switch (type) {
          case 'GUILD_CATEGORY':
            return 'Allows members to join these voice channels and hear others.';
          case 'GUILD_STAGE_VOICE':
            return 'Allow members to join this Stage channel as the audience.';
          default:
            return 'Allows members to join this voice channel and hear others.';
        }
      })(),
    },
    SPEAK: {
      title: 'Speak',
      description: (() => {
        switch (type) {
          case 'GUILD_CATEGORY':
            return 'Allows members to talk in these voice channels. If this permission is disabled, members are default muted until somebody with the “Mute Members” permission un-mutes them.';
          case 'GUILD_STAGE_VOICE':
            return 'Allow members to be Speakers in this channel.';
          default:
            return 'Allows members to talk in this voice channel. If this permission is disabled, members are default muted until somebody with the “Mute Members” permission un-mutes them.';
        }
      })(),
    },
    STREAM: {
      title: 'Video',
      description: (() => {
        switch (type) {
          case 'GUILD_CATEGORY':
            return 'Allows members to share their video, screen share, or stream a game in these voice channels.';
          case 'GUILD_STAGE_VOICE':
            return 'Allows speakers to share their video, screen share, or stream a game in this Stage channel.';
          default:
            return 'Allows members to share their video, screen share, or stream a game in this voice channel.';
        }
      })(),
    },
    USE_EMBEDDED_ACTIVITIES: {
      title: 'Use Activities',
      description: (() => {
        switch (type) {
          case 'GUILD_CATEGORY':
            return 'Allows members to use Activities in these channels.';
          case 'GUILD_FORUM':
          case 'GUILD_MEDIA':
            return "Allows members to use Activities in this channel's threads.";
          default:
            return 'Allows members to use Activities in this channel.';
        }
      })(),
    },
    USE_EXTERNAL_APPS: {
      title: 'Use External Apps',
      description: (() => {
        switch (type) {
          case 'GUILD_CATEGORY':
            return 'Allows apps that members have added to their account to post messages in these channels. When disabled, the messages will be private.';
          case 'GUILD_FORUM':
          case 'GUILD_MEDIA':
            return "Allows members to use External Apps in this channel's threads.";
          default:
            return 'Allows apps that members have added to their account to post messages in this channel. When disabled, the messages will be private.';
        }
      })(),
    },
    USE_SOUNDBOARD: {
      title: 'Use Soundboard',
      description: (() => {
        switch (type) {
          case 'GUILD_CATEGORY':
            return (
              <>
                {'Allows members to send sounds from server soundboard in these voice channels. '}
                <Anchor href={SOUNDBOARD_ARTICLE_URL}>{'Learn more.'}</Anchor>
              </>
            );
          default:
            return (
              <>
                {'Allows members to send sounds from server soundboard in this voice channel.  '}
                <Anchor href={SOUNDBOARD_ARTICLE_URL}>{'Learn more.'}</Anchor>
              </>
            );
        }
      })(),
    },
    USE_EXTERNAL_SOUNDS: {
      title: 'Use External Sounds',
      description: "Allows members to use sounds from other servers, if they're a Discord Nitro member.",
    },
    USE_VAD: {
      title: 'Use Voice Activity',
      description: (() => {
        switch (type) {
          case 'GUILD_CATEGORY':
            return 'Allows members to speak in these voice channels by simply talking. If this permission is disabled, members are required to use Push-to-talk. Good for controlling background noise or noisy members.';
          case 'GUILD_STAGE_VOICE':
            return 'Allow Speaker voices to be heard automatically when they start talking. If this permission is disabled, Speakers will be required to use Push to Talk.';
          default:
            return 'Allows members to speak in this voice channel by simply talking. If this permission is disabled, members are required to use Push-to-talk. Good for controlling background noise or noisy members.';
        }
      })(),
    },
    PRIORITY_SPEAKER: {
      title: 'Priority Speaker',
      description: (() => {
        switch (type) {
          case 'GUILD_CATEGORY':
            return (
              <>
                {
                  'Allows members to be more easily heard in these voice channels. When activated, the volume of others without this permission will be automatically lowered. Priority Speaker is activated by using the '
                }
                <strong>
                  <Anchor onClick={onPriorityKeybindClick}>{'Push to Talk (Priority)'}</Anchor>
                </strong>
                {' keybind.'}
              </>
            );
          default:
            return (
              <>
                {
                  'Allows members to be more easily heard in this voice channel. When activated, the volume of others without this permission will be automatically lowered. Priority Speaker is activated by using the '
                }
                <strong>
                  <Anchor onClick={onPriorityKeybindClick}>{'Push to Talk (Priority)'}</Anchor>
                </strong>
                {' keybind.'}
              </>
            );
        }
      })(),
    },
    MUTE_MEMBERS: {
      title: 'Mute Members',
      description: (() => {
        switch (type) {
          case 'GUILD_CATEGORY':
            return 'Allows members to mute other members in these voice channels for everyone.';
          case 'GUILD_STAGE_VOICE':
            return '(Required for Stage moderator) Allow members to add or remove Speakers.';
          default:
            return 'Allows members to mute other members in this voice channel for everyone.';
        }
      })(),
    },
    DEAFEN_MEMBERS: {
      title: 'Deafen Members',
      description: (() => {
        switch (type) {
          case 'GUILD_CATEGORY':
            return 'Allows members to deafen other members in these voice channels, which means they won’t be able to speak or hear others.';
          default:
            return 'Allows members to deafen other members in this voice channel, which means they won’t be able to speak or hear others.';
        }
      })(),
    },
    MOVE_MEMBERS: {
      title: 'Move Members',
      description: (() => {
        switch (type) {
          case 'GUILD_CATEGORY':
            return 'Allows members to disconnect other members from these channels. They will also be able to move somebody into other channels that they have this permission in.';
          case 'GUILD_STAGE_VOICE':
            return '(Required for Stage moderator) Allow members to force others to disconnect from this channel.';
          default:
            return 'Allows members to disconnect other members from this channel. They will also be able to move somebody into other channels that they have this permission in.';
        }
      })(),
    },
    REQUEST_TO_SPEAK: {
      title: 'Request to Speak',
      description:
        type === 'GUILD_CATEGORY'
          ? 'Allow requests to speak in these Stage channels. Stage moderators manually approve or deny each request.'
          : 'Allow requests to speak in this Stage channel. Stage moderators manually approve or deny each request.',
    },
    MANAGE_THREADS: {
      title: threadsOnly ? 'Manage Posts' : type === 'GUILD_CATEGORY' ? 'Manage Threads and Posts' : 'Manage Threads',
      description: (() => {
        switch (type) {
          case 'GUILD_CATEGORY':
            return 'Allows members to rename, delete, close, and turn on slow mode for threads and posts in these channels. They can also view private threads.';
          case 'GUILD_FORUM':
          case 'GUILD_MEDIA':
            return 'Allows members to rename, delete, close, and turn on slow mode for posts in this channel.';
          default:
            return 'Allows members to rename, delete, close, and turn on slow mode for threads in this channel. They can also view private threads.';
        }
      })(),
    },
    CREATE_PUBLIC_THREADS: {
      title: 'Create Public Threads',
      description:
        type === 'GUILD_CATEGORY'
          ? 'Allow members to create threads that everyone in these channels can view.'
          : 'Allow members to create threads that everyone in this channel can view.',
    },
    CREATE_PRIVATE_THREADS: {
      title: 'Create Private Threads',
      description:
        type === 'GUILD_CATEGORY'
          ? 'Allow members to create invite-only threads in these channels.'
          : 'Allow members to create invite-only threads in this channel.',
    },
    SEND_MESSAGES_IN_THREADS: {
      title: threadsOnly
        ? 'Send Messages in Posts'
        : type === 'GUILD_CATEGORY'
          ? 'Send Messages in Threads and Posts'
          : 'Send Messages in Threads',
      description: (() => {
        switch (type) {
          case 'GUILD_CATEGORY':
            return 'Allow members to send messages in threads and posts under these channels.';
          case 'GUILD_FORUM':
          case 'GUILD_MEDIA':
            return 'Allow members to send messages in threads and posts under this channel.';
          default:
            return 'Allow members to send messages in threads under this channel.';
        }
      })(),
    },
    MANAGE_EVENTS: {
      title: 'Manage Events',
      description:
        type === 'GUILD_CATEGORY'
          ? 'Allows members to edit and cancel events in these channels.'
          : 'Allows members to edit and cancel events in this channel.',
    },
    CREATE_EVENTS: {
      title: 'Create Events',
      description:
        type === 'GUILD_CATEGORY'
          ? 'Allows members to create events in these channels.'
          : 'Allows members to create events in this channel.',
    },
    SET_VOICE_CHANNEL_STATUS: {
      title: 'Set Voice Channel Status',
      description: 'Allows members to create and edit voice channel status.',
    },
  };
};

const ELEVATED = new Set<DiscordPermissionName>(DISCORD_ELEVATED_PERMISSIONS);

const TEXT_CHANNEL_PERMISSIONS: DiscordPermissionName[] = [
  'SEND_MESSAGES',
  'SEND_MESSAGES_IN_THREADS',
  'CREATE_PUBLIC_THREADS',
  'CREATE_PRIVATE_THREADS',
  'EMBED_LINKS',
  'ATTACH_FILES',
  'ADD_REACTIONS',
  'USE_EXTERNAL_EMOJIS',
  'USE_EXTERNAL_STICKERS',
  'USE_EXTERNAL_SOUNDS',
  'MENTION_EVERYONE',
  'MANAGE_MESSAGES',
  'PIN_MESSAGES',
  'MANAGE_OFFICIAL_MESSAGES',
  'BYPASS_SLOWMODE',
  'MANAGE_THREADS',
  'READ_MESSAGE_HISTORY',
  'SEND_TTS_MESSAGES',
  'SEND_VOICE_MESSAGES',
  'SEND_POLLS',
];

const VOICE_CHANNEL_PERMISSIONS: DiscordPermissionName[] = [
  'CONNECT',
  'SPEAK',
  'STREAM',
  'USE_SOUNDBOARD',
  'USE_EXTERNAL_SOUNDS',
  'USE_VAD',
  'PRIORITY_SPEAKER',
  'MUTE_MEMBERS',
  'DEAFEN_MEMBERS',
  'MOVE_MEMBERS',
  'SET_VOICE_CHANNEL_STATUS',
];

const VOICE_CHANNEL_CHAT_PERMISSIONS: DiscordPermissionName[] = [
  'SEND_MESSAGES',
  'EMBED_LINKS',
  'ATTACH_FILES',
  'ADD_REACTIONS',
  'USE_EXTERNAL_EMOJIS',
  'USE_EXTERNAL_STICKERS',
  'USE_EXTERNAL_SOUNDS',
  'MENTION_EVERYONE',
  'MANAGE_MESSAGES',
  'BYPASS_SLOWMODE',
  'READ_MESSAGE_HISTORY',
  'SEND_TTS_MESSAGES',
  'SEND_VOICE_MESSAGES',
  'SEND_POLLS',
];

const makeSection = (
  texts: PermissionTexts,
  id: string,
  title: string,
  names: (DiscordPermissionName | false)[],
  description?: ReactNode,
): PermissionSection => ({
  id,
  title,
  description,
  permissions: names
    .filter((name): name is DiscordPermissionName => name !== false && texts[name] != null)
    .map((name): DiscordPermission => ({
      id: name,
      ...texts[name]!,
      flag: DiscordPermissionFlags[name],
      elevated: ELEVATED.has(name),
    })),
});

const automodDescription = (text: string, link: string, onSetUpAutomod?: () => void) =>
  onSetUpAutomod != null ? (
    <>
      {text}
      <Anchor onClick={onSetUpAutomod}>{link}</Anchor>
    </>
  ) : undefined;

const getServerPermissionSections = (options: DiscordPermissionSectionsOptions): PermissionSection[] => {
  const { community = true, creatorMonetization = false } = options;
  const texts = getServerPermissionTexts(options);
  return [
    makeSection(texts, 'general', 'General Server Permissions', [
      'VIEW_CHANNEL',
      'MANAGE_CHANNELS',
      'MANAGE_ROLES',
      'CREATE_GUILD_EXPRESSIONS',
      'MANAGE_GUILD_EXPRESSIONS',
      'VIEW_AUDIT_LOG',
      community && 'VIEW_GUILD_ANALYTICS',
      creatorMonetization && 'VIEW_CREATOR_MONETIZATION_ANALYTICS',
      'MANAGE_WEBHOOKS',
      'MANAGE_GUILD',
    ]),
    makeSection(texts, 'membership', 'Membership Permissions', [
      'CREATE_INSTANT_INVITE',
      'CHANGE_NICKNAME',
      'MANAGE_NICKNAMES',
      'KICK_MEMBERS',
      'BAN_MEMBERS',
      'MODERATE_MEMBERS',
    ]),
    makeSection(texts, 'text', 'Text Channel Permissions', TEXT_CHANNEL_PERMISSIONS),
    makeSection(texts, 'voice', 'Voice Channel Permissions', VOICE_CHANNEL_PERMISSIONS),
    makeSection(texts, 'apps', 'Apps Permissions', [
      'USE_APPLICATION_COMMANDS',
      'USE_EMBEDDED_ACTIVITIES',
      'USE_EXTERNAL_APPS',
    ]),
    ...(community ? [makeSection(texts, 'stage', 'Stage Channel Permissions', ['REQUEST_TO_SPEAK'])] : []),
    makeSection(texts, 'events', 'Events Permissions', ['CREATE_EVENTS', 'MANAGE_EVENTS']),
    makeSection(texts, 'advanced', 'Advanced Permissions', ['ADMINISTRATOR']),
  ];
};

const getChannelPermissionSections = (
  type: DiscordChannelType,
  options: DiscordPermissionSectionsOptions,
): PermissionSection[] => {
  const { community = true, stageVideo = true, onSetUpAutomod } = options;
  const texts = getChannelPermissionTexts(type, options.everyone ?? false, options);
  const general = (title: string, webhooks = true) =>
    makeSection(texts, 'general', title, [
      'VIEW_CHANNEL',
      'MANAGE_CHANNELS',
      'MANAGE_ROLES',
      webhooks && 'MANAGE_WEBHOOKS',
    ]);
  const membership = makeSection(texts, 'membership', 'Membership Permissions', ['CREATE_INSTANT_INVITE']);
  const text = (title: string, privateThreads: boolean, createThreads: boolean, description?: ReactNode) =>
    makeSection(
      texts,
      'text',
      title,
      TEXT_CHANNEL_PERMISSIONS.filter(
        (name) =>
          (name !== 'CREATE_PRIVATE_THREADS' || (privateThreads && createThreads)) &&
          (name !== 'CREATE_PUBLIC_THREADS' || createThreads),
      ),
      description,
    );
  const voice = makeSection(texts, 'voice', 'Voice Channel Permissions', VOICE_CHANNEL_PERMISSIONS);
  const voiceChat = makeSection(
    texts,
    'voice-chat',
    'Voice Channel Chat Permissions',
    VOICE_CHANNEL_CHAT_PERMISSIONS,
    automodDescription(
      'Automated moderation makes monitoring text chat in voice channels easier. ',
      'Enable AutoMod',
      onSetUpAutomod,
    ),
  );
  const apps = (activities = true) =>
    makeSection(texts, 'apps', 'Apps Permissions', [
      'USE_APPLICATION_COMMANDS',
      activities && 'USE_EMBEDDED_ACTIVITIES',
      'USE_EXTERNAL_APPS',
    ]);
  const stage = makeSection(texts, 'stage', 'Stage Channel Permissions', ['REQUEST_TO_SPEAK', 'MENTION_EVERYONE']);
  const events = makeSection(texts, 'events', 'Events Permissions', ['CREATE_EVENTS', 'MANAGE_EVENTS']);

  switch (type) {
    case 'GUILD_CATEGORY':
      return [
        general('General Category Permissions'),
        membership,
        text('Text Channel Permissions', true, true),
        voice,
        apps(),
        ...(community ? [stage] : []),
        events,
      ];
    case 'GUILD_VOICE':
      return [general('General Channel Permissions'), membership, voice, voiceChat, events, apps()];
    case 'GUILD_STAGE_VOICE':
      return [
        general('General Channel Permissions', false),
        membership,
        makeSection(texts, 'voice', 'Voice Channel Permissions', [
          'CONNECT',
          stageVideo && 'STREAM',
          'MUTE_MEMBERS',
          'MOVE_MEMBERS',
        ]),
        stage,
        events,
        voiceChat,
        apps(false),
      ];
    case 'GUILD_FORUM':
    case 'GUILD_MEDIA': {
      const media = type === 'GUILD_MEDIA';
      return [
        general('General Channel Permissions'),
        membership,
        text(
          media ? 'Media Channel Permissions' : 'Forum Channel Permissions',
          false,
          false,
          automodDescription(
            media
              ? 'Automated moderation makes monitoring media channels easier. '
              : 'Automated moderation makes monitoring forums easier. ',
            'Enable',
            onSetUpAutomod,
          ),
        ),
        apps(),
      ];
    }
    default:
      return [
        general('General Channel Permissions'),
        membership,
        text('Text Channel Permissions', type !== 'GUILD_ANNOUNCEMENT', true),
        apps(),
      ];
  }
};

/**
 * Discord's permissions, titles, descriptions and sections as the client lists them: a role's server
 * permissions, or with `channelType`, a channel's overwrites. Each permission's id is its flag name.
 */
export const getDiscordPermissionSections = (options: DiscordPermissionSectionsOptions = {}): PermissionSection[] => {
  const sections =
    options.channelType != null
      ? getChannelPermissionSections(options.channelType, options)
      : getServerPermissionSections(options);
  if (options.verified) return sections;
  return sections.map((section) => ({
    ...section,
    permissions: section.permissions.filter((permission) => permission.id !== 'MANAGE_OFFICIAL_MESSAGES'),
  }));
};

/** Every Discord permission with its server-settings title, description and section. */
export const DISCORD_PERMISSIONS: readonly DiscordPermission[] = (() => {
  const texts = getServerPermissionTexts({});
  const sections = getServerPermissionSections({ creatorMonetization: true });
  return (Object.keys(DiscordPermissionFlags) as DiscordPermissionName[]).map((name) => ({
    id: name,
    ...texts[name]!,
    section: sections.find((section) => section.permissions.some((permission) => permission.id === name))
      ?.title as string,
    flag: DiscordPermissionFlags[name],
    elevated: ELEVATED.has(name),
  }));
})();
