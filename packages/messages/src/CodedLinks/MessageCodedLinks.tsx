import { createContext, useContext, useMemo } from 'react';
import { useMessageResolvers } from '../MessageComponents/resolvers';
import { GuildTemplateEmbed } from '../GuildTemplateEmbed/GuildTemplateEmbed';
import { InviteEmbed } from '../InviteEmbed/InviteEmbed';
import { CodedLinkTypes, getCodedLinks, type CodedLink } from './codedLinks';

/** Whether messages draw cards for invite, template and build override links (on unless a parent turns it off). */
export const CodedLinksEnabledContext = createContext(true);

CodedLinksEnabledContext.displayName = 'CodedLinksEnabledContext';

export const useCodedLinksEnabled = () => useContext(CodedLinksEnabledContext);

// Message types whose content the client doesn't scan for links (calls, pins, thread starters…).
const NON_PARSED_MESSAGE_TYPES = new Set([4, 12, 18, 27, 28, 31]);

// Official Discord servers whose invites the client doesn't draw in DMs.
const HIDDEN_DM_INVITE_CODES = new Set([
  'discord-developers',
  'discord-testers',
  'discord-townhall',
  'discordgameslab',
]);

const DM = 1;

/** The coded links of a message's content, or none for message types the client doesn't scan. */
export const getMessageCodedLinks = (message: { type?: number; content?: string | null }): CodedLink[] =>
  message.type != null && NON_PARSED_MESSAGE_TYPES.has(message.type) ? [] : getCodedLinks(message.content);

export interface MessageCodedLinksProps {
  message: { type?: number; content?: string | null; author?: { id: string } };
  /** The channel's type: DMs leave out invites to Discord's official servers. */
  channelType?: number | null;
  currentUserId?: string | null;
}

/**
 * The cards under a message for its invite and server template links, in the order they appear. Each kind needs
 * its resolver (`getInvite`, `getGuildTemplate`): without one its links stay plain links.
 */
export const MessageCodedLinks = ({ message, channelType, currentUserId }: MessageCodedLinksProps) => {
  const resolvers = useMessageResolvers();
  const links = useMemo(() => getMessageCodedLinks(message), [message]);
  if (links.length === 0) return null;
  return links.map((link) => {
    switch (link.type) {
      case CodedLinkTypes.INVITE:
        if (resolvers.getInvite == null) return null;
        if (channelType === DM && HIDDEN_DM_INVITE_CODES.has(link.code)) return null;
        return (
          <InviteEmbed key={link.code} code={link.code} authorId={message.author?.id} currentUserId={currentUserId} />
        );
      case CodedLinkTypes.TEMPLATE:
        if (resolvers.getGuildTemplate == null) return null;
        return <GuildTemplateEmbed key={link.code} code={link.code} />;
      default:
        return null;
    }
  });
};

MessageCodedLinks.displayName = 'MessageCodedLinks';
