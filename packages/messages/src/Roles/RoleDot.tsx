import { useState } from 'react';
import clsx from 'clsx';
import { Tooltip } from '@discord-mana/components';
import { useRoleGradient, useRoleGradientStops, type RoleColorStrings } from './roleColors';
import styles from './RoleDot.module.css';

export interface RoleDotProps {
  /** The role's color (hex). */
  color?: string | null;
  /** The role's gradient; it wins over `color`. */
  colors?: RoleColorStrings | null;
  /** The role's name, for the tooltip. */
  name?: string;
  className?: string;
  /** Draws the rounded square behind the dot. */
  background?: boolean;
  /** Shows the role's name in a tooltip on hover. */
  tooltip?: boolean;
  /** Animates a gradient as if the dot were hovered. */
  hoverOverride?: boolean;
}

const RoleDotSvg = ({ color, colors, className, background = true, hoverOverride }: RoleDotProps) => {
  const [hovered, setHovered] = useState(false);
  const primary = colors?.primaryColor ?? color;
  const { hasGradient, stops, gradientId, animatedGradientId } = useRoleGradientStops(
    primary,
    colors?.secondaryColor,
    colors?.tertiaryColor,
  );
  if (primary == null) return null;
  return (
    <svg
      className={clsx(styles.svg, className)}
      viewBox="0 0 20 20"
      fill="none"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {hasGradient && (
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%" spreadMethod="reflect">
            {stops}
          </linearGradient>
          <linearGradient id={animatedGradientId} x1="0%" y1="0%" x2="100%" y2="0%" spreadMethod="reflect">
            {stops}
            <animate attributeName="x1" from="0%" to="200%" dur="3s" repeatCount="indefinite" />
            <animate attributeName="x2" from="100%" to="300%" dur="3s" repeatCount="indefinite" />
          </linearGradient>
        </defs>
      )}
      {background && (
        <path
          className={styles.background}
          d="M0 4C0 1.79086 1.79086 0 4 0H16C18.2091 0 20 1.79086 20 4V16C20 18.2091 18.2091 20 16 20H4C1.79086 20 0 18.2091 0 16V4Z"
        />
      )}
      <circle className={styles.dotBorderBase} cx="10" cy="10" r="6" />
      <circle
        className={clsx(styles.dotBorderColor, styles.desaturateUserColors)}
        cx="10"
        cy="10"
        r="6"
        fill={hasGradient ? `url(#${gradientId})` : primary}
      />
      <circle
        className={clsx(styles.dot, styles.desaturateUserColors)}
        cx="10"
        cy="10"
        r="5"
        fill={hasGradient ? `url(#${hoverOverride === true || hovered ? animatedGradientId : gradientId})` : primary}
      />
    </svg>
  );
};

RoleDotSvg.displayName = 'RoleDotSvg';

/** A role's color as a dot (the "dot" role color style), with its name in a tooltip. */
export const RoleDot = (props: RoleDotProps) => {
  const { color, colors, name, tooltip = true } = props;
  if (color == null && colors == null) return null;
  if (!tooltip) return <RoleDotSvg {...props} />;
  return (
    <Tooltip __unsupportedReactNodeAsText={name}>
      <span aria-hidden>
        <RoleDotSvg {...props} />
      </span>
    </Tooltip>
  );
};

RoleDot.displayName = 'RoleDot';

export interface RoleCircleProps {
  color?: string | null;
  colors?: RoleColorStrings | null;
  className?: string;
}

/** A small filled circle in a role's color or gradient (role pills). */
export const RoleCircle = ({ color, colors, className }: RoleCircleProps) => {
  const { gradientStyle, gradientClassName } = useRoleGradient({ colorStrings: colors, roleStyle: 'dot' });
  if (color == null && colors == null) return null;
  const gradient = colors?.primaryColor != null && colors.secondaryColor != null;
  return (
    <span
      className={clsx(styles.roleCircle, styles.desaturateUserColors, className, { [gradientClassName]: gradient })}
      style={gradient ? gradientStyle : { backgroundColor: color ?? undefined }}
    />
  );
};

RoleCircle.displayName = 'RoleCircle';
