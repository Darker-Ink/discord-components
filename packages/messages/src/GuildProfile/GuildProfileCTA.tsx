import { useCallback, useMemo, useState, type MouseEvent } from 'react';
import { Button } from '@discord-mana/components';
import { useMessageResolvers } from '../MessageComponents/resolvers';
import { GuildFeatures, type GuildProfileRecord } from './guildProfileUtils';
import { useGuildProfileActions } from './GuildProfileActions';
import { useGuildProfileI18n } from './guildProfileI18n';
import type { GuildProfileViewerState } from './resolvers';
import { GuildProfileVisibility } from './types';

/** Which button a server profile shows the viewer. */
export const GuildProfileCTATypes = {
  IS_MEMBER: 0,
  ADOPT_TAG: 1,
  HAS_APPLICATION: 2,
  APPLY_TO_JOIN: 3,
  LURK_DISCOVERABLE: 4,
  JOIN_VIA_INVITE: 5,
  ACCEPT_ROLES: 6,
} as const;

export type GuildProfileCTAType = (typeof GuildProfileCTATypes)[keyof typeof GuildProfileCTATypes];

/** Where a profile's button shows: an invite card offers members the roles the invite grants, never Adopt Tag. */
export const GuildProfileCTASources = {
  INVITE: 'INVITE',
} as const;

export type GuildProfileCTASource = (typeof GuildProfileCTASources)[keyof typeof GuildProfileCTASources];

/** The viewer's standing with a server: from `viewerState`, else the `getGuildViewerState` resolver. */
export const useGuildProfileViewerState = (guildId: string, viewerState?: GuildProfileViewerState | null) => {
  const resolvers = useMessageResolvers();
  return viewerState ?? resolvers.getGuildViewerState?.(guildId) ?? null;
};

/** Picks the profile's button like the client: members go to the server, others join, apply or wait. */
export const useGuildProfileCTAType = (
  profile: GuildProfileRecord,
  viewerState?: GuildProfileViewerState | null,
  source?: GuildProfileCTASource,
) => {
  const resolvers = useMessageResolvers();
  const state = useGuildProfileViewerState(profile.id, viewerState);
  const currentUser = resolvers.getCurrentUser?.();
  const guild = resolvers.resolveGuild?.(profile.id);
  const { features, tag, visibility } = profile;
  const ctaType = useMemo((): GuildProfileCTAType | null => {
    const inviteKey = state?.inviteKey ?? null;
    if (state?.isMember === true) {
      const inviteRoleIds = state.inviteRoleIds ?? [];
      if (source === GuildProfileCTASources.INVITE && inviteRoleIds.length > 0) {
        const roles = new Set(state.roles ?? []);
        if (inviteRoleIds.some((id) => !roles.has(id))) return GuildProfileCTATypes.ACCEPT_ROLES;
      }
      const primaryGuild = currentUser?.primary_guild;
      const wearsTag = primaryGuild?.identity_guild_id === profile.id && primaryGuild?.identity_enabled === true;
      return source !== GuildProfileCTASources.INVITE &&
        tag != null &&
        !wearsTag &&
        guild?.features?.includes(GuildFeatures.GUILD_TAGS) === true
        ? GuildProfileCTATypes.ADOPT_TAG
        : GuildProfileCTATypes.IS_MEMBER;
    }
    if (state?.hasJoinRequest === true) return GuildProfileCTATypes.HAS_APPLICATION;
    if (
      features.includes(GuildFeatures.MEMBER_VERIFICATION_GATE_ENABLED) &&
      features.includes(GuildFeatures.MEMBER_VERIFICATION_MANUAL_APPROVAL) &&
      (inviteKey != null || visibility === GuildProfileVisibility.PUBLIC_WITH_RECRUITMENT) &&
      state?.isBypassInvite !== true
    )
      return GuildProfileCTATypes.APPLY_TO_JOIN;
    if (inviteKey != null) return GuildProfileCTATypes.JOIN_VIA_INVITE;
    if (features.includes(GuildFeatures.DISCOVERABLE)) return GuildProfileCTATypes.LURK_DISCOVERABLE;
    return null;
  }, [state, currentUser, guild, features, tag, visibility, profile.id, source]);
  return { guildId: profile.id, ctaType, validInviteKey: state?.inviteKey ?? null };
};

export interface GuildProfileCTAButtonProps {
  guildId: string;
  ctaType: GuildProfileCTAType;
  submitting?: boolean;
  onGoToGuild?: () => unknown;
  onAdoptTag?: () => unknown;
  onViewApplication?: () => unknown;
  onAcceptInvite?: () => unknown;
  onLurk?: () => unknown;
  onStartApplication?: () => unknown;
  onComplete?: () => void;
}

/** The profile's full-width button; it shows a spinner while its action's promise is pending. */
export const GuildProfileCTAButton = ({
  ctaType,
  submitting,
  onGoToGuild,
  onAdoptTag,
  onViewApplication,
  onAcceptInvite,
  onLurk,
  onStartApplication,
  onComplete,
}: GuildProfileCTAButtonProps) => {
  const i18n = useGuildProfileI18n();
  const [loading, setLoading] = useState(false);
  const { text, onClick } = useMemo(() => {
    switch (ctaType) {
      case GuildProfileCTATypes.IS_MEMBER:
        return { text: i18n.GO_TO_SERVER, onClick: onGoToGuild };
      case GuildProfileCTATypes.ADOPT_TAG:
        return { text: i18n.ADOPT_TAG, onClick: onAdoptTag };
      case GuildProfileCTATypes.HAS_APPLICATION:
        return { text: i18n.VIEW_APPLICATION_STATUS, onClick: onViewApplication };
      case GuildProfileCTATypes.APPLY_TO_JOIN:
        return { text: i18n.APPLY_TO_JOIN, onClick: onStartApplication };
      case GuildProfileCTATypes.LURK_DISCOVERABLE:
        return { text: i18n.JOIN, onClick: onLurk };
      case GuildProfileCTATypes.JOIN_VIA_INVITE:
        return { text: i18n.JOIN, onClick: onAcceptInvite };
      case GuildProfileCTATypes.ACCEPT_ROLES:
        return { text: i18n.ACCEPT, onClick: onAcceptInvite };
      default:
        return { text: null, onClick: null };
    }
  }, [ctaType, i18n, onGoToGuild, onAdoptTag, onViewApplication, onStartApplication, onLurk, onAcceptInvite]);
  const handleClick = useCallback(
    async (event: MouseEvent) => {
      event.stopPropagation();
      setLoading(true);
      try {
        await onClick?.();
      } catch {
        // The client ignores failures here; the action reports them.
      } finally {
        onComplete?.();
        setLoading(false);
      }
    },
    [onClick, onComplete],
  );
  if (text == null || onClick == null) return null;
  return (
    <Button
      variant="active"
      size="sm"
      text={text}
      fullWidth
      loading={loading || submitting}
      onClick={(event) => void handleClick(event)}
    />
  );
};

GuildProfileCTAButton.displayName = 'GuildProfileCTAButton';

export interface GuildProfileCTAProps {
  profile: GuildProfileRecord;
  viewerState?: GuildProfileViewerState | null;
  onComplete?: () => void;
}

/** The button a server profile shows the viewer, when its action is given (`GuildProfileActions`). */
export const GuildProfileCTA = ({ profile, viewerState, onComplete }: GuildProfileCTAProps) => {
  const actions = useGuildProfileActions();
  const { guildId, ctaType, validInviteKey } = useGuildProfileCTAType(profile, viewerState);
  const bind = <T extends unknown[]>(action: ((...args: T) => unknown) | undefined, ...args: T) =>
    action != null ? () => action(...args) : undefined;
  if (ctaType == null) return null;
  return (
    <GuildProfileCTAButton
      guildId={guildId}
      ctaType={ctaType}
      onGoToGuild={bind(actions.onGoToGuild, guildId)}
      onAdoptTag={bind(actions.onAdoptTag, guildId)}
      onViewApplication={bind(actions.onViewApplication, guildId)}
      onAcceptInvite={bind(actions.onJoinGuild, guildId, validInviteKey)}
      onLurk={bind(actions.onJoinGuild, guildId, null)}
      onStartApplication={bind(actions.onApplyToJoin, guildId, validInviteKey)}
      onComplete={onComplete}
    />
  );
};

GuildProfileCTA.displayName = 'GuildProfileCTA';
