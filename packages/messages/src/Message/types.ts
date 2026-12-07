// Messages as the REST API and gateway send them (discord-api-types naming).
import type { APIAttachment } from '../attachments/types';
import type { APIEmbed } from '../Embed/types';
import type { APIMessageTopLevelComponent } from '../MessageComponents/types';
import type { APIResolvedData, APIResolvedMember, APIResolvedUser } from '../MessageComponents/resolvers';

export const MessageFlags = {
  Crossposted: 1 << 0,
  IsCrosspost: 1 << 1,
  SuppressEmbeds: 1 << 2,
  SourceMessageDeleted: 1 << 3,
  Urgent: 1 << 4,
  HasThread: 1 << 5,
  Ephemeral: 1 << 6,
  Loading: 1 << 7,
  FailedToMentionSomeRolesInThread: 1 << 8,
  SuppressNotifications: 1 << 12,
  IsVoiceMessage: 1 << 13,
  HasSnapshot: 1 << 14,
  IsComponentsV2: 1 << 15,
} as const;

export type MessageFlags = (typeof MessageFlags)[keyof typeof MessageFlags];

export const MessageType = {
  Default: 0,
  RecipientAdd: 1,
  RecipientRemove: 2,
  Call: 3,
  ChannelNameChange: 4,
  ChannelIconChange: 5,
  ChannelPinnedMessage: 6,
  UserJoin: 7,
  GuildBoost: 8,
  GuildBoostTier1: 9,
  GuildBoostTier2: 10,
  GuildBoostTier3: 11,
  ChannelFollowAdd: 12,
  GuildDiscoveryDisqualified: 14,
  GuildDiscoveryRequalified: 15,
  GuildDiscoveryGracePeriodInitialWarning: 16,
  GuildDiscoveryGracePeriodFinalWarning: 17,
  ThreadCreated: 18,
  Reply: 19,
  ChatInputCommand: 20,
  ThreadStarterMessage: 21,
  GuildInviteReminder: 22,
  ContextMenuCommand: 23,
  AutoModerationAction: 24,
  RoleSubscriptionPurchase: 25,
  InteractionPremiumUpsell: 26,
  StageStart: 27,
  StageEnd: 28,
  StageSpeaker: 29,
  StageTopic: 31,
  GuildApplicationPremiumSubscription: 32,
  GuildIncidentAlertModeEnabled: 36,
  GuildIncidentAlertModeDisabled: 37,
  GuildIncidentReportRaid: 38,
  GuildIncidentReportFalseAlarm: 39,
  PurchaseNotification: 44,
  PollResult: 46,
} as const;

export type MessageType = (typeof MessageType)[keyof typeof MessageType];

/**
 * Message types the client knows that the API docs don't list (client-only, staff or not yet public). The client
 * renders the ones with a system message renderer; see `SystemMessageContent`.
 */
export const UndocumentedMessageType = {
  GuildStream: 13,
  StageRaiseHand: 30,
  PrivateChannelIntegrationAdded: 33,
  PrivateChannelIntegrationRemoved: 34,
  PremiumReferral: 35,
  GuildDeadchatRevivePrompt: 40,
  CustomGift: 41,
  GuildGamingStatsPrompt: 42,
  VoiceHangoutInvite: 45,
  Changelog: 47,
  NitroNotification: 48,
  ChannelLinkedToLobby: 49,
  GiftingPrompt: 50,
  InGameMessageNux: 51,
  GuildJoinRequestAcceptNotification: 52,
  GuildJoinRequestRejectNotification: 53,
  GuildJoinRequestWithdrawnNotification: 54,
  HdStreamingUpgraded: 55,
  ChatWallpaperSet: 56,
  ChatWallpaperRemoved: 57,
  ReportToModDeletedMessage: 58,
  ReportToModTimeoutUser: 59,
  ReportToModKickUser: 60,
  ReportToModBanUser: 61,
  ReportToModClosedReport: 62,
  EmojiAdded: 63,
  PremiumGroupInvite: 64,
  VoiceSession: 65,
  FriendRequestAccepted: 67,
  MediaMentionMessage: 68,
  GuildSpaceMessage: 69,
} as const;

/** Message types the client draws as a normal message (others are system messages). */
export const USER_MESSAGE_TYPES: ReadonlySet<number> = new Set([
  MessageType.Default,
  MessageType.Reply,
  MessageType.ChatInputCommand,
  MessageType.ContextMenuCommand,
  MessageType.InteractionPremiumUpsell,
  UndocumentedMessageType.CustomGift,
  UndocumentedMessageType.VoiceHangoutInvite,
  UndocumentedMessageType.Changelog,
  UndocumentedMessageType.MediaMentionMessage,
]);

export const InteractionType = { ApplicationCommand: 2, MessageComponent: 3, ModalSubmit: 5 } as const;

export type APIUser = APIResolvedUser;

export interface APIMessageReference {
  type?: number;
  message_id?: string;
  channel_id?: string;
  guild_id?: string;
}

export interface APIMessageInteractionMetadata {
  id: string;
  type: number;
  user: APIUser;
  authorizing_integration_owners?: Record<string, string>;
  original_response_message_id?: string;
  /** Slash command name, e.g. "ping" (command interactions). */
  name?: string;
  command_type?: number;
  target_user?: APIUser;
  target_message_id?: string;
  /** Why an ephemeral response is ephemeral (client-only data on failed sends). */
  ephemerality_reason?: number;
}

/** Deprecated `interaction` of a command response (the client still reads it for the "used /command" line). */
export interface APIMessageInteraction {
  id: string;
  type: number;
  name: string;
  user: APIUser;
  member?: APIResolvedMember;
}

export interface APIReactionEmoji {
  id: string | null;
  name: string | null;
  animated?: boolean;
}

export interface APIReaction {
  count: number;
  count_details?: { burst: number; normal: number };
  me: boolean;
  me_burst?: boolean;
  emoji: APIReactionEmoji;
  burst_colors?: string[];
}

export const StickerFormatType = { PNG: 1, APNG: 2, Lottie: 3, GIF: 4 } as const;

export interface APIStickerItem {
  id: string;
  name: string;
  format_type: number;
  /** Full sticker objects have one; the client labels stickers with it. */
  description?: string | null;
}

/** The call of a CALL message (DMs and group DMs). */
export interface APIMessageCall {
  /** Ids of the users who joined the call. */
  participants: string[];
  /** When the call ended; null while it's ongoing. */
  ended_timestamp?: string | null;
}

/** What a ROLE_SUBSCRIPTION_PURCHASE message announces. */
export interface APIMessageRoleSubscriptionData {
  role_subscription_listing_id: string;
  tier_name: string;
  total_months_subscribed: number;
  is_renewal: boolean;
}

/** What a PURCHASE_NOTIFICATION message announces (a server shop purchase). */
export interface APIMessagePurchaseNotification {
  /** 0: a server product. */
  type: number;
  guild_product_purchase?: { listing_id: string; product_name: string };
}

/** A thread's archive and lock state (`thread_metadata` of a thread channel). */
export interface APIThreadMetadata {
  archived: boolean;
  /** Minutes of inactivity before the thread archives (60, 1440, 4320 or 10080). */
  auto_archive_duration: number;
  archive_timestamp: string;
  locked: boolean;
  /** Whether non-moderators can add others to a private thread. */
  invitable?: boolean;
  /** When the thread was created (threads created after 2022-01-09). */
  create_timestamp?: string | null;
}

/** A thread channel, as the API sends it in a message's `thread` (the thread started from the message). */
export interface APIThreadChannel {
  id: string;
  /** 10: announcement thread, 11: public thread, 12: private thread. */
  type: number;
  guild_id?: string;
  /** The text, announcement or forum channel the thread is in. */
  parent_id?: string | null;
  name: string;
  owner_id?: string;
  /** The id of the thread's last message, for "how long ago" (it may not point to an existing message). */
  last_message_id?: string | null;
  /** Messages in the thread, without the starter message and deleted ones. */
  message_count?: number;
  /** Members in the thread (stops counting at 50). */
  member_count?: number;
  /** Messages ever sent in the thread (deleted ones too). */
  total_message_sent?: number;
  thread_metadata?: APIThreadMetadata;
  flags?: number;
  rate_limit_per_user?: number;
  applied_tags?: string[];
}

/** Undocumented: a server space's leaderboard update (`guild_space_data.leaderboard`). */
export interface APIGuildSpaceLeaderboard {
  /** 1: the week's competition ended, 2: a new one started, 3: someone took 1st place. */
  event: number;
  /** 1: hours played, 2: days played, 3: unique games played. */
  stat: number;
  /** The leader (the winner when the competition ended). */
  user_id: string;
  /** The previous leader, when someone took 1st place. */
  secondary_user_id?: string | null;
  /** The leader's score in the stat (days or games; hours are in `secondary_value`). */
  value: number;
  /** The leader's game time in milliseconds; `value` is used when it's missing or 0. */
  secondary_value?: number | null;
}

/** Undocumented: a server space's music update (`guild_space_data.music`). */
export interface APIGuildSpaceMusic {
  /** 1: a new top song, 2: a new top artist, 3: a new top listener. */
  event: number;
  track_title?: string | null;
  artist_name?: string | null;
  user_id?: string | null;
}

/** Undocumented: who is drawing on a server space's whiteboard (`guild_space_data.whiteboard_busy`). */
export interface APIGuildSpaceWhiteboardBusy {
  /** Some of the users on the whiteboard; the first two are named. */
  sampled_user_ids: string[];
  connected_user_count: number;
}

/** Undocumented: what a GUILD_SPACE_MESSAGE (type 69) announces from the server's space. */
export interface APIGuildSpaceData {
  whiteboard_busy?: APIGuildSpaceWhiteboardBusy | null;
  leaderboard?: APIGuildSpaceLeaderboard | null;
  music?: APIGuildSpaceMusic | null;
}

export interface APIMessageSnapshot {
  message: Pick<
    APIMessage,
    | 'type'
    | 'content'
    | 'embeds'
    | 'attachments'
    | 'timestamp'
    | 'edited_timestamp'
    | 'flags'
    | 'mentions'
    | 'mention_roles'
    | 'sticker_items'
    | 'components'
  >;
}

export interface APIPollMedia {
  text?: string;
  emoji?: APIReactionEmoji;
}

export interface APIPoll {
  question: APIPollMedia;
  answers: { answer_id: number; poll_media: APIPollMedia }[];
  expiry: string | null;
  allow_multiselect: boolean;
  layout_type: number;
  results?: {
    is_finalized: boolean;
    answer_counts: { id: number; count: number; me_voted: boolean }[];
  };
}

export interface APIMessage {
  id: string;
  channel_id: string;
  author: APIUser;
  content: string;
  /** ISO 8601 timestamp. */
  timestamp: string;
  edited_timestamp: string | null;
  tts?: boolean;
  mention_everyone?: boolean;
  mentions?: APIUser[];
  mention_roles?: string[];
  attachments?: APIAttachment[];
  embeds?: APIEmbed[];
  reactions?: APIReaction[];
  nonce?: string | number;
  pinned?: boolean;
  webhook_id?: string;
  type: MessageType | number;
  application_id?: string;
  /** The app that sent a command response (partial). */
  application?: { id: string; name?: string; icon?: string | null; bot?: APIUser };
  message_reference?: APIMessageReference;
  flags?: number;
  /** The replied-to message (replies and context menu commands). */
  referenced_message?: APIMessage | null;
  message_snapshots?: APIMessageSnapshot[];
  interaction_metadata?: APIMessageInteractionMetadata;
  interaction?: APIMessageInteraction;
  components?: APIMessageTopLevelComponent[];
  sticker_items?: APIStickerItem[];
  poll?: APIPoll;
  /** Data for users, members, channels and roles in the message's auto-populated select menus. */
  resolved?: APIResolvedData;
  /** The author's guild member (gateway MESSAGE_CREATE in guilds). */
  member?: APIResolvedMember;
  /** The message's server (gateway MESSAGE_CREATE in guilds). */
  guild_id?: string;
  /** The call of a CALL message. */
  call?: APIMessageCall;
  /** The subscription of a ROLE_SUBSCRIPTION_PURCHASE message. */
  role_subscription_data?: APIMessageRoleSubscriptionData;
  /** The purchase of a PURCHASE_NOTIFICATION message. */
  purchase_notification?: APIMessagePurchaseNotification;
  /** Undocumented: who added the app of a bot's USER_JOIN message. */
  actor?: APIUser;
  /** The thread started from this message (with the HAS_THREAD flag). */
  thread?: APIThreadChannel;
  /** Undocumented: what a GUILD_SPACE_MESSAGE announces. */
  guild_space_data?: APIGuildSpaceData | null;
}
