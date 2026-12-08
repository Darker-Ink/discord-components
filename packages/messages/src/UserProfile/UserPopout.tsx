import { Fragment, useMemo, useRef, type ReactNode } from 'react';
import {
  Button,
  Dialog,
  H,
  HeadingLevel,
  HiddenVisually,
  Menu,
  MenuGroup,
  MenuItem,
  Popout,
  ScrollerThin,
} from '@discord-mana/components';
import { LinkExternalSmallIcon, PencilIcon, PlusSmallIcon } from '@discord-mana/icons';
import { UserProfileBadges } from './ProfileBadges';
import { ProfileEffects } from './ProfileEffects';
import { ProfileFrame, useProfileFrameFadeIn } from './ProfileFrame';
import {
  UserBio,
  UserProfileBioSection,
  UserProfileMutuals,
  UserProfileNoteButton,
  UserProfileRoleList,
  UserProfileSection,
  type UserProfileModalTabSection,
} from './ProfileSections';
import { useMessageResolvers } from '../MessageComponents/resolvers';
import { useProfileAssets } from './resolvers';
import { UserProfileThemeTypes, USER_PROFILE_SPECS } from './theme';
import { RelationshipTypes, type APIProfileApplication, type APIProfileUser } from './types';
import { UserBanner } from './UserBanner';
import { UserProfileCustomStatus } from './CustomStatusBubble';
import {
  UserProfileHeaderButtons,
  UserProfileOverflowMenuButton,
  UserProfileRelationshipButton,
} from './HeaderButtons';
import { UserProfileAvatar } from './UserProfileAvatar';
import { useUserProfileActions } from './UserProfileActions';
import { useHoverOrFocus } from './useHoverOrFocus';
import { useUserProfileI18n } from './userProfileI18n';
import { useOpenUserProfileModal } from './openUserProfileModal';
import { UserProfileActivities } from './UserProfileActivitySection';
import { UserProfileThemeContainer } from './UserProfileThemeContainer';
import { UserProfileUsernameSection } from './UsernameSection';
import { UserProfileStackedWidgetPreviews } from './ProfileWidgets/UserProfileWidgets';
import { ProfileWidgetDataContext } from './widgets';
import {
  isNonUserBot,
  pickUserProfileDataProps,
  useUserProfileData,
  type UserProfileData,
  type UserProfileDataProps,
} from './useUserProfileData';
import botStyles from './BotPopout.module.css';
import styles from './UserPopout.module.css';
import inputStyles from './UserPopoutMessageInput.module.css';

const THEME_TYPE = UserProfileThemeTypes.POPOUT;

export interface UserPopoutMessageInputProps {
  user: APIProfileUser;
  /** The name the input's placeholder uses ("Message @{name}"). */
  displayName: string;
  guildId: string | null;
  channelId: string | null;
  onClose?: () => void;
  /** The popout's classes for slate's `ChannelTextArea` (`className` and `editorClassName`). */
  className: string;
  editorClassName: string;
}

/**
 * The profile's data comes from the props (`profile`, `presence`, `activities`, `note`, `relationshipType`,
 * `guild`, `roles`, `mutualGuilds`, `mutualFriends`, `memberSince`), else from the resolvers.
 */
export interface UserPopoutProps extends UserProfileDataProps {
  /** The user (GET /users/{id}): names, avatar, avatar decoration, nameplate, server tag, flags. */
  user: APIProfileUser;
  /**
   * The viewer (defaults to the `getCurrentUser` resolver). Their own profile shows Edit Profile instead of the
   * message input and friend buttons.
   */
  currentUser?: APIProfileUser | null;
  /** The server the popout is opened in: server profile, nickname and roles. */
  guildId?: string | null;
  channelId?: string | null;
  closePopout?: () => void;
  /** Leaves out View Full Profile (and opening it from the name, avatar and sections). */
  disableUserProfileLink?: boolean;
  /** Renders the popout without moving focus into it. */
  disableAutoFocus?: boolean;
  /** Shows the note: the popout's note button and the full profile's Note section. Defaults to `true`. */
  showNote?: boolean;
  /** Shows the online status on the avatar, here and in the full profile. Defaults to `true`. */
  showStatus?: boolean;
  onClickContainer?: () => void;
  /**
   * The DM input in the footer (e.g. slate's `ChannelTextArea` with the `USER_PROFILE` type); defaults to
   * `renderMessageInput` from the profile actions.
   */
  renderMessageInput?: (props: UserPopoutMessageInputProps) => ReactNode;
}

interface PopoutBodyProps {
  data: UserProfileData;
  isCurrentUser: boolean;
  isHoveringOrFocusing: boolean;
  onOpenProfile?: (options?: { tabSection?: UserProfileModalTabSection }) => void;
  onClose?: () => void;
  showNote: boolean;
}

const NameBlock = ({
  data,
  isHoveringOrFocusing,
  onOpenProfile,
  onClose,
  showNote,
  withNote = true,
}: PopoutBodyProps & { withNote?: boolean }) => {
  const actions = useUserProfileActions();
  const openNote =
    actions.onEditNote != null
      ? () => actions.onEditNote?.(data.user)
      : onOpenProfile != null
        ? () => onOpenProfile()
        : undefined;
  return (
    <UserProfileUsernameSection
      user={data.user}
      displayName={data.displayName}
      displayNameStyles={data.member?.display_name_styles ?? undefined}
      onClickName={onOpenProfile != null ? () => onOpenProfile() : undefined}
      displayNameTrailing={
        withNote &&
        showNote &&
        (actions.onEditNote != null || actions.onUpdateNote != null || (data.note ?? '') !== '') ? (
          <UserProfileNoteButton note={data.note} isVisible={isHoveringOrFocusing} onClick={openNote} />
        ) : null
      }
      pronouns={data.displayProfile?.pronouns}
      trailing={
        <UserProfileBadges
          displayProfile={data.displayProfile}
          themeType={THEME_TYPE}
          isBot={data.user.bot === true}
          onClose={onClose}
        />
      }
    />
  );
};

NameBlock.displayName = 'UserPopoutNameBlock';

const PopoutActivities = ({ data, isCurrentUser, onOpenProfile }: PopoutBodyProps) => (
  <UserProfileActivities
    user={data.user}
    presence={data.presence}
    isCurrentUser={isCurrentUser}
    onViewAllActivity={onOpenProfile != null ? () => onOpenProfile({ tabSection: 'ACTIVITY' }) : undefined}
  />
);

PopoutActivities.displayName = 'UserPopoutActivities';

const UserBody = (props: PopoutBodyProps) => {
  const { data, isCurrentUser, onOpenProfile } = props;
  return (
    <ScrollerThin fade className={styles.body}>
      <NameBlock {...props} />
      {!isCurrentUser && (
        <UserProfileMutuals
          mutualFriends={data.mutualFriends}
          mutualGuilds={data.mutualGuilds}
          onOpenProfile={(tabSection) => onOpenProfile?.({ tabSection })}
        />
      )}
      <UserProfileBioSection userBio={data.displayProfile?.bio} onOpenProfile={onOpenProfile} />
      {data.widgets.length > 0 && (
        <UserProfileStackedWidgetPreviews
          widgets={data.widgets}
          user={data.user}
          onOpenWidgets={onOpenProfile != null ? () => onOpenProfile({ tabSection: 'WIDGETS' }) : undefined}
        />
      )}
      <PopoutActivities {...props} />
      {data.guild != null && (data.member != null || data.roles.length > 0) && (
        <UserProfileRoleList guild={data.guild} roles={data.roles} />
      )}
    </ScrollerThin>
  );
};

UserBody.displayName = 'UserPopoutBody';

/** An app's Add App button (Open App once it's in the server), linking out for custom install links. */
const CAN_COPY = typeof window !== 'undefined' && typeof window.navigator?.clipboard?.writeText === 'function';

/** The link that installs an app: its custom install URL, else Discord's authorize page with its install params. */
export const getApplicationInstallURL = (application: APIProfileApplication) => {
  if (application.custom_install_url != null) return application.custom_install_url;
  const params = new URLSearchParams();
  params.set('client_id', application.id);
  const hasIntegrationTypes = Object.values(application.integration_types_config ?? {}).some(
    (config) => config?.oauth2_install_params != null,
  );
  if (application.install_params != null && !hasIntegrationTypes) {
    params.set('permissions', application.install_params.permissions);
    params.set('scope', application.install_params.scopes.join(' '));
  }
  return `https://discord.com/oauth2/authorize?${params.toString()}`;
};

// Apps can be added only with an install link or install params.
const isInstallable = (application: APIProfileApplication) =>
  application.custom_install_url != null ||
  application.install_params != null ||
  Object.values(application.integration_types_config ?? {}).some((config) => config?.oauth2_install_params != null);

export const UserProfileAddAppButton = ({
  user,
  data,
  onClose,
}: {
  user: APIProfileUser;
  data: UserProfileData;
  onClose?: () => void;
}) => {
  const i18n = useUserProfileI18n();
  const { onAddApp } = useUserProfileActions();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const application = data.displayProfile?.application;
  if (application == null || onAddApp == null || !isInstallable(application)) return null;
  const installURL = application.custom_install_url;
  const external = installURL != null && !/^https:\/\/(\w+\.)?discord(app)?\.com\//.test(installURL);
  const button = (props?: { onContextMenu?: () => void; 'aria-expanded'?: boolean }) => (
    <Button
      buttonRef={buttonRef}
      text={i18n.ADD_APP}
      icon={external ? LinkExternalSmallIcon : PlusSmallIcon}
      // With its Copy Add App URL context menu, the button is secondary.
      variant={CAN_COPY ? 'secondary' : 'primary'}
      size="sm"
      fullWidth
      onClick={() => {
        onClose?.();
        onAddApp(application, user);
      }}
      {...props}
    />
  );
  if (!CAN_COPY) return button();
  return (
    <Popout
      targetElementRef={buttonRef}
      renderPopout={({ closePopout }) => (
        <Menu
          navId="user-bot-profile-add-app"
          aria-label={i18n.ADD_APP_ACTIONS}
          onClose={closePopout}
          onSelect={undefined}
        >
          <MenuGroup>
            <MenuItem
              id="copy"
              label={i18n.COPY_ADD_APP_URL}
              action={() => void navigator.clipboard.writeText(getApplicationInstallURL(application))}
            />
          </MenuGroup>
        </Menu>
      )}
    >
      {(props) => button({ onContextMenu: () => props.onClick(), 'aria-expanded': props['aria-expanded'] })}
    </Popout>
  );
};

UserProfileAddAppButton.displayName = 'UserProfileAddAppButton';

const BotBody = (props: PopoutBodyProps) => {
  const i18n = useUserProfileI18n();
  const { data, onOpenProfile, onClose } = props;
  return (
    <ScrollerThin fade className={styles.body}>
      <NameBlock {...props} />
      <UserProfileMutuals
        mutualFriends={data.mutualFriends}
        mutualGuilds={data.mutualGuilds}
        onOpenProfile={(tabSection) => onOpenProfile?.({ tabSection })}
      />
      <div className={styles.buttons}>
        <UserProfileAddAppButton user={data.user} data={data} onClose={onClose} />
      </div>
      <UserProfileBioSection userBio={data.displayProfile?.bio} onOpenProfile={onOpenProfile} />
      <PopoutActivities {...props} />
      {data.guild != null && (data.member != null || data.roles.length > 0) && (
        <UserProfileSection heading={i18n.ROLES}>
          <UserProfileRoleList guild={data.guild} roles={data.roles} />
        </UserProfileSection>
      )}
    </ScrollerThin>
  );
};

BotBody.displayName = 'UserPopoutBotBody';

// Webhook bios aren't clamped.
const WebhookBio = ({ userBio }: { userBio: string | null | undefined }) => {
  const i18n = useUserProfileI18n();
  if (userBio == null || userBio === '') return null;
  return (
    <UserProfileSection heading={i18n.BIO} hideHeading>
      <UserBio userBio={userBio} textColor="text-strong" />
    </UserProfileSection>
  );
};

WebhookBio.displayName = 'UserPopoutWebhookBio';

const WebhookBody = (props: PopoutBodyProps) => (
  <ScrollerThin fade className={styles.body}>
    <NameBlock {...props} withNote={false} />
    <WebhookBio userBio={props.data.displayProfile?.bio} />
  </ScrollerThin>
);

WebhookBody.displayName = 'UserPopoutWebhookBody';

const Footer = ({
  data,
  isCurrentUser,
  guildId,
  channelId,
  onClose,
  renderMessageInput,
}: {
  data: UserProfileData;
  isCurrentUser: boolean;
  guildId: string | null;
  channelId: string | null;
  onClose?: () => void;
  renderMessageInput?: UserPopoutProps['renderMessageInput'];
}) => {
  const i18n = useUserProfileI18n();
  const { onEditProfile } = useUserProfileActions();
  // The client offers a DM only to friends and members of a shared server.
  const canMessage =
    !isCurrentUser &&
    (data.relationshipType === RelationshipTypes.FRIEND || data.member != null || (data.mutualGuilds?.length ?? 0) > 0);
  return (
    <div className={styles.footer}>
      {canMessage &&
        renderMessageInput?.({
          user: data.user,
          displayName: data.displayName,
          guildId,
          channelId,
          onClose,
          className: inputStyles.container,
          editorClassName: inputStyles.editor,
        })}
      {isCurrentUser && onEditProfile != null && (
        <Button
          text={i18n.EDIT_PROFILE}
          icon={PencilIcon}
          variant="primary"
          size="sm"
          fullWidth
          autoFocus
          onClick={() => {
            onClose?.();
            onEditProfile(guildId);
          }}
        />
      )}
    </div>
  );
};

Footer.displayName = 'UserPopoutFooter';

/**
 * The popout that opens from a user's name or avatar: banner, avatar and custom status, name, badges and server
 * tag, mutuals, bio and roles, then a DM input. Apps get Add App instead of the note and friend buttons, and
 * webhooks only their name and bio. Its data comes from the props (see `UserProfileDataProps`), else from the
 * resolvers (`getUserProfile`, `getUserPresence`…).
 */
export const UserPopout = ({
  user: userProp,
  currentUser: currentUserProp,
  guildId = null,
  channelId = null,
  closePopout,
  disableUserProfileLink = false,
  disableAutoFocus = false,
  showNote = true,
  showStatus = true,
  onClickContainer,
  renderMessageInput: renderMessageInputProp,
  ...props
}: UserPopoutProps) => {
  const dataProps = pickUserProfileDataProps(props);
  const i18n = useUserProfileI18n();
  const assets = useProfileAssets();
  const actions = useUserProfileActions();
  const resolvers = useMessageResolvers();
  const currentUser = currentUserProp !== undefined ? currentUserProp : (resolvers.getCurrentUser?.() ?? null);
  const renderMessageInput = renderMessageInputProp ?? actions.renderMessageInput;
  const data = useUserProfileData(userProp, guildId, dataProps);
  const { user, displayProfile } = data;
  const isCurrentUser = currentUser != null && user.id === currentUser.id;
  const webhook = isNonUserBot(user);
  const bot = user.bot === true;
  const { isHoveringOrFocusing, isHovering, handlers } = useHoverOrFocus();
  const openModal = useOpenUserProfileModal();
  const headingId = `user-popout-heading-${user.id}`;
  const onOpenProfile =
    disableUserProfileLink || webhook
      ? undefined
      : (options?: { tabSection?: UserProfileModalTabSection }) => {
          closePopout?.();
          openModal({
            ...dataProps,
            user: userProp,
            currentUser,
            guildId,
            channelId,
            initialTabSection: options?.tabSection,
            renderMessageInput,
            showNote,
            showStatus,
          });
        };
  const avatarSize = USER_PROFILE_SPECS[THEME_TYPE]!.avatarSize;
  const avatarSrc = assets.profileAvatarURL({
    user,
    guildId: displayProfile?.guildId,
    memberAvatar: data.member?.avatar,
    canAnimate: false,
    size: avatarSize,
  });
  const bodyProps: PopoutBodyProps = {
    data,
    isCurrentUser,
    isHoveringOrFocusing,
    onOpenProfile,
    onClose: closePopout,
    showNote,
  };
  const widgetData = useMemo(
    () => ({ games: data.widgetGames, applications: data.widgetApplications }),
    [data.widgetGames, data.widgetApplications],
  );
  const frameFadeIn = useProfileFrameFadeIn(displayProfile?.profileFrameSkuId, data.profileFrame);
  const Container = disableAutoFocus ? 'div' : Dialog;
  // The webhook popout doesn't nest its headings.
  const Headings = webhook ? Fragment : HeadingLevel;
  return (
    <Container aria-labelledby={headingId} onClick={onClickContainer} {...handlers}>
      <HiddenVisually>
        <H id={headingId}>{i18n.PROFILE_LABEL(data.displayName)}</H>
      </HiddenVisually>
      <Headings>
        <UserProfileThemeContainer
          userId={user.id}
          displayProfile={displayProfile}
          avatarSrc={avatarSrc}
          themeType={THEME_TYPE}
          profileFrame={data.profileFrame}
          className={webhook || bot ? undefined : styles.themeContainer}
          innerClassName={bot && !webhook ? botStyles.popoutInner : undefined}
        >
          <UserProfileHeaderButtons>
            {!bot && (
              <UserProfileRelationshipButton
                user={user}
                isCurrentUser={isCurrentUser}
                relationshipType={data.relationshipType}
              />
            )}
            {!isCurrentUser && !webhook && (
              <UserProfileOverflowMenuButton
                user={user}
                guildId={guildId}
                isCurrentUser={isCurrentUser}
                onViewProfile={onOpenProfile != null ? () => onOpenProfile() : undefined}
              />
            )}
          </UserProfileHeaderButtons>
          <div className={styles.header}>
            <UserBanner userId={user.id} displayProfile={displayProfile} avatarSrc={avatarSrc} themeType={THEME_TYPE} />
            <UserProfileAvatar
              user={user}
              displayProfile={displayProfile}
              guildId={guildId}
              member={data.member}
              presence={data.presence}
              showStatus={showStatus}
              avatarDecorationOverride={data.avatarDecoration}
              avatarSize={avatarSize}
              onOpenProfile={onOpenProfile != null ? () => onOpenProfile() : undefined}
              onOpenAvatar={
                actions.onOpenAvatar != null && avatarSrc != null
                  ? () => actions.onOpenAvatar?.(user, avatarSrc)
                  : undefined
              }
            />
            {!webhook && (
              <UserProfileCustomStatus
                user={user}
                displayName={data.displayName}
                emoji={data.customStatus?.emoji}
                state={data.customStatus?.state}
                isCurrentUser={isCurrentUser}
                themeType={THEME_TYPE}
                disableToolbar={bot}
              />
            )}
          </div>
          {webhook ? (
            <WebhookBody {...bodyProps} />
          ) : bot ? (
            <BotBody {...bodyProps} />
          ) : (
            <ProfileWidgetDataContext.Provider value={widgetData}>
              <UserBody {...bodyProps} />
            </ProfileWidgetDataContext.Provider>
          )}
          {webhook ? (
            <div className={styles.footer} />
          ) : (
            <Footer
              data={data}
              isCurrentUser={isCurrentUser}
              guildId={guildId}
              channelId={channelId}
              onClose={closePopout}
              renderMessageInput={renderMessageInput}
            />
          )}
          {data.profileEffect != null && <ProfileEffects profileEffect={data.profileEffect} isHovering={isHovering} />}
          {!webhook && !bot && data.profileFrame != null && (
            <ProfileFrame frame={data.profileFrame} fadeIn={frameFadeIn} />
          )}
        </UserProfileThemeContainer>
      </Headings>
    </Container>
  );
};

UserPopout.displayName = 'UserPopout';
