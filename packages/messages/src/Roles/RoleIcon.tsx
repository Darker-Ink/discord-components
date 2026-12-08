import { useMemo, type MouseEventHandler, type Ref } from 'react';
import clsx from 'clsx';
import { Clickable, FocusRing, Tooltip } from '@discord-mana/components';
import { CDN_URL, getImageSize, useMessageResolvers, type APIResolvedRole } from '../MessageComponents/resolvers';
import { useRolesI18n } from './rolesI18n';
import type { APIRole, APIRoleGuild } from './types';
import styles from './RoleIcon.module.css';

export const getDefaultRoleIconURL = (role: Pick<APIResolvedRole, 'id' | 'icon'>, size?: number) => {
  if (role.icon == null) return null;
  if (role.icon.startsWith('data:')) return role.icon;
  const query = size != null ? `size=${getImageSize(size)}&quality=lossless` : 'quality=lossless';
  return `${CDN_URL}/role-icons/${role.id}/${role.icon}.webp?${query}`;
};

/** Roles have icons in servers with `ROLE_ICONS`, and server subscription roles everywhere. */
export const canRoleHaveIcon = (guild: APIRoleGuild | null | undefined, role: APIRole) =>
  role.tags?.subscription_listing_id != null || guild?.features?.includes('ROLE_ICONS') === true;

export interface RoleIconData {
  src?: string | null;
  unicodeEmoji?: { url: string | null; allNamesString: string } | null;
  name: string;
  size: number;
}

/**
 * The icon a role shows (custom image or unicode emoji), when its server allows role icons. `guild` defaults to
 * the `resolveGuild` resolver.
 */
export const useRoleIcon = ({
  role,
  guildId,
  guild: guildProp,
  size = 20,
}: {
  role: APIRole | null | undefined;
  guildId?: string | null;
  guild?: APIRoleGuild | null;
  size?: number;
}): RoleIconData | null => {
  const resolvers = useMessageResolvers();
  return useMemo(() => {
    if (role == null) return null;
    const guild = guildProp !== undefined ? guildProp : guildId != null ? resolvers.resolveGuild?.(guildId) : null;
    if (!canRoleHaveIcon(guild, role)) return null;
    const src =
      role.icon != null ? (resolvers.getRoleIconURL?.(role, size) ?? getDefaultRoleIconURL(role, size)) : null;
    const emoji = role.unicode_emoji;
    const unicodeEmoji =
      emoji != null
        ? {
            url: resolvers.getEmojiURL?.({ name: emoji, size }) ?? null,
            allNamesString: `:${resolvers.getEmojiName?.({ name: emoji }) ?? emoji}:`,
          }
        : null;
    if (src == null && unicodeEmoji == null) return null;
    return { src, unicodeEmoji, name: role.name, size };
  }, [role, guildId, guildProp, resolvers, size]);
};

export interface RoleIconProps {
  className?: string;
  /** The icon's image. */
  src?: string | null;
  /** A unicode emoji icon; it wins over `src`. */
  unicodeEmoji?: { url: string | null; allNamesString: string } | null;
  /** The role's name, for the tooltip and the image's alt text. */
  name: string;
  size?: number;
  enableTooltip?: boolean;
  enableHeight?: boolean;
  onClick?: MouseEventHandler<HTMLElement>;
  ref?: Ref<HTMLImageElement>;
}

/** A role's icon, with the role's name in a tooltip. */
export const RoleIcon = ({
  className,
  src,
  unicodeEmoji,
  name,
  size = 20,
  enableTooltip = true,
  enableHeight = true,
  onClick,
  ref,
}: RoleIconProps) => {
  const i18n = useRolesI18n();
  if (src == null && unicodeEmoji == null) return null;
  const imageClassName = clsx(styles.roleIcon, className, { [styles.clickable!]: onClick != null });
  const image =
    unicodeEmoji != null ? (
      <img
        ref={ref}
        alt={unicodeEmoji.allNamesString}
        className={imageClassName}
        height={enableHeight ? size : undefined}
        src={unicodeEmoji.url ?? undefined}
        width={size}
      />
    ) : (
      <img
        ref={ref}
        alt={i18n.ROLE_ICON_ALT(name)}
        className={imageClassName}
        height={enableHeight ? size : undefined}
        src={src ?? undefined}
        width={size}
      />
    );
  return (
    <Tooltip asContainer text={name} shouldShow={enableTooltip} tag="span">
      {onClick == null ? (
        <FocusRing offset={{ left: 5 }}>{image}</FocusRing>
      ) : (
        <Clickable onClick={onClick} tag="span" focusProps={{ offset: { left: 5 } }}>
          {image}
        </Clickable>
      )}
    </Tooltip>
  );
};

RoleIcon.displayName = 'RoleIcon';
