import { useId } from 'react';
import { Text } from '@discord-mana/components';
import { useLinkEmbedI18n, type LinkEmbedI18n } from '../CodedLinks/linkEmbedI18n';
import { InviteErrorCodes, type APIInviteError } from '../CodedLinks/types';
import { InviteButton } from './InviteButton';
import styles from './InviteEmbed.module.css';

/** The placeholder of an invite that's still loading. */
export const InviteResolving = () => {
  const i18n = useLinkEmbedI18n();
  return (
    <InviteButton>
      <InviteButton.Header text={i18n.RESOLVING_INVITE} />
      <InviteButton.Body resolving />
    </InviteButton>
  );
};

InviteResolving.displayName = 'InviteResolving';

export interface InviteExpiredProps {
  /** The viewer is banned from the invite's server. */
  banned?: boolean;
  /** The viewer sent the invite. */
  isOwnInvite?: boolean;
}

/** An invite that's expired, invalid, or to a server the viewer is banned from. */
export const InviteExpired = ({ banned = false, isOwnInvite = false }: InviteExpiredProps) => {
  const i18n = useLinkEmbedI18n();
  const titleId = useId();
  const header = isOwnInvite ? i18n.INVITE_SENT_BUT : i18n.INVITE_RECEIVED_BUT;
  const detail = isOwnInvite ? i18n.INVITE_SENT_NEW : banned ? i18n.INVITE_BANNED : i18n.INVITE_ASK_NEW;
  return (
    <InviteButton className={styles.inviteEmbed} role="group" aria-labelledby={titleId}>
      <Text variant="body-sm/medium" color="text-muted" className={styles.inviteEmbedTitle} lineClamp={1}>
        {header}
      </Text>
      <InviteButton.Body>
        <div className={styles.headerLine}>
          <InviteButton.Icon expired />
          <InviteButton.Info expired title={i18n.INVALID_INVITE} titleId={titleId} titleVariant="heading-sm/medium">
            {detail}
          </InviteButton.Info>
        </div>
      </InviteButton.Body>
    </InviteButton>
  );
};

InviteExpired.displayName = 'InviteExpired';

/** The title and description the client gives an error from accepting an invite. */
export const getInviteErrorDetails = (
  i18n: LinkEmbedI18n,
  code: number | undefined,
  guildLimit = 100,
): { title: string; description: string } | null => {
  switch (code) {
    case InviteErrorCodes.TOO_MANY_USER_GUILDS:
      return { title: i18n.GUILD_LIMIT(guildLimit), description: i18n.GUILD_LIMIT_BODY };
    case InviteErrorCodes.GUILD_AT_CAPACITY:
      return { title: i18n.GUILD_FULL, description: i18n.TRY_AGAIN_LATER };
    case InviteErrorCodes.GUILD_JOIN_INVITE_LIMITED_ACCESS:
      return { title: i18n.GUILD_LIMITED_ACCESS, description: i18n.TRY_AGAIN_LATER };
    case InviteErrorCodes.USER_GUILD_JOIN_LARGE_GUILD_UNDERAGE_DISALLOWED:
      return { title: i18n.UNABLE_TO_JOIN_SERVER, description: i18n.AGE_GROUP_DISALLOWED };
    case InviteErrorCodes.UNDER_MINIMUM_AGE:
      return { title: i18n.UNABLE_TO_JOIN_SERVER, description: i18n.UNDER_MINIMUM_AGE };
    case InviteErrorCodes.AGE_GROUP_UNVERIFIED:
      return { title: i18n.AGE_UNVERIFIED, description: i18n.AGE_UNVERIFIED_BODY };
    default:
      return null;
  }
};

export interface InviteErrorProps {
  /** The API error accepting the invite failed with. */
  inviteError?: APIInviteError | null;
  isOwnInvite?: boolean;
  /** The viewer's server limit (100, or 200 with Nitro), for the "server limit" error. */
  guildLimit?: number;
}

/** An invite the viewer couldn't accept, with the client's explanation of the error. */
export const InviteError = ({ inviteError, isOwnInvite = false, guildLimit }: InviteErrorProps) => {
  const i18n = useLinkEmbedI18n();
  const details = getInviteErrorDetails(i18n, inviteError?.code, guildLimit);
  return (
    <InviteButton>
      <InviteButton.Header text={isOwnInvite ? i18n.INVITE_ERROR_SENT : i18n.INVITE_ERROR_RECEIVED} />
      <InviteButton.Body>
        <InviteButton.Icon expired />
        <InviteButton.Info expired title={details?.title ?? i18n.INVALID_INVITE}>
          {details?.description ?? inviteError?.message}
        </InviteButton.Info>
      </InviteButton.Body>
    </InviteButton>
  );
};

InviteError.displayName = 'InviteError';
