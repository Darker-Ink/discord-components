import { useContext, useMemo } from 'react';
import clsx from 'clsx';
import { AccessibilityPreferencesContext, tokens } from '@discord-mana/components';
import type { APIResolvedRole } from '../MessageComponents/resolvers';
import gradientStyles from '../UserProfile/RoleGradient.module.css';

/** A role's gradient colors as the client keeps them: hex strings, the secondary and tertiary optional. */
export interface RoleColorStrings {
  primaryColor: string;
  secondaryColor?: string | null;
  tertiaryColor?: string | null;
}

/** How the client shows role colors (Settings > Accessibility > Role Colors): in names, as a dot, or not at all. */
export type RoleStyle = 'username' | 'dot' | 'hidden';

export const ENHANCED_ROLE_COLORS = 'ENHANCED_ROLE_COLORS';

/** The color of roles without one (`DEFAULT_ROLE_COLOR`). */
export const DEFAULT_ROLE_COLOR_STRING = '#99aab5';

export const intToHex = (color: number) => `#${color.toString(16).padStart(6, '0')}`;

/** The role's color as a hex string; `null` for roles without one. */
export const getRoleColorString = (role: Pick<APIResolvedRole, 'color' | 'colors'>) => {
  const color = role.colors?.primary_color ?? role.color;
  return color === 0 ? null : intToHex(color);
};

/** The role's gradient (`colors`), when it has two or three colors. */
export const getRoleColorStrings = (role: Pick<APIResolvedRole, 'color' | 'colors'>): RoleColorStrings | null => {
  const colors = role.colors;
  if (colors == null || colors.secondary_color == null) return null;
  return {
    primaryColor: colors.primary_color === 0 ? DEFAULT_ROLE_COLOR_STRING : intToHex(colors.primary_color),
    secondaryColor: intToHex(colors.secondary_color),
    tertiaryColor: colors.tertiary_color == null ? null : intToHex(colors.tertiary_color),
  };
};

/** Gradients only show in servers with enhanced role colors (`ENHANCED_ROLE_COLORS`). */
export const getEnhancedColorStrings = (
  features: string[] | null | undefined,
  colorStrings: RoleColorStrings | null | undefined,
) =>
  features?.includes(ENHANCED_ROLE_COLORS) === true &&
  colorStrings?.primaryColor != null &&
  colorStrings.secondaryColor != null
    ? colorStrings
    : null;

/** The `<stop>`s of a gradient between two or three colors, and the ids of its static and animated SVG gradients. */
export const useRoleGradientStops = (
  primary: string | null | undefined,
  secondary: string | null | undefined,
  tertiary: string | null | undefined,
) =>
  useMemo(() => {
    const colors = [primary, secondary, tertiary].filter((color) => color != null);
    const step = colors.length > 1 ? 100 / (colors.length - 1) : 0;
    const key = colors.join('');
    return {
      hasGradient: colors.length >= 2,
      stops: colors.map((color, index) => (
        <stop key={index} offset={`${index * step}%`} style={{ stopColor: color }} />
      )),
      gradientId: `dotGradient-${key}`,
      animatedGradientId: `dotAnimatedGradient-${key}`,
    };
  }, [primary, secondary, tertiary]);

/** The class names and CSS variables that draw a role gradient on a name or a dot. */
export const useRoleGradient = ({
  colorStrings,
  roleStyle,
  includeConvenienceGlow,
  animateGradient,
}: {
  colorStrings: RoleColorStrings | null | undefined;
  roleStyle: RoleStyle;
  includeConvenienceGlow?: boolean;
  animateGradient?: boolean;
}) => {
  const { reducedMotion } = useContext(AccessibilityPreferencesContext);
  return useMemo(() => {
    const isUsername = roleStyle === 'username';
    const glow = isUsername && includeConvenienceGlow === true;
    const primary = colorStrings?.primaryColor ?? DEFAULT_ROLE_COLOR_STRING;
    const base =
      colorStrings?.tertiaryColor != null ? gradientStyles.threeColorGradient : gradientStyles.twoColorGradient;
    return {
      gradientStyle: {
        '--custom-gradient-color-1': primary,
        '--custom-gradient-color-2': colorStrings?.secondaryColor ?? primary,
        '--custom-gradient-color-3': colorStrings?.tertiaryColor ?? primary,
      } as React.CSSProperties,
      gradientClassName: clsx(base, {
        [gradientStyles.usernameGradient!]: isUsername,
        [gradientStyles.convenienceGlowGradient!]: glow,
        [gradientStyles.convenienceGlowGradientActive!]: glow && animateGradient === true,
        [gradientStyles.gradientDotAnimation!]: !reducedMotion.enabled && roleStyle === 'dot',
        [gradientStyles.animateGradient!]: animateGradient === true && isUsername,
      }),
      gradientGlowClassName: clsx(base, gradientStyles.usernameGlow, {
        [gradientStyles.usernameGradient!]: isUsername,
        [gradientStyles.animateGradient!]: animateGradient === true && isUsername,
        [gradientStyles.usernameGlowActive!]: isUsername && animateGradient === true,
      }),
    };
  }, [colorStrings, roleStyle, includeConvenienceGlow, animateGradient, reducedMotion.enabled]);
};

const EMOJI = String.raw`\p{Emoji}(?:\p{EMod}|[\u{E0020}-\u{E007E}]+\u{E007F}|️?⃣?)`;
/** Matches each emoji (with modifiers, flags and ZWJ sequences) in a name. */
export const createEmojiRegex = () => new RegExp(String.raw`\p{RI}{2}|(?![#*\d](?!️?⃣))${EMOJI}(?:‍${EMOJI})*`, 'gu');

/** Wraps emoji in a gradient name in spans that keep their own colors. */
export const useGradientNameParts = (name: string | null | undefined, className?: string) =>
  useMemo(() => {
    if (name == null) return name;
    const regex = createEmojiRegex();
    const parts: React.ReactNode[] = [];
    let last = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(name)) !== null) {
      if (match.index > last) parts.push(name.slice(last, match.index));
      parts.push(
        <span key={`emoji${match.index}`} className={clsx(gradientStyles.emoji, className)}>
          {match[0]}
        </span>,
      );
      last = regex.lastIndex;
    }
    if (last < name.length) parts.push(name.slice(last));
    return parts;
  }, [name, className]);

export const PRIMARY_300 = tokens.unsafe_rawColors.PRIMARY_300.resolve({ saturation: 1 }).hex();
