import { useCallback, useState, type HTMLAttributes } from 'react';
import clsx from 'clsx';
import { Mask, MaskIDs } from '@discord-mana/components';
import { ClockIcon, SlashBoxIcon } from '@discord-mana/icons';
import { getDefaultAvatarURL } from '@discord-mana/messages';
import {
  ApplicationCommandSectionType,
  BuiltInSectionId,
  type APIApplicationCommandApplication,
  type ApplicationCommandSection,
} from '../../core/applicationCommands';
import { useEditorContext } from '../../core/context';
import applicationIconStyles from './ApplicationIcon.module.css';
import builtInStyles from './BuiltInSectionIcon.module.css';

const CDN_URL = 'https://cdn.discordapp.com';

/** An application's icon like the client picks it: its bot's avatar first, then the application's icon. */
export const getApplicationCommandIconURL = (application: APIApplicationCommandApplication, size: number) => {
  if (application.bot != null)
    return getDefaultAvatarURL({ ...application.bot, discriminator: application.bot.discriminator ?? '0' }, size);
  if (application.icon != null) return `${CDN_URL}/app-icons/${application.id}/${application.icon}.png?size=${size}`;
  return getDefaultAvatarURL({ id: application.id, username: application.name, discriminator: '0' }, size);
};

export interface ApplicationCommandSectionIconProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  section: ApplicationCommandSection;
  width: number;
  height: number;
  isSelected?: boolean;
  selectable?: boolean;
  isSquircle?: boolean;
  padding?: number;
}

/** An application's section icon: its avatar in a circle that turns into a squircle when hovered or selected. */
export const ApplicationIcon = ({
  section,
  isSelected,
  width,
  height,
  className,
  selectable = false,
  isSquircle,
  onFocus,
  onBlur,
  onMouseOver,
  onMouseLeave,
  ...props
}: ApplicationCommandSectionIconProps) => {
  const { resolvers } = useEditorContext();
  const [hovered, setHovered] = useState(false);
  const handleFocus = useCallback(
    (event: React.FocusEvent<HTMLDivElement>) => {
      setHovered(true);
      onFocus?.(event);
    },
    [onFocus],
  );
  const handleBlur = useCallback(
    (event: React.FocusEvent<HTMLDivElement>) => {
      setHovered(false);
      onBlur?.(event);
    },
    [onBlur],
  );
  const handleMouseOver = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      setHovered(true);
      onMouseOver?.(event);
    },
    [onMouseOver],
  );
  const handleMouseLeave = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      setHovered(false);
      onMouseLeave?.(event);
    },
    [onMouseLeave],
  );
  const src =
    section.application != null
      ? (resolvers.getApplicationCommandIconURL?.(section.application, width) ??
        getApplicationCommandIconURL(section.application, width))
      : undefined;
  return (
    <div
      {...props}
      className={clsx(applicationIconStyles.wrapper, className, {
        [applicationIconStyles.selectable]: selectable,
        [applicationIconStyles.selected]: selectable && isSelected,
      })}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onMouseOver={handleMouseOver}
      onMouseLeave={handleMouseLeave}
    >
      <Mask
        className={applicationIconStyles.mask}
        mask={isSquircle || (selectable && (isSelected || hovered)) ? MaskIDs.SQUIRCLE : MaskIDs.AVATAR_DEFAULT}
        width={width}
        height={height}
      >
        <img alt="" className={applicationIconStyles.icon} style={{ width, height }} src={src} />
      </Mask>
    </div>
  );
};

ApplicationIcon.displayName = 'ApplicationIcon';

/** The icon of the client's own sections: built-in commands and frequently used ones. */
export const BuiltInSectionIcon = ({
  section,
  className,
  width,
  height,
  padding,
  isSelected,
  selectable = false,
  isSquircle: _isSquircle,
  ...props
}: ApplicationCommandSectionIconProps) => {
  const Icon =
    section.id === BuiltInSectionId.BUILT_IN
      ? SlashBoxIcon
      : section.id === BuiltInSectionId.FRECENCY
        ? ClockIcon
        : null;
  return (
    <div
      className={clsx(builtInStyles.wrapper, className, {
        [builtInStyles.selectable]: selectable,
        [builtInStyles.selected]: selectable && isSelected,
      })}
      style={{ width, height, padding: padding ?? 0 }}
    >
      {Icon != null ? (
        <Icon
          className={builtInStyles.icon}
          color="currentColor"
          size="custom"
          width={width}
          height={height}
          {...(props as object)}
        />
      ) : null}
    </div>
  );
};

BuiltInSectionIcon.displayName = 'BuiltInSectionIcon';

/** A section's icon: the client's own sections have a glyph, applications their icon. */
export const ApplicationCommandSectionIcon = (props: ApplicationCommandSectionIconProps) =>
  props.section.type === ApplicationCommandSectionType.BUILT_IN ? (
    <BuiltInSectionIcon {...props} />
  ) : (
    <ApplicationIcon {...props} />
  );

ApplicationCommandSectionIcon.displayName = 'ApplicationCommandSectionIcon';
