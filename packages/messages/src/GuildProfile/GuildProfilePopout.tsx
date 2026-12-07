import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from 'react';
import clsx from 'clsx';
import {
  Clickable,
  Heading,
  Mask,
  MaskIDs,
  Popout,
  PopoutDialog,
  Spinner,
  Text,
  TextButton,
  type PopoutProps,
  type PopoutRenderProps,
  type ReferencePosition,
} from '@discord-mana/components';
import { CircleErrorIcon } from '@discord-mana/icons';
import { useMessageResolvers } from '../MessageComponents/resolvers';
import { ClanGuildIcon, ClanGuildIconAcronym } from './ClanGuildIcon';
import { GuildProfile, useGuildProfileBannerDefaultColor } from './GuildProfile';
import { getGuildProfileBannerGradient, getGuildProfileRecord } from './guildProfile';
import { useGuildProfileActions } from './GuildProfileActions';
import { useGuildProfileI18n } from './guildProfileI18n';
import { isGuildProfileError, type APIGuildProfileError, type GuildProfileViewerState } from './resolvers';
import type { APIGuildProfile } from './types';
import upsellStyles from './GuildProfileCreateTagUpsell.module.css';
import styles from './GuildProfile.module.css';
import popoutStyles from './GuildProfilePopout.module.css';

const MISSING_ACCESS = 50001;

// How many server profile popouts are open, for pages that make room for them (e.g. an auto-height iframe).
let openCount = 0;
const openListeners = new Set<() => void>();

const subscribeToOpenCount = (listener: () => void) => {
  openListeners.add(listener);
  return () => {
    openListeners.delete(listener);
  };
};

const changeOpenCount = (delta: number) => {
  openCount += delta;
  for (const listener of openListeners) listener();
};

/** Whether a `GuildProfilePopout` is open anywhere on the page. */
export const useGuildProfilePopoutOpen = () =>
  useSyncExternalStore(
    subscribeToOpenCount,
    () => openCount > 0,
    () => false,
  );

type ReturnTarget = HTMLElement | { element: HTMLElement; focus: () => void } | null;

/** "Want your own Server Tag? Create one", when `onCreateGuildTag` is given. */
export const GuildProfileCreateTagUpsell = ({ onClose }: { onClose?: () => void }) => {
  const i18n = useGuildProfileI18n();
  const { onCreateGuildTag } = useGuildProfileActions();
  const id = useId();
  if (onCreateGuildTag == null) return null;
  return (
    <div className={upsellStyles.upsell}>
      <Text id={id} variant="body-sm/normal" color="text-muted">
        {i18n.CREATE_TAG_UPSELL}
      </Text>
      <TextButton
        text={i18n.CREATE_TAG}
        textVariant="body-sm/medium"
        aria-describedby={id}
        onClick={() => {
          onClose?.();
          onCreateGuildTag();
        }}
      />
    </div>
  );
};

GuildProfileCreateTagUpsell.displayName = 'GuildProfileCreateTagUpsell';

/** A profile that failed to load: the server's name (if known) and a retry link. */
export const GuildProfileError = ({ name, onRetry }: { name?: string | null; onRetry?: () => void }) => {
  const i18n = useGuildProfileI18n();
  const defaultColor = useGuildProfileBannerDefaultColor();
  const background = getGuildProfileBannerGradient(defaultColor.hex());
  const guildName = name ?? i18n.UNKNOWN_SERVER;
  return (
    <div className={styles.container}>
      <div className={styles.banner} style={{ background }} />
      <div className={styles.avatarContainer}>
        <Mask mask={MaskIDs.CLAN_ICON} width={70} height={70}>
          <div className={styles.avatarWrapper}>
            <ClanGuildIconAcronym guildName={guildName} iconSize={64} />
          </div>
        </Mask>
      </div>
      <div className={styles.header}>
        <Heading variant="heading-lg/medium" color="text-strong">
          {guildName}
        </Heading>
        <Clickable className={styles.error} onClick={onRetry}>
          <CircleErrorIcon size="sm" color="currentColor" />
          <Text variant="body-sm/normal" color="text-feedback-warning">
            {i18n.UNABLE_TO_LOAD}
          </Text>
        </Clickable>
      </div>
    </div>
  );
};

GuildProfileError.displayName = 'GuildProfileError';

/** A profile the server keeps private (Missing Access). */
export const GuildProfilePrivate = ({
  guildId,
  name,
  footer,
}: {
  guildId: string;
  name?: string | null;
  footer?: ReactNode;
}) => {
  const i18n = useGuildProfileI18n();
  const id = useId();
  const defaultColor = useGuildProfileBannerDefaultColor();
  const background = getGuildProfileBannerGradient(defaultColor.hex());
  return (
    <article className={styles.container} aria-labelledby={id}>
      <div className={styles.banner} style={{ background }} />
      <div className={styles.avatarContainer}>
        <Mask mask={MaskIDs.CLAN_ICON} width={70} height={70}>
          <div className={styles.avatarWrapper}>
            <ClanGuildIcon
              guildId={guildId}
              guildName={name ?? '?'}
              guildIcon={null}
              iconSize={64}
              acronymClassName={styles.acronymText}
            />
          </div>
        </Mask>
      </div>
      <div className={styles.header}>
        <Heading id={id} variant="heading-lg/medium" color="text-strong">
          {name ?? i18n.PRIVATE_SERVER}
        </Heading>
      </div>
      <div className={styles.body}>
        <Text variant="body-sm/normal" color="text-subtle">
          {i18n.PRIVATE_SERVER_BODY}
        </Text>
      </div>
      {footer}
    </article>
  );
};

GuildProfilePrivate.displayName = 'GuildProfilePrivate';

/** The profile data a server profile popout can be given directly instead of through the resolvers. */
export interface GuildProfileDataProps {
  /**
   * The server's profile; overrides `getGuildProfile`. `undefined` defers to the resolver, `null` or an API error
   * shows the error (or private) state.
   */
  profile?: APIGuildProfile | APIGuildProfileError | null;
  /** The viewer's standing with the server; overrides `getGuildViewerState`. */
  viewerState?: GuildProfileViewerState | null;
  /** The server's name for the error and private states (e.g. from the server tag). */
  name?: string | null;
}

export interface GuildProfilePopoutProps extends GuildProfileDataProps {
  guildId: string;
  onClose?: () => void;
  setPopoutRef?: (element: HTMLDivElement | null) => void;
  /** Where focus goes back when the popout closes. */
  returnRef?: RefObject<ReturnTarget>;
}

/** A server's profile in a popout: loading, private, failed, or the profile with its button. */
export const GuildProfilePopout = ({
  guildId,
  name,
  profile: profileProp,
  viewerState,
  setPopoutRef,
  onClose,
  returnRef,
}: GuildProfilePopoutProps) => {
  const resolvers = useMessageResolvers();
  const { onRetryGuildProfile } = useGuildProfileActions();
  const result = profileProp !== undefined ? profileProp : resolvers.getGuildProfile?.(guildId);
  const isLoading = result === undefined;
  const error = isGuildProfileError(result) ? result : null;
  const apiProfile = result != null && error == null ? (result as APIGuildProfile) : null;
  const profile = useMemo(() => (apiProfile != null ? getGuildProfileRecord(apiProfile) : null), [apiProfile]);
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    changeOpenCount(1);
    return () => changeOpenCount(-1);
  }, []);
  useEffect(() => {
    setPopoutRef?.(ref.current);
  }, [ref, setPopoutRef]);
  const handleRetry = useCallback(() => onRetryGuildProfile?.(guildId), [onRetryGuildProfile, guildId]);
  const content = isLoading ? (
    <div className={clsx(popoutStyles.container, popoutStyles.spinnerContainer)}>
      <Spinner />
    </div>
  ) : profile == null && error?.code === MISSING_ACCESS ? (
    <div className={popoutStyles.container}>
      <GuildProfilePrivate guildId={guildId} name={name} footer={<GuildProfileCreateTagUpsell onClose={onClose} />} />
    </div>
  ) : profile == null ? (
    <div className={popoutStyles.container}>
      <GuildProfileError name={name} onRetry={handleRetry} />
    </div>
  ) : (
    <div className={popoutStyles.container}>
      <GuildProfile
        profile={profile}
        viewerState={viewerState}
        onClose={onClose}
        footer={profile.tag != null ? <GuildProfileCreateTagUpsell onClose={onClose} /> : null}
      />
    </div>
  );
  return (
    <PopoutDialog ref={ref} aria-label={profile?.name} returnRef={returnRef}>
      {content}
    </PopoutDialog>
  );
};

GuildProfilePopout.displayName = 'GuildProfilePopout';

export interface GuildProfilePopoutContainerProps
  extends Omit<PopoutProps, 'renderPopout' | 'position'>, GuildProfileDataProps {
  guildId: string;
  position?: ReferencePosition;
  onClose?: () => void;
  returnRef?: RefObject<ReturnTarget>;
  /** Replaces the built-in `GuildProfilePopout`. */
  renderPopout?: (props: PopoutRenderProps) => ReactNode;
}

/** A trigger that opens a server's profile popout, to the right of it by default. */
export const GuildProfilePopoutContainer = ({
  guildId,
  name,
  profile,
  viewerState,
  position = 'right',
  onClose,
  returnRef,
  renderPopout,
  ...props
}: GuildProfilePopoutContainerProps) => (
  <Popout
    position={position}
    clickTrap
    renderPopout={
      renderPopout ??
      ((popoutProps) => (
        <GuildProfilePopout
          {...popoutProps}
          onClose={() => {
            popoutProps.closePopout();
            onClose?.();
          }}
          returnRef={returnRef}
          guildId={guildId}
          name={name}
          profile={profile}
          viewerState={viewerState}
        />
      ))
    }
    {...props}
  />
);

GuildProfilePopoutContainer.displayName = 'GuildProfilePopoutContainer';
