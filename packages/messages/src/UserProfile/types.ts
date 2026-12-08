// User profiles as the REST API and gateway send them (GET /users/{id}/profile, presences, guild members),
// in discord-api-types naming. The client keeps the same data in its user, profile, member and presence stores.
import type { APIDisplayNameStyles } from '../DisplayNameStyles/displayNameStyles';
import type { APIResolvedGuild, APIResolvedRole, APIResolvedUser } from '../MessageComponents/resolvers';

/** `avatar_decoration_data` of a user or guild member. */
export interface APIAvatarDecorationData {
  asset: string;
  sku_id: string;
  /** Unix seconds; the decoration disappears afterwards. */
  expires_at?: number | null;
}

/** A user's primary guild (server tag, formerly "clan"). */
export interface APIUserPrimaryGuild {
  identity_guild_id: string | null;
  /** False when the user hid the tag. */
  identity_enabled: boolean | null;
  /** Up to four characters. */
  tag: string | null;
  /** Badge image hash on the CDN (`clan-badges/{guild id}/{badge}.png`). */
  badge: string | null;
  /**
   * Not part of the API: one of the client's preset badges (`GuildTagBadgePresets`), drawn from the bundled SVGs
   * instead of loading `badge` from the CDN.
   */
  badge_preset?: number | null;
  /** Not part of the API: the preset badge's primary color (the server's `badge_color_primary`, e.g. `#ff1c90`). */
  badge_color_primary?: string | null;
  /** Not part of the API: the preset badge's secondary color (the server's `badge_color_secondary`). */
  badge_color_secondary?: string | null;
}

/** `collectibles.nameplate` of a user or guild member. */
export interface APINameplateData {
  sku_id: string;
  /** Path prefix under `assets/collectibles/` (e.g. `nameplates/nameplates_v3/bonsai/`). */
  asset: string;
  label: string;
  /** Background palette name (`crimson`, `berry`, `sky`, `teal`, `forest`, `bubble_gum`, `violet`, `cobalt`, `clover`, `lemon`, `white`). */
  palette: string;
  expires_at?: number | null;
}

export interface APIUserCollectibles {
  nameplate?: APINameplateData | null;
}

/** A user with the profile fields the gateway and REST API send. */
export interface APIProfileUser extends APIResolvedUser {
  banner?: string | null;
  accent_color?: number | null;
  public_flags?: number;
  flags?: number;
  avatar_decoration_data?: APIAvatarDecorationData | null;
  primary_guild?: APIUserPrimaryGuild | null;
  collectibles?: APIUserCollectibles | null;
}

/** Collectible types of `user_profile.collectibles`. */
export const CollectibleTypes = {
  AVATAR_DECORATION: 0,
  PROFILE_EFFECT: 1,
  NAMEPLATE: 2,
  PROFILE_FRAME: 3,
} as const;

export type CollectibleType = (typeof CollectibleTypes)[keyof typeof CollectibleTypes];

export interface APIProfileCollectible {
  sku_id: string;
  type: CollectibleType;
  /** ISO timestamp. */
  expires_at?: string | null;
}

/** `user_profile` (and `guild_member_profile`) of a profile response. */
export interface APIUserProfileMetadata {
  bio?: string | null;
  pronouns?: string | null;
  accent_color?: number | null;
  banner?: string | null;
  /** Primary and secondary color of a Nitro profile theme. */
  theme_colors?: [number, number] | null;
  /** Equipped profile effect and frame. */
  collectibles?: APIProfileCollectible[] | null;
  popout_animation_particle_type?: string | null;
  emoji?: unknown;
}

export interface APIGuildMemberProfileMetadata extends APIUserProfileMetadata {
  guild_id: string;
  badges?: APIProfileBadge[];
}

export interface APIProfileBadge {
  id: string;
  description: string;
  /** Icon hash on the CDN (`badge-icons/{icon}.png`). */
  icon: string;
  link?: string;
}

/** Connection services the client knows; unknown types are hidden like the client does. */
export type ConnectedAccountType =
  | 'amazon-music'
  | 'battlenet'
  | 'bluesky'
  | 'bungie'
  | 'crunchyroll'
  | 'domain'
  | 'ebay'
  | 'epicgames'
  | 'facebook'
  | 'github'
  | 'instagram'
  | 'leagueoflegends'
  | 'mastodon'
  | 'paypal'
  | 'playstation'
  | 'reddit'
  | 'riotgames'
  | 'roblox'
  | 'skype'
  | 'soundcloud'
  | 'spotify'
  | 'steam'
  | 'tiktok'
  | 'twitch'
  | 'twitter'
  | 'xbox'
  | 'youtube';

export interface APIConnectedAccount {
  type: ConnectedAccountType | (string & {});
  id: string;
  name: string;
  verified: boolean;
  metadata?: Record<string, string>;
}

export interface APIProfileGuildMember {
  user?: { id: string };
  nick?: string | null;
  avatar?: string | null;
  banner?: string | null;
  bio?: string | null;
  roles: string[];
  joined_at: string;
  premium_since?: string | null;
  flags?: number;
  pending?: boolean;
  communication_disabled_until?: string | null;
  avatar_decoration_data?: APIAvatarDecorationData | null;
  collectibles?: APIUserCollectibles | null;
  /** The server's display name styles, which win over the user's. */
  display_name_styles?: APIDisplayNameStyles | null;
}

/** `application` of a bot's profile. */
export interface APIProfileApplication {
  id: string;
  flags?: number;
  verified?: boolean;
  popular_application_command_ids?: string[];
  custom_install_url?: string;
  install_params?: { scopes: string[]; permissions: string };
  integration_types_config?: Record<string, { oauth2_install_params?: unknown } | null>;
  primary_sku_id?: string;
  storefront_available?: boolean;
  name?: string;
  description?: string;
  icon?: string | null;
}

/** GET /users/{user.id}/profile. */
export interface APIUserProfile {
  user: APIProfileUser;
  user_profile?: APIUserProfileMetadata | null;
  badges?: APIProfileBadge[];
  guild_badges?: APIProfileBadge[];
  connected_accounts?: APIConnectedAccount[];
  /** 0 none, 1 Nitro Classic, 2 Nitro, 3 Nitro Basic. */
  premium_type?: number | null;
  premium_since?: string | null;
  premium_guild_since?: string | null;
  mutual_guilds?: { id: string; nick: string | null }[];
  mutual_friends?: APIProfileUser[];
  mutual_friends_count?: number;
  guild_member?: APIProfileGuildMember | null;
  guild_member_profile?: APIGuildMemberProfileMetadata | null;
  /** "wumpus#0001" for users who migrated from discriminators and kept the badge. */
  legacy_username?: string | null;
  application?: APIProfileApplication | null;
  /** The profile's widgets (the modal's Board tab and the popout's previews), in the user's order. */
  widgets?: APIProfileWidget[] | null;
}

export type PresenceStatus = 'online' | 'idle' | 'dnd' | 'offline' | 'invisible' | 'streaming';

export interface APIActivityEmoji {
  name: string;
  id?: string | null;
  animated?: boolean;
}

/** `type` of an activity. */
export const ActivityTypes = {
  PLAYING: 0,
  STREAMING: 1,
  LISTENING: 2,
  WATCHING: 3,
  CUSTOM_STATUS: 4,
  COMPETING: 5,
  HANG_STATUS: 6,
} as const;

export type ActivityType = (typeof ActivityTypes)[keyof typeof ActivityTypes];

/** Bits of an activity's `flags`. */
export const ActivityFlags = {
  INSTANCE: 1 << 0,
  JOIN: 1 << 1,
  SYNC: 1 << 4,
  PLAY: 1 << 5,
  EMBEDDED: 1 << 8,
} as const;

/**
 * A rich presence button: the gateway sends only labels (the client fetches the URLs), bots and RPC set
 * `{ label, url }`.
 */
export type APIActivityButton = string | { label: string; url?: string | null };

/** An activity of a presence (the gateway's activity object). */
export interface APIActivity {
  id?: string;
  name: string;
  /** See `ActivityTypes`: 0 playing, 1 streaming, 2 listening, 3 watching, 4 custom status, 5 competing. */
  type: ActivityType | number;
  /** The stream of a streaming activity (Twitch and YouTube get a Watch button). */
  url?: string | null;
  /** Milliseconds; the elapsed time counts from it when there are no timestamps. */
  created_at?: number;
  /** Milliseconds. Listening and watching activities with both show a progress bar. */
  timestamps?: { start?: number; end?: number } | null;
  application_id?: string | null;
  details?: string | null;
  /** Links the details line. */
  details_url?: string | null;
  state?: string | null;
  /** Links the state line. */
  state_url?: string | null;
  emoji?: APIActivityEmoji | null;
  /** `size` is `[current, max]`: "In a party (2 of 4)". */
  party?: { id?: string | null; size?: [number, number] | number[] | null } | null;
  /**
   * Images and their tooltips: an asset id of the app, `mp:` media proxy paths, `spotify:`, `twitch:` and
   * `youtube:` ids (see `getDefaultActivityAssetURL`), or anything `getActivityAssetURL` resolves.
   */
  assets?: {
    large_image?: string | null;
    large_text?: string | null;
    large_url?: string | null;
    small_image?: string | null;
    small_text?: string | null;
    small_url?: string | null;
  } | null;
  secrets?: { join?: string; spectate?: string; match?: string } | null;
  instance?: boolean;
  /** See `ActivityFlags`. */
  flags?: number;
  buttons?: APIActivityButton[] | null;
  /** Spotify's track id: artists become clickable. */
  sync_id?: string | null;
  session_id?: string | null;
  platform?: string | null;
  /** Which field the member list shows: 0 name, 1 state, 2 details. */
  status_display_type?: 0 | 1 | 2 | null;
}
/** A presence (PRESENCE_UPDATE without the user). */
export interface APIPresence {
  status: PresenceStatus;
  client_status?: { desktop?: string; mobile?: string; web?: string; embedded?: string; vr?: string };
  activities?: APIActivity[];
}

/** A guild as the profile shows it: name and icon for mutual servers, roles for the role list. */
export interface APIProfileGuild extends APIResolvedGuild {
  roles?: APIResolvedRole[];
  /** `GUILD_TAGS` lets a server set a tag. */
  features?: string[];
}

/** `type` of a relationship with the viewer. */
export const RelationshipTypes = {
  NONE: 0,
  FRIEND: 1,
  BLOCKED: 2,
  PENDING_INCOMING: 3,
  PENDING_OUTGOING: 4,
  IMPLICIT: 5,
} as const;

export type RelationshipType = (typeof RelationshipTypes)[keyof typeof RelationshipTypes];

/** A profile effect (GET /collectibles-products/{sku id} item, or /user-profile-effects). */
export interface ProfileEffectConfig {
  id?: string;
  sku_id?: string;
  title?: string;
  description?: string;
  accessibilityLabel?: string;
  /** 1 plays continuously (the static frame shows when it can't), 2 plays on open and hover. */
  animationType?: 0 | 1 | 2;
  reducedMotionSrc: string;
  thumbnailPreviewSrc?: string;
  staticFrameSrc?: string;
  effects: ProfileEffectLayer[];
}

export interface ProfileEffectLayer {
  src: string;
  loop: boolean;
  height: number;
  width: number;
  /** Milliseconds. */
  duration: number;
  start: number;
  loopDelay?: number;
  position?: { x: number; y: number };
  zIndex?: number;
  randomizedSources?: { src: string }[];
}

/** A layer of a profile frame: `staple` images pin to the top or bottom edge, `rail` and `border` run along the sides. */
export interface APIProfileFrameLayer {
  id: string;
  type: 'staple' | 'rail' | 'border';
  /** In front of the profile or behind it. */
  order: 'front' | 'back';
  anchor: 'top' | 'bottom' | 'center';
  /** Hidden on wide surfaces (rails sized for the popout). */
  responsive?: boolean;
}

/**
 * A profile frame (`items[0]` of GET /collectibles-products/{sku id}). The profile only names its SKU
 * (`collectibles` type 3); the client fetches the product for the layers. Sizes are in pixels of a profile
 * `inner_width` wide.
 */
export interface APIProfileFrame {
  sku_id: string;
  type?: 3;
  /** The accessible description. */
  label: string;
  layers: APIProfileFrameLayer[];
  inner_width: number;
  overflow_top: number;
  overflow_bottom: number;
  overflow_horizontal: number;
}

/** `data.type` of a profile widget. */
export const ProfileWidgetTypes = {
  CURRENT_GAMES: 'current_games',
  WANT_TO_PLAY_GAMES: 'want_to_play_games',
  PLAYED_GAMES: 'played_games',
  FAVORITE_GAMES: 'favorite_games',
  APPLICATION: 'application',
  PERSONAL: 'personal',
  CLIPS_GALLERY: 'clips_gallery',
} as const;

export type ProfileWidgetType = (typeof ProfileWidgetTypes)[keyof typeof ProfileWidgetTypes];

export type ProfileGameWidgetType = 'current_games' | 'want_to_play_games' | 'played_games' | 'favorite_games';

/** Tags a user can put on a game of a widget. */
export const ProfileWidgetGameTags = {
  BETTER_THAN_YOU: 'better_than_you',
  CASUAL: 'casual',
  INTERMEDIATE: 'intermediate',
  EXPERT: 'expert',
  SKILLED: 'skilled',
  MASTER: 'master',
  LOVE_IT: 'love_it',
  OBSESSED: 'obsessed',
  KIND_OF_LOVE_IT: 'kind_of_love_it',
  KIND_OF_HATE_IT: 'kind_of_hate_it',
  RAGE_QUITTING: 'rage_quitting',
  OPEN_TO_PLAY: 'open_to_play',
  OPEN_TO_TEACH: 'open_to_teach',
  LOOKING_FOR_GROUP: 'looking_for_group',
  LOOKING_FOR_TIPS: 'looking_for_tips',
  LOOKING_TO_DISCUSS: 'looking_to_discuss',
  NOOB: 'noob',
  LEARNING_THE_ROPES: 'learning_the_ropes',
  GETTING_GOOD: 'getting_good',
  LIKE_IT: 'like_it',
  FRUSTRATED: 'frustrated',
  TOO_EASY: 'too_easy',
  LFG: 'lfg',
  LOOKING_TO_LEARN: 'looking_to_learn',
} as const;

export type ProfileWidgetGameTag = (typeof ProfileWidgetGameTags)[keyof typeof ProfileWidgetGameTags];

export interface APIProfileWidgetGame {
  game_id: string;
  /** Favorite games only: why it's the user's favorite. */
  comment?: string | null;
  tags?: (ProfileWidgetGameTag | (string & {}))[] | null;
}

export interface APIProfileGamesWidgetData {
  type: ProfileGameWidgetType;
  games: APIProfileWidgetGame[];
}

export interface APIProfileApplicationWidgetData {
  type: 'application';
  application_id: string;
}

export interface APIProfileWidgetClip {
  id?: string | null;
  file_id?: string | null;
  game_id: string;
  title?: string | null;
  tags?: string[] | null;
  video_url?: string;
  thumbnail_url?: string;
}

export interface APIProfileClipsGalleryWidgetData {
  type: 'clips_gallery';
  clips: APIProfileWidgetClip[];
}

/** A widget of `widgets` in a profile response. Types the client doesn't know are left out. */
export interface APIProfileWidget {
  id: string;
  updated_at?: string;
  data:
    | APIProfileGamesWidgetData
    | APIProfileApplicationWidgetData
    | APIProfileClipsGalleryWidgetData
    | { type: 'personal' | (string & {}) };
}

/** An image of a game: a CDN hash (`app-icons/{game id}/{hash}`) or a full URL. */
export interface APIGameMedia {
  type: 'hash' | 'url';
  value: string;
}

/** A game (GET /games?game_ids=), as widgets show it: its name, cover art and icon. */
export interface APIWidgetGame {
  id: string;
  name: string;
  media?: { cover?: APIGameMedia | null; icon?: APIGameMedia | null; banner?: APIGameMedia | null } | null;
  first_release_date?: string | null;
}

/** An app as its widget shows it (GET /applications/{id}/rpc, or the client's application store). */
export interface APIWidgetApplication {
  id: string;
  name: string;
  icon?: string | null;
}

/** Where a widget field's value comes from. */
export type APIApplicationWidgetFieldValue = {
  value_type: 'data' | 'custom_string' | 'application_asset' | 'application_localized_string';
  presentation_type: 'text' | 'number' | 'image' | 'duration';
  /** A key of the user's data, the text itself, or an asset key. */
  value: string;
  fallback?: APIApplicationWidgetFieldValue | null;
};

export interface APIApplicationWidgetSurface {
  /** `widget_top_hero`, `widget_top_contained`, `widget_bottom_stats`, `widget_bottom_progress`, `widget_bottom_collection`, `mini_profile_hero_stat`, `mini_profile_contained_stat`… */
  layout: string;
  components: Record<string, { fields: Record<string, APIApplicationWidgetFieldValue> }>;
}

/** An app's widget layout (GET /applications/{id}/widget-configs): a layout per surface, and its images. */
export interface APIApplicationWidgetConfig {
  config_id?: string;
  application_id?: string;
  surfaces?: Partial<
    Record<
      'widget_top' | 'widget_bottom' | 'mini_profile' | 'add_widget_preview' | 'activity_accessory',
      APIApplicationWidgetSurface
    >
  > | null;
  /** The images the layouts name (`application_asset` fields). */
  resolved_assets?: APIApplicationAsset[] | null;
}

export interface APIApplicationIdentityMedia {
  url: string;
  proxy_url: string;
  width: number;
  height: number;
  loading_state?: number;
}

/** The data an app keeps for a user (GET /users/{id}/application-identities?with_profiles=true). */
export interface APIApplicationIdentity {
  application_id: string;
  profile?: {
    username?: string | null;
    data?: {
      primary?: Record<string, string | number | APIApplicationIdentityMedia> | null;
      /** `type` 1 string, 2 number, 3 media. */
      dynamic?: { type: 1 | 2 | 3; name: string; value: string | number | APIApplicationIdentityMedia }[] | null;
    } | null;
  } | null;
}

/** An image an app uploaded for its widgets. */
export interface APIApplicationAsset {
  key: string;
  asset_id: string;
  metadata: { width: number; height: number; is_animated?: boolean };
  updated_at?: string;
}
