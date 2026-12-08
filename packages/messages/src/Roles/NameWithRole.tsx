import { useState, type ReactNode } from 'react';
import clsx from 'clsx';
import { Text, type TextVariant } from '@discord-mana/components';
import { RoleDot } from './RoleDot';
import { useGradientNameParts, useRoleGradient, type RoleColorStrings, type RoleStyle } from './roleColors';
import styles from './NameWithRole.module.css';

export interface NameWithRoleProps {
  name: ReactNode;
  /** The color of the member's top colored role (hex). */
  colorString?: string | null;
  /** That role's gradient, in servers with enhanced role colors. */
  colorStrings?: RoleColorStrings | null;
  /** That role's name, for the dot's tooltip. */
  roleName?: string;
  /** How role colors show: in the name (default), as a dot next to it, or not at all. */
  roleStyle?: RoleStyle;
  dotAlignment?: 'left' | 'right';
  className?: string;
  nameTextClassName?: string;
  /** Animates a gradient name (the client does on hover). */
  animateRoleGradient?: boolean;
  /** Renders the name as `Text` of this variant. */
  variant?: TextVariant;
  displayNameStylesFont?: string;
  displayInline?: boolean;
}

/** A name in its role color: the color or gradient on the text, or a role dot next to it. */
export const NameWithRole = ({
  roleStyle = 'username',
  name,
  colorString,
  roleName,
  colorStrings,
  dotAlignment = 'left',
  className,
  nameTextClassName,
  animateRoleGradient,
  variant,
  displayNameStylesFont = '',
  displayInline = false,
}: NameWithRoleProps) => {
  const [hovered, setHovered] = useState(false);
  const isUsername = roleStyle === 'username';
  const hasGradient = colorStrings?.primaryColor != null && colorStrings.secondaryColor != null;
  const gradient = isUsername && hasGradient;
  const { gradientStyle, gradientClassName, gradientGlowClassName } = useRoleGradient({
    colorStrings,
    roleStyle: 'username',
    animateGradient: animateRoleGradient === true || hovered,
  });
  const parts = useGradientNameParts(typeof name === 'string' ? name : null);
  const nameProps = {
    className: clsx(styles.name, nameTextClassName, displayNameStylesFont, {
      [clsx(styles.username, styles.desaturateUserColors)]: isUsername,
      [gradientClassName]: gradient,
    }),
    children: typeof name === 'string' ? parts : name,
  };
  const glowProps = { className: clsx(styles.nameGlow, gradientGlowClassName, displayNameStylesFont), children: name };
  const dot =
    roleStyle === 'dot' ? (
      <RoleDot
        color={colorString}
        colors={hasGradient ? colorStrings : null}
        name={roleName}
        className={dotAlignment === 'left' ? styles.roleDotLeft : styles.roleDotRight}
        hoverOverride={animateRoleGradient === true || hovered}
      />
    ) : null;
  return (
    <span
      className={clsx(className, styles.container, { [styles.displayInline!]: displayInline })}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {dotAlignment === 'left' && dot}
      <span
        className={clsx(styles.nameContainer, { [styles.displayInline!]: displayInline })}
        style={{
          color: isUsername && !hasGradient && colorString != null ? colorString : undefined,
          ...(gradient ? gradientStyle : {}),
        }}
      >
        {variant != null ? (
          <Text tag="span" color="currentColor" variant={variant} {...nameProps} />
        ) : (
          <span {...nameProps} />
        )}
        {gradient &&
          (variant != null ? (
            <Text tag="span" color="currentColor" aria-hidden variant={variant} {...glowProps} />
          ) : (
            <span aria-hidden {...glowProps} />
          ))}
      </span>
      {dotAlignment === 'right' && dot}
    </span>
  );
};

NameWithRole.displayName = 'NameWithRole';
