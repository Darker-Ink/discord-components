import { useRef, useState, type ComponentType, type ReactNode, type Ref } from 'react';
import clsx from 'clsx';
import {
  Clickable,
  Menu,
  MenuGroup,
  MenuItem,
  Popout,
  Spinner,
  SpinnerTypes,
  Tooltip,
  type PopoutTriggerProps,
  type TooltipAlign,
  type TooltipPosition,
} from '@discord-mana/components';
import { MoreHorizontalIcon, UserCheckIcon, UserClockIcon, UserPlusIcon, type IconProps } from '@discord-mana/icons';
import { RelationshipTypes, type APIProfileUser, type RelationshipType } from './types';
import { useUserProfileActions } from './UserProfileActions';
import { useUserProfileI18n } from './userProfileI18n';
import styles from './HeaderButtons.module.css';

export interface BannerButtonProps {
  icon: ComponentType<IconProps<'color'>>;
  tooltipText: string;
  tooltipPosition?: TooltipPosition;
  tooltipAlign?: TooltipAlign;
  'aria-label'?: string;
  'aria-expanded'?: boolean;
  onClick?: () => void;
  buttonRef?: Ref<HTMLElement>;
  disabled?: boolean;
  loading?: boolean;
}

/** A round button over the profile banner (Add Friend, More). */
export const BannerButton = ({
  icon: Icon,
  tooltipText,
  tooltipPosition,
  tooltipAlign,
  'aria-label': ariaLabel,
  'aria-expanded': ariaExpanded,
  onClick,
  buttonRef,
  disabled = false,
  loading = false,
}: BannerButtonProps) => {
  const label = ariaLabel ?? tooltipText;
  return (
    <Tooltip
      asContainer
      text={tooltipText}
      position={tooltipPosition}
      align={tooltipAlign}
      ariaHidden={label === tooltipText}
    >
      <Clickable
        innerRef={buttonRef}
        className={clsx(styles.bannerButton, disabled && styles.disabled)}
        onClick={disabled ? undefined : onClick}
        aria-label={label}
        aria-disabled={disabled}
        aria-busy={loading}
        aria-expanded={ariaExpanded}
      >
        {loading ? (
          <Spinner className={styles.spinner} itemClassName={styles.spinnerInner} type={SpinnerTypes.SPINNING_CIRCLE} />
        ) : (
          <Icon size="xs" color="currentColor" />
        )}
      </Clickable>
    </Tooltip>
  );
};

BannerButton.displayName = 'BannerButton';

/** The header's button row, at the banner's top end. */
export const UserProfileHeaderButtons = ({ children }: { children?: ReactNode }) => (
  <div className={styles.wrapper}>{children}</div>
);

UserProfileHeaderButtons.displayName = 'UserProfileHeaderButtons';

const triggerProps = (props: PopoutTriggerProps) => ({
  onClick: props.onClick as (() => void) | undefined,
  'aria-expanded': props['aria-expanded'],
});

const AddFriendButton = ({ user }: { user: APIProfileUser }) => {
  const i18n = useUserProfileI18n();
  const { onAddFriend } = useUserProfileActions();
  const [loading, setLoading] = useState(false);
  if (onAddFriend == null) return null;
  return (
    <BannerButton
      icon={UserPlusIcon}
      tooltipText={i18n.ADD_FRIEND}
      loading={loading}
      onClick={async () => {
        setLoading(true);
        try {
          await onAddFriend(user);
        } finally {
          setLoading(false);
        }
      }}
    />
  );
};

AddFriendButton.displayName = 'AddFriendButton';

const FRIEND_ICONS = {
  [RelationshipTypes.FRIEND]: UserCheckIcon,
  [RelationshipTypes.PENDING_OUTGOING]: UserClockIcon,
  [RelationshipTypes.PENDING_INCOMING]: UserClockIcon,
} as const;

const FriendButton = ({
  user,
  relationshipType,
}: {
  user: APIProfileUser;
  relationshipType: keyof typeof FRIEND_ICONS;
}) => {
  const i18n = useUserProfileI18n();
  const { onRemoveFriend, onAddFriend } = useUserProfileActions();
  const buttonRef = useRef<HTMLElement>(null);
  const tooltipText =
    relationshipType === RelationshipTypes.FRIEND
      ? i18n.FRIEND
      : relationshipType === RelationshipTypes.PENDING_OUTGOING
        ? i18n.OUTGOING_FRIEND_REQUEST
        : i18n.INCOMING_FRIEND_REQUEST;
  const buttonProps = { icon: FRIEND_ICONS[relationshipType], tooltipText, tooltipPosition: 'top' } as const;
  // Friends can be removed and incoming requests accepted; outgoing requests have nothing to do here.
  const item =
    relationshipType === RelationshipTypes.FRIEND
      ? onRemoveFriend != null && (
          <MenuItem id="remove-friend" label={i18n.REMOVE_FRIEND} action={() => onRemoveFriend(user)} />
        )
      : relationshipType === RelationshipTypes.PENDING_INCOMING &&
        onAddFriend != null && (
          <MenuItem id="add-friend" label={i18n.ACCEPT_FRIEND_REQUEST} action={() => void onAddFriend(user)} />
        );
  if (item === false || item == null) return <BannerButton {...buttonProps} disabled />;
  return (
    <Popout
      targetElementRef={buttonRef}
      renderPopout={({ closePopout }) => (
        <Menu
          navId="user-profile-friend-request-buttons"
          aria-label={i18n.FRIEND_ACTIONS}
          onClose={closePopout}
          onSelect={undefined}
        >
          <MenuGroup>{item}</MenuGroup>
        </Menu>
      )}
    >
      {(props) => <BannerButton {...buttonProps} {...triggerProps(props)} buttonRef={buttonRef} />}
    </Popout>
  );
};

FriendButton.displayName = 'FriendButton';

/** Add Friend, or the friend/pending button with its menu; nothing for bots, yourself and blocked users. */
export const UserProfileRelationshipButton = ({
  user,
  isCurrentUser,
  relationshipType,
}: {
  user: APIProfileUser;
  isCurrentUser: boolean;
  relationshipType: RelationshipType | null | undefined;
}) => {
  if (user.bot === true || isCurrentUser || relationshipType === RelationshipTypes.BLOCKED) return null;
  switch (relationshipType) {
    case RelationshipTypes.FRIEND:
    case RelationshipTypes.PENDING_INCOMING:
    case RelationshipTypes.PENDING_OUTGOING:
      return <FriendButton user={user} relationshipType={relationshipType} />;
    default:
      return <AddFriendButton user={user} />;
  }
};

UserProfileRelationshipButton.displayName = 'UserProfileRelationshipButton';

/** The More button's menu: viewing the full profile, inviting, ignoring, blocking, reporting, copying the id. */
export const UserProfileOverflowMenuButton = ({
  user,
  guildId,
  isCurrentUser,
  onViewProfile,
}: {
  user: APIProfileUser;
  guildId?: string | null;
  isCurrentUser: boolean;
  onViewProfile?: () => void;
}) => {
  // Apps get the client's bot menu: no invite, Report App and no wrappers around the button.
  const isBot = user.bot === true;
  const i18n = useUserProfileI18n();
  const actions = useUserProfileActions();
  const buttonRef = useRef<HTMLElement>(null);
  const isWebhook = user.bot === true && user.discriminator === '0000';
  const groups = [
    [
      onViewProfile != null && !isCurrentUser && (
        <MenuItem key="view-profile" id="view-profile" label={i18n.VIEW_FULL_PROFILE} action={onViewProfile} />
      ),
      actions.onInviteToServer != null && !isCurrentUser && !isWebhook && !isBot && (
        <MenuItem
          key="invite"
          id="invite-to-server"
          label={i18n.INVITE_TO_SERVER}
          action={() => actions.onInviteToServer?.(user)}
        />
      ),
    ],
    [
      actions.onIgnore != null && !isCurrentUser && !isWebhook && (
        <MenuItem key="ignore" id="ignore" label={i18n.IGNORE} action={() => actions.onIgnore?.(user)} />
      ),
      actions.onBlock != null && !isCurrentUser && !isWebhook && (
        <MenuItem key="block" id="block" label={i18n.BLOCK} color="danger" action={() => actions.onBlock?.(user)} />
      ),
      actions.onReport != null && !isCurrentUser && !isWebhook && (
        <MenuItem
          key="report"
          id={isBot ? 'report-app' : 'report-user'}
          label={isBot ? i18n.REPORT_APP : i18n.REPORT_USER_PROFILE}
          color="danger"
          action={() => actions.onReport?.(user, guildId ?? null)}
        />
      ),
    ],
    [
      actions.onCopyUserId != null && !isBot && (
        <MenuItem
          key="copy-user-id"
          id="copy-user-id"
          label={i18n.COPY_USER_ID}
          action={() => actions.onCopyUserId?.(user)}
        />
      ),
    ],
  ].map((items) => items.filter(Boolean));
  if (groups.every((items) => items.length === 0)) return null;
  const popout = (
    <Popout
      targetElementRef={buttonRef}
      renderPopout={({ closePopout }) => (
        <Menu
          navId={isBot ? 'user-bot-profile-overflow-menu' : 'user-profile-overflow-menu'}
          aria-label={i18n.PROFILE_ACTIONS}
          onClose={closePopout}
          onSelect={undefined}
        >
          {groups.map((items, index) => (
            <MenuGroup key={index}>{items}</MenuGroup>
          ))}
        </Menu>
      )}
    >
      {(props) => (
        <BannerButton
          icon={MoreHorizontalIcon}
          tooltipText={i18n.MORE}
          aria-label={i18n.MORE}
          {...triggerProps(props)}
          buttonRef={buttonRef}
        />
      )}
    </Popout>
  );
  if (isBot) return popout;
  return (
    <div className={styles.overflowButtonContainer}>
      <div>{popout}</div>
    </div>
  );
};

UserProfileOverflowMenuButton.displayName = 'UserProfileOverflowMenuButton';
