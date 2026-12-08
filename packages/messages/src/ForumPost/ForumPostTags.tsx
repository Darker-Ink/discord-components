import clsx from 'clsx';
import { Badge, Tooltip } from '@discord-mana/components';
import { PinIcon } from '@discord-mana/icons';
import type { APIThreadChannel } from '../Message/types';
import { ForumTag, ForumTagOverflow, ForumTagSizes } from './ForumTag';
import { useForumPostI18n } from './forumPostI18n';
import { getAppliedTags, isPinnedPost } from './forumPostUtils';
import type { APIForumChannel } from './types';
import styles from './ForumPostTags.module.css';

const MAX_SHOWN_TAGS = 3;

/** What a post's tag row shows: up to three tags, the rest as "+N". */
export const getForumPostTagsRow = (
  thread: APIThreadChannel,
  parent: APIForumChannel | null | undefined,
  isNew = false,
) => {
  const tags = getAppliedTags(thread, parent);
  const isPinned = isPinnedPost(thread);
  const shownTags = tags.slice(0, MAX_SHOWN_TAGS);
  return {
    shownTags,
    remainingTags: tags.slice(MAX_SHOWN_TAGS),
    moreTagsCount: Math.max(0, tags.length - MAX_SHOWN_TAGS),
    isPinned,
    shouldRenderTagsRow: shownTags.length > 0 || isPinned || isNew,
  };
};

export interface ForumPostTagsProps {
  thread: APIThreadChannel;
  /** The forum, whose `available_tags` name the post's `applied_tags`. */
  parentChannel: APIForumChannel | null | undefined;
  /** Leads the row with the "New" badge. */
  isNew?: boolean;
  /** Added to each tag pill. */
  tagsClassName?: string;
  className?: string;
}

/** A post's tag row: the "New" badge, the pinned icon, up to three tags and "+N" for the rest. */
export const ForumPostTags = ({
  thread,
  parentChannel,
  isNew = false,
  tagsClassName,
  className,
}: ForumPostTagsProps) => {
  const i18n = useForumPostI18n();
  const { shownTags, remainingTags, moreTagsCount, isPinned, shouldRenderTagsRow } = getForumPostTagsRow(
    thread,
    parentChannel,
    isNew,
  );
  if (!shouldRenderTagsRow) return null;
  return (
    <div className={clsx(styles.tags, className)}>
      {isNew ? (
        <div className={styles.newBadge}>
          <Badge type="new" variant="primary" />
        </div>
      ) : null}
      {isPinned && (
        <div className={styles.pinIcon}>
          <Tooltip text={i18n.PINNED}>
            <PinIcon size="custom" width={16} height={16} color="white" />
          </Tooltip>
        </div>
      )}
      {shownTags.map((tag) => (
        <ForumTag key={tag.id} tag={tag} size={ForumTagSizes.SMALL} className={tagsClassName} />
      ))}
      {moreTagsCount > 0 ? (
        <ForumTagOverflow tags={remainingTags} count={moreTagsCount} size={ForumTagSizes.SMALL} />
      ) : null}
    </div>
  );
};

ForumPostTags.displayName = 'ForumPostTags';
