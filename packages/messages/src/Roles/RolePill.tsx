import type { CSSProperties, ReactNode, Ref } from 'react';
import clsx from 'clsx';
import { Text, Tooltip, type TextColor, type TextVariant } from '@discord-mana/components';
import { LinkIcon } from '@discord-mana/icons';
import { useMessageResolvers } from '../MessageComponents/resolvers';
import { RoleCircle, RoleDot } from './RoleDot';
import { RoleIcon, useRoleIcon } from './RoleIcon';
import {
  getEnhancedColorStrings,
  getRoleColorString,
  getRoleColorStrings,
  PRIMARY_300,
  type RoleStyle,
} from './roleColors';
import type { APIRole, APIRoleGuild } from './types';
import styles from './RoleList.module.css';

export interface RolePillProps {
  role: APIRole;
  /** The role's server: `ENHANCED_ROLE_COLORS` shows gradients and `ROLE_ICONS` role icons. */
  guild?: APIRoleGuild | null;
  /** The role's server id, to resolve `guild` with the `resolveGuild` resolver when it isn't given. */
  guildId?: string | null;
  /** Shows the role's color as a circle (default) or, with the "dot" role style, as a dot. */
  roleStyle?: RoleStyle;
  /** Content after the name (e.g. a remove button). */
  trailing?: ReactNode;
  itemRef?: Ref<HTMLDivElement>;
  /** The name's id, for labelling the pill. */
  labelId?: string;
  className?: string;
  style?: CSSProperties;
  textVariant?: TextVariant;
  textColor?: TextColor;
}

/** A role as the pills in profiles show it: its color, the name (with a tooltip when cut off) and its icon. */
export const RolePill = ({
  role,
  guild: guildProp,
  guildId = guildProp?.id,
  roleStyle = 'username',
  trailing,
  itemRef,
  labelId,
  className,
  style,
  textVariant = 'body-xs/normal',
  textColor = 'text-default',
}: RolePillProps) => {
  const resolvers = useMessageResolvers();
  const guild = guildProp !== undefined ? guildProp : guildId != null ? resolvers.resolveGuild?.(guildId) : null;
  const icon = useRoleIcon({ role, guild: guild ?? null, size: 12 });
  const colors = getEnhancedColorStrings(guild?.features, getRoleColorStrings(role));
  const isLinkedRole = role.tags?.guild_connections === null;
  const color = getRoleColorString(role) ?? PRIMARY_300;
  return (
    <div ref={itemRef} className={clsx(styles.role, className)} style={style}>
      {roleStyle === 'dot' ? (
        <RoleDot className={styles.roleDot} color={color} background={false} colors={colors} tooltip={false} />
      ) : (
        <RoleCircle color={color} colors={colors} />
      )}
      {isLinkedRole && (
        <LinkIcon className={styles.connectionRoleIcon} size="custom" width={12} height={12} color="currentColor" />
      )}
      <Tooltip text={role.name} overflowOnly ariaHidden>
        <Text variant={textVariant} color={textColor} className={styles.roleName} id={labelId}>
          {role.name}
        </Text>
      </Tooltip>
      {icon != null ? (
        <span className={styles.roleIcon}>
          <RoleIcon {...icon} enableTooltip={false} />
        </span>
      ) : null}
      {trailing}
    </div>
  );
};

RolePill.displayName = 'RolePill';
