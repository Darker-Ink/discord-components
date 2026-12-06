import chroma from 'chroma-js';
import { GUILD_TAG_BADGES, type GuildTagBadgePreset, type GuildTagBadgeTintSlot } from './guildTagBadgeData';

export * from './guildTagBadgeData';

/** The client's tint: each shade keeps its weighted luminance in the picked color's hue. */
const tintSlot = (slot: GuildTagBadgeTintSlot, color: string | null | undefined) => {
  if (color == null) return slot.base;
  if (!chroma.valid(color)) return slot.base.map(() => '#000000');
  const tint = chroma(color);
  const tintLuminance = tint.luminance();
  return slot.luminances.map((luminance, index) => {
    const [base, weight] = slot.weights[index]!;
    return tint.luminance((luminance * base + tintLuminance * weight) / (base + weight)).hex();
  });
};

export interface GuildTagBadgePresetOptions {
  badge: GuildTagBadgePreset;
  /** The server's `badge_color_primary`; the badge's own colors without it. */
  primaryColor?: string | null;
  /** The server's `badge_color_secondary`, for badges with two colors. */
  secondaryColor?: string | null;
  size: number;
}

/** A preset badge's SVG markup, tinted with the server's colors. */
export const getGuildTagBadgePresetSVG = ({
  badge,
  primaryColor,
  secondaryColor,
  size,
}: GuildTagBadgePresetOptions) => {
  const data = GUILD_TAG_BADGES[badge];
  if (data == null) return null;
  const primary = tintSlot(data.primary, primaryColor);
  const secondary = data.secondary != null ? tintSlot(data.secondary, secondaryColor) : [];
  return data.svg
    .replace(
      /\$([ps])(\d+)/g,
      (_, slot: string, index: string) => (slot === 'p' ? primary : secondary)[Number(index)] ?? '#000000',
    )
    .replace('$w', String(size))
    .replace('$h', String(size));
};

/** A preset badge as an image URL (an SVG data URL): it loads nothing. */
export const getGuildTagBadgePresetURL = (options: GuildTagBadgePresetOptions) => {
  const svg = getGuildTagBadgePresetSVG(options);
  return svg == null ? null : `data:image/svg+xml,${encodeURIComponent(svg)}`;
};
