import { useRef } from 'react';
import clsx from 'clsx';
import { Anchor, Text } from '@discord-mana/components';
import { useMessageActions } from '../MessageComponents/MessageActions';
import { createResolver, useMessageResolvers, type APIResolvedUser } from '../MessageComponents/resolvers';
import { getMessageAuthor } from '../Message/MessageHeader';
import type { APIMessage, APIThreadChannel } from '../Message/types';
import { NameWithRole } from '../Roles/NameWithRole';
import { UserPopoutContainer } from '../UserProfile/UserPopoutContainer';
import { useForumPostI18n } from './forumPostI18n';
import styles from './ForumPostAuthor.module.css';

/** The post's author: its first message's author, else the thread's owner. */
export const useForumPostAuthor = (thread: APIThreadChannel, message: APIMessage | null | undefined) => {
  const resolver = createResolver(useMessageResolvers(), message?.resolved);
  const owner = thread.owner_id != null ? resolver.user(thread.owner_id) : null;
  const messageAuthor = message != null ? (resolver.user(message.author.id) ?? message.author) : null;
  const user: APIResolvedUser | null = messageAuthor ?? owner ?? null;
  const member = message != null && message.author.id === user?.id ? message.member : undefined;
  return { user, author: getMessageAuthor(user, resolver, member), resolver };
};

export interface ForumPostAuthorProps {
  thread: APIThreadChannel;
  /** The post's first message, whose author is the post's author. */
  message: APIMessage | null | undefined;
  /** Follows the name with ": " (before the message preview). */
  renderColon?: boolean;
  /** The name shows in the strong color while the post has unread messages. */
  hasUnreads?: boolean;
}

/**
 * The post author's name in their role color. It opens the user popout like the client's when the resolvers have
 * `getUserProfile` or the actions `renderUserPopout`.
 */
export const ForumPostAuthor = ({ thread, message, renderColon, hasUnreads }: ForumPostAuthorProps) => {
  const i18n = useForumPostI18n();
  const resolvers = useMessageResolvers();
  const { renderUserPopout } = useMessageActions();
  const { user, author } = useForumPostAuthor(thread, message);
  const anchorRef = useRef<HTMLAnchorElement>(null);
  const name = author.nick;
  // The client only opens the popout for the first message's author.
  const hasPopout = message != null && user != null && (resolvers.getUserProfile != null || renderUserPopout != null);
  const guildId = thread.guild_id ?? null;
  const renderName = (triggerProps?: object, onClick?: (event: React.MouseEvent<HTMLElement>) => void) => (
    <Anchor
      {...triggerProps}
      ref={anchorRef}
      onClick={
        onClick != null
          ? (event) => {
              event.stopPropagation();
              onClick(event);
            }
          : undefined
      }
      aria-label={i18n.POST_AUTHOR(name)}
      style={author.colorString != null ? { color: author.colorString } : undefined}
    >
      <NameWithRole name={name} colorString={author.colorString} />
    </Anchor>
  );
  return (
    <Text tag="span" className={clsx(styles.author, { [styles.hasUnreads]: hasUnreads })} variant="body-sm/semibold">
      {hasPopout ? (
        <UserPopoutContainer
          user={user}
          guildId={guildId}
          channelId={thread.id}
          position="right"
          clickTrap
          targetElementRef={anchorRef}
          renderPopout={
            renderUserPopout != null
              ? ({ closePopout }) => renderUserPopout({ user, guildId, channelId: thread.id, closePopout })
              : undefined
          }
        >
          {({ onClick, ...triggerProps }) => renderName(triggerProps, onClick)}
        </UserPopoutContainer>
      ) : (
        renderName()
      )}
      {renderColon === true ? ': ' : null}
    </Text>
  );
};

ForumPostAuthor.displayName = 'ForumPostAuthor';
