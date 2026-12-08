import { memo, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import clsx from 'clsx';
import { Badge, Clickable, Heading, HeadingLevel, Text } from '@discord-mana/components';
import { GifIcon, ImageIcon, PlayIcon } from '@discord-mana/icons';
import { ObscureReason } from '../media/constants';
import { FocusBlock } from '../media/FocusBlock/FocusBlock';
import { useMediaContext } from '../media/MediaContext';
import { MediaImage } from '../media/MediaRenderers/MediaRenderers';
import { isAnimatedImage, isGifUrl } from '../media/mediaUrl';
import { useRenderMarkdown } from '../Message/markdown';
import { useMessageDisplayCompact } from '../Message/messageDisplay';
import { MessageContent } from '../Message/MessageContent';
import type { ReactionsProps } from '../Message/Reactions';
import type { APIMessage, APIThreadChannel } from '../Message/types';
import { getSnowflakeTimestamp } from '../Message/MessageContent';
import { getThreadMessageCount } from '../Message/ThreadMessageAccessory';
import { ForumPostAuthor } from './ForumPostAuthor';
import {
  ForumPostDefaultReaction,
  ForumPostMessageCount,
  ForumPostTopReaction,
  useCanAnimateMedia,
} from './ForumPostFooter';
import { useForumPostI18n } from './forumPostI18n';
import { ForumPostTags, getForumPostTagsRow } from './ForumPostTags';
import {
  formatForumPostTime,
  getForumPostGridMedia,
  getTopReaction,
  GUILD_MEDIA_CHANNEL_TYPE,
  isMediaPost,
} from './forumPostUtils';
import { MediaPostThumbnail } from './MediaPostThumbnail';
import { ObscuredTag } from './ObscuredTag';
import { useForumPostData } from './resolvers';
import type { APIForumChannel, ForumPostDataProps, ForumPostMedia } from './types';
import channelStyles from './ForumChannel.module.css';
import styles from './ForumPostGridCard.module.css';

/** Width over height of a gallery card's media: 3:2, or 16:9 in media channels. */
export const ForumPostAspectRatio = { THREE_BY_TWO: 2 / 3, SIXTEEN_BY_NINE: 0.5625 } as const;

export type ForumPostAspectRatio = (typeof ForumPostAspectRatio)[keyof typeof ForumPostAspectRatio];

/** The client's gallery columns: at least 320px, at most 450px, 16px apart. */
export const FORUM_GRID_COLUMN = { minWidth: 320, maxWidth: 450, gap: 16 } as const;

const getMediaSize = (width: number, ratio: number = ForumPostAspectRatio.THREE_BY_TWO): [number, number] => {
  const mediaWidth = width - 2;
  return [mediaWidth, Math.ceil(mediaWidth * ratio)];
};

/** A gallery card's height for its column width (the masonry list sizes the cards with it). */
export const getForumPostGridCardHeight = (width: number, ratio: number = ForumPostAspectRatio.THREE_BY_TWO) =>
  60 + getMediaSize(width - 24, ratio)[1] + 24 + 36;

/** The gallery's column count and width for the list's width. */
export const getForumGridColumns = (width: number) => {
  const { minWidth, maxWidth, gap } = FORUM_GRID_COLUMN;
  if (width <= minWidth) return { columns: 1, columnWidth: minWidth };
  const ratio = width / maxWidth;
  const columns = Math.max(Math.floor(ratio + (width / minWidth - ratio) / 2), 1);
  return { columns, columnWidth: (width - gap * (columns - 1)) / columns };
};

const ABSOLUTE = 'absolute';

// Up to four media share the frame: one fills it, two side by side, three as one tall and two stacked, four in a
// two by two grid, 4px apart.
const getMosaicLayout = (count: number, width: number, height: number): CSSProperties[] => {
  if (count === 0) return [];
  if (count === 1) return [{ width, height, top: 0, left: 0, position: ABSOLUTE }];
  const half = Math.ceil((width - 4) / 2);
  if (count === 2)
    return [
      { top: 0, left: 0, position: ABSOLUTE, width: half, height },
      { top: 0, left: half + 4, position: ABSOLUTE, width: half, height },
    ];
  const halfHeight = Math.ceil((height - 4) / 2);
  if (count === 3)
    return [
      { top: 0, left: 0, position: ABSOLUTE, width: half, height },
      { top: 0, left: half + 4, position: ABSOLUTE, width: half, height: halfHeight },
      { top: halfHeight + 4, left: half + 4, position: ABSOLUTE, width: half, height: halfHeight },
    ];
  return [
    { top: 0, left: 0, position: ABSOLUTE, width: half, height: halfHeight },
    { top: halfHeight + 4, left: 0, position: ABSOLUTE, width: half, height: halfHeight },
    { top: 0, left: half + 4, position: ABSOLUTE, width: half, height: halfHeight },
    { top: halfHeight + 4, left: half + 4, position: ABSOLUTE, width: half, height: halfHeight },
  ];
};

const preventDefault = (event: MouseEvent<HTMLElement>) => event.preventDefault();

const MorePill = ({ text }: { text: string }) => (
  <div className={styles.moreImagesPill}>
    <ImageIcon className={styles.moreImagesPillIcon} color="currentColor" />
    <Text variant="body-xs/medium" className={styles.moreImagesPillText}>
      +{text}
    </Text>
  </div>
);

MorePill.displayName = 'ForumPostMorePill';

export interface ForumPostMediaMosaicProps {
  media: ForumPostMedia[];
  width: number;
  height: number;
  /** Media posts keep each image's aspect ratio over a blurred copy instead of cropping it. */
  shouldMaintainAspectRatio?: boolean;
}

/** Up to four of the post's media in the card's frame, with play and GIF icons and "+N" for the rest. */
export const ForumPostMediaMosaic = memo(
  ({ media, width, height, shouldMaintainAspectRatio = false }: ForumPostMediaMosaicProps) => {
    const i18n = useForumPostI18n();
    const { gifAutoPlay } = useMediaContext();
    const canAnimate = useCanAnimateMedia();
    const containsVideo = media.some((item) => item.isVideo);
    const containsGif = media.some((item) => isAnimatedImage({ src: item.src, srcIsAnimated: item.srcIsAnimated }));
    const shown = media.slice(0, 4);
    const layout = getMosaicLayout(shown.length, width, height);
    return (
      <div className={styles.bodyMedia} style={{ width, height }}>
        {shown.map((item, index) => {
          const box = layout[index]!;
          const obscured = item.spoiler;
          const size = {
            minWidth: 2 * (box.width as number),
            minHeight: 2 * (box.height as number),
            maxWidth: 2 * (box.width as number),
            maxHeight: 2 * (box.height as number),
          };
          const alt = item.alt != null && obscured ? i18n.SPOILER_HIDDEN : item.alt;
          // Media posts show GIFs frozen (as a png from the media proxy) unless they autoplay.
          const still = isGifUrl(item.src) ? item.src.replace(/\.gif(?=$|\?)/, '.png') : item.src;
          return (
            <div key={item.src} className={styles.bodyMediaFrame} style={box}>
              {shouldMaintainAspectRatio ? (
                <MediaPostThumbnail
                  // The client spreads the frame's sizes onto the image, where they end up as plain attributes.
                  {...{
                    minwidth: size.minWidth,
                    minheight: size.minHeight,
                    maxwidth: size.maxWidth,
                    maxheight: size.maxHeight,
                  }}
                  width={item.width}
                  height={item.height}
                  onClick={preventDefault}
                  src={gifAutoPlay && !obscured ? item.src : still}
                  backgroundSrc={still}
                  aspectRatio={size.maxWidth / size.maxHeight}
                  alt={alt ?? ''}
                  className={clsx(styles.mediaPostContainer, { [styles.obscured]: obscured })}
                  imageChildClassName={styles.mediaPostThumbnail}
                />
              ) : (
                <MediaImage
                  {...size}
                  src={item.src}
                  width={item.width}
                  height={item.height}
                  alt={alt}
                  onClick={preventDefault}
                  shouldRenderAccessory={!containsGif && !containsVideo}
                  srcIsAnimated={item.srcIsAnimated}
                  autoPlay={gifAutoPlay && !obscured}
                  shouldAnimate={canAnimate}
                  containerClassName={styles.mosaicMediaContainer}
                  imageClassName={clsx(styles.imageCover, { [styles.obscured]: obscured })}
                  responsive
                  analyticsSource="ForumPostMediaPreviewImage"
                />
              )}
              {obscured && (
                <div className={styles.obscuredTagContainer}>
                  <ObscuredTag obscureReason={ObscureReason.SPOILER} iconClassName={styles.obscuredTag} />
                </div>
              )}
            </div>
          );
        })}
        {(containsGif || containsVideo) && (
          <div className={styles.mediaIconsRow}>
            {containsVideo && (
              <PlayIcon color="currentColor" size="custom" width={22} height={22} className={styles.mediaIcon} />
            )}
            {containsGif && (
              <GifIcon size="custom" width={29} height={29} color="currentColor" className={styles.mediaIcon} />
            )}
          </div>
        )}
        {media.length > 4 && <MorePill text={(media.length - 4).toString()} />}
      </div>
    );
  },
);

ForumPostMediaMosaic.displayName = 'ForumPostMediaMosaic';

interface TextPreviewProps {
  thread: APIThreadChannel;
  parentChannel: APIForumChannel | null | undefined;
  width: number;
  height: number;
  hideTags?: boolean;
  children: ReactNode;
}

const TextPreview = ({ thread, parentChannel, width, height, hideTags = false, children }: TextPreviewProps) => {
  const { shouldRenderTagsRow } = getForumPostTagsRow(thread, parentChannel);
  const style = useMemo(() => ({ width, height }), [width, height]);
  return (
    <div className={styles.contentPreview} style={style}>
      <div className={styles.content}>{children}</div>
      <div className={clsx(styles.textContentFooter, { [styles.noTags]: !shouldRenderTagsRow })}>
        {shouldRenderTagsRow && !hideTags ? (
          <ForumPostTags thread={thread} parentChannel={parentChannel} tagsClassName={styles.tagPill} />
        ) : null}
      </div>
    </div>
  );
};

TextPreview.displayName = 'ForumPostTextPreview';

interface GridCardBodyProps {
  thread: APIThreadChannel;
  parentChannel: APIForumChannel | null | undefined;
  firstMessage: APIMessage | null;
  isFirstMessageLoaded: boolean;
  overrideMedia?: ForumPostMedia | null;
  width: number;
  hasUnreads: boolean;
  isBlocked: boolean;
  isIgnored: boolean;
}

const GridCardBody = ({
  thread,
  parentChannel,
  firstMessage,
  isFirstMessageLoaded,
  overrideMedia,
  width,
  hasUnreads,
  isBlocked,
  isIgnored,
}: GridCardBodyProps) => {
  const i18n = useForumPostI18n();
  const renderMarkdown = useRenderMarkdown();
  const compact = useMessageDisplayCompact();
  const mediaPost = isMediaPost(thread, parentChannel);
  const ratio = mediaPost ? ForumPostAspectRatio.SIXTEEN_BY_NINE : ForumPostAspectRatio.THREE_BY_TWO;
  const [mediaWidth, mediaHeight] = getMediaSize(width - 24, ratio);
  const media = useMemo(
    () =>
      overrideMedia != null
        ? [overrideMedia]
        : getForumPostGridMedia(firstMessage, parentChannel?.type === GUILD_MEDIA_CHANNEL_TYPE),
    [overrideMedia, firstMessage, parentChannel?.type],
  );
  if (isBlocked || isIgnored)
    return (
      <TextPreview thread={thread} parentChannel={parentChannel} width={mediaWidth} height={mediaHeight}>
        <Text className={styles.blockedMessage} variant="body-sm/medium" color="text-muted">
          {isBlocked ? i18n.BLOCKED_MESSAGE : i18n.IGNORED_MESSAGE}
        </Text>
      </TextPreview>
    );
  if (media.length === 0) {
    const content =
      firstMessage?.content != null && firstMessage.content !== ''
        ? renderMarkdown(firstMessage.content, {
            kind: 'forum-post-grid',
            messageId: firstMessage.id,
            channelId: thread.id,
          })
        : null;
    return (
      <TextPreview thread={thread} parentChannel={parentChannel} width={mediaWidth} height={mediaHeight}>
        {isFirstMessageLoaded && firstMessage == null && (
          <Text variant="body-sm/normal" color={hasUnreads ? 'text-default' : 'text-muted'}>
            {i18n.ORIGINAL_MESSAGE_DELETED}
          </Text>
        )}
        {isFirstMessageLoaded && firstMessage != null && (
          <MessageContent
            message={firstMessage}
            content={content}
            className={hasUnreads ? styles.textContentUnread : styles.textContentRead}
            compact={compact}
          />
        )}
      </TextPreview>
    );
  }
  return (
    <>
      <ForumPostMediaMosaic
        media={media}
        width={mediaWidth}
        height={mediaHeight}
        shouldMaintainAspectRatio={mediaPost}
      />
      <div className={styles.tagsRow}>
        <ForumPostTags thread={thread} parentChannel={parentChannel} tagsClassName={styles.tagPill} />
      </div>
    </>
  );
};

GridCardBody.displayName = 'ForumPostGridCardBody';

/** The card's place in the gallery's keyboard grid (rows and columns count from 1). */
export interface ForumPostGridCoords {
  row: number;
  column: number;
  section: number;
}

export interface ForumPostGridCardProps extends ForumPostDataProps {
  /** The column width the card fills; its height follows from it. */
  width?: number;
  /** The post is open in the sidebar (highlighted). */
  isOpen?: boolean;
  /** Previews this media instead of the first message's. */
  overrideMedia?: ForumPostMedia | null;
  /** The card's id in the gallery's keyboard grid. */
  gridId?: string;
  gridCoords?: ForumPostGridCoords;
  onClick?: (event: MouseEvent<HTMLElement>, thread: APIThreadChannel) => void;
  onContextMenu?: (event: MouseEvent<HTMLElement>, thread: APIThreadChannel) => void;
  /** Reacting to the first message from the card; the forum's default reaction only shows with it. */
  onReactionClick?: ReactionsProps['onReactionClick'];
  isBlocked?: boolean;
  isIgnored?: boolean;
  /** "Now" for how long ago the post was created (defaults to the current time). */
  now?: Date;
  className?: string;
  style?: CSSProperties;
}

/**
 * A forum post in the gallery layout, and every post of a media channel: the author and when it was posted, the
 * title, up to four media (or the first message's text) with the tags over them, the message count and reactions.
 */
export const ForumPostGridCard = memo(
  ({
    thread,
    parentChannel,
    firstMessage: firstMessageProp,
    readState,
    width = FORUM_GRID_COLUMN.minWidth,
    isOpen = false,
    overrideMedia,
    gridId = '0',
    gridCoords,
    onClick,
    onContextMenu,
    onReactionClick,
    isBlocked = false,
    isIgnored = false,
    now,
    className,
    style,
  }: ForumPostGridCardProps) => {
    const i18n = useForumPostI18n();
    const data = useForumPostData({ thread, parentChannel, firstMessage: firstMessageProp, readState });
    const { parent, firstMessage, isNew, hasUnreads, unreadCount } = data;
    const ref = useRef<HTMLLIElement>(null);
    const mediaPost = isMediaPost(thread, parent);
    const height = getForumPostGridCardHeight(
      width,
      mediaPost ? ForumPostAspectRatio.SIXTEEN_BY_NINE : ForumPostAspectRatio.THREE_BY_TWO,
    );
    const [tabIndex, setTabIndex] = useState(
      gridCoords == null || (gridCoords.row === 0 && gridCoords.column === 0) ? 0 : -1,
    );
    const gridProps =
      gridCoords != null
        ? {
            'data-grid-item-id': `NO_LIST___${gridId}`,
            'data-grid-section': gridCoords.section,
            role: 'gridcell',
            'aria-rowindex': gridCoords.row,
            'aria-colindex': gridCoords.column,
          }
        : null;
    const handleClick = (event: MouseEvent<HTMLElement>) => onClick?.(event, thread);
    const handleContextMenu = (event: MouseEvent<HTMLElement>) => onContextMenu?.(event, thread);
    const hasReactions = (firstMessage?.reactions?.length ?? 0) > 0;
    return (
      <li
        ref={ref}
        onClick={handleClick}
        onFocus={() => setTabIndex(0)}
        onContextMenu={handleContextMenu}
        className={clsx(styles.container, channelStyles.card, channelStyles.mainCard, className, {
          [styles.isOpen]: isOpen,
        })}
        style={{ width, height, ...style }}
      >
        <Clickable
          onClick={handleClick}
          focusProps={{ ringTarget: ref }}
          onContextMenu={handleContextMenu}
          aria-label={i18n.POST_LABEL(thread.name, getThreadMessageCount(thread.message_count, thread.id))}
          className={styles.focusTarget}
          {...gridProps}
          tabIndex={tabIndex}
        />
        <div className={styles.header}>
          <div className={styles.authorRow}>
            <div className={styles.rowGroup}>
              <ForumPostAuthor thread={thread} message={firstMessage} />
              <Text variant="body-xs/normal" color="text-default" className={styles.postCreationTimestamp}>
                {formatForumPostTime(getSnowflakeTimestamp(thread.id), now?.getTime(), i18n, true)}
              </Text>
            </div>
            {isNew ? (
              <div className={styles.newBadge}>
                <Badge type="new" variant="primary" />
              </div>
            ) : null}
          </div>
          <HeadingLevel>
            <Heading
              variant="heading-sm/semibold"
              className={styles.title}
              color={hasUnreads ? 'text-strong' : 'text-muted'}
              style={{ width: `${width - 24}px` }}
            >
              {thread.name}
            </Heading>
          </HeadingLevel>
        </div>
        <div className={styles.postBody}>
          <FocusBlock>
            <GridCardBody
              thread={thread}
              parentChannel={parent}
              firstMessage={firstMessage}
              isFirstMessageLoaded={data.isFirstMessageLoaded}
              overrideMedia={overrideMedia}
              width={width}
              hasUnreads={hasUnreads}
              isBlocked={isBlocked}
              isIgnored={isIgnored}
            />
          </FocusBlock>
        </div>
        <div className={styles.footer}>
          <FocusBlock>
            <div className={styles.forumPostControls}>
              <div className={styles.controlsGroup}>
                <div className={styles.messageCountContainer}>
                  <ForumPostMessageCount thread={thread} iconSize={16} showReadState unreadCount={unreadCount} />
                </div>
              </div>
              <div className={styles.controlsGroup}>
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
              </div>
            </div>
          </FocusBlock>
        </div>
      </li>
    );
  },
);

ForumPostGridCard.displayName = 'ForumPostGridCard';
