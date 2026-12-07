import { useCallback, useMemo, type MouseEvent } from 'react';
import clsx from 'clsx';
import { Clickable, Heading, Text, Tooltip } from '@discord-mana/components';
import { GUILD_TAG_BADGES, type GuildTagBadgePreset } from '@discord-mana/icons/artwork';
import { GuildTagChip, type GuildTagBadgeValue } from '../UserProfile/GuildTag';
import { GuildHeaderBadge } from './GuildBadge';
import type { GuildProfileRecord } from './guildProfileUtils';
import { useGuildProfileActions } from './GuildProfileActions';
import { useGuildProfileI18n } from './guildProfileI18n';
import styles from './GuildProfileHeader.module.css';

const DISCORD_EPOCH = 1420070400000n;

const getSnowflakeDate = (id: string) => {
  try {
    return new Date(Number((BigInt(id) >> 22n) + DISCORD_EPOCH));
  } catch {
    return null;
  }
};

const GuildName = ({
  profile,
  isMember,
  disableGuildNameClick,
  guildNameId,
}: {
  profile: GuildProfileRecord;
  isMember: boolean;
  disableGuildNameClick?: boolean;
  guildNameId?: string;
}) => {
  const { onGoToGuild } = useGuildProfileActions();
  const handleClick = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      if (!isMember) return;
      event.stopPropagation();
      void onGoToGuild?.(profile.id);
    },
    [isMember, onGoToGuild, profile.id],
  );
  const name = (
    <Tooltip text={profile.name} overflowOnly>
      <Heading id={guildNameId} className={styles.guildName} variant="heading-sm/semibold" color="text-strong">
        {profile.name}
      </Heading>
    </Tooltip>
  );
  if (!isMember || disableGuildNameClick === true || onGoToGuild == null) return name;
  return (
    <Clickable className={styles.guildNameContainer} onClick={handleClick}>
      {name}
    </Clickable>
  );
};

GuildName.displayName = 'GuildProfileName';

/** The tag's badge: its preset when the client bundles it, else the uploaded image. */
export const getGuildProfileTagBadge = (profile: GuildProfileRecord): string | GuildTagBadgeValue | undefined =>
  profile.badge != null && profile.badge in GUILD_TAG_BADGES
    ? {
        preset: profile.badge as GuildTagBadgePreset,
        primaryColor: profile.badgeColorPrimary,
        secondaryColor: profile.badgeColorSecondary,
      }
    : (profile.badgeHash ?? undefined);

const ServerTag = ({ profile }: { profile: GuildProfileRecord }) => (
  <GuildTagChip
    className={styles.serverTag}
    guildId={profile.id}
    guildTag={profile.tag ?? ''}
    guildBadge={getGuildProfileTagBadge(profile)}
  />
);

ServerTag.displayName = 'GuildProfileServerTag';

export interface GuildMemberCountsProps {
  onlineCount: number;
  memberCount: number;
  className?: string;
  highContrast?: boolean;
}

/** "N Online" and "N Members", each after its status dot. */
export const GuildMemberCounts = ({
  onlineCount,
  memberCount,
  className,
  highContrast = false,
}: GuildMemberCountsProps) => {
  const i18n = useGuildProfileI18n();
  return (
    <div className={clsx(styles.members, className)}>
      <div className={styles.memberCount}>
        <div className={styles.dotOnline} />
        <Text variant="body-sm/normal" color={highContrast ? 'text-default' : 'text-subtle'}>
          {i18n.MEMBERS_ONLINE(onlineCount)}
        </Text>
      </div>
      <div className={styles.memberCount}>
        <div className={clsx(styles.dot, highContrast && styles.dotHighContrast)} />
        <Text variant="body-sm/normal" color={highContrast ? 'text-default' : 'text-subtle'}>
          {i18n.MEMBERS(memberCount)}
        </Text>
      </div>
    </div>
  );
};

GuildMemberCounts.displayName = 'GuildMemberCounts';

export interface GuildProfileHeaderProps {
  profile: GuildProfileRecord;
  /** The viewer is a member: the name goes to the server (with `onGoToGuild`). */
  isMember?: boolean;
  disableGuildNameClick?: boolean;
  guildNameId?: string;
}

/** The server's name, badge and tag, its member counts and when it was created. */
export const GuildProfileHeader = ({
  profile,
  isMember = false,
  disableGuildNameClick,
  guildNameId,
}: GuildProfileHeaderProps) => {
  const i18n = useGuildProfileI18n();
  const createdAt = getSnowflakeDate(profile.id);
  const createdAtDate = createdAt != null && !isNaN(createdAt.getTime()) ? i18n.CREATED_AT_DATE(createdAt) : null;
  const badge = useMemo(() => <GuildHeaderBadge guild={profile} isMember={isMember} />, [profile, isMember]);
  return (
    <div className={styles.header}>
      <div className={styles.nameContainer}>
        <GuildName
          profile={profile}
          isMember={isMember}
          disableGuildNameClick={disableGuildNameClick}
          guildNameId={guildNameId}
        />
        {badge}
        {profile.tag != null && profile.tag !== '' && <ServerTag profile={profile} />}
      </div>
      <GuildMemberCounts onlineCount={profile.onlineCount} memberCount={profile.memberCount} />
      <div className={styles.established}>
        <Text variant="body-sm/normal" color="text-subtle">
          {i18n.ESTABLISHED(createdAtDate ?? '')}
        </Text>
      </div>
    </div>
  );
};

GuildProfileHeader.displayName = 'GuildProfileHeader';
