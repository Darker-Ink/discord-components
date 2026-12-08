import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import {
  Anchor,
  Button,
  Clickable,
  Divider,
  Stack,
  Text,
  textVariantClassNames,
  type ButtonVariant,
} from '@discord-mana/components';
import { BuildOverrideIllustration, CircleInformationIcon, LinkIcon } from '@discord-mana/icons';
import { useMessageActions } from '../MessageComponents/MessageActions';
import { useMessageResolvers } from '../MessageComponents/resolvers';
import { isAdsManagerBuildOverrideLink, isBranchBuildOverrideLink } from '../CodedLinks/codedLinks';
import { useLinkEmbedI18n, type LinkEmbedI18n } from '../CodedLinks/linkEmbedI18n';
import type { BuildOverrideLinkMeta, BuildOverrideTarget } from '../CodedLinks/types';
import adsStyles from './AdsManagerBuildOverrideEmbed.module.css';
import illustrationStyles from './BuildOverrideIllustration.module.css';
import styles from './BuildOverrideEmbed.module.css';

const BUILD_OVERRIDE_HOSTS = new Set([
  'canary.discord.com',
  'ptb.discord.com',
  'discord.com',
  'canary.discordapp.com',
  'ptb.discordapp.com',
  'discordapp.com',
]);
const BUILD_OVERRIDE_PATHS = new Set(['/__development/link', '/__development/link/']);

/** The link the client copies and resolves: the build override link with only its `s` parameter, else null. */
export const getValidatedBuildOverrideURL = (url: string) => {
  if (isAdsManagerBuildOverrideLink(url) || isBranchBuildOverrideLink(url)) return url;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  const payload = parsed.searchParams.get('s');
  if (!BUILD_OVERRIDE_HOSTS.has(parsed.hostname) || payload == null || !BUILD_OVERRIDE_PATHS.has(parsed.pathname))
    return null;
  parsed.search = `?s=${encodeURIComponent(payload)}`;
  return parsed.toString();
};

const BUILD_OVERRIDE_HELP_URL = 'https://support.discord.com/hc/en-us/articles/360030114991';
const ADS_MANAGER_TARGET = 'discord_campaign_builder';

/** The names the client gives build override targets. */
export const BuildOverrideTargetNames: Record<string, string> = {
  discord_marketing: 'Discord Marketing',
  discord_web: 'Discord Web',
  discord_ios: 'Discord iOS',
  discord_android: 'Discord Android',
  discord_developers: 'Discord Developers',
  discord_campaign_builder: 'Ads Manager',
};

/** What an Ads Manager link applies, read from the link itself like the client (no request). */
export const parseAdsManagerBuildOverrideLink = (url: string): BuildOverrideLinkMeta | null => {
  if (!isAdsManagerBuildOverrideLink(url)) return null;
  try {
    const parsed = new URL(url);
    if (parsed.pathname === '/_dev-tools') {
      const values = parsed.searchParams.getAll('buildOverride');
      if (values.length !== 1) return null;
      const index = values[0]!.indexOf(':');
      const type = values[0]!.slice(0, index);
      const id = values[0]!.slice(index + 1).trim();
      if (index === -1 || (type !== 'branch' && type !== 'id') || id.length === 0) return null;
      if (type === 'id' && !/^[a-f0-9]{7,40}$/i.test(id)) return null;
      return { targetBuildOverride: { [ADS_MANAGER_TARGET]: { type, id } }, expiresAt: '', validForUserIds: [] };
    }
    const payloads = parsed.searchParams.getAll('s');
    if (payloads.length !== 1 || payloads[0]!.length > 16384) return null;
    const match = /^([A-Za-z0-9+/=]+)\.([A-Za-z0-9+/=]+)$/.exec(payloads[0]!);
    if (match == null) return null;
    const payload: unknown = JSON.parse(atob(match[2]!));
    if (
      payload == null ||
      typeof payload !== 'object' ||
      !('targetBuildOverride' in payload) ||
      !('expiresAt' in payload)
    )
      return null;
    const { targetBuildOverride, expiresAt } = payload as { targetBuildOverride: unknown; expiresAt: unknown };
    if (
      typeof expiresAt !== 'string' ||
      !Number.isFinite(Date.parse(expiresAt)) ||
      targetBuildOverride == null ||
      typeof targetBuildOverride !== 'object' ||
      Object.keys(targetBuildOverride).length !== 1 ||
      !(ADS_MANAGER_TARGET in targetBuildOverride)
    )
      return null;
    const target = (targetBuildOverride as Record<string, unknown>)[ADS_MANAGER_TARGET] as Partial<BuildOverrideTarget>;
    if (
      target == null ||
      typeof target !== 'object' ||
      (target.type !== 'branch' && target.type !== 'id') ||
      typeof target.id !== 'string' ||
      target.id.trim().length === 0
    )
      return null;
    return {
      targetBuildOverride: { [ADS_MANAGER_TARGET]: { type: target.type, id: target.id } },
      expiresAt: new Date(expiresAt).toUTCString(),
      validForUserIds: [],
    };
  } catch {
    return null;
  }
};

const RELATIVE_UNITS: [limit: number, unit: number, one: string, many: string][] = [
  [45, 1, 'a few seconds', 'a few seconds'],
  [90, 60, 'a minute', 'a minute'],
  [45 * 60, 60, '', 'minutes'],
  [90 * 60, 3600, 'an hour', 'an hour'],
  [22 * 3600, 3600, '', 'hours'],
  [36 * 3600, 86400, 'a day', 'a day'],
  [26 * 86400, 86400, '', 'days'],
  [46 * 86400, 30 * 86400, 'a month', 'a month'],
  [320 * 86400, 30.4 * 86400, '', 'months'],
  [548 * 86400, 365 * 86400, 'a year', 'a year'],
  [Infinity, 365 * 86400, '', 'years'],
];

/** "in 3 days" or "2 hours ago", with moment's rounding thresholds (the client formats these with moment). */
export const formatRelativeTime = (date: number, now: number) => {
  const seconds = Math.abs(date - now) / 1000;
  const [, unit, one, many] = RELATIVE_UNITS.find(([limit]) => seconds < limit)!;
  const text = one !== '' ? one : `${Math.max(Math.round(seconds / unit), 2)} ${many}`;
  return date > now ? `in ${text}` : `${text} ago`;
};

export interface AdsManagerBuildOverrideEmbedProps {
  url: string;
  /** Open in Browser; defaults to `MessageActions.onOpenBuildOverrideLink`, then `openLink`. */
  onOpenLink?: (url: string) => void;
  /** "Now" for the expiry (defaults to when the card mounts). */
  now?: Date;
}

/** The card for an Ads Manager build override link: the branch or commit, its expiry and Open in Browser. */
export const AdsManagerBuildOverrideEmbed = ({ url, onOpenLink, now: nowProp }: AdsManagerBuildOverrideEmbedProps) => {
  const i18n = useLinkEmbedI18n();
  const actions = useMessageActions();
  const meta = useMemo(() => parseAdsManagerBuildOverrideLink(url), [url]);
  const isStaging = new URL(url).hostname === 'dads-stg.discord.tools';
  const [mountedAt] = useState(Date.now);
  const now = nowProp?.getTime() ?? mountedAt;
  const target = meta?.targetBuildOverride[ADS_MANAGER_TARGET];
  const open = onOpenLink ?? actions.onOpenBuildOverrideLink ?? actions.openLink;
  return (
    <Stack className={adsStyles.wrapper} gap={12} padding={16} fullWidth={false}>
      <Text variant="body-xs/semibold" color="text-subtle">
        {isStaging ? i18n.BUILD_OVERRIDE_ADS_MANAGER_STAGING : i18n.BUILD_OVERRIDE_ADS_MANAGER}
      </Text>
      <Divider />
      {target != null && meta != null ? (
        <Stack gap={12}>
          <Stack gap={4}>
            <Text variant="body-sm/normal" color="text-subtle">
              {target.type === 'branch' ? i18n.BUILD_OVERRIDE_BRANCH : i18n.BUILD_OVERRIDE_COMMIT_HASH}
            </Text>
            <Text variant="body-md/semibold" color="text-strong" lineClamp={2} title={target.id}>
              {target.type === 'id' ? target.id.slice(0, 7) : target.id}
            </Text>
          </Stack>
          {meta.expiresAt !== '' && (
            <Text variant="body-xs/normal" color="text-subtle" title={meta.expiresAt}>
              {(Date.parse(meta.expiresAt) <= now ? i18n.BUILD_OVERRIDE_EXPIRED_AT : i18n.BUILD_OVERRIDE_EXPIRES)(
                formatRelativeTime(Date.parse(meta.expiresAt), now),
              )}
            </Text>
          )}
        </Stack>
      ) : (
        <Text variant="body-sm/normal" color="text-subtle">
          {i18n.BUILD_OVERRIDE_OPEN_ADS_MANAGER}
        </Text>
      )}
      <Divider />
      <Button text={i18n.BUILD_OVERRIDE_OPEN_IN_BROWSER} onClick={() => open(url)} fullWidth />
    </Stack>
  );
};

AdsManagerBuildOverrideEmbed.displayName = 'AdsManagerBuildOverrideEmbed';

const canCopy = () => typeof window !== 'undefined' && typeof window.navigator?.clipboard?.writeText === 'function';

const CopyLink = ({ url }: { url: string }) => {
  const i18n = useLinkEmbedI18n();
  const [copied, setCopied] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout>>(undefined);
  const copy = useCallback(() => {
    if (copied || !canCopy()) return;
    void window.navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      timeout.current = setTimeout(() => setCopied(false), 2000);
    });
  }, [url, copied]);
  useEffect(() => () => clearTimeout(timeout.current), []);
  if (!canCopy()) return null;
  return (
    <Clickable className={clsx(styles.copyLink, copied ? styles.copied : null)} onClick={copy}>
      <LinkIcon size="md" color="currentColor" className={styles.copyLinkIcon} />
      {copied ? i18n.LINK_COPIED : i18n.COPY_LINK}
    </Clickable>
  );
};

CopyLink.displayName = 'CopyLink';

const BuildOverrideDetails = ({
  subHead,
  buildDetails,
  variant,
  buttonClick,
  buttonText,
  disabled = false,
  submitting = false,
}: {
  subHead: ReactNode;
  buildDetails: ReactNode;
  variant: ButtonVariant;
  buttonClick?: () => void;
  buttonText?: string;
  disabled?: boolean;
  submitting?: boolean;
}) => (
  <Fragment>
    <div className={styles.buildInfo}>
      <Text variant="body-sm/medium" className={styles.subHead}>
        {subHead}
      </Text>
      <div className={clsx(styles.buildDetails, textVariantClassNames['body-md/medium'])}>{buildDetails}</div>
    </div>
    {buttonText != null && (
      <Button
        text={buttonText}
        loading={submitting}
        variant={variant}
        onClick={buttonClick}
        fullWidth
        disabled={disabled}
      />
    )}
  </Fragment>
);

BuildOverrideDetails.displayName = 'BuildOverrideDetails';

export interface BuildOverrideValidityOptions {
  /** The client's release channel (`stable`, `ptb`, `canary`). */
  releaseChannel: string;
  /** The viewer's id, for links made for some users. */
  currentUserId?: string | null;
  /** The targets this client can run: `discord_web`, plus `discord_marketing` and `discord_developers` on the web. */
  targets: string[];
  now?: number;
}

/** Whether this client can apply a build override, and why not, like the client checks it. */
export const getBuildOverrideValidity = (
  i18n: LinkEmbedI18n,
  meta: BuildOverrideLinkMeta | null | undefined,
  { releaseChannel, currentUserId, targets, now = Date.now() }: BuildOverrideValidityOptions,
): { valid: true } | { valid: false; reason: string } => {
  if (meta == null) return { valid: false, reason: i18n.BUILD_OVERRIDE_INVALID };
  const requested = Object.keys(meta.targetBuildOverride);
  if (!requested.some((target) => targets.includes(target)))
    return {
      valid: false,
      reason: i18n.BUILD_OVERRIDE_TARGETS(
        requested.map((target) => BuildOverrideTargetNames[target] ?? 'unknown').join(', '),
      ),
    };
  if (meta.releaseChannel != null && meta.releaseChannel !== releaseChannel) {
    const name =
      meta.releaseChannel === 'ptb'
        ? meta.releaseChannel.toUpperCase()
        : `${meta.releaseChannel.charAt(0).toUpperCase()}${meta.releaseChannel.slice(1)}`;
    return { valid: false, reason: i18n.BUILD_OVERRIDE_CLIENT_ONLY(name) };
  }
  if (meta.allowedVersions != null)
    return { valid: false, reason: i18n.BUILD_OVERRIDE_CLIENT_ONLY(meta.allowedVersions.join(', ')) };
  const expiresAt = meta.expiresAt != null && meta.expiresAt !== '' ? new Date(meta.expiresAt).getTime() : null;
  if (expiresAt != null && expiresAt < now) return { valid: false, reason: i18n.BUILD_OVERRIDE_EXPIRED };
  if (meta.validForUserIds.length > 0 && (currentUserId == null || !meta.validForUserIds.includes(currentUserId)))
    return { valid: false, reason: i18n.BUILD_OVERRIDE_INCORRECT_USER };
  return { valid: true };
};

export interface BuildOverrideEmbedProps {
  /** The build override link. */
  url: string;
  /**
   * What the link applies; overrides `getBuildOverride`. `undefined` defers to the resolver (and shows the
   * placeholder while it loads), `null` is an invalid link. Ads Manager links are read from the link itself.
   */
  override?: BuildOverrideLinkMeta | null;
  /** The override the viewer runs; overrides `getCurrentBuildOverride`. A link to it offers Clear Build Override. */
  currentOverrides?: Record<string, BuildOverrideTarget> | null;
  /** The client's release channel, which links made for another channel are refused on. */
  releaseChannel?: string;
  /** Whether this is the desktop app, which only runs `discord_web` builds. */
  isDesktop?: boolean;
  /** The viewer's id; defaults to the `getCurrentUser` resolver. */
  currentUserId?: string | null;
  /** Apply Build Override; defaults to `MessageActions.onApplyBuildOverride`. Without it there's no button. */
  onApplyBuildOverride?: (url: string, override: BuildOverrideLinkMeta) => unknown;
  /** Clear Build Override; defaults to `MessageActions.onClearBuildOverride`. */
  onClearBuildOverride?: () => unknown;
  /** Open in Browser for Ads Manager links. */
  onOpenLink?: (url: string) => void;
  now?: Date;
}

/**
 * The card the client draws in place of a build override link: the branch or commit it applies and Apply Build
 * Override (Clear Build Override when it's the one running), or why it can't be applied.
 */
export const BuildOverrideEmbed = ({
  url,
  override: overrideProp,
  currentOverrides: currentOverridesProp,
  releaseChannel = 'stable',
  isDesktop = false,
  currentUserId: currentUserIdProp,
  onApplyBuildOverride: onApplyProp,
  onClearBuildOverride: onClearProp,
  onOpenLink,
  now,
}: BuildOverrideEmbedProps) => {
  const i18n = useLinkEmbedI18n();
  const resolvers = useMessageResolvers();
  const actions = useMessageActions();
  const [submitting, setSubmitting] = useState(false);
  if (isAdsManagerBuildOverrideLink(url))
    return <AdsManagerBuildOverrideEmbed url={url} onOpenLink={onOpenLink} now={now} />;
  const override = overrideProp !== undefined ? overrideProp : resolvers.getBuildOverride?.(url);
  const currentOverrides =
    currentOverridesProp !== undefined ? currentOverridesProp : resolvers.getCurrentBuildOverride?.();
  const currentUserId = currentUserIdProp ?? resolvers.getCurrentUser?.()?.id ?? null;
  const onApply = onApplyProp ?? actions.onApplyBuildOverride;
  const onClear = onClearProp ?? actions.onClearBuildOverride;
  const loading = override === undefined;
  const validatedURL = getValidatedBuildOverrideURL(url);
  const run = (action: () => unknown) => {
    if (submitting) return;
    setSubmitting(true);
    Promise.resolve()
      .then(action)
      .catch(() => {})
      .finally(() => setSubmitting(false));
  };
  const renderResolved = () => {
    const targets = isDesktop ? ['discord_web'] : ['discord_web', 'discord_marketing', 'discord_developers'];
    const validity = getBuildOverrideValidity(i18n, override, {
      releaseChannel,
      currentUserId,
      targets,
      now: now?.getTime(),
    });
    if (!validity.valid)
      return (
        <BuildOverrideDetails
          subHead={i18n.BUILD_OVERRIDE_NOT_AVAILABLE}
          variant="secondary"
          buttonText={i18n.BUILD_OVERRIDE_INVALID_BUTTON}
          buildDetails={validity.reason}
          disabled
        />
      );
    const meta = override!;
    const target = meta.targetBuildOverride.discord_web ?? meta.targetBuildOverride.discord_developers;
    if (target == null) return null;
    const isCurrent =
      currentOverrides?.discord_web != null &&
      target.id === currentOverrides.discord_web.id &&
      target.type === currentOverrides.discord_web.type;
    const action = isCurrent
      ? onClear != null
        ? () => run(onClear)
        : undefined
      : onApply != null
        ? () => run(() => onApply(url, meta))
        : undefined;
    return (
      <BuildOverrideDetails
        subHead={target.type === 'branch' ? i18n.BUILD_OVERRIDE_BRANCH : i18n.BUILD_OVERRIDE_COMMIT_HASH}
        buildDetails={target.id}
        buttonClick={action}
        buttonText={action == null ? undefined : isCurrent ? i18n.BUILD_OVERRIDE_CLEAR : i18n.BUILD_OVERRIDE_APPLY}
        variant={isCurrent ? 'critical-primary' : 'primary'}
        submitting={submitting}
      />
    );
  };
  if (validatedURL == null) return null;
  return (
    <div className={styles.wrapper}>
      <Text variant="body-xs/normal" className={styles.titleRegion}>
        <strong className={styles.title}>
          {override?.releaseChannel != null ? i18n.BUILD_OVERRIDE_FOR(override.releaseChannel) : i18n.BUILD_OVERRIDE}
        </strong>
        <Anchor className={styles.infoLink} href={BUILD_OVERRIDE_HELP_URL} target="_blank">
          <CircleInformationIcon size="xs" color="currentColor" className={styles.infoIcon} />
        </Anchor>
        {loading ? null : <CopyLink url={validatedURL} />}
      </Text>
      <div className={styles.content}>
        <BuildOverrideIllustration
          className={styles.icon}
          classNames={{
            contentRight: illustrationStyles.svgContentRight,
            contentLeft: illustrationStyles.svgContentLeft,
            contentLines: illustrationStyles.svgContentLines,
            dots: illustrationStyles.svgDots,
            tag: illustrationStyles.svgTag,
          }}
        />
        {loading ? (
          <>
            <div className={styles.buildInfo}>
              <div className={clsx(styles.barLoader, styles.barTitle)} />
              <div className={styles.barLoader} />
            </div>
            <div className={styles.buttonLoader} />
          </>
        ) : (
          renderResolved()
        )}
      </div>
    </div>
  );
};

BuildOverrideEmbed.displayName = 'BuildOverrideEmbed';
