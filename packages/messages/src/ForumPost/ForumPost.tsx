import { memo, useCallback, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import clsx from 'clsx';
import { Badge, Clickable, Heading, HeadingLevel, Text, useListItem } from '@discord-mana/components';
import { FocusBlock } from '../media/FocusBlock/FocusBlock';
import { MediaImage } from '../media/MediaRenderers/MediaRenderers';
import { ObscureReason } from '../media/constants';
import { useMediaContext } from '../media/MediaContext';
import { isAnimatedImage } from '../media/mediaUrl';
import { ObscuredTag } from './ObscuredTag';
import { useRenderMarkdown } from '../Message/markdown';
import { useMessageI18n } from '../Message/messageI18n';
import type { ReactionsProps } from '../Message/Reactions';
import { getReplyPreview } from '../Message/RepliedMessage';
import type { APIMessage, APIThreadChannel } from '../Message/types';
import { getThreadMessageCount } from '../Message/ThreadMessageAccessory';
import { ForumPostAuthor } from './ForumPostAuthor';
import {
  ForumPostActivity,
  ForumPostDefaultReaction,
  ForumPostMessageCount,
  ForumPostTopReaction,
  useCanAnimateMedia,
} from './ForumPostFooter';
import { useForumPostI18n } from './forumPostI18n';
import { ForumPostTags } from './ForumPostTags';
import { getForumPostFirstMedia, getTopReaction } from './forumPostUtils';
import { useForumPostData } from './resolvers';
import { ForumSortOrder, type ForumPostDataProps, type ForumPostMedia } from './types';
import channelStyles from './ForumChannel.module.css';
import markupStyles from '../markup/markup.module.css';
import styles from './ForumPost.module.css';

export interface ForumPostMessagePreviewProps {
  thread: APIThreadChannel;
  /** The post's first message; `null` when it was deleted. */
  message: APIMessage | null;
  /** The first message is still loading (shows nothing rather than "deleted"). */
  isLoading?: boolean;
  hasMediaAttachment: boolean;
  hasUnreads: boolean;
  /** The first message's author is blocked or ignored by the viewer. */
  isBlocked?: boolean;
  isIgnored?: boolean;
}

/** The author and one line of the first message ("Original message was deleted" without one). */
export const ForumPostMessagePreview = memo(
  ({
    thread,
    message,
    isLoading = false,
    hasMediaAttachment,
    hasUnreads,
    isBlocked = false,
    isIgnored = false,
  }: ForumPostMessagePreviewProps) => {
    const i18n = useForumPostI18n();
    const messageI18n = useMessageI18n();
    const renderMarkdown = useRenderMarkdown();
    let preview: ReactNode = null;
    if (isBlocked || isIgnored) {
      preview = (
        <Text className={styles.blockedMessage} variant="body-sm/medium" color="text-muted">
          {isBlocked ? i18n.BLOCKED_MESSAGE : i18n.IGNORED_MESSAGE}
        </Text>
      );
    } else {
      const content =
        message?.content != null && message.content !== ''
          ? renderMarkdown(message.content, { kind: 'forum-post', messageId: message.id, channelId: thread.id })
          : null;
      const { placeholder, rendered } =
        message == null
          ? { placeholder: null, rendered: null }
          : getReplyPreview(message, content, messageI18n, {
              content: clsx(styles.messageContent, markupStyles.inlineFormat),
              trailingIcon: styles.messageContentTrailingIcon,
            });
      preview =
        rendered != null ? (
          <Text variant="body-sm/semibold" color={hasUnreads ? 'text-default' : 'text-muted'}>
            {rendered}
          </Text>
        ) : hasMediaAttachment ? null : (
          <Text
            tag="span"
            variant="body-sm/medium"
            color={hasUnreads ? 'text-default' : 'text-muted'}
            className={styles.messageContent}
          >
            {message == null ? (isLoading ? null : i18n.ORIGINAL_MESSAGE_DELETED) : placeholder}
          </Text>
        );
    }
    return (
      <>
        {!isBlocked && (
          <ForumPostAuthor thread={thread} message={message} renderColon={preview != null} hasUnreads={hasUnreads} />
        )}
        <FocusBlock className={styles.messageFocusBlock}>{preview}</FocusBlock>
      </>
    );
  },
);

ForumPostMessagePreview.displayName = 'ForumPostMessagePreview';

// The title wraps to at most two lines; when it fills them the badge moves out next to it.
const NEW_BADGE_OVERFLOW_HEIGHT = 60;

const useNewBadgeOverflow = (isNew: boolean, containerWidth: number | undefined) => {
  const postTitleRef = useRef<HTMLSpanElement>(null);
  const [isNewBadgeOverflow, setIsNewBadgeOverflow] = useState(false);
  const measure = useCallback(() => {
    if (isNew && postTitleRef.current !== null)
      setIsNewBadgeOverflow(postTitleRef.current.offsetHeight > NEW_BADGE_OVERFLOW_HEIGHT);
  }, [isNew]);
  useLayoutEffect(() => {
    measure();
  }, [measure, isNew, containerWidth]);
  return { postTitleRef, isNewBadgeOverflow };
};

export interface ForumPostMediaPreviewProps {
  media: ForumPostMedia;
  className?: string;
}

/** The 72px thumbnail of the post's first image or video, blurred under its spoiler icon when it's a spoiler. */
export const ForumPostMediaPreview = ({ media, className }: ForumPostMediaPreviewProps) => {
  const canAnimate = useCanAnimateMedia();
  const { gifAutoPlay } = useMediaContext();
  const i18n = useForumPostI18n();
  const obscured = media.spoiler;
  const obscureReason = obscured ? ObscureReason.SPOILER : null;
  const { src, width, height, alt } = media;
  return (
    <FocusBlock>
      <div className={clsx(styles.bodyMedia, className)} onClick={(event) => event.stopPropagation()}>
        <MediaImage
          src={src}
          width={width}
          height={height}
          minWidth={72}
          minHeight={72}
          alt={alt != null && obscured ? i18n.SPOILER_HIDDEN : alt}
          autoPlay={gifAutoPlay}
          animated={isAnimatedImage({ src, srcIsAnimated: media.srcIsAnimated }) && !obscured && canAnimate}
          srcIsAnimated={media.srcIsAnimated}
          containerClassName={styles.thumbnailContainer}
          imageClassName={clsx(styles.thumbnailOverride, { [styles.obscured]: obscured })}
          analyticsSource="ForumPostMediaPreview"
        />
        {obscured && <ObscuredTag obscureReason={obscureReason} iconClassName={styles.obscuredTag} />}
      </div>
    </FocusBlock>
  );
};

ForumPostMediaPreview.displayName = 'ForumPostMediaPreview';

export interface ForumPostProps extends ForumPostDataProps {
  /** The post is open in the sidebar (highlighted). */
  isOpen?: boolean;
  /** The forum's sort order picks the time the footer shows; defaults to the forum's `default_sort_order`. */
  sortOrder?: ForumSortOrder;
  /** Previews this media instead of the first message's. */
  overrideMedia?: ForumPostMedia | null;
  /** The card's width; the "New" badge moves next to a two-line title when this changes. */
  containerWidth?: number;
  /** Opens the post. */
  onClick?: (event: MouseEvent<HTMLElement>, thread: APIThreadChannel) => void;
  onContextMenu?: (event: MouseEvent<HTMLElement>, thread: APIThreadChannel) => void;
  /** Reacting to the first message from the card; the forum's default reaction only shows with it. */
  onReactionClick?: ReactionsProps['onReactionClick'];
  /** The first message's author is blocked or ignored by the viewer. */
  isBlocked?: boolean;
  isIgnored?: boolean;
  /** "Now" for how long ago the post was active (defaults to the current time). */
  now?: Date;
  className?: string;
}

/**
 * A forum post in the forum's list layout: its tags, title, author with a line of the first message, the
 * reaction, message count and last activity, and a thumbnail of its first image.
 */
export const ForumPost = memo(
  ({
    thread,
    parentChannel,
    firstMessage: firstMessageProp,
    readState,
    isOpen = false,
    sortOrder,
    overrideMedia,
    containerWidth,
    onClick,
    onContextMenu,
    onReactionClick,
    isBlocked = false,
    isIgnored = false,
    now,
    className,
  }: ForumPostProps) => {
    const i18n = useForumPostI18n();
    const { parent, firstMessage, isFirstMessageLoaded, isNew, hasUnreads, unreadCount } = useForumPostData({
      thread,
      parentChannel,
      firstMessage: firstMessageProp,
      readState,
    });
    const media = overrideMedia !== undefined ? overrideMedia : getForumPostFirstMedia(firstMessage);
    const containerRef = useRef<HTMLDivElement>(null);
    const { onFocus: onListItemFocus, role: _role, ...listItemProps } = useListItem(thread.id);
    const [isFocused, setIsFocused] = useState(false);
    const { postTitleRef, isNewBadgeOverflow } = useNewBadgeOverflow(isNew, containerWidth);
    const handleClick = (event: MouseEvent<HTMLElement>) => onClick?.(event, thread);
    const handleContextMenu = (event: MouseEvent<HTMLElement>) => onContextMenu?.(event, thread);
    const order = sortOrder ?? parent?.default_sort_order ?? ForumSortOrder.LATEST_ACTIVITY;
    const hasReactions = (firstMessage?.reactions?.length ?? 0) > 0;
    return (
      <div
        ref={containerRef}
        data-item-id={thread.id}
        onClick={handleClick}
        onContextMenu={handleContextMenu}
        className={clsx(styles.container, channelStyles.mainCard, className, { [styles.isOpen]: isOpen })}
      >
        <Clickable
          onClick={handleClick}
          focusProps={{ ringTarget: containerRef }}
          onContextMenu={handleContextMenu}
          aria-label={i18n.POST_LABEL(thread.name, getThreadMessageCount(thread.message_count, thread.id))}
          className={styles.focusTarget}
          onFocus={() => {
            setIsFocused(true);
            onListItemFocus();
          }}
          onBlur={() => setIsFocused(false)}
          {...listItemProps}
        />
        <div className={styles.left}>
          <HeadingLevel>
            <div className={styles.body}>
              <ForumPostTags thread={thread} parentChannel={parent} />
              <div className={clsx(styles.header, { [styles.withNewBadgeOverflow]: isNewBadgeOverflow })}>
                <div className={styles.headerText}>
                  <Heading
                    variant="heading-lg/semibold"
                    color={hasUnreads ? 'text-strong' : 'text-muted'}
                    lineClamp={2}
                    className={styles.postTitleText}
                  >
                    <span ref={postTitleRef}>
                      {thread.name}
                      {isNew && (
                        <span className={styles.newBadgeWrapper}>
                          <span className={styles.newBadge}>
                            <Badge type="new" variant="primary" />
                          </span>
                        </span>
                      )}
                    </span>
                  </Heading>
                  {isNew && isNewBadgeOverflow && (
                    <div className={styles.newBadgeOverflow}>
                      <Badge type="new" variant="primary" />
                    </div>
                  )}
                </div>
              </div>
              <div className={styles.message}>
                <ForumPostMessagePreview
                  thread={thread}
                  message={firstMessage}
                  isLoading={!isFirstMessageLoaded}
                  hasMediaAttachment={media != null}
                  hasUnreads={hasUnreads}
                  isBlocked={isBlocked}
                  isIgnored={isIgnored}
                />
              </div>
            </div>
          </HeadingLevel>
          <FocusBlock enabled={!isFocused}>
            <div className={styles.footer}>
              {hasReactions || firstMessage == null ? null : (
                <ForumPostDefaultReaction
                  thread={thread}
                  firstMessage={firstMessage}
                  parentChannel={parent}
                  onReactionClick={onReactionClick}
                />
              )}
              {firstMessage == null || getTopReaction(firstMessage) == null ? null : (
                <ForumPostTopReaction thread={thread} firstMessage={firstMessage} onReactionClick={onReactionClick} />
              )}
              <ForumPostMessageCount thread={thread} iconSize={14} unreadCount={unreadCount} />
              <span className={styles.bullet}>•</span>
              <ForumPostActivity thread={thread} sortOrder={order} now={now} />
            </div>
          </FocusBlock>
        </div>
        {isBlocked || media == null ? null : <ForumPostMediaPreview media={media} />}
      </div>
    );
  },
);

ForumPost.displayName = 'ForumPost';
