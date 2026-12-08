import { memo, type MouseEventHandler } from 'react';
import clsx from 'clsx';
import { Heading, HiddenVisually } from '@discord-mana/components';
import { RoleIcon, useRoleIcon } from '../Roles/RoleIcon';
import type { APIRole } from '../Roles/types';
import { useMemberListI18n } from './memberListI18n';
import styles from './MembersGroup.module.css';
import headingStyles from './SectionHeading.module.css';

// A no-break space and an em dash: "Online — 12".
const SEPARATOR = '\u00a0\u2014 ';

/** The member list's built-in groups (members without a hoisted role). */
export const MembersGroupIds = { ONLINE: 'online', OFFLINE: 'offline', UNKNOWN: 'unknown' } as const;

export interface MembersGroupProps {
  /** A hoisted role's id, or `MembersGroupIds.ONLINE`/`OFFLINE`; `UNKNOWN` draws a loading placeholder. */
  id: string;
  /** The heading: the role's name, "Online" or "Offline". */
  title: string;
  /** How many members the group has; without it there's no count. */
  count?: number | null;
  /** The hoisted role, for its icon (custom image or emoji). */
  role?: APIRole | null;
  guildId?: string | null;
  /** Right click on the role icon (the client offers to copy its image). */
  onRoleIconContextMenu?: MouseEventHandler<HTMLElement>;
  className?: string;
}

/** A section heading of the member list ("Online — 12"), with the hoisted role's icon. */
export const MembersGroup = memo(
  ({ id, title, count, role, guildId, onRoleIconContextMenu, className = styles.membersGroup }: MembersGroupProps) => {
    const i18n = useMemberListI18n();
    const icon = useRoleIcon({ role, guildId, size: 16 });
    if (id === MembersGroupIds.UNKNOWN)
      return (
        <div className={className}>
          <div className={styles.memberGroupsPlaceholder} />
        </div>
      );
    return (
      <Heading variant="body-sm/medium" className={clsx(className, headingStyles.container)} color="none">
        <HiddenVisually>{count == null ? title : i18n.MEMBERS_GROUP_LABEL(title, count)}</HiddenVisually>
        <div className={styles.membersGroupHeader} aria-hidden>
          {icon != null ? (
            <span onContextMenu={onRoleIconContextMenu}>
              <RoleIcon className={styles.roleIcon} {...icon} />
            </span>
          ) : null}
          <span className={styles.membersGroupName}>{title}</span>
          {count == null ? null : <span>{`${SEPARATOR}${count.toLocaleString('en-US')}`}</span>}
        </div>
      </Heading>
    );
  },
);

MembersGroup.displayName = 'MembersGroup';
