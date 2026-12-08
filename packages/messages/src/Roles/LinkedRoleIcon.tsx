import clsx from 'clsx';
import chroma from 'chroma-js';
import { tokens } from '@discord-mana/components';
import { LinkIcon } from '@discord-mana/icons';
import { PRIMARY_300 } from './roleColors';
import styles from './LinkedRoleIcon.module.css';

const WHITE = tokens.unsafe_rawColors.WHITE.resolve({ saturation: 1 }).hex();
const PRIMARY_630 = tokens.unsafe_rawColors.PRIMARY_630.resolve({ saturation: 1 }).hex();

const toHsl = (color: number) => {
  const r = ((color >> 16) & 255) / 255;
  const g = ((color >> 8) & 255) / 255;
  const b = (color & 255) / 255;
  const min = Math.min(r, g, b);
  const max = Math.max(r, g, b);
  const delta = max - min;
  let hue = delta === 0 ? 0 : max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  hue = Math.round(60 * hue);
  if (hue < 0) hue += 360;
  const lightness = (max + min) / 2;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
  return { h: hue, s: +saturation.toFixed(3), l: +lightness.toFixed(3) };
};

const toHsla = (color: number) => {
  const { h, s, l } = toHsl(color);
  return `hsla(${h}, ${+(100 * s).toFixed(1)}%, ${+(100 * l).toFixed(1)}%, 1)`;
};

const luminance = (color: number) => {
  const [r, g, b] = [(color >> 16) & 255, (color >> 8) & 255, color & 255].map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};

const contrast = (a: number, b: number) => {
  const first = luminance(a);
  const second = luminance(b);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
};

export interface LinkedRoleIconProps {
  /** The role's color (hex); defaults to the client's gray. */
  color?: string | null;
  size: number;
  /** The link's color; defaults to white or dark gray, whichever reads better on `color`. */
  forcedIconColor?: string;
  className?: string;
  iconClassName?: string;
}

/** The icon of a linked role (one members get through their connections): a link on a circle of the role's color. */
export const LinkedRoleIcon = ({ color, size, forcedIconColor, className, iconClassName }: LinkedRoleIconProps) => {
  const background = color ?? PRIMARY_300;
  const backgroundNumber = chroma(background).num();
  const iconColor =
    forcedIconColor ??
    (contrast(backgroundNumber, chroma(WHITE).num()) > contrast(backgroundNumber, chroma(PRIMARY_630).num())
      ? WHITE
      : PRIMARY_630);
  const margin = size / 8;
  return (
    <div
      style={{
        background: toHsla(backgroundNumber),
        width: size,
        height: size,
        borderRadius: size,
        lineHeight: `${size}px`,
      }}
      className={className}
    >
      <LinkIcon
        size="custom"
        color={iconColor}
        className={clsx(styles.linkIcon, iconClassName)}
        width={size - 2 * margin}
        height={size - 2 * margin}
        style={{ margin }}
      />
    </div>
  );
};

LinkedRoleIcon.displayName = 'LinkedRoleIcon';
