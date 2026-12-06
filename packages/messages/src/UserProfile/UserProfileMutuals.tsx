import { useId, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import {
  Avatar,
  Clickable,
  GuildIcon,
  GuildIconSizes,
  Heading,
  ScrollerThin,
  StatusTypes,
  Text,
  humanizeStatus,
  isThemeDark,
  tokens,
  type GuildIconGuild,
  type StatusType,
} from '@discord-mana/components';
import { BotTag, BotTagTypes } from '../Message/BotTag';
import { getPresenceStatus, getUserDisplayName } from './profile';
import { OverflowTooltipText } from './OverflowTooltipText';
import { useProfileAssets } from './resolvers';
import { UserProfileThemeTypes, useUserProfileThemeContext } from './theme';
import { ActivityStatus } from './ActivityStatus';
import { UserGuildTag } from './GuildTag';
import type { APIPresence, APIProfileUser } from './types';
import { useUserProfileI18n } from './userProfileI18n';
import discordTagStyles from './DiscordTag.module.css';
import emptyStyles from './EmptyActivity.module.css';
import friendStyles from './MutualFriendRow.module.css';
import guildStyles from './MutualGuildRow.module.css';
import skeletonStyles from './SkeletonBlob.module.css';
import tabStyles from './UserProfileModalTabs.module.css';
import styles from './MutualsTab.module.css';

/** A mutual friend; `presence` (status and activities) wins over `getUserPresence`. */
export type UserProfileMutualFriend = APIProfileUser & { presence?: APIPresence | null };

/** A mutual server, with the user's nickname there. */
export type UserProfileMutualGuild = GuildIconGuild & { nick?: string | null };

const FOCUS_PROPS = { offset: { top: 4, right: 4, left: 4 } };
const POPOUT_FOCUS_PROPS = { offset: { right: 8 } };

const useRowFocusProps = () =>
  useUserProfileThemeContext().themeType === UserProfileThemeTypes.MODAL_V2 ? FOCUS_PROPS : POPOUT_FOCUS_PROPS;

/** The client's empty tab: a heading and a line of text, with its actions below. */
export const UserProfileEmptyState = ({
  heading,
  body,
  children,
}: {
  heading: string;
  body?: string;
  children?: ReactNode;
}) => (
  <div className={emptyStyles.empty}>
    <div className={emptyStyles.textContainer}>
      <Heading variant="heading-sm/medium" color="text-strong">
        {heading}
      </Heading>
      {body != null && (
        <Text variant="body-sm/normal" color="text-default">
          {body}
        </Text>
      )}
    </div>
    {children}
  </div>
);

UserProfileEmptyState.displayName = 'UserProfileEmptyState';

const useRandom = <T,>(options: readonly T[]) =>
  useState(() => options[Math.floor(Math.random() * options.length)] ?? options[0]!)[0];

const TabScroller = ({ children }: { children: ReactNode }) => (
  <ScrollerThin fade className={clsx(tabStyles.tabPanelScroller, styles.scroller)}>
    {children}
  </ScrollerThin>
);

TabScroller.displayName = 'UserProfileMutualsTabScroller';

const SkeletonBlob = ({ width, opacity }: { width: number; opacity: number }) => (
  <div className={skeletonStyles.blob} style={{ width: `${width / 16}rem`, opacity }} />
);

SkeletonBlob.displayName = 'UserProfileSkeletonBlob';

const LoadingRows = ({ count, className }: { count: number; className?: string }) =>
  Array.from({ length: count }, (_, index) => (
    <div key={index} className={className}>
      <SkeletonBlob width={40} opacity={0.08} />
      <SkeletonBlob width={135} opacity={0.08} />
    </div>
  ));

/** The user's name as member lists show it: display name, server tag and app tag. */
const DiscordTag = ({ user }: { user: APIProfileUser }) => {
  const legacy = user.discriminator != null && user.discriminator !== '0' && user.global_name == null;
  const botType = user.system === true ? BotTagTypes.SYSTEM_DM : user.bot === true ? BotTagTypes.BOT : null;
  return (
    <div className={clsx(discordTagStyles.info, friendStyles.tag)}>
      <span className={friendStyles.displayName}>{getUserDisplayName(user)}</span>
      <UserGuildTag
        primaryGuild={user.primary_guild}
        inline={false}
        disableGuildProfile
        className={discordTagStyles.guildTag}
      />
      {legacy && <span className={friendStyles.discriminator}>#{user.discriminator}</span>}
      {botType != null && <BotTag type={botType} className={discordTagStyles.infoSpacing} />}
    </div>
  );
};

DiscordTag.displayName = 'UserProfileDiscordTag';

const MutualFriendRow = ({
  friend,
  presence,
  onSelect,
}: {
  friend: APIProfileUser;
  presence: APIPresence | null | undefined;
  onSelect?: () => void;
}) => {
  const i18n = useUserProfileI18n();
  const assets = useProfileAssets();
  const descriptionId = useId();
  const webhook = friend.bot === true && friend.discriminator === '0000';
  const { status, isMobileOnline } = getPresenceStatus(presence);
  const avatarStatus: StatusType = webhook ? StatusTypes.UNKNOWN : (status ?? StatusTypes.OFFLINE);
  const presenceLabel = webhook ? null : humanizeStatus(avatarStatus, { isMobile: isMobileOnline });
  const name = getUserDisplayName(friend);
  return (
    <Clickable
      focusProps={useRowFocusProps()}
      className={friendStyles.row}
      aria-label={i18n.MUTUAL_FRIEND_LABEL(name, presenceLabel)}
      aria-describedby={descriptionId}
      onClick={onSelect}
    >
      <div className={friendStyles.content}>
        <Avatar
          src={assets.avatarURL(friend, 40)}
          avatarDecoration={null}
          aria-hidden
          size="SIZE_40"
          status={avatarStatus}
          isMobile={isMobileOnline}
          className={friendStyles.avatar}
        />
        <div className={friendStyles.details}>
          <DiscordTag user={friend} />
          <div id={descriptionId}>
            <ActivityStatus activities={presence?.activities} isBot={friend.bot === true} />
          </div>
        </div>
      </div>
    </Clickable>
  );
};

MutualFriendRow.displayName = 'UserProfileMutualFriendRow';

/**
 * The Mutual Friends tab: a row per friend (avatar with status, name, activity), sorted by username. `null`
 * friends with a count draw the client's loading rows.
 */
export const UserProfileMutualFriendsTab = ({
  friends,
  count,
  getPresence,
  onSelectFriend,
}: {
  friends: UserProfileMutualFriend[] | null | undefined;
  count: number | undefined;
  getPresence: (friend: UserProfileMutualFriend) => APIPresence | null | undefined;
  onSelectFriend?: (friend: UserProfileMutualFriend) => void;
}) => {
  const i18n = useUserProfileI18n();
  const body = useRandom(i18n.NO_MUTUAL_FRIENDS_BODIES);
  const sorted = friends?.toSorted((a, b) => (a.username.toLowerCase() < b.username.toLowerCase() ? -1 : 1));
  return (
    <TabScroller>
      {sorted == null ? (
        <LoadingRows count={count ?? 10} className={styles.friendsLoadingItem} />
      ) : sorted.length === 0 ? (
        <UserProfileEmptyState heading={i18n.NO_MUTUAL_FRIENDS_TITLE} body={body} />
      ) : (
        sorted.map((friend) => (
          <MutualFriendRow
            key={friend.id}
            friend={friend}
            presence={getPresence(friend)}
            onSelect={onSelectFriend != null ? () => onSelectFriend(friend) : undefined}
          />
        ))
      )}
    </TabScroller>
  );
};

UserProfileMutualFriendsTab.displayName = 'UserProfileMutualFriendsTab';

const MutualGuildRow = ({ guild, onSelect }: { guild: UserProfileMutualGuild; onSelect?: () => void }) => {
  const i18n = useUserProfileI18n();
  const { theme } = useUserProfileThemeContext();
  const nickId = useId();
  return (
    <Clickable
      focusProps={useRowFocusProps()}
      className={guildStyles.row}
      aria-label={i18n.MUTUAL_SERVER_LABEL(guild.name)}
      aria-describedby={guild.nick != null ? nickId : undefined}
      onClick={onSelect}
    >
      <GuildIcon
        aria-hidden
        tabIndex={-1}
        guild={guild}
        showBadge
        className={guild.icon != null ? guildStyles.icon : guildStyles.noIcon}
        badgeStrokeColor={
          isThemeDark(theme) ? tokens.unsafe_rawColors.PRIMARY_600.css : tokens.unsafe_rawColors.WHITE.css
        }
        size={GuildIconSizes.MEDIUM}
        active
      />
      <div className={guildStyles.details}>
        <div className={guildStyles.name}>{guild.name}</div>
        {guild.nick != null && (
          <Text id={nickId} variant="body-xs/medium">
            <OverflowTooltipText delay={300}>{guild.nick}</OverflowTooltipText>
          </Text>
        )}
      </div>
    </Clickable>
  );
};

MutualGuildRow.displayName = 'UserProfileMutualGuildRow';

/** The Mutual Servers tab: a row per server with the user's nickname there. */
export const UserProfileMutualGuildsTab = ({
  guilds,
  onSelectGuild,
}: {
  guilds: UserProfileMutualGuild[] | null | undefined;
  onSelectGuild?: (guild: UserProfileMutualGuild) => void;
}) => {
  const i18n = useUserProfileI18n();
  const body = useRandom(i18n.NO_MUTUAL_SERVERS_BODIES);
  return (
    <TabScroller>
      {guilds == null || guilds.length === 0 ? (
        <UserProfileEmptyState heading={i18n.NO_MUTUAL_SERVERS_TITLE} body={body} />
      ) : (
        guilds.map((guild) => (
          <MutualGuildRow
            key={guild.id}
            guild={guild}
            onSelect={onSelectGuild != null ? () => onSelectGuild(guild) : undefined}
          />
        ))
      )}
    </TabScroller>
  );
};

UserProfileMutualGuildsTab.displayName = 'UserProfileMutualGuildsTab';
