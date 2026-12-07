import { useCallback, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import { Tooltip, useElementSize } from '@discord-mana/components';
import { useGuildProfileI18n } from './guildProfileI18n';
import styles from './OverflowList.module.css';

type OverflowListItemValue = string | { key: string };

const getLastVisibleIndex = ({
  items,
  maxLines,
  itemWidths,
  itemGapPx,
  containerWidth,
  overflowWidth,
}: {
  items: readonly unknown[];
  maxLines: number;
  itemWidths: number[];
  itemGapPx: number;
  containerWidth: number;
  overflowWidth: number;
}) => {
  let line = 0;
  let lineWidth = 0;
  let lastVisible = 0;
  for (let index = 0; index < items.length; index++) {
    const width = itemWidths[index]!;
    if (isNaN(width) || width > containerWidth) continue;
    const isLastLine = line === maxLines - 1;
    const isLastItem = index === items.length - 1;
    const reserved = isLastLine && !isLastItem ? overflowWidth + itemGapPx : 0;
    if (!(Math.round(lineWidth + width + reserved) < Math.round(containerWidth))) {
      if (isLastLine) break;
      line++;
      lineWidth = 0;
    }
    lastVisible = index;
    lineWidth += width + itemGapPx;
  }
  return lastVisible;
};

/** Measures a list's items and finds the last one that fits in `maxLines` lines with the overflow label. */
export const useOverflowList = ({
  itemGapPx,
  items,
  maxLines,
  containerWidth,
}: {
  itemGapPx: number;
  items: readonly unknown[];
  maxLines: number;
  containerWidth: number;
}) => {
  const [{ lastVisibleIndex, version }, setLayout] = useState({ lastVisibleIndex: 0, version: 0 });
  const itemWidthsRef = useRef<number[]>([]);
  const overflowWidthRef = useRef(0);
  const overflowItemsRef = useRef<HTMLDivElement | null>(null);
  const onItemLayout = useCallback((index: number, width: number) => {
    itemWidthsRef.current[index] = width;
  }, []);
  useLayoutEffect(() => {
    if (overflowItemsRef.current == null) return;
    itemWidthsRef.current.length = items.length;
    overflowWidthRef.current = overflowItemsRef.current.getBoundingClientRect().width ?? 0;
    const next = getLastVisibleIndex({
      items,
      maxLines,
      itemGapPx,
      containerWidth,
      itemWidths: itemWidthsRef.current,
      overflowWidth: overflowWidthRef.current,
    });
    setLayout((current) =>
      current.lastVisibleIndex === next ? current : { lastVisibleIndex: next, version: current.version + 1 },
    );
  }, [containerWidth, itemGapPx, items, maxLines]);
  return useMemo(
    () => ({
      lastVisibleIndex,
      onItemLayout,
      overflowItemsRef,
      itemWidthsRef,
      version,
    }),
    [lastVisibleIndex, onItemLayout, version],
  );
};

/** The overflow label ("+ 2 more") with the hidden items in its tooltip. */
export const OverflowListTooltip = <T extends OverflowListItemValue>({
  items,
  renderItem,
}: {
  items: T[];
  renderItem: (item: T | string) => ReactNode;
}) => {
  const i18n = useGuildProfileI18n();
  return (
    <Tooltip
      __unsupportedReactNodeAsText={<div className={styles.tooltip}>{items.map(renderItem)}</div>}
      aria-label="overflow"
    >
      <div>{renderItem(i18n.MORE_COUNT(items.length))}</div>
    </Tooltip>
  );
};

OverflowListTooltip.displayName = 'OverflowListTooltip';

/** Reports an item's width after each render. */
export const OverflowListItem = ({
  onItemLayout,
  index,
  children,
}: {
  onItemLayout: (index: number, width: number) => void;
  index: number;
  children: ReactNode;
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    if (ref.current != null) onItemLayout(index, ref.current.getBoundingClientRect().width);
  });
  return <div ref={ref}>{children}</div>;
};

OverflowListItem.displayName = 'OverflowListItem';

export interface OverflowListProps<T extends OverflowListItemValue> {
  className?: string;
  items: T[];
  /** Renders an item, or the overflow label (a string). */
  renderItem: (item: T | string) => ReactNode;
  itemGapPx?: number;
  maxLines: number;
  /** Renders the items that don't fit; defaults to the overflow label with a tooltip. */
  renderOverflow?: (items: T[]) => ReactNode;
}

/** A wrapping list that shows as many items as fit in `maxLines` lines and sums up the rest. */
export const OverflowList = <T extends OverflowListItemValue>({
  className,
  items,
  renderItem,
  itemGapPx = 0,
  maxLines,
  renderOverflow,
}: OverflowListProps<T>) => {
  const i18n = useGuildProfileI18n();
  const { ref, width = 0 } = useElementSize();
  const { lastVisibleIndex, onItemLayout, overflowItemsRef } = useOverflowList({
    items,
    itemGapPx,
    maxLines,
    containerWidth: width,
  });
  const renderDefaultOverflow = useCallback(
    (hidden: T[]) => <OverflowListTooltip items={hidden} renderItem={renderItem} />,
    [renderItem],
  );
  const visible = useMemo(() => items.slice(0, lastVisibleIndex + 1), [items, lastVisibleIndex]);
  const hidden = useMemo(() => items.slice(lastVisibleIndex + 1), [items, lastVisibleIndex]);
  return (
    <div className={clsx(className, styles.items)} ref={ref}>
      <div aria-hidden className={styles.measurements}>
        <div className={styles.itemMeasurements}>
          {items.map((item, index) => (
            <OverflowListItem
              key={typeof item === 'string' ? item : item.key}
              index={index}
              onItemLayout={onItemLayout}
            >
              {renderItem(item)}
            </OverflowListItem>
          ))}
        </div>
        <div className={styles.overflowMeasurement} ref={overflowItemsRef}>
          {renderItem(i18n.MORE_COUNT(Number(`1${items.length}`)))}
        </div>
      </div>
      {visible.map(renderItem)}
      {hidden.length > 0 && (renderOverflow ?? renderDefaultOverflow)(hidden)}
    </div>
  );
};

OverflowList.displayName = 'OverflowList';
