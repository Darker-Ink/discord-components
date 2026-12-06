import { useContext, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import {
  AccessibilityPreferencesContext,
  Clickable,
  GuildIconSizes,
  H,
  Heading,
  HeadingLevel,
  HiddenVisually,
  StackedAvatars,
  StackedGuildIcons,
  Text,
  TextButton,
  Tooltip,
  tokens,
  type GuildIconGuild,
  type StackedAvatarsUser,
  type TextColor,
  type TextVariant,
} from '@discord-mana/components';
import { ChevronSmallLeftIcon, PaperIcon, PaperPlusIcon } from '@discord-mana/icons';
import { useRenderMarkdown } from '../Message/markdown';
import type { APIResolvedRole } from '../MessageComponents/resolvers';
import markupStyles from '../markup/markup.module.css';
import { intToHex } from './colors';
import { useProfileAssets } from './resolvers';
import type { APIProfileGuild, APIProfileUser } from './types';
import { useUserProfileI18n } from './userProfileI18n';
import bioStyles from './BioSection.module.css';
import mutualsStyles from './MutualsSection.module.css';
import noteStyles from './NoteButton.module.css';
import sectionStyles from './ProfileSection.module.css';
import roleGradientStyles from './RoleGradient.module.css';
import roleStyles from './RoleList.module.css';

export interface UserProfileSectionProps {
  heading: string;
  headingClassName?: string;
  headingVariant?: TextVariant;
  headingColor?: TextColor;
  /** Keeps the heading for screen readers only. */
  hideHeading?: boolean;
  introText?: ReactNode;
  className?: string;
  children?: ReactNode;
}

/** A labelled section of a profile (bio, roles, member since). */
export const UserProfileSection = ({
  heading,
  headingClassName,
  headingVariant = 'body-xs/semibold',
  headingColor = 'text-default',
  hideHeading = false,
  introText,
  className,
  children,
}: UserProfileSectionProps) => {
  const headingId = useId();
  return (
    <section className={clsx(sectionStyles.section, className)} aria-labelledby={headingId}>
      {hideHeading ? (
        <HiddenVisually>
          <H id={headingId}>{heading}</H>
        </HiddenVisually>
      ) : (
        <div className={sectionStyles.headings}>
          <div className={sectionStyles.header} style={{ color: `var(--${headingColor})` }}>
            <Heading variant={headingVariant} color="currentColor" className={headingClassName} id={headingId}>
              {heading}
            </Heading>
          </div>
          {introText != null && <Text variant="body-xs/normal">{introText}</Text>}
        </div>
      )}
      <HeadingLevel>{children}</HeadingLevel>
    </section>
  );
};

UserProfileSection.displayName = 'UserProfileSection';

export type UserProfileModalTabSection = 'USER_INFO' | 'ACTIVITY' | 'MUTUAL_GUILDS' | 'MUTUAL_FRIENDS' | 'BOT_INFO';

export interface UserProfileMutualsProps {
  mutualFriends: APIProfileUser[] | null | undefined;
  mutualGuilds: GuildIconGuild[] | null | undefined;
  className?: string;
  /** Opens the full profile at the mutual friends or servers tab. */
  onOpenProfile?: (tabSection: UserProfileModalTabSection) => void;
}

/** Mutual friends' avatars and mutual servers' icons with their counts. */
export const UserProfileMutuals = ({
  mutualFriends,
  mutualGuilds,
  className,
  onOpenProfile,
}: UserProfileMutualsProps) => {
  const i18n = useUserProfileI18n();
  const assets = useProfileAssets();
  const hasFriends = mutualFriends != null && mutualFriends.length > 0;
  const hasGuilds = mutualGuilds != null && mutualGuilds.length > 0;
  if (!hasFriends && !hasGuilds) return null;
  const variant = hasFriends && hasGuilds ? 'body-xs/normal' : 'body-sm/normal';
  const friends: StackedAvatarsUser[] = (mutualFriends ?? []).map((friend) => ({
    id: friend.id,
    username: friend.username,
    global_name: friend.global_name,
    getAvatarURL: (_guildId, size) => assets.avatarURL(friend, size),
  }));
  return (
    <div className={clsx(mutualsStyles.mutuals, className)}>
      {hasFriends && (
        <Clickable className={mutualsStyles.section} onClick={() => onOpenProfile?.('MUTUAL_FRIENDS')}>
          <StackedAvatars maxUsers={3} users={friends} size="SIZE_16" hideOverflowCount aria-hidden />
          <Text className={mutualsStyles.text} variant={variant} color="interactive-text-default">
            {i18n.MUTUAL_FRIENDS_COUNT(mutualFriends.length)}
          </Text>
        </Clickable>
      )}
      {hasFriends && hasGuilds && <div aria-hidden="true" className={mutualsStyles.spacer} />}
      {hasGuilds && (
        <Clickable className={mutualsStyles.section} onClick={() => onOpenProfile?.('MUTUAL_GUILDS')}>
          {!hasFriends && (
            <StackedGuildIcons
              maxGuilds={3}
              guilds={mutualGuilds}
              size={GuildIconSizes.SMOL}
              hideOverflowCount
              disableGuildNameTooltip
            />
          )}
          <Text className={mutualsStyles.text} variant={variant} color="interactive-text-default">
            {i18n.MUTUAL_SERVERS_COUNT(mutualGuilds.length)}
          </Text>
        </Clickable>
      )}
    </div>
  );
};

UserProfileMutuals.displayName = 'UserProfileMutuals';

/** Bio text, rendered with the profile-bio markdown rules (`renderMarkdown` kind `profile-bio`). */
export const UserBio = ({
  userBio,
  className,
  textColor,
}: {
  userBio: string;
  className?: string;
  /** The text's default color when left out. */
  textColor?: TextColor;
}) => {
  const renderMarkdown = useRenderMarkdown();
  return (
    <div className={clsx(markupStyles.markup, bioStyles.bio, className)}>
      <Text variant="body-sm/normal" color={textColor} className={bioStyles.bioText}>
        {renderMarkdown(userBio, { kind: 'profile-bio' })}
      </Text>
    </div>
  );
};

UserBio.displayName = 'UserBio';

// Taller bios are clamped, with a View Full Bio button.
const MAX_BIO_HEIGHT = 57.75;

export interface UserProfileBioSectionProps {
  userBio: string | null | undefined;
  /** Opens the full profile (View Full Bio). */
  onOpenProfile?: () => void;
  hidePersonalInformation?: boolean;
}

/** The popout's bio: a few lines at most, with View Full Bio for longer ones. */
export const UserProfileBioSection = ({
  userBio,
  onOpenProfile,
  hidePersonalInformation = false,
}: UserProfileBioSectionProps) => {
  const i18n = useUserProfileI18n();
  const [overflowing, setOverflowing] = useState(false);
  const [truncated, setTruncated] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (element == null) return;
    setOverflowing(!truncated && element.scrollHeight - element.clientHeight > 1);
    if (element.getBoundingClientRect().height > MAX_BIO_HEIGHT) setTruncated(true);
  }, [userBio, truncated]);
  if (hidePersonalInformation || userBio == null || userBio === '') return null;
  const showViewFullBio = overflowing || truncated;
  return (
    <UserProfileSection heading={i18n.BIO} hideHeading>
      <div
        ref={ref}
        className={clsx(
          bioStyles.descriptionClamp,
          truncated && bioStyles.truncated,
          showViewFullBio && bioStyles.maxBioHeight,
        )}
        onBlur={(event) => {
          const element = ref.current;
          if (element == null || element.contains(event.relatedTarget as Node | null)) return;
          if (element.querySelector('[aria-expanded="true"][aria-controls]') == null) element.scrollTop = 0;
        }}
      >
        <UserBio userBio={userBio} textColor="text-strong" />
      </div>
      {showViewFullBio && (
        <div className={bioStyles.viewFullBio}>
          <TextButton
            textVariant="body-xs/normal"
            variant="secondary"
            text={i18n.VIEW_FULL_BIO}
            onClick={onOpenProfile}
            disabled={onOpenProfile == null}
          />
        </div>
      )}
    </UserProfileSection>
  );
};

UserProfileBioSection.displayName = 'UserProfileBioSection';

const PRIMARY_300 = tokens.unsafe_rawColors.PRIMARY_300.resolve({ saturation: 1 }).hex();

// Roles past what fits on the first lines are counted on a "+N" button.
const ROLE_ROW_WIDTH = 268;
const ROLE_GAP = 4;

const RoleCircle = ({ role, enhancedColors }: { role: APIResolvedRole; enhancedColors: boolean }) => {
  const { reducedMotion } = useContext(AccessibilityPreferencesContext);
  const color = role.color !== 0 ? intToHex(role.color) : PRIMARY_300;
  const colors = enhancedColors ? role.colors : null;
  const gradient = colors != null && colors.secondary_color != null;
  if (!gradient)
    return (
      <span
        className={clsx(roleStyles.roleCircle, roleStyles.desaturateUserColors)}
        style={{ backgroundColor: color }}
      />
    );
  const primary = intToHex(colors.primary_color);
  return (
    <span
      className={clsx(
        roleStyles.roleCircle,
        roleStyles.desaturateUserColors,
        colors.tertiary_color != null ? roleGradientStyles.threeColorGradient : roleGradientStyles.twoColorGradient,
        !reducedMotion.enabled && roleGradientStyles.gradientDotAnimation,
      )}
      style={
        {
          '--custom-gradient-color-1': primary,
          '--custom-gradient-color-2': intToHex(colors.secondary_color!),
          '--custom-gradient-color-3': colors.tertiary_color != null ? intToHex(colors.tertiary_color) : primary,
        } as React.CSSProperties
      }
    />
  );
};

RoleCircle.displayName = 'RoleCircle';

const RolePill = ({
  role,
  enhancedColors,
  itemRef,
  style,
}: {
  role: APIResolvedRole;
  enhancedColors: boolean;
  itemRef?: (element: HTMLDivElement | null) => void;
  style?: React.CSSProperties;
}) => (
  <div ref={itemRef} className={roleStyles.role} style={style}>
    <RoleCircle role={role} enhancedColors={enhancedColors} />
    <Tooltip text={role.name} overflowOnly ariaHidden>
      <Text variant="body-xs/normal" color="text-default" className={roleStyles.roleName}>
        {role.name}
      </Text>
    </Tooltip>
  </div>
);

RolePill.displayName = 'RolePill';

const measure = (element: HTMLElement | null) => {
  if (element == null) return 0;
  const { width } = element.getBoundingClientRect();
  return width > 0 ? width + ROLE_GAP : 0;
};

export interface UserProfileRoleListProps {
  guild: APIProfileGuild;
  /** The member's roles, highest first. */
  roles: APIResolvedRole[];
  className?: string;
}

/** A member's roles as pills: two lines of them, then a "+N" button that shows the rest. */
export const UserProfileRoleList = ({ guild, roles, className }: UserProfileRoleListProps) => {
  const i18n = useUserProfileI18n();
  const items = useRef<Record<string, HTMLDivElement>>({});
  const [visible, setVisible] = useState(roles);
  const [lastWidth, setLastWidth] = useState(ROLE_ROW_WIDTH);
  const [expanded, setExpanded] = useState(false);
  const overflowRef = useRef<HTMLElement>(null);
  const passes = useRef(0);
  const enhancedColors = guild.features?.includes('ENHANCED_ROLE_COLORS') === true;
  useLayoutEffect(() => {
    passes.current = 0;
  }, [roles]);
  useLayoutEffect(() => {
    if (expanded) return;
    const secondLineWidth = ROLE_ROW_WIDTH - measure(overflowRef.current);
    const fitting: APIResolvedRole[] = [];
    for (let line = 0; line < 2; line++) {
      const lineWidth = line === 1 ? secondLineWidth : ROLE_ROW_WIDTH;
      let used = 0;
      for (let index = fitting.length; index < roles.length; index++) {
        const role = roles[index]!;
        const element = items.current[role.id];
        if (element == null) {
          if (passes.current === 0) fitting.push(role);
          continue;
        }
        const width = Math.min(element.getBoundingClientRect().width, lineWidth);
        if (used + width > lineWidth) break;
        used += width + ROLE_GAP;
        fitting.push(role);
      }
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVisible((current) =>
      fitting.length !== current.length || fitting.some((role, index) => role.id !== current[index]?.id)
        ? fitting
        : current,
    );
    setLastWidth(secondLineWidth);
    passes.current++;
  }, [roles, visible, expanded]);
  if (roles.length === 0) return null;
  const shown = expanded ? roles : visible;
  const overflowCount = roles.length - visible.length;
  return (
    <div className={clsx(roleStyles.roleListContainer, className)}>
      <ul className={roleStyles.listContentsStatic} aria-label={i18n.ROLES}>
        {shown.map((role, index) => (
          <li key={role.id}>
            <RolePill
              role={role}
              enhancedColors={enhancedColors}
              itemRef={(element) => {
                if (element != null) items.current[role.id] = element;
                else delete items.current[role.id];
              }}
              style={{ maxWidth: expanded || index !== visible.length - 1 ? ROLE_ROW_WIDTH : lastWidth }}
            />
          </li>
        ))}
      </ul>
      {overflowCount > 0 && (
        <Tooltip text={expanded ? i18n.COLLAPSE_ROLES : i18n.VIEW_ALL_ROLES} ariaHidden>
          <Clickable
            innerRef={overflowRef}
            aria-label={expanded ? i18n.COLLAPSE_ROLES : i18n.VIEW_MORE(overflowCount)}
            onClick={() => setExpanded(!expanded)}
            className={clsx(roleStyles.pillButton, !expanded && roleStyles.expandButton)}
          >
            {expanded ? (
              <ChevronSmallLeftIcon size="xs" color="currentColor" />
            ) : (
              <Text variant="body-xs/normal" color="none">{`+${overflowCount}`}</Text>
            )}
          </Clickable>
        </Tooltip>
      )}
    </div>
  );
};

UserProfileRoleList.displayName = 'UserProfileRoleList';

export interface UserProfileNoteButtonProps {
  note: string | null | undefined;
  /** Shown while the profile is hovered or focused. */
  isVisible?: boolean;
  onClick?: () => void;
}

/** The note icon after the display name; its tooltip shows the note. */
export const UserProfileNoteButton = ({ note, isVisible = false, onClick }: UserProfileNoteButtonProps) => {
  const i18n = useUserProfileI18n();
  const hasNote = note != null && note !== '';
  const Icon = hasNote ? PaperIcon : PaperPlusIcon;
  return (
    <Tooltip asContainer text={hasNote ? note : i18n.ADD_NOTE} ariaHidden={!hasNote}>
      <Clickable
        aria-label={hasNote ? i18n.EDIT_NOTE : i18n.ADD_NOTE}
        onClick={onClick}
        className={clsx(noteStyles.button, isVisible && noteStyles.visible)}
      >
        <Icon size="xs" color="currentColor" />
      </Clickable>
    </Tooltip>
  );
};

UserProfileNoteButton.displayName = 'UserProfileNoteButton';
