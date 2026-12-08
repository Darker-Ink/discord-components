import { createContext, useContext, useId, useMemo, type CSSProperties, type ReactNode } from 'react';
import clsx from 'clsx';
import {
  ClickableContainer,
  Stack,
  Text,
  TextButton,
  useManaContext,
  type TextColor,
  type TextVariant,
} from '@discord-mana/components';
import { HourglassIcon } from '@discord-mana/icons';
import { CDN_URL, getImageSize, useMessageResolvers } from '../../MessageComponents/resolvers';
import { LazyImage } from '../../media/LazyImage/LazyImage';
import { useProfileAssets } from '../resolvers';
import type {
  APIApplicationAsset,
  APIApplicationIdentity,
  APIApplicationWidgetFieldValue,
  APIApplicationWidgetSurface,
  APIProfileUser,
  APIWidgetApplication,
} from '../types';
import { UserProfileThemeContainer } from '../UserProfileThemeContainer';
import { useUserProfileI18n } from '../userProfileI18n';
import { useApplicationWidgetData, type ProfileApplicationWidget } from '../widgets';
import { UserProfileWidget } from './UserProfileWidget';
import bottomCollectionStyles from './WidgetBottomCollection.module.css';
import bottomProgressStyles from './WidgetBottomProgress.module.css';
import bottomStatStyles from './WidgetBottomStat.module.css';
import bottomStatsStyles from './WidgetBottomStats.module.css';
import dividerStyles from './ApplicationWidgetDivider.module.css';
import fadeMaskStyles from './WidgetLayoutFadeMask.module.css';
import iconStyles from './WidgetLayoutIcon.module.css';
import imageSkeletonStyles from './WidgetLayoutImageSkeleton.module.css';
import miniProfileContainedStyles from './MiniProfileContained.module.css';
import miniProfileHeroStyles from './MiniProfileHero.module.css';
import miniProfileLayoutStyles from './MiniProfileLayout.module.css';
import miniProfileStyles from './ApplicationWidgetMiniProfile.module.css';
import skeletonTextStyles from './WidgetLayoutSkeletonText.module.css';
import textStyles from './WidgetLayoutText.module.css';
import topContainedStyles from './WidgetTopContained.module.css';
import topHeroStyles from './WidgetTopHero.module.css';
import topTextStyles from './WidgetTopText.module.css';
import styles from './ApplicationWidget.module.css';

type ResolvedValue =
  | { type: 'string'; value: string; presentationType: string }
  | { type: 'number'; value: number; presentationType: string }
  | { type: 'media'; media: { url: string; width: number; height: number }; presentationType: string };

type DataValue =
  | { type: 'string'; value: string }
  | { type: 'number'; value: number }
  | { type: 'media'; media: { url: string; width: number; height: number } };

type ValueType = DataValue['type'];

const PRESENTATION_VALUE_TYPES: Record<string, ValueType[]> = {
  text: ['string'],
  number: ['number'],
  image: ['media'],
  duration: ['number'],
};

const hasSize = (media: { width?: number; height?: number }) =>
  media.width != null && media.width > 0 && media.height != null && media.height > 0;

const isMedia = (value: unknown): value is { proxy_url: string; width: number; height: number } =>
  typeof value === 'object' && value != null && 'url' in value && 'proxy_url' in value && 'loading_state' in value;

/** The user's data in the app, by key: the username, `data.primary` and `data.dynamic`. */
export const getApplicationIdentityData = (identity: APIApplicationIdentity | null | undefined) => {
  const profile = identity?.profile;
  const data: Record<string, DataValue> = {};
  if (profile == null) return data;
  if (profile.username != null) data.username = { type: 'string', value: profile.username };
  for (const [key, value] of Object.entries(profile.data?.primary ?? {})) {
    if (typeof value === 'string') data[key] = { type: 'string', value };
    else if (typeof value === 'number') data[key] = { type: 'number', value };
    else if (isMedia(value) && hasSize(value))
      data[key] = { type: 'media', media: { url: value.proxy_url, width: value.width, height: value.height } };
  }
  for (const entry of profile.data?.dynamic ?? []) {
    if (entry.type === 1) data[entry.name] = { type: 'string', value: entry.value as string };
    else if (entry.type === 2) data[entry.name] = { type: 'number', value: entry.value as number };
    else if (entry.type === 3 && typeof entry.value === 'object' && hasSize(entry.value))
      data[entry.name] = {
        type: 'media',
        media: { url: entry.value.proxy_url, width: entry.value.width, height: entry.value.height },
      };
  }
  return data;
};

const resolveField = (
  field: APIApplicationWidgetFieldValue | null | undefined,
  allowed: ValueType[],
  data: Record<string, DataValue>,
  assets: APIApplicationAsset[],
  getAssetURL: (asset: APIApplicationAsset) => string,
): ResolvedValue | null => {
  if (field == null) return null;
  switch (field.value_type) {
    case 'data': {
      const value = data[field.value];
      const presentation = field.presentation_type;
      if (value != null && PRESENTATION_VALUE_TYPES[presentation]?.includes(value.type) && allowed.includes(value.type))
        // Playtime comes in hours; durations format milliseconds.
        return field.value === 'playtime_hours' && value.type === 'number' && presentation === 'duration'
          ? { type: 'number', value: Math.floor(60 * value.value * 60000), presentationType: presentation }
          : { ...value, presentationType: presentation };
      return field.fallback != null ? resolveField(field.fallback, allowed, data, assets, getAssetURL) : null;
    }
    case 'custom_string':
      return field.presentation_type === 'text' && allowed.includes('string')
        ? { type: 'string', value: field.value, presentationType: 'text' }
        : null;
    case 'application_asset': {
      if (!allowed.includes('media')) return null;
      const asset = assets.find(({ key }) => key === field.value);
      return asset == null
        ? null
        : {
            type: 'media',
            media: { url: getAssetURL(asset), width: asset.metadata.width, height: asset.metadata.height },
            presentationType: 'image',
          };
    }
    default:
      return null;
  }
};

const exponent = (value: number) => {
  if (value === 0) return 0;
  let result = Math.floor(Math.log10(value));
  while (10 ** result > value) result--;
  while (10 ** (result + 1) <= value) result++;
  return result;
};

/** The client's compact numbers ("1.2K"), rounded down so they never overstate. */
const createNumberFormat = (locale: string) => {
  const digits = new Map<string, string>();
  const plain = new Intl.NumberFormat(locale, { useGrouping: false });
  for (let digit = 0; digit <= 9; digit++) digits.set(plain.format(digit), String(digit));
  const compact = new Intl.NumberFormat(locale, { notation: 'compact', compactDisplay: 'short' });
  const scales = new Map<number, number>();
  const scaleFor = (power: number) => {
    let scale = scales.get(power);
    if (scale === undefined) {
      const magnitude = 10 ** power;
      let text = '';
      for (const part of compact.formatToParts(magnitude)) {
        if (part.type === 'integer' || part.type === 'fraction')
          for (const character of part.value) text += digits.get(character) ?? character;
        else if (part.type === 'decimal') text += '.';
      }
      const shown = Number(text);
      scale = shown > 0 ? magnitude / shown : 1;
      scales.set(power, scale);
    }
    return scale;
  };
  return {
    format: (value: number) => {
      if (value === 0 || !Number.isFinite(value)) return compact.format(value);
      const power = exponent(Math.abs(value));
      const scale = power >= 0 ? scaleFor(power) : 1;
      const scaled = value / scale;
      const precision = Math.max(Math.min(exponent(Math.abs(scaled)) - 1, 0), -15);
      const factor = 10 ** -precision;
      const rounded = (Math.floor(scaled * factor) / factor) * scale;
      return compact.format(Number.isFinite(rounded) ? rounded : value);
    },
  };
};

type DurationFormatter = { format: (duration: Record<string, number>) => string };

const createDurationFormat = (locale: string): DurationFormatter => {
  const DurationFormat = (
    Intl as unknown as { DurationFormat?: new (locale: string, options: object) => DurationFormatter }
  ).DurationFormat;
  if (DurationFormat != null) return new DurationFormat(locale, { style: 'narrow' });
  return {
    format: ({ hours = 0, minutes = 0, seconds = 0 }) =>
      [hours > 0 && `${hours}h`, minutes > 0 && `${minutes}m`, seconds > 0 && `${seconds}s`]
        .filter(Boolean)
        .join(' ') || '0s',
  };
};

const formatDuration = (format: DurationFormatter, milliseconds: number) => {
  const total = Number.isFinite(milliseconds) ? Math.max(0, Math.floor(milliseconds)) : 0;
  return format.format({
    hours: Math.floor(total / 3600000),
    minutes: Math.floor(total / 60000) % 60,
    seconds: Math.floor(total / 1000) % 60,
    milliseconds: total % 1000,
  });
};

const percent = (value: number) => (Number.isNaN(value) ? 0 : Math.min(Math.max(Math.round(100 * value), 0), 100));

type Component = APIApplicationWidgetSurface['components'][string] | undefined;

interface LayoutContextValue {
  surface: APIApplicationWidgetSurface;
  header?: ReactNode;
  onClick?: () => void;
  numberFormat: ReturnType<typeof createNumberFormat>;
  durationFormat: DurationFormatter;
  renderText?: (text: string) => ReactNode;
  resolve: (field: APIApplicationWidgetFieldValue | null | undefined, allowed: ValueType[]) => ResolvedValue | null;
}

const LayoutContext = createContext<LayoutContextValue | null>(null);

LayoutContext.displayName = 'ApplicationWidgetLayoutContext';

const useLayout = () => {
  const context = useContext(LayoutContext);
  if (context == null) throw Error('useLayout must be used within an ApplicationWidgetLayout');
  return context;
};

const LayoutIcon = ({
  variant,
  media,
}: {
  variant: TextVariant;
  media: { url: string; width: number; height: number };
}) => (
  <Text variant={variant}>
    <img src={media.url} width={media.width} height={media.height} className={iconStyles.icon} alt="" />
  </Text>
);

LayoutIcon.displayName = 'ApplicationWidgetLayoutIcon';

const SkeletonText = ({ width, variant, className }: { width?: string; variant?: TextVariant; className?: string }) => (
  <Text variant={variant ?? 'body-md/normal'}>
    <div
      className={clsx(skeletonTextStyles.root, className)}
      style={width != null ? ({ '--skeleton-text-width': width } as CSSProperties) : undefined}
    >
      <div className={skeletonTextStyles.inner} />
    </div>
  </Text>
);

SkeletonText.displayName = 'ApplicationWidgetSkeletonText';

const ImageSkeleton = ({ className }: { className?: string }) => (
  <div className={clsx(imageSkeletonStyles.root, className)} />
);

ImageSkeleton.displayName = 'ApplicationWidgetImageSkeleton';

/** A text component: "label: text" with an optional icon, a skeleton while its data is missing. */
const LayoutText = ({
  component,
  variant,
  color,
  required = false,
  className,
  lineClamp,
  imagePosition = 'right',
}: {
  component: Component;
  variant: TextVariant;
  color?: TextColor;
  required?: boolean;
  className?: string;
  lineClamp?: number;
  imagePosition?: 'left' | 'right';
}) => {
  const { resolve, numberFormat, renderText } = useLayout();
  if (component == null) return required ? <SkeletonText variant={variant} className={className} /> : null;
  const text = resolve(component.fields.text, ['string', 'number']);
  const label = resolve(component.fields.label, ['string', 'number']);
  if (text == null && label == null) return <SkeletonText variant={variant} className={className} />;
  const icon = resolve(component.fields.icon, ['media']);
  const show = (value: ResolvedValue | null) =>
    value == null || value.type === 'media'
      ? null
      : typeof value.value === 'number'
        ? numberFormat.format(value.value)
        : value.value;
  const labelText = show(label);
  const prefix = labelText == null || labelText === '' ? '' : `${labelText}: `;
  const valueText = show(text);
  const content = `${prefix}${valueText == null || valueText === '' ? '–' : valueText}`;
  const iconNode = icon?.type === 'media' ? <LayoutIcon media={icon.media} variant={variant} /> : null;
  return (
    <div className={clsx(textStyles.container, className)}>
      {imagePosition === 'left' && iconNode}
      <Text variant={variant} color={color} lineClamp={lineClamp}>
        {renderText?.(content) ?? content}
      </Text>
      {imagePosition === 'right' && iconNode}
    </div>
  );
};

LayoutText.displayName = 'ApplicationWidgetLayoutText';

const HeroImage = ({
  media,
  className,
}: {
  media: { url: string; width: number; height: number };
  className?: string;
}) => (
  <img
    alt=""
    src={media.url}
    className={className}
    style={{ width: '100%', aspectRatio: media.width / media.height }}
  />
);

HeroImage.displayName = 'ApplicationWidgetHeroImage';

const useImageField = (name: string) => {
  const { surface, resolve } = useLayout();
  const value = resolve(surface.components[name]?.fields.image, ['media']);
  return value?.type === 'media' ? value.media : null;
};

const TopText = () => {
  const { surface } = useLayout();
  return (
    <div className={topTextStyles.content}>
      <LayoutText
        component={surface.components.title}
        variant="body-lg/medium"
        lineClamp={2}
        required
        className={topTextStyles.title}
      />
      {(['subtitle_1', 'subtitle_2', 'subtitle_3'] as const).map((name) => (
        <LayoutText
          key={name}
          component={surface.components[name]}
          variant="body-sm/normal"
          color="text-subtle"
          lineClamp={2}
        />
      ))}
    </div>
  );
};

TopText.displayName = 'ApplicationWidgetTopText';

const TopContained = () => {
  const { header } = useLayout();
  const image = useImageField('contained_image');
  return (
    <div className={topContainedStyles.root}>
      {header != null && <div className={topContainedStyles.header}>{header}</div>}
      <TopText />
      {image != null ? (
        <img alt="" src={image.url} className={topContainedStyles.image} />
      ) : (
        <ImageSkeleton className={topContainedStyles.imageSkeleton} />
      )}
    </div>
  );
};

TopContained.displayName = 'ApplicationWidgetTopContained';

const TopHero = () => {
  const { header } = useLayout();
  const image = useImageField('hero_image');
  return (
    <div className={topHeroStyles.root}>
      {header != null && <div className={topHeroStyles.header}>{header}</div>}
      <div className={topHeroStyles.contentContainer}>
        <TopText />
      </div>
      {image != null ? (
        <div className={topHeroStyles.imageGridPositioner}>
          <div className={topHeroStyles.imageOffsetPositioner}>
            <img alt="" src={image.url} className={clsx(topHeroStyles.image, fadeMaskStyles.imageFadeToLeftMask)} />
          </div>
        </div>
      ) : (
        <ImageSkeleton className={topHeroStyles.imageSkeleton} />
      )}
    </div>
  );
};

TopHero.displayName = 'ApplicationWidgetTopHero';

const BottomStat = ({ component }: { component: Component }) => {
  const { resolve, numberFormat, durationFormat, renderText } = useLayout();
  if (component == null)
    return (
      <div className={bottomStatStyles.container}>
        <SkeletonText variant="body-sm/medium" width="8ch" />
        <SkeletonText variant="body-xs/normal" width="6ch" />
      </div>
    );
  const value = resolve(component.fields.value, ['string', 'number']);
  const label = resolve(component.fields.label, ['string']);
  const icon = resolve(component.fields.icon, ['media']);
  const valueText =
    value == null || value.type === 'media'
      ? null
      : value.type === 'string'
        ? value.value
        : value.presentationType === 'duration'
          ? formatDuration(durationFormat, value.value)
          : numberFormat.format(value.value);
  return (
    <div className={bottomStatStyles.container}>
      {valueText != null ? (
        <div className={bottomStatStyles.value}>
          <Text variant="body-sm/medium" lineClamp={2}>
            {renderText?.(valueText) ?? valueText}
          </Text>
          {icon?.type === 'media' && <LayoutIcon variant="body-sm/medium" media={icon.media} />}
        </div>
      ) : (
        <SkeletonText variant="body-sm/medium" width="8ch" />
      )}
      {component.fields.label == null ? null : label?.type === 'string' ? (
        <Text variant="body-xs/normal" color="text-subtle" lineClamp={2}>
          {label.value}
        </Text>
      ) : (
        <SkeletonText variant="body-xs/normal" width="6ch" />
      )}
    </div>
  );
};

BottomStat.displayName = 'ApplicationWidgetStat';

const BottomStats = () => {
  const { surface } = useLayout();
  return (
    <div className={bottomStatsStyles.statsGrid}>
      {(['stat_1', 'stat_2', 'stat_3', 'stat_4', 'stat_5', 'stat_6'] as const).map((name) => (
        <BottomStat key={name} component={surface.components[name]} />
      ))}
    </div>
  );
};

BottomStats.displayName = 'ApplicationWidgetStats';

const BottomProgress = () => {
  const { surface, resolve } = useLayout();
  const id = useId();
  const objective = surface.components.objective?.fields;
  const progress = surface.components.progress?.fields;
  const image = resolve(objective?.image, ['media']);
  const name = resolve(objective?.name, ['string']);
  const description = resolve(objective?.description, ['string']);
  const current = resolve(progress?.current, ['number']);
  const max = resolve(progress?.max, ['number']);
  const currentValue = current?.type === 'number' ? current.value : null;
  const maxValue = max?.type === 'number' ? max.value : null;
  const amount =
    currentValue == null
      ? 0
      : maxValue == null
        ? percent(currentValue)
        : maxValue === 0
          ? 0
          : percent(currentValue / maxValue);
  return (
    <div className={bottomProgressStyles.root}>
      {image?.type === 'media' ? (
        <img src={image.media.url} className={bottomProgressStyles.image} alt="" />
      ) : (
        <ImageSkeleton className={bottomProgressStyles.image} />
      )}
      <div className={bottomProgressStyles.content}>
        <div
          className={bottomProgressStyles.progressContainer}
          role="progressbar"
          aria-labelledby={id}
          aria-valuenow={currentValue ?? 0}
          aria-valuemax={maxValue ?? 1}
          aria-valuetext={maxValue != null && currentValue != null ? `${currentValue} of ${maxValue}` : undefined}
        >
          <div
            className={bottomProgressStyles.progress}
            style={{ '--custom-progress': `${amount}%` } as CSSProperties}
          />
        </div>
        <div className={bottomProgressStyles.textContent}>
          <div className={bottomProgressStyles.textLeft}>
            {name?.type === 'string' ? (
              <Text tag="div" variant="heading-xs/medium" id={id} lineClamp={2}>
                {name.value}
              </Text>
            ) : (
              <SkeletonText variant="heading-xs/medium" />
            )}
            {description?.type === 'string' ? (
              <Text variant="body-xs/medium" color="text-subtle" lineClamp={2}>
                {description.value}
              </Text>
            ) : (
              <SkeletonText variant="body-xs/medium" />
            )}
          </div>
          {currentValue != null ? (
            <Text variant="body-sm/medium" lineClamp={1} className={bottomProgressStyles.progressText}>
              {maxValue != null ? `${currentValue}/${maxValue}` : `${percent(currentValue)}%`}
            </Text>
          ) : (
            <SkeletonText variant="body-sm/medium" width="4ch" />
          )}
        </div>
      </div>
    </div>
  );
};

BottomProgress.displayName = 'ApplicationWidgetProgress';

const CollectionItem = ({ component }: { component: Component }) => {
  const { resolve } = useLayout();
  const image = resolve(component?.fields.image, ['media']);
  const name = resolve(component?.fields.name, ['string']);
  const description = resolve(component?.fields.description, ['string']);
  return (
    <div className={bottomCollectionStyles.collectionItem}>
      {image?.type === 'media' ? (
        <img src={image.media.url} className={bottomCollectionStyles.collectionItemImage} alt="" />
      ) : (
        <ImageSkeleton className={bottomCollectionStyles.collectionItemImagePlaceholder} />
      )}
      <div className={bottomCollectionStyles.collectionItemContent}>
        {name?.type === 'string' ? (
          <Text variant="body-sm/medium" lineClamp={2}>
            {name.value}
          </Text>
        ) : (
          <SkeletonText variant="body-sm/medium" width="6ch" />
        )}
        {description?.type === 'string' ? (
          <Text variant="body-xs/medium" color="text-subtle" lineClamp={2}>
            {description.value}
          </Text>
        ) : (
          <SkeletonText variant="body-xs/medium" width="10ch" />
        )}
      </div>
    </div>
  );
};

CollectionItem.displayName = 'ApplicationWidgetCollectionItem';

const BottomCollection = () => {
  const { surface } = useLayout();
  return (
    <div className={bottomCollectionStyles.root}>
      {(['item_1', 'item_2', 'item_3', 'item_4'] as const).map((name) => (
        <CollectionItem key={name} component={surface.components[name]} />
      ))}
    </div>
  );
};

BottomCollection.displayName = 'ApplicationWidgetCollection';

const MiniProfileLayout = ({ image }: { image: ReactNode }) => {
  const i18n = useUserProfileI18n();
  const { header, surface, onClick } = useLayout();
  return (
    <div className={miniProfileLayoutStyles.root}>
      <div className={miniProfileLayoutStyles.body}>
        {header}
        <div className={miniProfileLayoutStyles.content}>
          <LayoutText component={surface.components.stat} variant="heading-xs/semibold" lineClamp={1} required />
          <TextButton textVariant="body-xs/normal" variant="secondary" text={i18n.VIEW_ALL_STATS} onClick={onClick} />
        </div>
      </div>
      {image}
    </div>
  );
};

MiniProfileLayout.displayName = 'ApplicationWidgetMiniProfileLayout';

const MiniProfileContained = () => {
  const image = useImageField('contained_image');
  return (
    <MiniProfileLayout
      image={
        <div className={miniProfileContainedStyles.imageContainer}>
          {image != null ? (
            <img alt="" src={image.url} className={miniProfileContainedStyles.image} />
          ) : (
            <ImageSkeleton className={miniProfileContainedStyles.imageSkeleton} />
          )}
        </div>
      }
    />
  );
};

MiniProfileContained.displayName = 'ApplicationWidgetMiniProfileContained';

const MiniProfileHero = () => {
  const image = useImageField('hero_image');
  return (
    <MiniProfileLayout
      image={
        image != null ? (
          <div className={miniProfileHeroStyles.heroImageContainer}>
            <HeroImage
              media={image}
              className={clsx(miniProfileHeroStyles.heroImage, fadeMaskStyles.imageFadeToLeftMask)}
            />
          </div>
        ) : (
          <ImageSkeleton className={miniProfileHeroStyles.heroImageSkeleton} />
        )
      }
    />
  );
};

MiniProfileHero.displayName = 'ApplicationWidgetMiniProfileHero';

const LAYOUTS: Record<string, Record<string, () => ReactNode>> = {
  widget_top: {
    widget_top_hero: () => <TopHero />,
    widget_top_contained: () => <TopContained />,
  },
  widget_bottom: {
    widget_bottom_stats: () => <BottomStats />,
    widget_bottom_progress: () => <BottomProgress />,
    widget_bottom_collection: () => <BottomCollection />,
  },
  mini_profile: {
    mini_profile_hero_stat: () => <MiniProfileHero />,
    mini_profile_contained_stat: () => <MiniProfileContained />,
  },
};

export type ApplicationWidgetSurfaceName = 'widget_top' | 'widget_bottom' | 'mini_profile';

export interface ApplicationWidgetLayoutProps {
  surface: ApplicationWidgetSurfaceName;
  surfaceConfig: APIApplicationWidgetSurface | null | undefined;
  applicationId: string;
  identity: APIApplicationIdentity | null | undefined;
  assets: APIApplicationAsset[] | null | undefined;
  header?: ReactNode;
  onClick?: () => void;
  /** Renders the layout's texts (the client parses links in them on interactive widgets). */
  renderText?: (text: string) => ReactNode;
}

/** One surface of an app's widget, in the layout the app picked, filled from the user's data in the app. */
export const ApplicationWidgetLayout = ({
  surface,
  surfaceConfig,
  applicationId,
  identity,
  assets,
  header,
  onClick,
  renderText,
}: ApplicationWidgetLayoutProps) => {
  const { locale } = useManaContext();
  const profileAssets = useProfileAssets();
  const numberFormat = useMemo(() => createNumberFormat(locale), [locale]);
  const durationFormat = useMemo(() => createDurationFormat(locale), [locale]);
  const data = useMemo(() => getApplicationIdentityData(identity), [identity]);
  if (surfaceConfig == null) return null;
  const render = LAYOUTS[surface]?.[surfaceConfig.layout];
  if (render == null) return null;
  const appAssets = assets ?? [];
  const getAssetURL = (asset: APIApplicationAsset) => profileAssets.applicationAssetURL({ applicationId, asset }) ?? '';
  return (
    <LayoutContext.Provider
      value={{
        surface: surfaceConfig,
        header,
        onClick,
        numberFormat,
        durationFormat,
        renderText,
        resolve: (field, allowed) => resolveField(field, allowed, data, appAssets, getAssetURL),
      }}
    >
      {render()}
    </LayoutContext.Provider>
  );
};

ApplicationWidgetLayout.displayName = 'ApplicationWidgetLayout';

/** An app's icon: `getApplicationIconURL`, else its icon hash on the CDN. */
const useApplicationIconURL = (application: APIWidgetApplication | null | undefined, size: number) => {
  const resolvers = useMessageResolvers();
  if (application == null) return null;
  const custom = resolvers.getApplicationIconURL?.(application.id);
  if (custom != null) return custom;
  return application.icon != null
    ? `${CDN_URL}/app-icons/${application.id}/${application.icon}.png?size=${getImageSize(size)}&keep_aspect_ratio=false`
    : null;
};

// The client parses links in an interactive widget's texts; the text comes out wrapped in a span.
const renderWidgetText = (text: string) => <span>{text}</span>;

export interface ApplicationWidgetProps {
  widget: ProfileApplicationWidget;
  user: APIProfileUser;
  isCurrentUser?: boolean;
  disableInteraction?: boolean;
  /** The dashed look of a suggestion. */
  subtle?: boolean;
  /** Without its card background and border. */
  embedded?: boolean;
  className?: string;
}

/**
 * An app's widget: the app's name and icon over the layouts it configured for the top and bottom of its card,
 * filled with the user's data in the app.
 */
export const ApplicationWidget = ({
  widget,
  user,
  isCurrentUser = false,
  disableInteraction,
  subtle = false,
  embedded = false,
  className,
}: ApplicationWidgetProps) => {
  const i18n = useUserProfileI18n();
  const applicationId = widget.data.application_id;
  const { application, config, identity, assets } = useApplicationWidgetData(user.id, applicationId);
  const iconURL = useApplicationIconURL(application, 16);
  const top = config?.surfaces?.widget_top;
  const bottom = config?.surfaces?.widget_bottom;
  if (top == null || bottom == null) return null;
  const header = (
    <div className={styles.headerTitle}>
      {iconURL != null ? (
        <img className={styles.appIcon} src={iconURL} width={16} height={16} alt="" />
      ) : (
        <span className={styles.appIconPlaceholder} />
      )}
      <Text variant="body-sm/medium">
        {application?.name != null ? application.name : <div className={styles.textPlaceholder} />}
      </Text>
    </div>
  );
  const isLoading = identity === undefined;
  const renderText = disableInteraction === true ? undefined : renderWidgetText;
  return (
    <UserProfileWidget
      widget={widget}
      user={user}
      isCurrentUser={isCurrentUser}
      disableInteraction={disableInteraction}
      className={clsx(styles.widgetContainer, className, { [styles.subtle!]: subtle, [styles.embedded!]: embedded })}
      headerClassName={styles.containerHeader}
    >
      <ApplicationWidgetLayout
        surface="widget_top"
        surfaceConfig={top}
        applicationId={applicationId}
        identity={identity}
        assets={assets}
        header={header}
        renderText={renderText}
      />
      <div className={dividerStyles.divider} />
      <ApplicationWidgetLayout
        surface="widget_bottom"
        surfaceConfig={bottom}
        applicationId={applicationId}
        identity={identity}
        assets={assets}
        renderText={renderText}
      />
      {isCurrentUser && (
        <div className={styles.footer}>
          {!isLoading && identity == null && (
            <div className={styles.stillSyncing}>
              <HourglassIcon size="xxs" />
              <Text variant="body-sm/medium" color="text-subtle">
                {i18n.GAME_STATS_SYNCING}
              </Text>
            </div>
          )}
        </div>
      )}
    </UserProfileWidget>
  );
};

ApplicationWidget.displayName = 'ApplicationWidget';

export interface ApplicationWidgetMiniProfileProps {
  application: APIWidgetApplication;
  config: NonNullable<ReturnType<typeof useApplicationWidgetData>['config']>;
  identity: APIApplicationIdentity | null | undefined;
  assets: APIApplicationAsset[] | null | undefined;
  className?: string;
  onClick?: () => void;
}

/** An app widget's preview card in the popout: the app, its headline stat and an image. */
export const ApplicationWidgetMiniProfile = ({
  application,
  config,
  identity,
  assets,
  className,
  onClick,
}: ApplicationWidgetMiniProfileProps) => {
  const iconURL = useApplicationIconURL(application, 16);
  const surface = config.surfaces?.mini_profile;
  if (surface == null) return null;
  return (
    <ClickableContainer
      onClick={(event) => {
        if ((event.target as HTMLElement | null)?.closest('a') == null) onClick?.();
      }}
      aria-label={application.name}
    >
      <UserProfileThemeContainer.Overlay className={clsx(miniProfileStyles.container, className)}>
        <ApplicationWidgetLayout
          surface="mini_profile"
          surfaceConfig={surface}
          applicationId={application.id}
          identity={identity}
          assets={assets}
          header={
            <Stack direction="horizontal" gap={4}>
              {iconURL != null ? (
                <LazyImage width={16} height={16} src={iconURL} className={miniProfileStyles.applicationIcon} />
              ) : (
                <div className={miniProfileStyles.applicationIconPlaceholder} />
              )}
              <Text variant="body-xs/medium">{application.name}</Text>
            </Stack>
          }
        />
      </UserProfileThemeContainer.Overlay>
    </ClickableContainer>
  );
};

ApplicationWidgetMiniProfile.displayName = 'ApplicationWidgetMiniProfile';
