import { useRef, useState, type MouseEvent } from 'react';
import clsx from 'clsx';
import { Clickable, Text, Tooltip } from '@discord-mana/components';
import { XSmallIcon } from '@discord-mana/icons';
import { Emoji } from '../Emoji/Emoji';
import { useForumPostI18n } from './forumPostI18n';
import type { APIForumTag } from './types';
import styles from './ForumTag.module.css';

export const ForumTagSizes = { SMALL: 0, MEDIUM: 1 } as const;

export type ForumTagSize = (typeof ForumTagSizes)[keyof typeof ForumTagSizes];

export interface ForumTagProps {
  tag: APIForumTag;
  size?: ForumTagSize;
  disabled?: boolean;
  className?: string;
  /** Makes the pill a toggle button (the forum's tag filter). */
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  /** Shows a remove button over the emoji on hover (the new post form's applied tags). */
  onRemove?: (tag: APIForumTag) => void;
  selected?: boolean;
  ariaLabel?: string;
}

/** A forum tag: its emoji and name in a pill. */
export const ForumTag = ({
  tag,
  size = ForumTagSizes.MEDIUM,
  disabled,
  className,
  onClick,
  onRemove,
  selected,
  ariaLabel,
}: ForumTagProps) => {
  const i18n = useForumPostI18n();
  const { name, emoji_id: emojiId, emoji_name: emojiName } = tag;
  const removable = onRemove != null;
  const [hovered, setHovered] = useState(false);
  const clickable = removable || onClick != null;
  const showEmoji = (!removable || !hovered) && (emojiId != null || emojiName != null);
  const small = size === ForumTagSizes.SMALL;
  const ref = useRef<HTMLElement>(null);
  const content = (
    <>
      {showEmoji ? (
        <Emoji
          className={clsx(styles.emoji, { [styles.small]: small })}
          emojiId={emojiId}
          emojiName={emojiName}
          animated={false}
          size="reaction"
        />
      ) : null}
      {hovered && removable && (
        <div className={styles.closeCircle}>
          <XSmallIcon size="md" color="currentColor" className={styles.close} />
        </div>
      )}
      <Text variant={small ? 'body-xs/semibold' : 'body-sm/semibold'} lineClamp={1} color="currentColor">
        {name}
      </Text>
    </>
  );
  const pillProps = {
    className: clsx(
      styles.pill,
      {
        [styles.disabled]: disabled,
        [styles.clickable]: clickable,
        [styles.small]: small,
        [styles.selected]: selected,
        [styles[tag.color ?? '']!]: tag.color != null && !clickable,
      },
      className,
    ),
    onMouseEnter: () => removable && setHovered(true),
    onMouseLeave: () => removable && setHovered(false),
  };
  if (!clickable) return <div {...pillProps}>{content}</div>;
  return (
    <Clickable
      {...pillProps}
      innerRef={ref}
      focusProps={{ ringTarget: ref }}
      onClick={(event) => {
        onClick?.(event);
        onRemove?.(tag);
        // Mouse clicks don't leave the focus ring on the pill.
        if (event.detail > 0) ref.current?.blur();
      }}
      aria-label={ariaLabel ?? i18n.FILTER_BY_TAG(name)}
      role="button"
      aria-pressed={selected}
    >
      {content}
    </Clickable>
  );
};

ForumTag.displayName = 'ForumTag';
ForumTag.Sizes = ForumTagSizes;

export interface ForumTagOverflowProps {
  /** The tags that don't fit, listed in the tooltip. */
  tags: APIForumTag[];
  count: number;
  size?: ForumTagSize;
}

/** "+2": the pill for tags that don't fit, with the rest in its tooltip. */
export const ForumTagOverflow = ({ tags, count, size = ForumTagSizes.MEDIUM }: ForumTagOverflowProps) => {
  const small = size === ForumTagSizes.SMALL;
  return (
    <Tooltip
      __unsupportedReactNodeAsText={tags.map((tag) => (
        <ForumTag key={tag.id} tag={tag} className={styles.tooltipPill} size={ForumTagSizes.SMALL} />
      ))}
    >
      <div className={clsx(styles.pill, { [styles.small]: small })}>
        <Text variant={small ? 'body-xs/semibold' : 'body-sm/semibold'}>+{count}</Text>
      </div>
    </Tooltip>
  );
};

ForumTagOverflow.displayName = 'ForumTagOverflow';
