import { Children, useId, type ComponentProps, type KeyboardEvent, type ReactElement, type ReactNode } from 'react';
import clsx from 'clsx';
import {
  Clickable,
  HiddenVisually,
  RichTooltip,
  Text,
  isThemeDark,
  tokens,
  useThemeContext,
} from '@discord-mana/components';
import {
  BoostTier1SimpleIcon,
  BoostTier2SimpleIcon,
  BoostTier3SimpleIcon,
  CheckmarkSmallIcon,
  ExperimentalWebBadgeIcon,
  HomeIcon,
  StaffBadgeIcon,
} from '@discord-mana/icons';
import {
  GuildBadgeTypes,
  GuildVisibilities,
  getGuildBadgeType,
  getGuildTraits,
  type GuildBadgeType,
  type GuildTraits,
  type GuildVisibility,
} from './guildProfile';
import { useGuildProfileActions } from './GuildProfileActions';
import { useGuildProfileI18n, type GuildProfileI18n } from './guildProfileI18n';
import { LegacyTooltip, LegacyTooltipColors, type LegacyTooltipColor } from './LegacyTooltip';
import { GuildPremiumTiers, type GuildPremiumTier } from './types';
import boostStyles from './BoostedGuildIcon.module.css';
import flowerStarStyles from './FlowerStar.module.css';
import styles from './GuildBadge.module.css';
import headerStyles from './GuildHeaderBadge.module.css';

/** The parts of a server its badge reads. */
export interface GuildBadgeGuild {
  id: string;
  features: string[];
  premiumSubscriberCount: number;
  premiumTier: number;
}

const stopPropagation = (event: KeyboardEvent) => event.stopPropagation();

type SvgProps = Omit<ComponentProps<'svg'>, 'color'> & { color?: string; size?: string; foreground?: string };

const FlowerStar = ({ width = 16, height = 16, color = 'currentColor', foreground, ...props }: SvgProps) => (
  <svg
    {...props}
    aria-hidden={props['aria-hidden'] ?? props['aria-label'] == null}
    role={props.role ?? 'img'}
    width={width}
    height={height}
    viewBox="0 0 16 16"
  >
    <path
      className={foreground}
      fill={color}
      fillRule="evenodd"
      clipRule="evenodd"
      d="M5.52995 0.431867C6.27995 0.181867 7.2 1.23199 8 1.23199C8.8 1.23199 9.75007 0.231867 10.4701 0.431867C11.19 0.631965 11.38 2.07173 12 2.52171C12.62 2.9717 14.0003 2.70184 14.4603 3.32184C14.9199 3.94191 14.2303 5.16178 14.4603 5.91169C14.6903 6.66159 15.9998 7.21166 16 8.00153C16 8.79146 14.72 9.38146 14.4798 10.0914C14.2398 10.8014 14.9198 12.0919 14.4798 12.6819C14.0397 13.2716 12.6401 13.0321 12.0202 13.482C11.4002 13.932 11.2298 15.3219 10.4798 15.5719C9.72987 15.8216 8.80967 14.7717 8.00973 14.7717C7.2098 14.7719 6.25964 15.7718 5.53971 15.5719C4.81995 15.3716 4.61982 13.9321 4 13.482C3.38 13.032 1.99971 13.3019 1.53971 12.6819C1.07975 12.0619 1.76971 10.8414 1.53971 10.0914C1.30939 9.34159 0 8.79139 0 8.00153C0.000177681 7.21159 1.2802 6.62163 1.52018 5.91169C1.76012 5.20167 1.08021 3.91183 1.52018 3.32184C1.96018 2.73184 3.36999 3.0017 4 2.52171C4.62997 2.04173 4.78003 0.681954 5.52995 0.431867Z"
    />
  </svg>
);

FlowerStar.displayName = 'FlowerStar';

export interface FlowerStarContainerProps {
  children: ReactElement;
  size?: number;
  className?: string;
  flowerStarClassName?: string;
  /** Lets the icon inside take its own size instead of the 10px box. */
  allowFullSizedIcon?: boolean;
  color?: string;
  stroke?: string;
}

/** The scalloped badge shape verified, partnered and boosted servers wear, with an icon on top. */
export const FlowerStarContainer = ({
  children,
  size = 16,
  className,
  flowerStarClassName,
  ...props
}: FlowerStarContainerProps) => {
  const child = Children.only(children);
  const isRedesignIcon = !props.allowFullSizedIcon;
  return (
    <div className={clsx(flowerStarStyles.flowerStarContainer, className)} style={{ width: size, height: size }}>
      <FlowerStar {...(props as SvgProps)} className={clsx(flowerStarClassName, flowerStarStyles.flowerStar)} />
      <div
        className={clsx(flowerStarStyles.childContainer, {
          [flowerStarStyles.redesignIconChildContainer]: isRedesignIcon,
        })}
      >
        {child}
      </div>
    </div>
  );
};

FlowerStarContainer.displayName = 'FlowerStarContainer';

type IconComponentProps = {
  size?: 'custom';
  width?: number;
  height?: number;
  className?: string;
  color?: string;
  colorClass?: string;
};

const PartnerIcon = ({ size, width, height, color, colorClass, ...props }: IconComponentProps) => (
  <svg
    {...({ ...props, size, foreground: colorClass } as ComponentProps<'svg'>)}
    aria-hidden
    role="img"
    width={width ?? 24}
    height={height ?? 24}
    viewBox="0 0 16 16"
  >
    <path
      d="M10.5906 6.39993L9.19223 7.29993C8.99246 7.39993 8.89258 7.39993 8.69281 7.29993C8.59293 7.19993 8.39317 7.09993 8.29328 6.99993C7.89375 6.89993 7.5941 6.99993 7.29445 7.19993L6.79504 7.49993L4.29797 9.19993C3.69867 9.49993 2.99949 9.39993 2.69984 8.79993C2.30031 8.29993 2.50008 7.59993 2.99949 7.19993L5.99598 5.19993C6.79504 4.69993 7.79387 4.49993 8.69281 4.69993C9.49188 4.89993 10.0912 5.29993 10.5906 5.89993C10.7904 6.09993 10.6905 6.29993 10.5906 6.39993Z"
      fill={color ?? 'currentColor'}
    />
    <path
      d="M13.4871 7.79985C13.4871 8.19985 13.2874 8.59985 12.9877 8.79985L9.89135 10.7999C9.29206 11.1999 8.69276 11.3999 7.99358 11.3999C7.69393 11.3999 7.49417 11.3999 7.19452 11.2999C6.39545 11.0999 5.79616 10.6999 5.29674 10.0999C5.19686 9.89985 5.29674 9.69985 5.39663 9.59985L6.79499 8.69985C6.89487 8.59985 7.09463 8.59985 7.19452 8.69985C7.39428 8.79985 7.59405 8.89985 7.69393 8.99985C8.09346 8.99985 8.39311 8.99985 8.69276 8.79985L9.39194 8.39985L11.3896 6.99985L11.6892 6.79985C12.1887 6.49985 12.9877 6.59985 13.2874 7.09985C13.4871 7.39985 13.4871 7.59985 13.4871 7.79985Z"
      fill={color ?? 'currentColor'}
    />
  </svg>
);

PartnerIcon.displayName = 'PartnerIcon';

const GemIcon = ({ width = 10, height = 10, className }: { width?: number; height?: number; className?: string }) => (
  <svg
    className={className}
    aria-hidden
    role="img"
    width={width}
    height={height}
    viewBox="0 0 17 22"
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
  >
    <g filter="url(#filter0_d_1296_1706)">
      <path
        opacity="0.55"
        d="M8.49999 3.7998L4.85999 7.4398V12.5598L8.49999 16.1998L12.14 12.5598V7.4398L8.49999 3.7998ZM10.32 11.7998L8.49999 13.6265L6.67999 11.8065V8.19314L8.49999 6.37314L10.32 8.19314V11.7998Z"
        fill="white"
      />
      <path
        opacity="0.8"
        d="M6.67999 8.19354V11.8069L8.49999 13.6269L10.32 11.8069V8.19354L8.49999 6.37354L6.67999 8.19354Z"
        fill="white"
      />
      <path d="M8.5 3.7998V6.37314L10.32 8.19314L12.14 7.4398L8.5 3.7998Z" fill="white" />
    </g>
    <defs>
      <filter
        id="filter0_d_1296_1706"
        x="-3.5"
        y="-1"
        width="24"
        height="24"
        filterUnits="userSpaceOnUse"
        colorInterpolationFilters="sRGB"
      >
        <feFlood floodOpacity="0" result="BackgroundImageFix" />
        <feColorMatrix
          in="SourceAlpha"
          type="matrix"
          values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
          result="hardAlpha"
        />
        <feOffset dy="1" />
        <feGaussianBlur stdDeviation="2" />
        <feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.14 0" />
        <feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_1296_1706" />
        <feBlend mode="normal" in="SourceGraphic" in2="effect1_dropShadow_1296_1706" result="shape" />
      </filter>
    </defs>
  </svg>
);

GemIcon.displayName = 'GemIcon';

export const getPremiumTierName = (i18n: GuildProfileI18n, tier: number) => {
  switch (tier) {
    case GuildPremiumTiers.NONE:
      return i18n.NO_LEVEL;
    case GuildPremiumTiers.TIER_1:
      return i18n.PREMIUM_TIER_1;
    case GuildPremiumTiers.TIER_2:
      return i18n.PREMIUM_TIER_2;
    case GuildPremiumTiers.TIER_3:
      return i18n.PREMIUM_TIER_3;
    default:
      throw Error('Not a valid tier type');
  }
};

const getBadgeTooltip = (i18n: GuildProfileI18n, badgeType: GuildBadgeType, visibility: GuildVisibility) => {
  const description =
    visibility === GuildVisibilities.PUBLIC
      ? i18n.VISIBILITY_PUBLIC
      : visibility === GuildVisibilities.APPLY_TO_JOIN
        ? i18n.VISIBILITY_APPLY_TO_JOIN
        : i18n.VISIBILITY_INVITE_ONLY;
  const title = visibility === GuildVisibilities.PUBLIC ? i18n.DISCOVERABLE_SERVER : i18n.COMMUNITY_SERVER;
  switch (badgeType) {
    case GuildBadgeTypes.STAFF:
      return { tooltipTitle: i18n.STAFF, tooltipSubtitle: i18n.STAFF, tooltipDescription: i18n.STAFF };
    case GuildBadgeTypes.VERIFIED:
      return { tooltipTitle: title, tooltipSubtitle: i18n.VERIFIED, tooltipDescription: description };
    case GuildBadgeTypes.PARTNERED:
      return { tooltipTitle: title, tooltipSubtitle: i18n.PARTNERED, tooltipDescription: description };
    case GuildBadgeTypes.VERIFIED_AND_PARTNERED:
      return { tooltipTitle: title, tooltipSubtitle: i18n.VERIFIED_AND_PARTNERED, tooltipDescription: description };
    case GuildBadgeTypes.COMMUNITY:
      return { tooltipTitle: i18n.COMMUNITY_SERVER, tooltipDescription: description };
    case GuildBadgeTypes.DISCOVERABLE:
      return { tooltipTitle: i18n.DISCOVERABLE_SERVER, tooltipDescription: i18n.VISIBILITY_PUBLIC };
    default:
      return { tooltipTitle: i18n.UNKNOWN };
  }
};

interface BadgeConfig {
  IconComponent?: (props: IconComponentProps) => ReactNode;
  foregroundDarkColor?: string;
  foregroundLightColor?: string;
  backgroundDarkColor?: string;
  backgroundLightColor?: string;
  premiumBackgroundColor?: string;
  premiumForegroundColor?: string;
  sizeAdjustment?: number;
}

const BADGE_CONFIGS: Record<GuildBadgeType, BadgeConfig> = {
  [GuildBadgeTypes.STAFF]: {
    IconComponent: StaffBadgeIcon,
    foregroundDarkColor: tokens.unsafe_rawColors.WHITE.css,
    foregroundLightColor: tokens.unsafe_rawColors.WHITE.css,
    backgroundDarkColor: tokens.unsafe_rawColors.GREEN_360.css,
    backgroundLightColor: tokens.unsafe_rawColors.GREEN_360.css,
  },
  [GuildBadgeTypes.VERIFIED_AND_PARTNERED]: {
    IconComponent: CheckmarkSmallIcon,
    foregroundDarkColor: tokens.unsafe_rawColors.WHITE.css,
    foregroundLightColor: tokens.unsafe_rawColors.WHITE.css,
    backgroundDarkColor: tokens.unsafe_rawColors.GREEN_360.css,
    backgroundLightColor: tokens.unsafe_rawColors.GREEN_360.css,
  },
  [GuildBadgeTypes.VERIFIED]: {
    IconComponent: CheckmarkSmallIcon,
    foregroundDarkColor: tokens.unsafe_rawColors.WHITE.css,
    foregroundLightColor: tokens.unsafe_rawColors.WHITE.css,
    backgroundDarkColor: tokens.unsafe_rawColors.GREEN_360.css,
    backgroundLightColor: tokens.unsafe_rawColors.GREEN_360.css,
  },
  [GuildBadgeTypes.PARTNERED]: {
    IconComponent: PartnerIcon,
    foregroundDarkColor: tokens.unsafe_rawColors.WHITE.css,
    foregroundLightColor: tokens.unsafe_rawColors.WHITE.css,
    backgroundDarkColor: tokens.unsafe_rawColors.BRAND_500.css,
    backgroundLightColor: tokens.unsafe_rawColors.BRAND_500.css,
  },
  [GuildBadgeTypes.COMMUNITY]: {
    IconComponent: HomeIcon,
    foregroundDarkColor: tokens.unsafe_rawColors.PRIMARY_500.css,
    foregroundLightColor: tokens.unsafe_rawColors.WHITE.css,
    backgroundDarkColor: tokens.unsafe_rawColors.WHITE.css,
    backgroundLightColor: tokens.unsafe_rawColors.PRIMARY_500.css,
    premiumBackgroundColor: 'PREMIUM_GUILD_BADGE_V2_BACKGROUND',
    premiumForegroundColor: tokens.unsafe_rawColors.WHITE.css,
    sizeAdjustment: 2,
  },
  [GuildBadgeTypes.DISCOVERABLE]: {},
  [GuildBadgeTypes.NONE]: {},
};

const PremiumTooltipFooter = ({ guildTraits }: { guildTraits: GuildTraits }) => {
  const i18n = useGuildProfileI18n();
  return (
    <div className={styles.tooltipPremiumFooterContainer}>
      <div className={clsx(styles.tooltipPremiumFooterSegment, styles.tooltipPremiumFooterTierSegment)}>
        <GemIcon width={18} height={18} className={styles.gemIcon} />
        <Text variant="body-xs/semibold" color="text-overlay-light">
          {getPremiumTierName(i18n, guildTraits.premiumTier)}
        </Text>
      </div>
      <div className={styles.tooltipPremiumFooterSegment}>
        <Text variant="body-xs/semibold" color="text-overlay-light">
          {i18n.BOOSTS(guildTraits.premiumSubscriberCount)}
        </Text>
      </div>
    </div>
  );
};

PremiumTooltipFooter.displayName = 'GuildBadgePremiumTooltipFooter';

const GuildBadgeTooltipContent = ({
  badgeType,
  guildTraits,
}: {
  badgeType: GuildBadgeType;
  guildTraits: GuildTraits;
}) => {
  const i18n = useGuildProfileI18n();
  const { tooltipTitle, tooltipSubtitle, tooltipDescription } = getBadgeTooltip(
    i18n,
    badgeType,
    guildTraits.visibility,
  );
  return (
    <>
      <div className={styles.tooltipBodyContainer}>
        <Text color="interactive-text-active" variant="body-xs/semibold">
          {tooltipTitle}
        </Text>
        {tooltipSubtitle != null ? (
          <Text color="text-muted" variant="body-xs/medium">
            {tooltipSubtitle}
          </Text>
        ) : null}
        {tooltipDescription != null ? (
          <Text color="text-muted" variant="body-xs/medium">
            {tooltipDescription}
          </Text>
        ) : null}
      </div>
      {guildTraits.premium ? <PremiumTooltipFooter guildTraits={guildTraits} /> : null}
    </>
  );
};

GuildBadgeTooltipContent.displayName = 'GuildBadgeTooltipContent';

export interface GuildBadgeProps {
  guild: GuildBadgeGuild;
  /** The viewer is a member: boosted servers' badges open boosting (with `onOpenGuildBoosting`). */
  isMember?: boolean;
  size?: number;
  tooltipColor?: LegacyTooltipColor;
  tooltipPosition?: 'top' | 'bottom' | 'left' | 'right';
  className?: string;
  flowerStarClassName?: string;
  iconClassName?: string;
  badgeStrokeColor?: string;
  badgeColor?: string;
  disableBoostClick?: boolean;
  'aria-label'?: string;
}

/** A server's verified, partnered, community or discoverable badge, with its details in a tooltip. */
export const GuildBadge = ({
  guild,
  isMember = false,
  size = 18,
  tooltipColor = LegacyTooltipColors.BRAND,
  tooltipPosition,
  className,
  flowerStarClassName,
  iconClassName,
  badgeStrokeColor,
  badgeColor,
  disableBoostClick,
  'aria-label': ariaLabel,
}: GuildBadgeProps) => {
  const i18n = useGuildProfileI18n();
  const { onOpenGuildBoosting } = useGuildProfileActions();
  const { theme } = useThemeContext();
  const descriptionId = useId();
  const gradientId = useId();
  const guildTraits = getGuildTraits(guild);
  const badgeType = getGuildBadgeType(guildTraits);
  const canOpenBoosting = guildTraits.premium && isMember && disableBoostClick !== true && onOpenGuildBoosting != null;
  if (badgeType === GuildBadgeTypes.NONE) return null;
  const isDiscoverable = badgeType === GuildBadgeTypes.DISCOVERABLE;
  const {
    IconComponent,
    backgroundDarkColor,
    backgroundLightColor,
    foregroundDarkColor,
    foregroundLightColor,
    premiumBackgroundColor,
    premiumForegroundColor,
    sizeAdjustment,
  } = BADGE_CONFIGS[badgeType];
  if (IconComponent == null && !isDiscoverable) return null;
  let foreground: string | undefined;
  let background: string | undefined;
  if (guildTraits.premium) {
    foreground = premiumForegroundColor;
    background = premiumBackgroundColor != null ? `url(#${gradientId})` : undefined;
  }
  const dark = isThemeDark(theme);
  foreground = foreground ?? (dark ? foregroundDarkColor : foregroundLightColor);
  background = background ?? (dark ? backgroundDarkColor : backgroundLightColor);
  const iconSize = Math.floor(0.75 * size) - (sizeAdjustment ?? 0);
  const { tooltipTitle, tooltipSubtitle } = getBadgeTooltip(i18n, badgeType, guildTraits.visibility);
  const label = ariaLabel ?? tooltipSubtitle ?? tooltipTitle;
  const tooltip = <GuildBadgeTooltipContent badgeType={badgeType} guildTraits={guildTraits} />;
  const badge =
    IconComponent == null ? (
      <ExperimentalWebBadgeIcon
        size="custom"
        width={size}
        height={size}
        className={clsx(className, iconClassName)}
        color={tokens.colors.BADGE_INVERTED_BACKGROUND}
        secondaryColor={tokens.colors.BADGE_INVERTED_TEXT}
      />
    ) : (
      <FlowerStarContainer
        className={className}
        flowerStarClassName={flowerStarClassName}
        allowFullSizedIcon
        color={background ?? badgeColor}
        stroke={badgeStrokeColor}
        size={size}
      >
        <IconComponent
          size="custom"
          width={iconSize}
          height={iconSize}
          className={iconClassName}
          color={foreground ?? 'currentColor'}
        />
      </FlowerStarContainer>
    );
  return (
    <>
      {guildTraits.premium && premiumBackgroundColor != null && (
        // The client defines this gradient once at its root.
        <svg
          aria-hidden
          style={{ position: 'absolute', pointerEvents: 'none', top: -1, left: -1, width: 1, height: 1 }}
          viewBox="0 0 1 1"
        >
          <linearGradient id={gradientId} gradientTransform="rotate(45)">
            <stop offset="0" stopColor={tokens.unsafe_rawColors.PREMIUM_TIER_2_PURPLE.css} />
            <stop offset="1" stopColor={tokens.unsafe_rawColors.PREMIUM_TIER_2_PINK.css} />
          </linearGradient>
        </svg>
      )}
      <LegacyTooltip
        color={tooltipColor}
        position={tooltipPosition}
        aria-label={false}
        text={tooltip}
        tooltipContentClassName={styles.tooltipRemovePadding}
      >
        {(props) =>
          canOpenBoosting ? (
            <Clickable
              {...props}
              aria-label={label}
              aria-describedby={descriptionId}
              onClick={(event) => {
                props.onClick?.();
                event.stopPropagation();
                event.preventDefault();
                onOpenGuildBoosting?.(guild.id);
              }}
              tabIndex={0}
            >
              {badge}
            </Clickable>
          ) : (
            <div {...props} role="img" aria-label={label} aria-describedby={descriptionId} tabIndex={-1}>
              {badge}
            </div>
          )
        }
      </LegacyTooltip>
      <HiddenVisually id={descriptionId}>{tooltip}</HiddenVisually>
    </>
  );
};

GuildBadge.displayName = 'GuildBadge';

const ICON_BACKGROUND_CLASS_NAMES: Record<number, string | undefined> = {
  [GuildPremiumTiers.NONE]: boostStyles.iconBackgroundTierNone,
  [GuildPremiumTiers.TIER_1]: boostStyles.iconBackgroundTierOne,
  [GuildPremiumTiers.TIER_2]: boostStyles.iconBackgroundTierTwo,
  [GuildPremiumTiers.TIER_3]: boostStyles.iconBackgroundTierThree,
};

const ICON_CLASS_NAMES: Record<number, string | undefined> = {
  [GuildPremiumTiers.NONE]: boostStyles.iconTierNone,
  [GuildPremiumTiers.TIER_1]: boostStyles.iconTierOne,
  [GuildPremiumTiers.TIER_2]: boostStyles.iconTierTwo,
  [GuildPremiumTiers.TIER_3]: boostStyles.iconTierThree,
};

/** The boost level's gem (`BoostTier{1,2,3}SimpleIcon`). */
export const PremiumGuildTierIcon = ({
  tier,
  ...props
}: {
  tier: GuildPremiumTier | number;
  color?: string;
  className?: string;
}) => {
  switch (tier) {
    case GuildPremiumTiers.NONE:
    case GuildPremiumTiers.TIER_1:
      return <BoostTier1SimpleIcon {...props} />;
    case GuildPremiumTiers.TIER_2:
      return <BoostTier2SimpleIcon {...props} />;
    case GuildPremiumTiers.TIER_3:
      return <BoostTier3SimpleIcon {...props} />;
    default:
      throw Error('Not a valid tier type');
  }
};

PremiumGuildTierIcon.displayName = 'PremiumGuildTierIcon';

const PremiumGuildIcon = ({
  premiumTier,
  iconBackgroundClassName,
  iconClassName,
  size,
}: {
  premiumTier: number;
  iconBackgroundClassName?: string;
  iconClassName?: string | null;
  size: number;
}) => (
  <FlowerStarContainer className={clsx(iconBackgroundClassName, ICON_BACKGROUND_CLASS_NAMES[premiumTier])} size={size}>
    <PremiumGuildTierIcon
      tier={premiumTier}
      color="currentColor"
      className={clsx(iconClassName, boostStyles.boostedGuildIconGem, ICON_CLASS_NAMES[premiumTier])}
    />
  </FlowerStarContainer>
);

PremiumGuildIcon.displayName = 'PremiumGuildIcon';

const BoostedGuildBadge = ({
  guild,
  isMember,
  isBannerVisible,
  disableBoostClick,
}: {
  guild: GuildBadgeGuild;
  isMember: boolean;
  isBannerVisible: boolean;
  disableBoostClick?: boolean;
}) => {
  const i18n = useGuildProfileI18n();
  const { onOpenGuildBoosting } = useGuildProfileActions();
  const { premiumTier, premiumSubscriberCount } = guild;
  if (premiumSubscriberCount === 0 && premiumTier === GuildPremiumTiers.NONE) return null;
  const title = premiumTier === GuildPremiumTiers.NONE ? i18n.NO_LEVEL : getPremiumTierName(i18n, premiumTier);
  return (
    <div className={headerStyles.guildIconContainer} onKeyPress={stopPropagation}>
      <RichTooltip title={title} body={i18n.BOOSTS(premiumSubscriberCount)} position="bottom">
        <Clickable
          onClick={(event) => {
            event.stopPropagation();
            event.preventDefault();
            if (isMember && disableBoostClick !== true) onOpenGuildBoosting?.(guild.id);
          }}
        >
          <PremiumGuildIcon
            size={18}
            premiumTier={premiumTier}
            iconBackgroundClassName={
              isBannerVisible ? headerStyles.boostedGuildTierIconBackgroundWithVisibleBanner : undefined
            }
            iconClassName={
              isBannerVisible && premiumTier !== GuildPremiumTiers.TIER_3
                ? headerStyles.boostedGuildTierMutedIconWithVisibleBanner
                : null
            }
          />
        </Clickable>
      </RichTooltip>
    </div>
  );
};

BoostedGuildBadge.displayName = 'BoostedGuildBadge';

const GuildBadgeContainer = ({
  guild,
  isMember,
  disableColor,
  disableBoostClick,
}: {
  guild: GuildBadgeGuild;
  isMember: boolean;
  disableColor: boolean;
  disableBoostClick?: boolean;
}) => (
  <div className={headerStyles.guildIconV2Container} onKeyPress={stopPropagation}>
    <GuildBadge
      guild={guild}
      isMember={isMember}
      size={18}
      tooltipPosition="bottom"
      tooltipColor={LegacyTooltipColors.PRIMARY}
      className={clsx(headerStyles.guildBadge, { [headerStyles.disableColor]: disableColor })}
      disableBoostClick={disableBoostClick}
    />
  </div>
);

GuildBadgeContainer.displayName = 'GuildBadgeContainer';

const V2_BADGE_TYPES = new Set<GuildBadgeType>([
  GuildBadgeTypes.PARTNERED,
  GuildBadgeTypes.VERIFIED,
  GuildBadgeTypes.VERIFIED_AND_PARTNERED,
  GuildBadgeTypes.COMMUNITY,
  GuildBadgeTypes.DISCOVERABLE,
]);

export interface GuildHeaderBadgeProps {
  guild: GuildBadgeGuild;
  isMember?: boolean;
  disableBoostClick?: boolean;
}

/** The badge next to a server's name: its verified/partnered/community badge, else its boost level. */
export const GuildHeaderBadge = ({ guild, isMember = false, disableBoostClick }: GuildHeaderBadgeProps) => {
  if (V2_BADGE_TYPES.has(getGuildBadgeType(getGuildTraits(guild))))
    return (
      <GuildBadgeContainer
        guild={guild}
        isMember={isMember}
        disableColor={false}
        disableBoostClick={disableBoostClick}
      />
    );
  return (
    <BoostedGuildBadge
      guild={guild}
      isMember={isMember}
      isBannerVisible={false}
      disableBoostClick={disableBoostClick}
    />
  );
};

GuildHeaderBadge.displayName = 'GuildHeaderBadge';
