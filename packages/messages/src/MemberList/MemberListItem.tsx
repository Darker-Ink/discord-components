import {
  memo,
  useMemo,
  useRef,
  useState,
  type FocusEventHandler,
  type HTMLAttributes,
  type KeyboardEventHandler,
  type MouseEventHandler,
  type Ref,
} from 'react';
import clsx from 'clsx';
import {
  AnimatedAvatar,
  Avatar,
  AvatarSizes,
  Clickable,
  Flex,
  StatusTypes,
  Tooltip,
  tokens,
  useMergeRefs,
  type StatusType,
} from '@discord-mana/components';
import { BoostGemIcon, CrownIcon } from '@discord-mana/icons';
import { DisplayNameEffectDisplayTypes, type DisplayNameStyles } from '../DisplayNameStyles/displayNameStyles';
import {
  useDisplayNameStyles,
  useDisplayNameStylesFont,
  type DisplayNameStylesInput,
} from '../DisplayNameStyles/useDisplayNameStyles';
import { UserNameWithEffects } from '../DisplayNameStyles/UserNameWithEffects';
import { BotTag, BotTagTypes } from '../Message/BotTag';
import { useMessageActions } from '../MessageComponents/MessageActions';
import {
  createResolver,
  useMessageResolvers,
  type APIResolvedChannel,
  type APIResolvedMember,
} from '../MessageComponents/resolvers';
import { getNameplate } from '../Nameplate/Nameplate';
import { NameWithRole } from '../Roles/NameWithRole';
import {
  getEnhancedColorStrings,
  getRoleColorString,
  getRoleColorStrings,
  type RoleColorStrings,
  type RoleStyle,
} from '../Roles/roleColors';
import { ActivityStatus, type ApplicationStream } from '../UserProfile/ActivityStatus';
import { getActivityStreamURL } from '../UserProfile/activities';
import { UserGuildTag } from '../UserProfile/GuildTag';
import { getAvatarDecoration } from '../UserProfile/profile';
import { useProfileAssets } from '../UserProfile/resolvers';
import {
  ActivityTypes,
  type APIActivity,
  type APINameplateData,
  type APIPresence,
  type APIProfileUser,
  type APIUserCollectibles,
} from '../UserProfile/types';
import { UserPopoutContainer } from '../UserProfile/UserPopoutContainer';
import { useDecorationAnimation } from '../UserProfile/UserProfileAvatar';
import { ListItemLayout } from './ListItemLayout';
import { useMemberListI18n } from './memberListI18n';
import placeholderStyles from './ListItemPlaceholder.module.css';
import styles from './MemberListItem.module.css';

const AVATAR_SIZE = 32;
const VERIFIED_BOT_FLAG = 1 << 16;

/** A guild member as the gateway sends it (GUILD_MEMBER_ADD, member list updates). */
export interface APIMemberListMember extends APIResolvedMember {
  premium_since?: string | null;
  /** The server's collectibles, whose nameplate wins over the user's. */
  collectibles?: APIUserCollectibles | null;
}

const OwnerIcon = memo(
  ({
    isOwner,
    lostPermissionTooltipText,
    ownerTooltipText,
  }: {
    isOwner?: boolean;
    lostPermissionTooltipText?: string;
    ownerTooltipText?: string;
  }) => {
    const i18n = useMemberListI18n();
    if (isOwner !== true || lostPermissionTooltipText != null) return null;
    const text = ownerTooltipText ?? i18n.GUILD_OWNER;
    return (
      <Tooltip __unsupportedReactNodeAsText={text}>
        <CrownIcon size="md" color="currentColor" className={clsx(styles.ownerIcon, styles.icon)} aria-label={text} />
      </Tooltip>
    );
  },
);

OwnerIcon.displayName = 'MemberListItemOwnerIcon';

const PremiumIcon = memo(
  ({
    premiumSince,
    onClickPremiumGuildIcon,
  }: {
    premiumSince?: Date | null;
    onClickPremiumGuildIcon?: MouseEventHandler<HTMLElement>;
  }) => {
    const i18n = useMemberListI18n();
    if (premiumSince == null) return null;
    return (
      <Tooltip text={i18n.PREMIUM_GUILD_SUBSCRIPTION_TOOLTIP(premiumSince)} asContainer>
        <Clickable onClick={onClickPremiumGuildIcon} tabIndex={-1}>
          <BoostGemIcon
            color={tokens.unsafe_rawColors.GUILD_BOOSTING_PINK.css}
            className={clsx(styles.premiumIcon, styles.icon)}
          />
        </Clickable>
      </Tooltip>
    );
  },
);

PremiumIcon.displayName = 'MemberListItemPremiumIcon';

const MemberBotTag = memo(({ user }: { user: APIProfileUser }) => {
  const type = user.system === true ? BotTagTypes.SYSTEM_DM : user.bot === true ? BotTagTypes.BOT : null;
  if (type == null) return null;
  const verified = ((user.public_flags ?? user.flags ?? 0) & VERIFIED_BOT_FLAG) !== 0;
  return <BotTag className={styles.botTag} type={type} verified={verified} />;
});

MemberBotTag.displayName = 'MemberListItemBotTag';

const Decorators = memo(
  ({
    user,
    isOwner,
    lostPermissionTooltipText,
    ownerTooltipText,
    premiumSince,
    onClickPremiumGuildIcon,
  }: {
    user: APIProfileUser;
    isOwner?: boolean;
    lostPermissionTooltipText?: string;
    ownerTooltipText?: string;
    premiumSince?: Date | null;
    onClickPremiumGuildIcon?: MouseEventHandler<HTMLElement>;
  }) => (
    <>
      <MemberBotTag user={user} />
      <OwnerIcon
        isOwner={isOwner}
        lostPermissionTooltipText={lostPermissionTooltipText}
        ownerTooltipText={ownerTooltipText}
      />
      <PremiumIcon premiumSince={premiumSince} onClickPremiumGuildIcon={onClickPremiumGuildIcon} />
    </>
  ),
);

Decorators.displayName = 'MemberListItemDecorators';

const MemberName = memo(
  ({
    colorRoleName,
    colorString,
    colorStrings,
    name,
    hideClanTag,
    user,
    guildId,
    displayNameStyles,
    isHovering,
    roleStyle,
  }: {
    colorRoleName?: string;
    colorString: string | null;
    colorStrings: RoleColorStrings | null;
    name: string;
    hideClanTag: boolean;
    user: APIProfileUser;
    guildId: string | null | undefined;
    displayNameStyles: DisplayNameStyles | null;
    isHovering: boolean;
    roleStyle: RoleStyle;
  }) => {
    const displayNameStylesFont = useDisplayNameStylesFont({ displayNameStyles });
    // Outside servers (DMs, group DMs) the whole style shows; in servers only the font, with the role color.
    const showEffects = guildId == null && displayNameStyles != null;
    return (
      <>
        {showEffects ? (
          <UserNameWithEffects
            userName={name}
            displayNameStyles={displayNameStyles}
            effectDisplayType={
              isHovering ? DisplayNameEffectDisplayTypes.ANIMATED : DisplayNameEffectDisplayTypes.STATIC
            }
            loop
          />
        ) : (
          <NameWithRole
            roleStyle={roleStyle}
            roleName={colorRoleName}
            colorString={colorString}
            colorStrings={colorStrings}
            name={name}
            className={styles.name}
            displayNameStylesFont={displayNameStylesFont}
            animateRoleGradient={isHovering}
          />
        )}
        {!hideClanTag && (
          <UserGuildTag primaryGuild={user.primary_guild} disableGuildProfile className={styles.clanTag} />
        )}
      </>
    );
  },
);

MemberName.displayName = 'MemberListItemName';

/** The loading row: a pulsing avatar and name of a random width. */
export const MemberListItemPlaceholder = ({ className }: { className?: string }) => {
  const [maxWidth] = useState(() => `${Math.floor(40 * Math.random()) + 40}%`);
  return (
    <Flex className={clsx(placeholderStyles.placeholder, placeholderStyles.placeholderAnimated, className)}>
      <div className={clsx(placeholderStyles.placeholderAvatar, placeholderStyles.avatarSmall)} />
      <Flex grow={1} className={placeholderStyles.placeholderUsername} style={{ maxWidth }} />
    </Flex>
  );
};

MemberListItemPlaceholder.displayName = 'MemberListItemPlaceholder';

const MemberSubtext = memo(
  ({
    hideSubtext,
    hideTooltip,
    activities,
    status,
    applicationStream,
    voiceChannel,
    user,
    isHoveringOrFocusing,
    hasQuest,
  }: {
    hideSubtext: boolean;
    hideTooltip: boolean;
    activities: APIActivity[] | null | undefined;
    status: StatusType;
    applicationStream: ApplicationStream | null | undefined;
    voiceChannel: APIResolvedChannel | null | undefined;
    user: APIProfileUser;
    isHoveringOrFocusing: boolean;
    hasQuest: boolean;
  }) => {
    const hasSubtext =
      status !== StatusTypes.OFFLINE &&
      status !== StatusTypes.INVISIBLE &&
      (applicationStream != null ||
        voiceChannel != null ||
        (activities ?? []).some((activity) => activity.type !== ActivityTypes.HANG_STATUS));
    if (hideSubtext || !hasSubtext) return null;
    return (
      <ActivityStatus
        user={user}
        activities={activities}
        applicationStream={applicationStream}
        voiceChannel={voiceChannel}
        animateEmoji={isHoveringOrFocusing}
        hasQuest={hasQuest}
        hideTooltip={hideTooltip}
      />
    );
  },
);

MemberSubtext.displayName = 'MemberListItemSubtext';

const isStreamingActivity = (activity: APIActivity) => getActivityStreamURL(activity) != null;

export interface MemberListItemProps {
  /** The member's user; `null` draws the loading placeholder. */
  user: APIProfileUser | null | undefined;
  /** The member (nickname, roles, boosting); `undefined` defers to the `resolveMember` resolver. */
  member?: APIMemberListMember | null;
  /** The user's presence (status, activities, platforms); `undefined` defers to the `getUserPresence` resolver. */
  presence?: APIPresence | null;
  /** The server the list belongs to; its roles color the name and its features allow gradients. */
  guildId?: string | null;
  /** The channel the list belongs to, passed to the popout. */
  channelId?: string | null;
  /** The viewer, so their own typing doesn't fire the typing confetti. */
  currentUser?: APIProfileUser | null;
  /** The name shown; defaults to the member's nickname, then the user's display name. */
  nick?: string | null;
  /** The top colored role's color (hex); defaults to the member's roles through `resolveRole`. */
  colorString?: string | null;
  /** That role's gradient; defaults to the member's roles in servers with `ENHANCED_ROLE_COLORS`. */
  colorStrings?: RoleColorStrings | null;
  /** That role's name, for the role dot's tooltip. */
  colorRoleName?: string;
  /** How role colors show (the client's accessibility setting). */
  roleStyle?: RoleStyle;
  /** Defaults to the presence's status (offline without one). */
  status?: StatusType | null;
  /** Defaults to the presence's activities. */
  activities?: APIActivity[] | null;
  /** The user's screen share, shown in the subtext. */
  applicationStream?: ApplicationStream | null;
  /** The voice channel, stage or call the user is in ("In voice"). */
  voiceChannel?: APIResolvedChannel | null;
  /** Defaults to the presence's platforms (mobile only). */
  isMobile?: boolean;
  /** Defaults to the presence's platforms. */
  isVR?: boolean;
  /** Boosting since; defaults to the member's `premium_since`. */
  premiumSince?: Date | null;
  /** The nameplate behind the row; defaults to the member's, then the user's `collectibles.nameplate`. */
  nameplate?: APINameplateData | null;
  /**
   * The name's font, effect and colors; defaults to the member's, then the user's `display_name_styles`. In servers
   * only the font shows.
   */
  displayNameStyles?: DisplayNameStylesInput;
  isOwner?: boolean;
  ownerTooltipText?: string;
  /** Crosses the name out with this tooltip (members who can't see the channel). */
  lostPermissionTooltipText?: string;
  isTyping?: boolean;
  /** Animates status changes. */
  shouldAnimateStatus?: boolean;
  /** Draws the row as selected; by default it is while its user popout is open. */
  selected?: boolean;
  hideClanTag?: boolean;
  hideSubtext?: boolean;
  hideTooltip?: boolean;
  /** Shows the quests icon in the subtext. */
  hasQuest?: boolean;
  className?: string;
  onClick?: MouseEventHandler<HTMLElement>;
  onMouseDown?: MouseEventHandler<HTMLElement>;
  onKeyDown?: KeyboardEventHandler<HTMLElement>;
  onContextMenu?: MouseEventHandler<HTMLElement>;
  /** Makes the boosting gem clickable. */
  onClickPremiumGuildIcon?: MouseEventHandler<HTMLElement>;
  'aria-controls'?: string;
  'aria-expanded'?: boolean;
  'aria-posinset'?: number;
  'aria-setsize'?: number;
  id?: string;
  tabIndex?: number;
  /** Extra props for the row (list navigation). */
  itemProps?: HTMLAttributes<HTMLElement> & { onFocus?: FocusEventHandler<HTMLElement> };
  ref?: Ref<HTMLElement>;
}

/** Derives the client's member list props from the user, member and presence (and the resolvers). */
const useMemberData = ({
  user,
  member: memberProp,
  presence: presenceProp,
  guildId,
}: Pick<MemberListItemProps, 'user' | 'member' | 'presence' | 'guildId'>) => {
  const resolvers = useMessageResolvers();
  return useMemo(() => {
    if (user == null) return null;
    const resolver = createResolver(resolvers, null);
    const member: APIMemberListMember | null =
      memberProp !== undefined ? memberProp : guildId != null ? resolver.member(user.id) : null;
    const presence = presenceProp !== undefined ? presenceProp : (resolvers.getUserPresence?.(user.id) ?? null);
    const guild = guildId != null ? resolvers.resolveGuild?.(guildId) : null;
    const topRole =
      (member?.roles ?? [])
        .map((id) => resolver.role(id))
        .filter((role) => role != null && getRoleColorString(role) != null)
        .sort((a, b) => (b!.position ?? 0) - (a!.position ?? 0))[0] ?? null;
    const clientStatus = presence?.client_status;
    const status = presence?.status === 'invisible' ? 'offline' : (presence?.status ?? 'offline');
    return {
      member,
      nick: member?.nick ?? null,
      colorString: topRole != null ? getRoleColorString(topRole) : null,
      colorStrings: topRole != null ? getEnhancedColorStrings(guild?.features, getRoleColorStrings(topRole)) : null,
      colorRoleName: topRole?.name,
      status: status as StatusType,
      activities: presence?.activities ?? null,
      isMobile: clientStatus?.mobile === 'online' && clientStatus.desktop !== 'online' && clientStatus.vr !== 'online',
      isVR: clientStatus?.vr === 'online',
      premiumSince: member?.premium_since != null ? new Date(member.premium_since) : null,
      nameplate: getNameplate(user, member),
    };
  }, [user, memberProp, presenceProp, guildId, resolvers]);
};

const MemberListItemInner = ({
  selected = false,
  colorString,
  colorStrings,
  colorRoleName,
  roleStyle = 'username',
  isOwner,
  ownerTooltipText,
  lostPermissionTooltipText,
  isTyping = false,
  nick,
  user,
  member,
  activities,
  applicationStream,
  voiceChannel,
  status,
  shouldAnimateStatus = false,
  isMobile,
  isVR,
  premiumSince,
  nameplate,
  displayNameStyles: displayNameStylesProp,
  guildId,
  className,
  hideClanTag = false,
  hideSubtext = false,
  hideTooltip = false,
  hasQuest = false,
  onMouseDown,
  onKeyDown,
  onClick,
  onContextMenu,
  onClickPremiumGuildIcon,
  'aria-controls': ariaControls,
  'aria-expanded': ariaExpanded,
  'aria-posinset': ariaPosInSet,
  'aria-setsize': ariaSetSize,
  id,
  tabIndex,
  itemProps,
  ref,
}: Omit<MemberListItemProps, 'user' | 'member' | 'presence'> & {
  user: APIProfileUser;
  member: APIMemberListMember | null;
  status: StatusType;
}) => {
  const assets = useProfileAssets();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [avatarHovered, setAvatarHovered] = useState(false);
  const { onFocus, ...restItemProps } = itemProps ?? {};
  const animateAvatar = selected || hovered || avatarHovered;
  const avatarSrc = assets.profileAvatarURL({
    user,
    guildId,
    memberAvatar: member?.avatar,
    canAnimate: animateAvatar,
    size: AVATAR_SIZE,
  });
  const canAnimateDecoration = useDecorationAnimation(avatarHovered, !(selected || hovered));
  const decoration = getAvatarDecoration(user, member);
  const avatarDecorationSrc =
    decoration != null
      ? assets.avatarDecorationURL({ decoration, canAnimate: canAnimateDecoration, size: AVATAR_SIZE * 1.2 })
      : null;
  const isOffline = status === StatusTypes.OFFLINE;
  const avatarStatus = isOffline
    ? undefined
    : (activities ?? []).some(isStreamingActivity)
      ? StatusTypes.STREAMING
      : status;
  const AvatarComponent = shouldAnimateStatus ? AnimatedAvatar : Avatar;
  const name = nick ?? user.global_name ?? user.username;
  const displayNameStyles = useDisplayNameStyles(user, member, displayNameStylesProp);
  const nameContent = (
    <MemberName
      colorRoleName={colorRoleName}
      colorString={colorString ?? null}
      colorStrings={colorStrings ?? null}
      name={name}
      hideClanTag={hideClanTag}
      user={user}
      guildId={guildId}
      displayNameStyles={displayNameStyles}
      isHovering={hovered}
      roleStyle={roleStyle}
    />
  );
  return (
    <ListItemLayout
      ref={ref}
      selected={selected}
      className={clsx(styles.member, className, { [styles.offline!]: isOffline && !selected })}
      innerClassName={styles.memberInner}
      onClick={onClick}
      onKeyDown={onKeyDown}
      onMouseDown={onMouseDown}
      onContextMenu={onContextMenu}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onBlur={() => setFocused(false)}
      hovered={hovered}
      nameplate={nameplate}
      name={
        lostPermissionTooltipText == null ? (
          <span className={styles.username}>{nameContent}</span>
        ) : (
          <Tooltip text={lostPermissionTooltipText}>
            <span className={clsx(styles.username, styles.lostPermission)}>{nameContent}</span>
          </Tooltip>
        )
      }
      avatar={
        <AvatarComponent
          onMouseEnter={() => setAvatarHovered(true)}
          onMouseLeave={() => setAvatarHovered(false)}
          size={AvatarSizes.SIZE_32}
          src={avatarSrc}
          isMobile={isMobile}
          isVR={isVR}
          isTyping={isTyping}
          status={avatarStatus}
          aria-label={user.username}
          statusTooltip
          avatarDecoration={avatarDecorationSrc}
        />
      }
      subText={
        <MemberSubtext
          hideSubtext={hideSubtext}
          hideTooltip={hideTooltip}
          activities={activities}
          status={status}
          applicationStream={applicationStream}
          voiceChannel={voiceChannel}
          user={user}
          isHoveringOrFocusing={hovered || focused}
          hasQuest={hasQuest}
        />
      }
      decorators={
        <Decorators
          user={user}
          isOwner={isOwner}
          lostPermissionTooltipText={lostPermissionTooltipText}
          ownerTooltipText={ownerTooltipText}
          premiumSince={premiumSince}
          onClickPremiumGuildIcon={onClickPremiumGuildIcon}
        />
      }
      aria-controls={ariaControls}
      aria-expanded={ariaExpanded}
      aria-setsize={ariaSetSize}
      aria-posinset={ariaPosInSet}
      id={id}
      tabIndex={tabIndex}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      focusProps={{ offset: { top: 4, bottom: 4, left: 4, right: 4 } }}
      {...restItemProps}
    />
  );
};

MemberListItemInner.displayName = 'MemberListItemInner';

/**
 * A member in a server's member list: avatar with status and decoration, the name in its role color with the server
 * tag, app tag, owner crown and boosting gem, and the activity or custom status under it. Offline members are
 * dimmed. Clicking opens the built-in user popout when the resolvers have `getUserProfile` (or the actions
 * `renderUserPopout`); `onClick` is called as well.
 */
export const MemberListItem = ({ ref: refProp, ...props }: MemberListItemProps) => {
  const { user, guildId = null, channelId = null, selected: selectedProp, onClick, onMouseDown } = props;
  const data = useMemberData(props);
  const resolvers = useMessageResolvers();
  const { renderUserPopout } = useMessageActions();
  const rowRef = useRef<HTMLElement>(null);
  const ref = useMergeRefs<HTMLElement>(rowRef, refProp);
  if (user == null || data == null)
    return <MemberListItemPlaceholder className={clsx(styles.placeholder, styles.member)} />;
  const innerProps = {
    ...props,
    nick: props.nick !== undefined ? props.nick : data.nick,
    colorString: props.colorString !== undefined ? props.colorString : data.colorString,
    colorStrings: props.colorStrings !== undefined ? props.colorStrings : data.colorStrings,
    colorRoleName: props.colorRoleName ?? data.colorRoleName,
    status: (props.status ?? data.status) as StatusType,
    activities: props.activities !== undefined ? props.activities : data.activities,
    isMobile: props.isMobile ?? data.isMobile,
    isVR: props.isVR ?? data.isVR,
    premiumSince: props.premiumSince !== undefined ? props.premiumSince : data.premiumSince,
    nameplate: props.nameplate !== undefined ? props.nameplate : data.nameplate,
    user,
    member: data.member,
  };
  const hasPopout = resolvers.getUserProfile != null || renderUserPopout != null;
  if (!hasPopout) return <MemberListItemInner {...innerProps} ref={ref} />;
  return (
    <UserPopoutContainer
      user={user}
      guildId={guildId}
      channelId={channelId}
      targetElementRef={rowRef}
      position="left"
      spacing={16}
      renderPopout={
        renderUserPopout != null
          ? ({ closePopout }) => renderUserPopout({ user, guildId, channelId, closePopout })
          : undefined
      }
    >
      {({ onClick: togglePopout, onMouseDown: popoutMouseDown, ...triggerProps }, { isShown }) => (
        <MemberListItemInner
          {...innerProps}
          ref={ref}
          {...triggerProps}
          selected={selectedProp ?? isShown}
          onClick={(event) => {
            onClick?.(event);
            togglePopout();
          }}
          onMouseDown={(event) => {
            onMouseDown?.(event);
            if (isShown) event.stopPropagation();
            else popoutMouseDown?.();
          }}
        />
      )}
    </UserPopoutContainer>
  );
};

MemberListItem.displayName = 'MemberListItem';
