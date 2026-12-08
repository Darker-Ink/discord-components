import { useMemo } from 'react';
import { useMessageResolvers, type APIResolvedRole } from '../MessageComponents/resolvers';
import { sortPresenceActivities } from './activities';
import { getCustomStatus, getDisplayProfile, getUserDisplayName } from './profile';
import type {
  APIActivity,
  APIAvatarDecorationData,
  APIPresence,
  APIProfileFrame,
  APIProfileGuild,
  APIProfileUser,
  APIProfileWidget,
  APIUserProfile,
  ProfileEffectConfig,
  RelationshipType,
} from './types';
import type { UserProfileMutualFriend, UserProfileMutualGuild } from './UserProfileMutuals';
import { normalizeProfileWidgets, type ProfileWidgetDataProps } from './widgets';

/** Apps without a user account (webhooks) have the `0000` discriminator. */
export const isNonUserBot = (user: Pick<APIProfileUser, 'bot' | 'discriminator'>) =>
  user.bot === true && user.discriminator === '0000';

const byPositionDescending = (a: APIResolvedRole, b: APIResolvedRole) =>
  (b.position ?? 0) - (a.position ?? 0) || (BigInt(a.id) < BigInt(b.id) ? -1 : 1);

/**
 * A profile's data given directly, for profiles rendered without resolvers or to override what they return.
 * A prop left `undefined` falls back to its resolver; `null` means there is none.
 */
export interface UserProfileDataProps extends ProfileWidgetDataProps {
  /**
   * The profile (GET /users/{id}/profile): `user_profile` (bio, pronouns, banner, accent and theme colors, profile
   * effect), `guild_member` and `guild_member_profile` (the server's nickname, avatar, banner, bio and roles),
   * `badges`, `connected_accounts`, `mutual_guilds`, `mutual_friends`, `premium_since` and `application` (apps).
   * Overrides `getUserProfile`.
   */
  profile?: APIUserProfile | null;
  /** Status, custom status and activities; overrides `getUserPresence`. */
  presence?: APIPresence | null;
  /** The activities shown (custom status included); overrides `presence.activities`. */
  activities?: APIActivity[] | null;
  /** The viewer's relationship with the user; overrides `getRelationshipType`. */
  relationshipType?: RelationshipType | null;
  /** The viewer's note; overrides `getUserNote`. */
  note?: string | null;
  /** The server the profile is opened in (name, icon, roles); overrides `resolveGuild`. */
  guild?: APIProfileGuild | null;
  /** The member's roles, in display order; overrides the profile's `guild_member.roles` looked up in the server. */
  roles?: APIResolvedRole[] | null;
  /**
   * Mutual servers, with the user's `nick` there; overrides the profile's `mutual_guilds` looked up with
   * `resolveGuild`.
   */
  mutualGuilds?: UserProfileMutualGuild[] | null;
  /**
   * Mutual friends, each with an optional `presence` (else `getUserPresence`); overrides the profile's
   * `mutual_friends`. Without either, a `mutual_friends_count` above 0 shows the client's loading rows.
   */
  mutualFriends?: UserProfileMutualFriend[] | null;
  /** Member Since; defaults to the user's creation date (from the id). */
  memberSince?: Date | null;
  /** The profile effect's layers; overrides `getProfileEffect` for the profile's effect SKU. */
  profileEffect?: ProfileEffectConfig | null;
  /**
   * The avatar decoration; overrides the server member's `avatar_decoration_data`, then the user's. `null` shows
   * none.
   */
  avatarDecoration?: APIAvatarDecorationData | null;
  /** The profile frame's layers; overrides `getProfileFrame` for the profile's frame SKU. `null` shows none. */
  profileFrame?: APIProfileFrame | null;
  /** The profile's widgets; overrides the profile's `widgets`. */
  widgets?: APIProfileWidget[] | null;
}

const DATA_PROP_KEYS = [
  'profile',
  'presence',
  'activities',
  'relationshipType',
  'note',
  'guild',
  'roles',
  'mutualGuilds',
  'mutualFriends',
  'memberSince',
  'profileEffect',
  'avatarDecoration',
  'profileFrame',
  'widgets',
  'widgetGames',
  'widgetApplications',
] as const satisfies readonly (keyof UserProfileDataProps)[];

/** The `UserProfileDataProps` of a component's props. */
export const pickUserProfileDataProps = (props: UserProfileDataProps): UserProfileDataProps => {
  const picked: Record<string, unknown> = {};
  for (const key of DATA_PROP_KEYS) if (props[key] !== undefined) picked[key] = props[key];
  return picked as UserProfileDataProps;
};

/** A component's props without its `UserProfileDataProps`. */
export const omitUserProfileDataProps = <T extends UserProfileDataProps>(props: T) => {
  const rest = { ...props } as Record<string, unknown>;
  for (const key of DATA_PROP_KEYS) delete rest[key];
  return rest as Omit<T, keyof UserProfileDataProps>;
};

const DISCORD_EPOCH = 1420070400000;

/** When a Discord id was created. */
export const getSnowflakeDate = (id: string) => new Date(Number(BigInt(id) >> 22n) + DISCORD_EPOCH);

/** The presence with its activities in the client's order (see `sortPresenceActivities`). */
export const normalizePresence = (presence: APIPresence | null | undefined) =>
  presence?.activities != null && presence.activities.length > 1
    ? { ...presence, activities: sortPresenceActivities(presence.activities) }
    : (presence ?? null);

const pick = <T>(value: T | undefined, fallback: () => T): T => (value !== undefined ? value : fallback());

/**
 * Everything a profile shows about a user: the props given (see `UserProfileDataProps`), else what the resolvers
 * return: the profile (with the server member when `guildId` is given), presence, relationship, note, server and
 * roles.
 */
export const useUserProfileData = (
  user: APIProfileUser,
  guildId: string | null | undefined,
  props: UserProfileDataProps = {},
) => {
  const resolvers = useMessageResolvers();
  const profile = pick(props.profile, () => resolvers.getUserProfile?.(user.id, guildId ?? null) ?? null);
  const resolvedPresence = pick(props.presence, () => resolvers.getUserPresence?.(user.id) ?? null);
  const relationshipType = pick(props.relationshipType, () => resolvers.getRelationshipType?.(user.id) ?? null);
  const note = pick(props.note, () => resolvers.getUserNote?.(user.id) ?? null);
  const guild = pick(
    props.guild,
    () => (guildId != null ? (resolvers.resolveGuild?.(guildId) as APIProfileGuild | null | undefined) : null) ?? null,
  );
  const member = guildId != null ? (profile?.guild_member ?? null) : null;
  const { activities, roles: rolesProp, mutualGuilds: mutualGuildsProp, mutualFriends: mutualFriendsProp } = props;
  const { memberSince, profileEffect: profileEffectProp, avatarDecoration } = props;
  const { profileFrame: profileFrameProp, widgets: widgetsProp, widgetGames, widgetApplications } = props;
  const presence = useMemo(
    () =>
      normalizePresence(
        activities === undefined
          ? resolvedPresence
          : { status: 'online' as const, ...resolvedPresence, activities: activities ?? [] },
      ),
    [resolvedPresence, activities],
  );
  return useMemo(() => {
    const profileUser = profile?.user != null ? { ...user, ...profile.user } : user;
    const displayProfile = profile != null ? getDisplayProfile(profile, guildId) : null;
    const roles =
      rolesProp ??
      (member?.roles ?? [])
        .map((id) => resolvers.resolveRole?.(id) ?? guild?.roles?.find((role) => role.id === id) ?? null)
        .filter((role): role is APIResolvedRole => role != null && role.id !== guildId)
        .sort(byPositionDescending);
    const mutualGuilds = pick(mutualGuildsProp, () =>
      profile?.mutual_guilds != null
        ? profile.mutual_guilds
            .map(({ id, nick }): UserProfileMutualGuild | null => {
              const mutual = resolvers.resolveGuild?.(id);
              return mutual != null ? { ...mutual, nick } : null;
            })
            .filter((mutual): mutual is UserProfileMutualGuild => mutual != null)
        : null,
    );
    const mutualFriends = pick(mutualFriendsProp, (): UserProfileMutualFriend[] | null =>
      profile?.mutual_friends != null ? profile.mutual_friends : profile?.mutual_friends_count === 0 ? [] : null,
    );
    const customStatus = getCustomStatus(presence);
    const effectSkuId = displayProfile?.profileEffectSkuId;
    const profileEffect = pick(profileEffectProp, () =>
      effectSkuId != null ? (resolvers.getProfileEffect?.(effectSkuId) ?? null) : null,
    );
    const frameSkuId = displayProfile?.profileFrameSkuId;
    const profileFrame = pick(profileFrameProp, () =>
      frameSkuId != null ? (resolvers.getProfileFrame?.(frameSkuId) ?? null) : null,
    );
    const widgets = normalizeProfileWidgets(pick(widgetsProp, () => profile?.widgets ?? null));
    return {
      user: profileUser,
      profile,
      displayProfile,
      presence,
      customStatus,
      relationshipType,
      note,
      guild,
      member,
      roles,
      mutualGuilds,
      mutualFriends,
      mutualFriendsCount: mutualFriends?.length ?? profile?.mutual_friends_count,
      memberSince: memberSince ?? getSnowflakeDate(profileUser.id),
      profileEffect,
      profileFrame,
      widgets,
      widgetGames,
      widgetApplications,
      avatarDecoration,
      displayName: getUserDisplayName(profileUser, member?.nick),
    };
  }, [
    user,
    profile,
    guildId,
    presence,
    relationshipType,
    note,
    guild,
    member,
    resolvers,
    rolesProp,
    mutualGuildsProp,
    mutualFriendsProp,
    memberSince,
    profileEffectProp,
    avatarDecoration,
    profileFrameProp,
    widgetsProp,
    widgetGames,
    widgetApplications,
  ]);
};

export type UserProfileData = ReturnType<typeof useUserProfileData>;
