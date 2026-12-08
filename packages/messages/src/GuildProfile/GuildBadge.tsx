import { Children, useId, type KeyboardEvent, type ReactElement, type ReactNode } from 'react';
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
  BoostGemBadgeIcon,
  BoostTier1SimpleIcon,
  BoostTier2SimpleIcon,
  BoostTier3SimpleIcon,
  CheckmarkSmallIcon,
  ExperimentalWebBadgeIcon,
  FlowerStarIcon,
  HomeIcon,
  PartnerIcon,
  StaffBadgeIcon,
  type FlowerStarIconProps,
  type PartnerIconProps,
} from '@discord-mana/icons';
import {
  GuildBadgeTypes,
  GuildVisibilities,
  getGuildBadgeType,
  getGuildTraits,
  type GuildBadgeType,
  type GuildTraits,
  type GuildVisibility,
} from './guildProfileUtils';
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
  allowFullSizedIcon,
  ...props
}: FlowerStarContainerProps) => {
  const child = Children.only(children);
  const isRedesignIcon = !allowFullSizedIcon;
  return (
    <div className={clsx(flowerStarStyles.flowerStarContainer, className)} style={{ width: size, height: size }}>
      <FlowerStarIcon
        {...(props as FlowerStarIconProps)}
        className={clsx(flowerStarClassName, flowerStarStyles.flowerStar)}
      />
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
  IconComponent?: (props: PartnerIconProps) => ReactNode;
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
        <BoostGemBadgeIcon width={18} height={18} className={styles.gemIcon} />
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
