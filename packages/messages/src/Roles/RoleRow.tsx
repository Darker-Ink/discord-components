import { useLayoutEffect, useRef, type MouseEventHandler, type Ref } from 'react';
import clsx from 'clsx';
import { Clickable, IconButton, Text, Tooltip, useMergeRefs } from '@discord-mana/components';
import {
  ChevronSmallRightIcon,
  DragIcon,
  EyeIcon,
  GroupIcon,
  LockIcon,
  MoreHorizontalIcon,
  PencilIcon,
  ShieldUserIcon,
  UserIcon,
} from '@discord-mana/icons';
import { useMessageResolvers } from '../MessageComponents/resolvers';
import { LinkedRoleIcon } from './LinkedRoleIcon';
import { RoleIcon, useRoleIcon } from './RoleIcon';
import {
  DEFAULT_ROLE_COLOR_STRING,
  getEnhancedColorStrings,
  getRoleColorString,
  getRoleColorStrings,
  useRoleGradientStops,
} from './roleColors';
import { useRolesI18n } from './rolesI18n';
import type { APIRole, APIRoleGuild } from './types';
import everyoneStyles from './EveryoneRoleRow.module.css';
import styles from './RoleRow.module.css';
import tableStyles from './RolesTable.module.css';

export interface RoleShieldIconProps {
  role: APIRole;
  guild?: APIRoleGuild | null;
  size: number;
  enableTooltip?: boolean;
  className?: string;
  /** Classes of the shield drawn for roles without an icon. */
  defaultIconClassName?: string;
}

/** A role's icon, or a shield in the role's color (or gradient) for roles without one. */
export const RoleShieldIcon = ({
  role,
  guild,
  size,
  enableTooltip,
  className,
  defaultIconClassName,
}: RoleShieldIconProps) => {
  const colorStrings = getEnhancedColorStrings(guild?.features, getRoleColorStrings(role));
  const { hasGradient, stops, gradientId } = useRoleGradientStops(
    colorStrings?.primaryColor,
    colorStrings?.secondaryColor,
    colorStrings?.tertiaryColor,
  );
  const icon = useRoleIcon({ role, guild: guild ?? null, size });
  if (icon != null) return <RoleIcon {...icon} className={className} enableTooltip={enableTooltip} />;
  const gradient = colorStrings != null && hasGradient;
  const color = gradient ? `url(#${gradientId})` : (getRoleColorString(role) ?? DEFAULT_ROLE_COLOR_STRING);
  return (
    <>
      {gradient && (
        <svg width="0" height="0" style={{ position: 'absolute' }}>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
            {stops}
          </linearGradient>
        </svg>
      )}
      <ShieldUserIcon
        size="custom"
        className={clsx(className, defaultIconClassName)}
        color={color}
        width={size}
        height={size}
      />
    </>
  );
};

RoleShieldIcon.displayName = 'RoleShieldIcon';

const RoleLockIcon = ({ className, tooltipText }: { className?: string; tooltipText: string }) => (
  <Tooltip text={tooltipText}>
    <div className={className}>
      <LockIcon size="custom" color="currentColor" width={16} height={16} />
    </div>
  </Tooltip>
);

RoleLockIcon.displayName = 'RoleLockIcon';

/** Why the viewer can't edit a role: it's their highest role, or it ranks above it. */
export type RoleLockReason = 'highest-role' | 'higher-role';

export interface RoleRowProps {
  role: APIRole;
  /** The role's server: `ENHANCED_ROLE_COLORS` draws gradient shields and `ROLE_ICONS` role icons. */
  guild?: APIRoleGuild | null;
  /** The role's server id, to resolve `guild` with the `resolveGuild` resolver when it isn't given. */
  guildId?: string | null;
  memberCount: number;
  /** Locks the role: a lock with the reason, a View button instead of Edit, and no drag handle. */
  locked?: RoleLockReason | null;
  /** Hides the drag handle (the client does while the list is filtered). */
  disableDrag?: boolean;
  /** Marks the row as a drag source (`draggable`), for the app's drag and drop. */
  draggable?: boolean;
  /** Turns off the hover highlight (the client does while another role is dragged). */
  disableHover?: boolean;
  /** Draws the row as the empty slot of a role being dragged. */
  isDragging?: boolean;
  /** Where a dragged role would drop: the line above or below this row. */
  dropIndicator?: 'before' | 'after' | null;
  /** Opens the role (row click and the Edit or View button, which only shows with it). */
  onClick?: MouseEventHandler<HTMLElement>;
  /** Opens the role's members (the member count). */
  onClickMembers?: MouseEventHandler<HTMLElement>;
  /** Opens the role's menu (right click, and the More button, which only shows with it). */
  onContextMenu?: MouseEventHandler<HTMLElement>;
  /** The drag handle was hovered (the client only lets a role be dragged from it). */
  onDragHandleHoverChange?: (hovered: boolean) => void;
  className?: string;
  ref?: Ref<HTMLElement>;
}

/** A role in the server settings' role list: drag handle, icon and name, member count, and Edit and More buttons. */
export const RoleRow = ({
  role,
  guild: guildProp,
  guildId = guildProp?.id,
  memberCount,
  locked = null,
  disableDrag = false,
  draggable,
  disableHover = false,
  isDragging = false,
  dropIndicator = null,
  onClick,
  onClickMembers,
  onContextMenu,
  onDragHandleHoverChange,
  className,
  ref,
}: RoleRowProps) => {
  const i18n = useRolesI18n();
  const resolvers = useMessageResolvers();
  const guild = guildProp !== undefined ? guildProp : guildId != null ? resolvers.resolveGuild?.(guildId) : null;
  const nodeRef = useRef<HTMLElement>(null);
  const rowRef = useMergeRefs<HTMLElement>(nodeRef, ref);
  // Drag and drop libraries mark their sources on the element, after the row's own attributes.
  useLayoutEffect(() => {
    if (draggable === true) nodeRef.current?.setAttribute('draggable', 'true');
    else nodeRef.current?.removeAttribute('draggable');
  }, [draggable, isDragging]);
  if (isDragging)
    return <div ref={ref as Ref<HTMLDivElement>} className={clsx(styles.roleRow, styles.roleRowDragging, className)} />;
  const lockText =
    locked === 'highest-role' ? i18n.LOCKED_HIGHEST_ROLE : locked === 'higher-role' ? i18n.LOCKED_HIGHER_ROLE : null;
  const isLocked = lockText != null;
  return (
    <Clickable
      className={clsx(styles.roleRow, className, {
        [styles.roleRowDisableHover!]: disableHover,
        [styles.containerDragBefore!]: dropIndicator === 'before',
        [styles.containerDragAfter!]: dropIndicator === 'after',
      })}
      onClick={onClick}
      onContextMenu={onContextMenu}
      innerRef={rowRef}
      data-dnd-name={role.name}
      aria-label={i18n.ROLE_ROW_LABEL(role.name, memberCount)}
    >
      <div
        className={clsx(styles.dragIcon, tableStyles.dragSpacing, {
          [styles.dragIconHidden!]: isLocked || disableDrag,
        })}
        onMouseEnter={() => onDragHandleHoverChange?.(true)}
        onMouseLeave={() => onDragHandleHoverChange?.(false)}
      >
        <DragIcon size="xs" color="currentColor" />
      </div>
      <div className={clsx(styles.roleNameContainer, tableStyles.roleNameSpacing)}>
        {role.tags?.guild_connections === null ? (
          <LinkedRoleIcon className={styles.roleFlowerStar} color={getRoleColorString(role)} size={24} />
        ) : (
          <RoleShieldIcon
            guild={guild}
            role={role}
            size={24}
            className={styles.roleIcon}
            defaultIconClassName={clsx(styles.shield, styles.desaturateUserColors)}
          />
        )}
        <Text className={styles.roleName} color="text-strong" variant="body-md/medium">
          {role.name}
        </Text>
        {lockText != null ? <RoleLockIcon className={styles.lock} tooltipText={lockText} /> : null}
      </div>
      <Tooltip text={i18n.VIEW_MEMBERS} position="right">
        <Clickable className={clsx(styles.memberCountContainer, tableStyles.memberSpacing)} onClick={onClickMembers}>
          <Text variant="body-md/normal" color="none">
            {memberCount}
          </Text>
          <UserIcon size="custom" color="currentColor" className={styles.person} width={20} height={20} />
        </Clickable>
      </Tooltip>
      <div className={clsx(styles.buttonsContainer, tableStyles.buttonsSpacing)}>
        {onClick != null && (
          <Tooltip text={isLocked ? i18n.VIEW : i18n.EDIT}>
            <IconButton
              variant="secondary"
              aria-label={isLocked ? i18n.VIEW : i18n.EDIT}
              icon={isLocked ? EyeIcon : PencilIcon}
              onClick={onClick}
            />
          </Tooltip>
        )}
        {onContextMenu != null && (
          <Tooltip text={i18n.MORE}>
            <IconButton variant="secondary" aria-label={i18n.MORE} icon={MoreHorizontalIcon} onClick={onContextMenu} />
          </Tooltip>
        )}
      </div>
    </Clickable>
  );
};

RoleRow.displayName = 'RoleRow';

export interface EveryoneRoleRowProps {
  /** The server's @everyone role (its name is "@everyone"). */
  role: Pick<APIRole, 'name'>;
  onClick?: MouseEventHandler<HTMLElement>;
  className?: string;
}

/** The card above the role list that opens the @everyone role ("Default Permissions"). */
export const EveryoneRoleRow = ({ role, onClick, className }: EveryoneRoleRowProps) => {
  const i18n = useRolesI18n();
  return (
    <Clickable className={clsx(everyoneStyles.container, className)} onClick={onClick}>
      <div className={everyoneStyles.icon}>
        <GroupIcon size="custom" color="currentColor" width={20} height={20} />
      </div>
      <div className={everyoneStyles.description}>
        <Text className={everyoneStyles.label} color="none" variant="body-md/semibold">
          {i18n.DEFAULT_PERMISSIONS}
        </Text>
        <Text color="none" variant="body-xs/normal">
          {role.name}
          {' • '}
          {i18n.APPLIES_TO_ALL_MEMBERS}
        </Text>
      </div>
      <ChevronSmallRightIcon
        size="custom"
        width={24}
        height={24}
        color="currentColor"
        className={everyoneStyles.arrow}
      />
    </Clickable>
  );
};

EveryoneRoleRow.displayName = 'EveryoneRoleRow';
