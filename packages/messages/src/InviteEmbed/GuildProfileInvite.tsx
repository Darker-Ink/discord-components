import {
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from 'react';
import clsx from 'clsx';
import chroma from 'chroma-js';
import {
  AccessibilityPreferencesContext,
  Clickable,
  ClickableContainer,
  ListNavigatorContainer,
  ListNavigatorProvider,
  Text,
  TextButton,
  tokens,
  useListItem,
  useListNavigator,
} from '@discord-mana/components';
import { GuildProfileAvatar, GuildProfileBanner } from '../GuildProfile/GuildProfile';
import { GuildProfileBody } from '../GuildProfile/GuildProfileBody';
import {
  GuildProfileCTAButton,
  GuildProfileCTASources,
  useGuildProfileCTAType,
  useGuildProfileViewerState,
} from '../GuildProfile/GuildProfileCTA';
import { GuildProfileHeader } from '../GuildProfile/GuildProfileHeader';
import { useGuildProfileActions } from '../GuildProfile/GuildProfileActions';
import { getGuildProfileRecordFromInvite } from '../GuildProfile/guildProfileUtils';
import type { GuildProfileViewerState } from '../GuildProfile/resolvers';
import { intToHex } from '../UserProfile/colors';
import { useLinkEmbedI18n } from '../CodedLinks/linkEmbedI18n';
import { InviteFlags, type APIInvite, type APIInviteRole } from '../CodedLinks/types';
import { getInviteBaseCode } from '../CodedLinks/codedLinks';
import { InviteResolving } from './InviteStates';
import roleStyles from '../UserProfile/RoleList.module.css';
// The client loads the roles list's rules before the pill's, so the pill's size and colors win.
import rolesStyles from './InviteRolesList.module.css';
import pillStyles from './RolePill.module.css';
import styles from './GuildInviteEmbed.module.css';

const COLLAPSED_HEIGHT = 292;

const sortRoles = (roles: APIInviteRole[]) =>
  [...roles].sort((a, b) => (b.position ?? 0) - (a.position ?? 0) || (BigInt(a.id) < BigInt(b.id) ? -1 : 1));

const PRIMARY_300 = tokens.unsafe_rawColors.PRIMARY_300.resolve({ saturation: 1 }).hex();
const resolved = Promise.resolve();
const noScroll = () => resolved;

const InviteRolePill = ({ role }: { role: APIInviteRole }) => {
  const i18n = useLinkEmbedI18n();
  const { tabIndex, ...itemProps } = useListItem(role.id);
  const color = role.color !== 0 ? intToHex(role.color) : PRIMARY_300;
  return (
    <div
      className={clsx(pillStyles.role, rolesStyles.rolePill)}
      style={{ borderColor: chroma(color).alpha(0.6).css() }}
      aria-label={role.name}
      tabIndex={tabIndex}
      {...itemProps}
    >
      <Clickable
        className={pillStyles.roleRemoveButton}
        tabIndex={-1}
        aria-hidden
        aria-label={i18n.REMOVE_ROLE(role.name)}
      >
        <span
          className={clsx(roleStyles.roleCircle, roleStyles.desaturateUserColors)}
          style={{ backgroundColor: color }}
        />
      </Clickable>
      <div aria-hidden className={pillStyles.roleName}>
        <Text variant="body-xs/medium" className={pillStyles.roleNameOverflow}>
          {role.name}
        </Text>
      </div>
    </div>
  );
};

InviteRolePill.displayName = 'InviteRolePill';

/** The roles an invite grants, as pills under the server's profile. */
export const InviteRolesList = ({ roles, className }: { roles?: APIInviteRole[] | null; className?: string }) => {
  const i18n = useLinkEmbedI18n();
  const [id] = useState(() => `invite-roles-${crypto.randomUUID()}`);
  const navigator = useListNavigator({
    id,
    isEnabled: true,
    scrollToStart: noScroll,
    scrollToEnd: noScroll,
    wrap: true,
  });
  const sorted = useMemo(() => (roles == null ? [] : sortRoles(roles)), [roles]);
  if (sorted.length === 0) return null;
  return (
    <ListNavigatorProvider navigator={navigator}>
      <ListNavigatorContainer>
        {({ ref, ...listProps }) => (
          <div className={clsx(rolesStyles.root, className)}>
            <Text variant="body-sm/semibold" color="text-default" className={rolesStyles.rolesHeading}>
              {i18n.ROLES_GRANTED}
            </Text>
            <div
              className={rolesStyles.rolesList}
              aria-label={i18n.ROLES_LABEL(sorted.length)}
              ref={ref as RefObject<HTMLDivElement | null>}
              {...listProps}
            >
              {sorted.map((role) => (
                <InviteRolePill key={role.id} role={role} />
              ))}
            </div>
          </div>
        )}
      </ListNavigatorContainer>
    </ListNavigatorProvider>
  );
};

InviteRolesList.displayName = 'InviteRolesList';

export interface GuildProfileInviteProps {
  invite: APIInvite;
  /** The viewer's standing with the server; defaults to the `getGuildViewerState` resolver. */
  viewerState?: GuildProfileViewerState | null;
  /** An accept is in flight (the button spins). */
  submitting?: boolean;
  /** Join, Accept (the roles it grants) and Apply to Join; without it there's no button for non-members. */
  onAcceptInvite?: () => unknown;
  /** Go to Server, for members. */
  onTransitionToInviteChannel?: () => unknown;
}

/**
 * A server invite drawn as the server's profile card: banner, icon, name, counts, description, games, traits, the
 * roles it grants and its button. Tall cards collapse behind an Expand click.
 */
export const GuildProfileInvite = ({
  invite,
  viewerState: viewerStateProp,
  submitting = false,
  onAcceptInvite,
  onTransitionToInviteChannel,
}: GuildProfileInviteProps) => {
  const i18n = useLinkEmbedI18n();
  const measureRef = useRef<HTMLDivElement>(null);
  const guildNameId = useId();
  const [collapsed, setCollapsed] = useState(true);
  const [measuredHeight, setMeasuredHeight] = useState<number | null>(null);
  const collapsible = measuredHeight != null && measuredHeight > COLLAPSED_HEIGHT;
  const [expandedHeight, setExpandedHeight] = useState<number | null>(null);
  const { reducedMotion } = useContext(AccessibilityPreferencesContext);
  useLayoutEffect(() => {
    // The client measures the card once, after it first renders.
    setMeasuredHeight(measureRef.current?.clientHeight ?? 0);
  }, []);
  const profile = useMemo(() => getGuildProfileRecordFromInvite(invite), [invite]);
  const viewerState = useGuildProfileViewerState(invite.guild?.id ?? '', viewerStateProp);
  const expand = useCallback(() => {
    if (!collapsible || !collapsed) return;
    setExpandedHeight(measureRef.current?.clientHeight ?? measuredHeight);
    setCollapsed(false);
  }, [collapsed, collapsible, measuredHeight]);
  const collapse = useCallback(() => {
    if (collapsible && !collapsed) setCollapsed(true);
  }, [collapsed, collapsible]);
  const style = useMemo((): CSSProperties => {
    if (!collapsible || measuredHeight == null) return {};
    return {
      height: collapsed ? COLLAPSED_HEIGHT : (expandedHeight ?? measuredHeight) + 36 + 48,
      transition: reducedMotion.enabled ? undefined : 'height 0.2s ease',
    };
  }, [collapsed, collapsible, measuredHeight, expandedHeight, reducedMotion.enabled]);
  if (profile == null) return <InviteResolving />;
  const content = (
    <>
      <div className={styles.cardHeightMeasure} ref={measureRef}>
        <GuildProfileBanner profile={profile} className={styles.banner} />
        <GuildProfileAvatar profile={profile} />
        <GuildProfileHeader
          profile={profile}
          isMember={viewerState?.isMember === true}
          disableGuildNameClick={!collapsible}
          guildNameId={guildNameId}
        />
        <GuildProfileBody profile={profile} className={styles.mainContent} />
        <InviteRolesList roles={invite.roles} className={styles.rolesList} />
      </div>
      {collapsible && !collapsed ? (
        <div className={styles.hideDetailsButtonContainer}>
          <TextButton
            textVariant="body-xs/medium"
            variant="secondary"
            // The client passes a size the text button doesn't take; it ends up on the element.
            {...({ size: 'sm' } as object)}
            onClick={collapse}
            text={i18n.HIDE_DETAILS}
          />
        </div>
      ) : null}
      <div className={clsx(styles.footer, { [styles.floatingFooter]: collapsible })}>
        {collapsible && collapsed ? <div className={styles.gradient} /> : null}
        <div className={clsx(styles.footerContent, { [styles.collapsedFooterContent]: collapsible && collapsed })}>
          <div className={styles.buttonContainer}>
            <GuildProfileInviteCTA
              invite={invite}
              profileId={profile.id}
              viewerState={viewerState}
              submitting={submitting}
              onAcceptInvite={onAcceptInvite}
              onTransitionToInviteChannel={onTransitionToInviteChannel}
            />
          </div>
        </div>
      </div>
    </>
  );
  return collapsible ? (
    <ClickableContainer
      className={clsx(styles.guildInviteContainer, { [styles.clickable]: collapsed })}
      onClick={expand}
      style={style}
      aria-label={i18n.EXPAND}
    >
      {content}
    </ClickableContainer>
  ) : (
    <div className={styles.guildInviteContainer} role="group" aria-labelledby={guildNameId}>
      {content}
    </div>
  );
};

GuildProfileInvite.displayName = 'GuildProfileInvite';

const GuildProfileInviteCTA = ({
  invite,
  profileId,
  viewerState: viewerStateProp,
  submitting,
  onAcceptInvite,
  onTransitionToInviteChannel,
}: Omit<GuildProfileInviteProps, 'invite'> & { invite: APIInvite; profileId: string }) => {
  const actions = useGuildProfileActions();
  const resolved = useGuildProfileViewerState(profileId, viewerStateProp);
  const viewerState = useMemo(
    (): GuildProfileViewerState => ({
      ...resolved,
      inviteKey: getInviteBaseCode(invite.code),
      isBypassInvite: ((invite.flags ?? 0) & InviteFlags.IS_APPLICATION_BYPASS) !== 0,
      inviteRoleIds: invite.roles?.map((role) => role.id) ?? null,
    }),
    [resolved, invite],
  );
  const profile = useMemo(() => getGuildProfileRecordFromInvite(invite), [invite]);
  const { guildId, ctaType } = useGuildProfileCTAType(profile!, viewerState, GuildProfileCTASources.INVITE);
  if (ctaType == null) return null;
  return (
    <GuildProfileCTAButton
      guildId={guildId}
      ctaType={ctaType}
      submitting={submitting}
      onGoToGuild={onTransitionToInviteChannel}
      onAcceptInvite={onAcceptInvite}
      onStartApplication={onAcceptInvite}
      onViewApplication={actions.onViewApplication != null ? () => actions.onViewApplication?.(guildId) : undefined}
      onLurk={actions.onJoinGuild != null ? () => actions.onJoinGuild?.(guildId, null) : undefined}
    />
  );
};

GuildProfileInviteCTA.displayName = 'GuildProfileInviteCTA';
