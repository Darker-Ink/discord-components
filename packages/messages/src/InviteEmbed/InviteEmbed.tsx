import { useCallback, useState } from 'react';
import { useMessageActions } from '../MessageComponents/MessageActions';
import { useMessageResolvers } from '../MessageComponents/resolvers';
import { useGuildProfileViewerState } from '../GuildProfile/GuildProfileCTA';
import type { GuildProfileViewerState } from '../GuildProfile/resolvers';
import {
  InviteErrorCodes,
  InviteTargetTypes,
  InviteTypes,
  type APIInvite,
  type APIInviteError,
  type LinkEmbedActions,
} from '../CodedLinks/types';
import { getInviteBaseCode } from '../CodedLinks/codedLinks';
import { GuildProfileInvite } from './GuildProfileInvite';
import { InviteError, InviteExpired, InviteResolving } from './InviteStates';
import { FriendInvite, GroupDMInvite, GuildInvite } from './InviteVariants';

const GROUP_DM = 3;
const VOICE_OR_THREAD = new Set([2, 10, 11, 12, 13]);

export const isInviteError = (value: APIInvite | APIInviteError | null | undefined): value is APIInviteError =>
  value != null && typeof value.code === 'number';

/** Whether an invite is to a server, a group DM or a friend link, like the client decides. */
export const getInviteType = (invite: APIInvite) => {
  if (typeof invite.type === 'number') return invite.type;
  if (invite.channel != null && invite.channel.type === GROUP_DM) return InviteTypes.GROUP_DM;
  if (invite.guild == null && invite.inviter != null) return InviteTypes.FRIEND;
  return InviteTypes.GUILD;
};

/** Server invites the client draws as the server's profile: not Hubs, voice channels or threads. */
export const isGuildProfileInvite = (invite: APIInvite) =>
  invite.guild != null &&
  invite.guild.features?.includes('HUB') !== true &&
  !(invite.channel != null && VOICE_OR_THREAD.has(invite.channel.type));

export interface InviteEmbedProps extends LinkEmbedActions {
  /** The invite code from the link (with its `?event=` part). */
  code: string;
  /**
   * The invite; overrides `getInvite`. `undefined` defers to the resolver, `null` is an unknown or expired invite
   * and an API error (`{ code }`) a failed one (`USER_BANNED`, 40007, shows the banned card).
   */
  invite?: APIInvite | APIInviteError | null;
  /** The message's author: "You sent an invite" when it's the viewer. */
  authorId?: string | null;
  /** The viewer's id; defaults to the `getCurrentUser` resolver. */
  currentUserId?: string | null;
  /** The viewer's standing with the invite's server; defaults to the `getGuildViewerState` resolver. */
  viewerState?: GuildProfileViewerState | null;
}

/**
 * The card under a message for a server, group DM or friend invite link: loading, invalid or expired, the
 * server's profile with Join (Go to Server once joined), the group DM, or the friend link. Buttons show when
 * their action is given (as a prop or through `MessageActions`).
 */
export const InviteEmbed = ({
  code,
  invite: inviteProp,
  authorId,
  currentUserId: currentUserIdProp,
  viewerState,
  ...actionProps
}: InviteEmbedProps) => {
  const resolvers = useMessageResolvers();
  const messageActions = useMessageActions();
  const actions: LinkEmbedActions = { ...messageActions, ...stripUndefined(actionProps) };
  const result = inviteProp !== undefined ? inviteProp : resolvers.getInvite?.(getInviteBaseCode(code));
  const currentUserId = currentUserIdProp ?? resolvers.getCurrentUser?.()?.id ?? null;
  const isOwnInvite = authorId != null && authorId === currentUserId;
  const [submitting, setSubmitting] = useState(false);
  const [acceptError, setAcceptError] = useState<APIInviteError | null>(null);
  const invite = result != null && !isInviteError(result) ? result : null;
  const resolvedViewerState = useGuildProfileViewerState(invite?.guild?.id ?? '', viewerState);
  const run = useCallback(async (action: (() => unknown) | undefined) => {
    if (action == null) return;
    setSubmitting(true);
    try {
      await action();
    } catch (error) {
      if (error != null && typeof error === 'object' && 'code' in error) setAcceptError(error as APIInviteError);
    } finally {
      setSubmitting(false);
    }
  }, []);
  const bind = <T,>(action: ((value: T) => unknown) | undefined, value: T) =>
    action != null ? () => run(() => action(value)) : undefined;
  if (result === undefined) return <InviteResolving />;
  if (result === null || isInviteError(result))
    return <InviteExpired banned={result?.code === InviteErrorCodes.USER_BANNED} isOwnInvite={isOwnInvite} />;
  if (acceptError != null) return <InviteError inviteError={acceptError} isOwnInvite={isOwnInvite} />;
  const accept = bind(actions.onAcceptInvite, result);
  const transition =
    actions.onTransitionToInviteChannel != null ? () => actions.onTransitionToInviteChannel?.(result) : undefined;
  switch (getInviteType(result)) {
    case InviteTypes.GROUP_DM:
      return (
        <GroupDMInvite
          invite={result}
          isOwnInvite={isOwnInvite}
          submitting={submitting}
          onAcceptInvite={accept}
          onTransitionToInviteChannel={transition}
        />
      );
    case InviteTypes.FRIEND:
      return (
        <FriendInvite
          invite={result}
          currentUserId={currentUserId}
          submitting={submitting}
          onAcceptInvite={accept}
          onOpenPrivateChannel={
            actions.onOpenPrivateChannel != null && result.inviter != null
              ? () => actions.onOpenPrivateChannel?.(result.inviter!)
              : undefined
          }
        />
      );
    default:
      if (
        result.target_type !== InviteTargetTypes.STREAM &&
        result.target_type !== InviteTargetTypes.EMBEDDED_APPLICATION &&
        isGuildProfileInvite(result)
      )
        return (
          <GuildProfileInvite
            invite={result}
            viewerState={resolvedViewerState}
            submitting={submitting}
            onAcceptInvite={accept}
            onTransitionToInviteChannel={transition}
          />
        );
      return (
        <GuildInvite
          invite={result}
          isOwnInvite={isOwnInvite}
          isMember={resolvedViewerState?.isMember === true}
          submitting={submitting}
          onAcceptInvite={accept}
          onTransitionToInviteChannel={transition}
          onJoinHub={actions.onJoinHub != null ? () => actions.onJoinHub?.(result) : undefined}
        />
      );
  }
};

InviteEmbed.displayName = 'InviteEmbed';

const stripUndefined = <T extends object>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined)) as Partial<T>;
