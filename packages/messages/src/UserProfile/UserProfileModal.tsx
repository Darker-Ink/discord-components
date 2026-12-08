import { useId, useMemo, useRef, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import {
  Button,
  Clickable,
  EditableText,
  H,
  HeadingLevel,
  HiddenVisually,
  Menu,
  MenuGroup,
  MenuItem,
  ModalRoot,
  ModalTransitionState,
  Popout,
  ScrollerThin,
  Text,
  Tooltip,
  getThemeClassName,
  type ModalTransitionStateValue,
} from '@discord-mana/components';
import { ChatIcon, WarningIcon, MoreHorizontalIcon, UserPlusIcon, XSmallIcon } from '@discord-mana/icons';
import { UserProfileConnections } from './ConnectedAccounts';
import { UserProfileCustomStatus } from './CustomStatusBubble';
import { UserProfileBadges } from './ProfileBadges';
import { UserBio, UserProfileRoleList, UserProfileSection, type UserProfileModalTabSection } from './ProfileSections';
import { useMessageResolvers } from '../MessageComponents/resolvers';
import { getUserDisplayName } from './profile';
import { useProfileAssets } from './resolvers';
import { USER_PROFILE_SPECS, UserProfileThemeTypes, useProfileThemeColors, useProfileThemeStyle } from './theme';
import { RelationshipTypes, type APIActivity, type APIProfileFrameLayer, type APIProfileUser } from './types';
import { UserBanner } from './UserBanner';
import type { UserPopoutMessageInputProps } from './UserPopout';
import { useOpenUserProfileModal } from './openUserProfileModal';
import { UserProfileAvatar } from './UserProfileAvatar';
import { useUserProfileActions } from './UserProfileActions';
import { useUserProfileI18n } from './userProfileI18n';
import { ProfileEffects } from './ProfileEffects';
import { ProfileFrame, getProfileFrameStyle, useProfileFrameFadeIn } from './ProfileFrame';
import { useHoverOrFocus } from './useHoverOrFocus';
import { UserProfileThemeContainer } from './UserProfileThemeContainer';
import { UserProfileUsernameSection } from './UsernameSection';
import {
  isNonUserBot,
  normalizePresence,
  pickUserProfileDataProps,
  useUserProfileData,
  type UserProfileData,
  type UserProfileDataProps,
} from './useUserProfileData';
import { getLiveActivities } from './activities';
import { UserProfileActivityCard } from './UserProfileActivityCard';
import {
  UserProfileEmptyState,
  UserProfileMutualFriendsTab,
  UserProfileMutualGuildsTab,
  type UserProfileMutualFriend,
  type UserProfileMutualGuild,
} from './UserProfileMutuals';
import activityTabStyles from './ActivityTab.module.css';
import noteStyles from './NoteField.module.css';
import scrimStyles from './ProfileScrim.module.css';
import emptyStyles from './EmptyActivity.module.css';
import noticeStyles from './ProfileNotice.module.css';
import tabBarStyles from './TabBar.module.css';
import styles from './UserProfileModal.module.css';
import rootStyles from './UserProfileModalRoot.module.css';
import tabStyles from './UserProfileModalTabs.module.css';
import { UserProfileWidgetsTab } from './ProfileWidgets/UserProfileWidgets';
import { ProfileWidgetDataContext } from './widgets';

const THEME_TYPE = UserProfileThemeTypes.MODAL_V2;

/** The notice a profile shows when parts of it couldn't be loaded. */
export const UserProfileFetchErrorNotice = () => {
  const i18n = useUserProfileI18n();
  return (
    <div className={noticeStyles.container}>
      <div className={noticeStyles.content}>
        <div className={noticeStyles.icon}>
          <WarningIcon size="custom" width={18} height={18} color="var(--icon-feedback-warning)" />
        </div>
        <Text variant="body-sm/semibold" color="text-strong">
          {i18n.UNABLE_TO_LOAD_PROFILE}
        </Text>
      </div>
    </div>
  );
};

UserProfileFetchErrorNotice.displayName = 'UserProfileFetchErrorNotice';

const ModalButtons = ({
  data,
  isCurrentUser,
  onSendMessage,
}: {
  data: UserProfileData;
  isCurrentUser: boolean;
  onSendMessage?: () => void;
}) => {
  const i18n = useUserProfileI18n();
  const actions = useUserProfileActions();
  const moreRef = useRef<HTMLButtonElement>(null);
  const { user, relationshipType } = data;
  const [adding, setAdding] = useState(false);
  if (isCurrentUser) return null;
  const canAddFriend =
    user.bot !== true &&
    actions.onAddFriend != null &&
    (relationshipType == null || relationshipType === RelationshipTypes.NONE);
  const menuItems = [
    actions.onInviteToServer != null && (
      <MenuItem
        key="invite"
        id="invite-to-server"
        label={i18n.INVITE_TO_SERVER}
        action={() => actions.onInviteToServer?.(user)}
      />
    ),
    actions.onIgnore != null && (
      <MenuItem key="ignore" id="ignore" label={i18n.IGNORE} action={() => actions.onIgnore?.(user)} />
    ),
    actions.onBlock != null && (
      <MenuItem key="block" id="block" label={i18n.BLOCK} color="danger" action={() => actions.onBlock?.(user)} />
    ),
    actions.onCopyUserId != null && (
      <MenuItem key="copy" id="copy-user-id" label={i18n.COPY_USER_ID} action={() => actions.onCopyUserId?.(user)} />
    ),
  ].filter(Boolean);
  return (
    <div className={styles.profileButtons}>
      {canAddFriend && (
        <Button
          variant="primary"
          size="sm"
          icon={UserPlusIcon}
          text={i18n.ADD_FRIEND}
          loading={adding}
          onClick={async () => {
            setAdding(true);
            try {
              await actions.onAddFriend?.(user);
            } finally {
              setAdding(false);
            }
          }}
        />
      )}
      {onSendMessage != null && (
        <Tooltip text={i18n.MESSAGE} asContainer ariaHidden>
          <Button variant="secondary" size="sm" icon={ChatIcon} aria-label={i18n.MESSAGE} onClick={onSendMessage} />
        </Tooltip>
      )}
      {menuItems.length > 0 && (
        <Popout
          targetElementRef={moreRef}
          renderPopout={({ closePopout }) => (
            <Menu
              navId="user-profile-overflow-menu"
              aria-label={i18n.PROFILE_ACTIONS}
              onClose={closePopout}
              onSelect={undefined}
            >
              <MenuGroup>{menuItems}</MenuGroup>
            </Menu>
          )}
        >
          {(props) => (
            <Tooltip text={i18n.MORE} asContainer ariaHidden>
              <Button
                variant="secondary"
                size="sm"
                icon={MoreHorizontalIcon}
                aria-label={i18n.MORE}
                buttonRef={moreRef}
                onClick={props.onClick as () => void}
                aria-expanded={props['aria-expanded']}
              />
            </Tooltip>
          )}
        </Popout>
      )}
    </div>
  );
};

ModalButtons.displayName = 'UserProfileModalButtons';

const NoteSection = ({ data }: { data: UserProfileData }) => {
  const i18n = useUserProfileI18n();
  const actions = useUserProfileActions();
  const [edited, setEdited] = useState<string>();
  const note = edited ?? data.note ?? '';
  // Without `onUpdateNote` the note can't be written, so an empty one isn't shown.
  if (actions.onUpdateNote == null && note === '') return null;
  return (
    <UserProfileSection
      heading={i18n.NOTE}
      headingVariant="body-xs/medium"
      headingColor="text-subtle"
      className={styles.section}
    >
      <div className={clsx(noteStyles.container, styles.note)}>
        <EditableText
          value={note}
          onCommit={(value) => {
            if (value === note) return;
            setEdited(value);
            void actions.onUpdateNote?.(data.user, value);
          }}
          autoComplete="off"
          defaultDirty
          hideLabel
          multiline
          paddingBlock="md"
          scrollIntoViewOnFocus
          readOnly={actions.onUpdateNote == null}
          preview={
            note.length > 0 ? (
              <Text variant="body-sm/normal" color="text-default">
                {note}
              </Text>
            ) : null
          }
          label={i18n.NOTE_LABEL}
          placeholder={i18n.NOTE_PLACEHOLDER}
          maxLength={256}
        />
      </div>
    </UserProfileSection>
  );
};

NoteSection.displayName = 'UserProfileModalNoteSection';

const ProfileColumn = ({
  data,
  isCurrentUser,
  guildId,
  showNote,
  showStatus,
  onSendMessage,
  hasEntered,
  fadeInProfileFrame,
}: {
  data: UserProfileData;
  showNote: boolean;
  showStatus: boolean;
  isCurrentUser: boolean;
  guildId: string | null;
  onSendMessage?: () => void;
  hasEntered: boolean;
  fadeInProfileFrame: boolean;
}) => {
  const i18n = useUserProfileI18n();
  const assets = useProfileAssets();
  const actions = useUserProfileActions();
  const { user, displayProfile } = data;
  // Without a server profile the modal shows the main one: no nickname and no roles.
  const serverProfile = displayProfile?.guildId != null;
  const avatarSize = USER_PROFILE_SPECS[THEME_TYPE]!.avatarSize;
  const avatarSrc = assets.profileAvatarURL({
    user,
    guildId: displayProfile?.guildId,
    memberAvatar: data.member?.avatar,
    canAnimate: false,
    size: avatarSize,
  });
  const connections = data.profile?.connected_accounts ?? [];
  const { isHoveringOrFocusing, handlers } = useHoverOrFocus();
  return (
    <main className={styles.profile} aria-busy={false} {...handlers}>
      <div className={styles.profileHeader}>
        <div className={styles.profileHeaderBannerContainer}>
          <UserBanner userId={user.id} displayProfile={displayProfile} avatarSrc={avatarSrc} themeType={THEME_TYPE} />
        </div>
        <UserProfileAvatar
          user={user}
          displayProfile={displayProfile}
          guildId={guildId}
          member={data.member}
          presence={data.presence}
          showStatus={showStatus}
          avatarDecorationOverride={data.avatarDecoration}
          avatarSize={avatarSize}
          onOpenAvatar={
            actions.onOpenAvatar != null && avatarSrc != null
              ? () => actions.onOpenAvatar?.(user, avatarSrc)
              : undefined
          }
        />
        {!isNonUserBot(user) && (
          <UserProfileCustomStatus
            user={user}
            displayName={data.displayName}
            emoji={data.customStatus?.emoji}
            state={data.customStatus?.state}
            isCurrentUser={isCurrentUser}
            themeType={THEME_TYPE}
            disableToolbar={user.bot === true}
            hasEntered={hasEntered}
          />
        )}
      </div>
      <ScrollerThin fade className={styles.profileBody}>
        <div>
          <UserProfileUsernameSection
            user={user}
            displayName={serverProfile ? data.displayName : getUserDisplayName(user)}
            displayNameStyles={serverProfile ? (data.member?.display_name_styles ?? undefined) : undefined}
            displayNameSize="lg"
            pronouns={displayProfile?.pronouns}
            trailing={
              <UserProfileBadges displayProfile={displayProfile} themeType={THEME_TYPE} isBot={user.bot === true} />
            }
          />
        </div>
        <ModalButtons data={data} isCurrentUser={isCurrentUser} onSendMessage={onSendMessage} />
        {displayProfile?.bio != null && displayProfile.bio !== '' && (
          <UserProfileSection heading={i18n.BIO} hideHeading className={styles.section}>
            <UserBio userBio={displayProfile.bio} />
          </UserProfileSection>
        )}
        <UserProfileSection
          heading={i18n.MEMBER_SINCE}
          headingVariant="body-xs/medium"
          headingColor="text-subtle"
          className={styles.section}
        >
          <Text variant="body-sm/normal">{i18n.DATE_FORMAT(data.memberSince)}</Text>
        </UserProfileSection>
        {serverProfile && data.guild != null && data.roles.length > 0 && (
          <UserProfileSection
            heading={i18n.ROLES}
            headingVariant="body-xs/medium"
            headingColor="text-subtle"
            className={clsx(styles.section, styles.profileRolesSection)}
          >
            <UserProfileRoleList guild={data.guild} roles={data.roles} />
          </UserProfileSection>
        )}
        {connections.length > 0 && (
          <UserProfileSection
            heading={i18n.CONNECTIONS}
            headingVariant="body-xs/medium"
            headingColor="text-subtle"
            className={styles.section}
          >
            <UserProfileConnections connectedAccounts={connections} className={styles.profileAppConnections} />
          </UserProfileSection>
        )}
        {!isCurrentUser && showNote && <NoteSection data={data} />}
      </ScrollerThin>
      {data.profileEffect != null && (
        <ProfileEffects profileEffect={data.profileEffect} isHovering={isHoveringOrFocusing} />
      )}
      {data.profileFrame != null && (
        <ProfileFrame frame={data.profileFrame} filterLayer={isNotBottomStaple} fadeIn={fadeInProfileFrame} />
      )}
    </main>
  );
};

ProfileColumn.displayName = 'UserProfileModalProfileColumn';

// The modal's profile column runs into its tabs at the bottom: no bottom staples.
const isNotBottomStaple = ({ type, anchor }: APIProfileFrameLayer) => type !== 'staple' || anchor !== 'bottom';

const EmptyActivity = ({ data, onSendMessage }: { data: UserProfileData; onSendMessage?: () => void }) => {
  const i18n = useUserProfileI18n();
  const [body] = useState(
    () =>
      i18n.NO_ACTIVITY_BODIES[Math.floor(Math.random() * i18n.NO_ACTIVITY_BODIES.length)] ??
      i18n.NO_ACTIVITY_BODIES[0]!,
  );
  return (
    <UserProfileEmptyState heading={i18n.NO_ACTIVITY_TITLE(data.displayName)} body={body(data.displayName)}>
      {onSendMessage != null && (
        <div className={emptyStyles.buttonRow}>
          <Button variant="secondary" size="sm" icon={ChatIcon} text={i18n.MESSAGE} onClick={onSendMessage} />
        </div>
      )}
    </UserProfileEmptyState>
  );
};

EmptyActivity.displayName = 'UserProfileModalEmptyActivity';

/** The Activity tab's current activity: a card per activity. */
const ActivityTab = ({
  data,
  activities,
  isCurrentUser,
}: {
  data: UserProfileData;
  activities: APIActivity[];
  isCurrentUser: boolean;
}) => {
  const i18n = useUserProfileI18n();
  return (
    <ScrollerThin
      fade
      scrollbarGutter="stable"
      className={clsx(tabStyles.tabPanelScroller, activityTabStyles.scroller)}
    >
      <UserProfileSection
        heading={i18n.CURRENT_ACTIVITY}
        headingVariant="body-xs/medium"
        headingColor="text-subtle"
        className={styles.section}
      >
        <ul className={activityTabStyles.cards}>
          {activities.map((activity, index) => (
            <li key={`live-${index}`}>
              <UserProfileActivityCard user={data.user} activity={activity} isCurrentUser={isCurrentUser} />
            </li>
          ))}
        </ul>
      </UserProfileSection>
    </ScrollerThin>
  );
};

ActivityTab.displayName = 'UserProfileModalActivityTab';

const TabPanelContent = ({
  section,
  data,
  isCurrentUser,
  onSendMessage,
  onSelectFriend,
  onSelectGuild,
}: {
  section: UserProfileModalTabSection;
  data: UserProfileData;
  isCurrentUser: boolean;
  onSendMessage?: () => void;
  onSelectFriend?: (friend: UserProfileMutualFriend) => void;
  onSelectGuild?: (guild: UserProfileMutualGuild) => void;
}) => {
  const resolvers = useMessageResolvers();
  switch (section) {
    case 'WIDGETS':
      return (
        <UserProfileWidgetsTab
          widgets={data.widgets}
          user={data.user}
          userName={data.displayName}
          isCurrentUser={isCurrentUser}
        />
      );
    case 'MUTUAL_FRIENDS':
      return (
        <UserProfileMutualFriendsTab
          friends={data.mutualFriends}
          count={data.mutualFriendsCount}
          getPresence={(friend) =>
            normalizePresence(friend.presence !== undefined ? friend.presence : resolvers.getUserPresence?.(friend.id))
          }
          onSelectFriend={onSelectFriend}
        />
      );
    case 'MUTUAL_GUILDS':
      return <UserProfileMutualGuildsTab guilds={data.mutualGuilds} onSelectGuild={onSelectGuild} />;
    default: {
      const status = data.presence?.status ?? 'offline';
      const activities = status === 'offline' || status === 'invisible' ? [] : getLiveActivities(data.presence);
      return activities.length > 0 ? (
        <ActivityTab data={data} activities={activities} isCurrentUser={isCurrentUser} />
      ) : (
        <EmptyActivity data={data} onSendMessage={onSendMessage} />
      );
    }
  }
};

TabPanelContent.displayName = 'UserProfileModalTabPanelContent';

const Tabs = ({
  data,
  isCurrentUser,
  initialTabSection,
  onSendMessage,
  onSelectFriend,
  onSelectGuild,
}: {
  data: UserProfileData;
  isCurrentUser: boolean;
  initialTabSection?: UserProfileModalTabSection;
  onSendMessage?: () => void;
  onSelectFriend?: (friend: UserProfileMutualFriend) => void;
  onSelectGuild?: (guild: UserProfileMutualGuild) => void;
}) => {
  const i18n = useUserProfileI18n();
  const friendCount = data.mutualFriendsCount;
  const guildCount = data.mutualGuilds?.length;
  const countLabel = (count: number | undefined, none: string, label: string, counted: (count: number) => string) =>
    count === undefined ? label : count === 0 ? none : counted(count);
  const tabs: { section: UserProfileModalTabSection; label: string }[] = [
    // Widgets get the first tab, so the profile opens on them.
    ...(data.user.bot !== true && data.widgets.length > 0 ? [{ section: 'WIDGETS' as const, label: i18n.BOARD }] : []),
    { section: 'ACTIVITY', label: i18n.ACTIVITY },
    ...(isCurrentUser || data.user.bot === true
      ? []
      : [
          {
            section: 'MUTUAL_FRIENDS' as const,
            label: countLabel(friendCount, i18n.NO_MUTUAL_FRIENDS, i18n.MUTUAL_FRIENDS, i18n.MUTUAL_FRIENDS_COUNT),
          },
        ]),
    ...(isCurrentUser
      ? []
      : [
          {
            section: 'MUTUAL_GUILDS' as const,
            label: countLabel(guildCount, i18n.NO_MUTUAL_SERVERS, i18n.MUTUAL_SERVERS, i18n.MUTUAL_SERVERS_COUNT),
          },
        ]),
  ];
  const [selected, setSelected] = useState<UserProfileModalTabSection>(
    tabs.some((tab) => tab.section === initialTabSection) ? initialTabSection! : tabs[0]!.section,
  );
  const current = tabs.find((tab) => tab.section === selected) ?? tabs[0]!;
  const panelId = `${current.section.toLowerCase()}-tab`;
  return (
    <div className={tabStyles.container}>
      <ScrollerThin orientation="horizontal" fade scrollbarGutter={false} className={tabStyles.tabListScroller}>
        <div className={tabBarStyles.top} role="tablist" aria-orientation="horizontal">
          {tabs.map((tab) => {
            const isSelected = tab.section === current.section;
            return (
              <Clickable
                key={tab.section}
                className={clsx(tabStyles.tabBarItem, tabBarStyles.item, isSelected && tabBarStyles.selected)}
                role="tab"
                aria-selected={isSelected}
                aria-controls={isSelected ? panelId : undefined}
                aria-disabled={false}
                tabIndex={isSelected ? 0 : -1}
                aria-label={tab.label}
                onClick={() => setSelected(tab.section)}
              >
                <Text variant="body-sm/semibold" color="none" className={tabBarStyles.itemText}>
                  {tab.label}
                </Text>
              </Clickable>
            );
          })}
        </div>
      </ScrollerThin>
      <div aria-label={current.label} className={tabStyles.tabBarPanel} role="tabpanel" id={panelId} tabIndex={-1}>
        <HeadingLevel
          component={
            <HiddenVisually>
              <H>{current.label}</H>
            </HiddenVisually>
          }
        >
          <TabPanelContent
            section={current.section}
            data={data}
            isCurrentUser={isCurrentUser}
            onSendMessage={onSendMessage}
            onSelectFriend={onSelectFriend}
            onSelectGuild={onSelectGuild}
          />
        </HeadingLevel>
      </div>
    </div>
  );
};

Tabs.displayName = 'UserProfileModalTabs';

/**
 * The profile's data comes from the props (`profile`, `presence`, `activities`, `note`, `relationshipType`,
 * `guild`, `roles`, `mutualGuilds`, `mutualFriends`, `memberSince`), else from the resolvers.
 */
export interface UserProfileModalProps extends UserProfileDataProps {
  /** The user (GET /users/{id}): names, avatar, avatar decoration, nameplate, server tag, flags. */
  user: APIProfileUser;
  /** The viewer (defaults to the `getCurrentUser` resolver). */
  currentUser?: APIProfileUser | null;
  guildId?: string | null;
  channelId?: string | null;
  /** The tab it opens on: `ACTIVITY` (default), `MUTUAL_FRIENDS` or `MUTUAL_GUILDS`. */
  initialTabSection?: UserProfileModalTabSection;
  transitionState: ModalTransitionStateValue | null | undefined;
  onClose: () => void;
  /** Opens a DM with the user (the Message buttons); defaults to `onSendMessage` from the profile actions. */
  onSendMessage?: () => void;
  renderMessageInput?: (props: UserPopoutMessageInputProps) => ReactNode;
  /** Shows the Note section. Defaults to `true`. */
  showNote?: boolean;
  /** Shows the online status on the avatar. Defaults to `true`. */
  showStatus?: boolean;
}

/**
 * The full profile: the profile card on the left (banner, avatar, name, buttons, bio, member since, roles,
 * connections and note) and tabs for activity, mutual friends and mutual servers. Open it with
 * `openUserProfileModal`.
 */
export const UserProfileModal = ({
  user: userProp,
  currentUser: currentUserProp,
  guildId = null,
  initialTabSection,
  transitionState,
  onClose,
  onSendMessage: onSendMessageProp,
  showNote = true,
  showStatus = true,
  ...props
}: UserProfileModalProps) => {
  const i18n = useUserProfileI18n();
  const assets = useProfileAssets();
  const actions = useUserProfileActions();
  const resolvers = useMessageResolvers();
  const data = useUserProfileData(userProp, guildId, pickUserProfileDataProps(props));
  const { user, displayProfile } = data;
  const currentUser = currentUserProp !== undefined ? currentUserProp : (resolvers.getCurrentUser?.() ?? null);
  const isCurrentUser = currentUser != null && user.id === currentUser.id;
  // Like the name in the profile, the heading has the server nickname only on a server profile.
  const displayName = displayProfile?.guildId != null ? data.displayName : getUserDisplayName(user);
  const headingId = useId();
  const avatarSrc = assets.profileAvatarURL({ user, canAnimate: false, size: 120 });
  const { theme, primaryColor, secondaryColor } = useProfileThemeColors({ displayProfile, avatarSrc });
  const { profileThemeStyle } = useProfileThemeStyle({ theme, themeType: null, primaryColor, secondaryColor });
  const openModal = useOpenUserProfileModal();
  const widgetData = useMemo(
    () => ({ games: data.widgetGames, applications: data.widgetApplications }),
    [data.widgetGames, data.widgetApplications],
  );
  const fadeInProfileFrame = useProfileFrameFadeIn(displayProfile?.profileFrameSkuId, data.profileFrame);
  const { profileFrameStyle, profileFrameClassName } = getProfileFrameStyle(data.profileFrame);
  const onSelectFriend = (friend: UserProfileMutualFriend) => {
    onClose();
    if (actions.onOpenMutualFriend != null) actions.onOpenMutualFriend(friend);
    else openModal({ user: friend, currentUser, guildId, channelId: props.channelId, showNote, showStatus });
  };
  const onSelectGuild =
    actions.onOpenMutualGuild != null
      ? (guild: UserProfileMutualGuild) => {
          onClose();
          actions.onOpenMutualGuild?.(guild.id);
        }
      : undefined;
  const onSendMessage =
    onSendMessageProp ??
    (actions.onSendMessage != null && !isCurrentUser
      ? () => {
          onClose();
          actions.onSendMessage?.(user);
        }
      : undefined);
  return (
    <ModalRoot
      transitionState={transitionState}
      className={rootStyles.root}
      fullscreenOnMobile
      hideShadow
      aria-labelledby={headingId}
    >
      <div>
        <div className={clsx(styles.layoutContainer, profileFrameClassName)} style={profileFrameStyle}>
          <div className={getThemeClassName(theme)} style={profileThemeStyle}>
            <div className={rootStyles.modalHeaderButtons}>
              <Button variant="secondary" size="sm" icon={XSmallIcon} aria-label={i18n.CLOSE} onClick={onClose} />
              <HiddenVisually>
                <H id={headingId}>{i18n.PROFILE_LABEL(displayName)}</H>
              </HiddenVisually>
            </div>
          </div>
          <HeadingLevel>
            <UserProfileThemeContainer
              userId={user.id}
              displayProfile={displayProfile}
              avatarSrc={avatarSrc}
              themeType={THEME_TYPE}
              profileFrame={data.profileFrame}
              className={clsx(rootStyles.outer, styles.profileContentOuter)}
              innerClassName={styles.profileContentInner}
            >
              {data.profile == null && (
                <div className={styles.noticeContainer} role="alert">
                  <UserProfileFetchErrorNotice />
                </div>
              )}
              <div className={styles.profileCardToastContainer} />
              <div className={scrimStyles.scrim} />
              <div className={styles.profileContentColumns}>
                <ProfileColumn
                  data={data}
                  isCurrentUser={isCurrentUser}
                  guildId={guildId}
                  showNote={showNote}
                  showStatus={showStatus}
                  onSendMessage={onSendMessage}
                  hasEntered={transitionState == null || transitionState === ModalTransitionState.ENTERED}
                  fadeInProfileFrame={fadeInProfileFrame}
                />
                <ProfileWidgetDataContext.Provider value={widgetData}>
                  <Tabs
                    data={data}
                    isCurrentUser={isCurrentUser}
                    initialTabSection={initialTabSection}
                    onSendMessage={onSendMessage}
                    onSelectFriend={onSelectFriend}
                    onSelectGuild={onSelectGuild}
                  />
                </ProfileWidgetDataContext.Provider>
              </div>
            </UserProfileThemeContainer>
          </HeadingLevel>
        </div>
      </div>
    </ModalRoot>
  );
};

UserProfileModal.displayName = 'UserProfileModal';
