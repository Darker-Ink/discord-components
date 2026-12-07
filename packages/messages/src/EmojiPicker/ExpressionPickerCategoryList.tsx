import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from 'react';
import clsx from 'clsx';
import {
  AccessibilityPreferencesContext,
  ListNavigatorContainer,
  ListNavigatorProvider,
  getItemIdFromListItemId,
  getListItemSelector,
  makeListItemId,
  useListNavigator,
} from '@discord-mana/components';
import { ExpressionPickerList, type ExpressionPickerListHandle } from './ExpressionPickerList';
import type { ExpressionPickerStore } from './emojiPickerStore';
import styles from './ExpressionPickerCategoryList.module.css';

export const createCategoryItemIds = (prefix: string) => ({
  itemIdForIndex: (index: number) => `${prefix}${index}`,
  parseIndex: (itemId: string | null | undefined) => {
    if (itemId == null || !itemId.startsWith(prefix)) return null;
    const rest = itemId.slice(prefix.length);
    if (rest === '') return null;
    const index = Number(rest);
    return Number.isInteger(index) ? index : null;
  },
});

const focusedIndex = (parseIndex: (itemId: string | null) => number | null) => {
  const listItemId = document.activeElement?.getAttribute('data-list-item-id');
  return listItemId == null ? null : parseIndex(getItemIdFromListItemId(listItemId));
};

// Focuses an item once the list has rendered it (it may be scrolled out of the virtualized list).
const focusWhenRendered = (
  navId: string,
  itemId: string,
  version: { current: number },
  attempts = 8,
  attempt?: number,
) => {
  const current = attempt ?? ++version.current;
  if (current !== version.current) return;
  const element = document.querySelector<HTMLElement>(getListItemSelector(makeListItemId(navId, itemId)));
  if (element != null) element.focus();
  else if (attempts > 0) requestAnimationFrame(() => focusWhenRendered(navId, itemId, version, attempts - 1, current));
};

export interface ExpressionPickerCategoryListProps<T> {
  categoryListRef: RefObject<ExpressionPickerListHandle | null>;
  expressionsListRef: RefObject<ExpressionPickerListHandle | null>;
  categories: T[];
  store: ExpressionPickerStore;
  children?: (selectCategory: (index: number) => void) => ReactNode;
  renderListHeader?: () => ReactNode;
  listHeaderHeight?: number;
  className?: string;
  listPadding?: [number, number, number, number];
  rowCount: number;
  getScrollOffsetForIndex?: (index: number, forward: boolean) => number;
  getScrollOffsetForCategory?: (index: number) => number;
  categoryHeight: number | ((category: T, index: number) => number);
  onScroll?: (scrollTop: number) => void;
  renderCategoryListItem: (category: T, index: number, select: () => void, isActive: boolean) => ReactNode;
  rowCountBySection?: number[];
  renderSection?: (section: number, children: ReactNode[]) => ReactNode;
  navId?: string;
  itemIdPrefix?: string;
}

/** The side rail of the expression pickers: a virtualized list of categories that scrolls the picker's list. */
export const ExpressionPickerCategoryList = <T,>({
  categoryListRef,
  expressionsListRef,
  categories,
  store,
  children,
  renderListHeader,
  listHeaderHeight,
  className,
  listPadding,
  rowCount,
  getScrollOffsetForIndex,
  getScrollOffsetForCategory,
  categoryHeight,
  onScroll,
  renderCategoryListItem,
  rowCountBySection,
  renderSection,
  navId,
  itemIdPrefix,
}: ExpressionPickerCategoryListProps<T>) => {
  const activeIndex = useActiveCategoryIndex(store);
  const navigable = navId != null && itemIdPrefix != null;
  const { itemIdForIndex, parseIndex } = useMemo(
    () => createCategoryItemIds(itemIdPrefix ?? 'expression-category-'),
    [itemIdPrefix],
  );
  const { keyboardModeEnabled } = useContext(AccessibilityPreferencesContext);
  const listId = navId ?? 'expression-picker-categories-disabled';
  const lastIndexRef = useRef<number | null>(null);
  const versionRef = useRef(0);
  useEffect(
    () => () => {
      versionRef.current += 1;
    },
    [],
  );
  const scrollIntoView = useCallback(
    (index: number, forward: boolean) => {
      const offset = getScrollOffsetForIndex?.(index, forward) ?? 0;
      categoryListRef.current?.scrollRowIntoView(index, { animate: false, offset });
    },
    [categoryListRef, getScrollOffsetForIndex],
  );
  const setFocus = useCallback(
    (selector: string, itemId: string) => {
      const index = parseIndex(itemId);
      if (index != null) {
        const previous = focusedIndex(parseIndex) ?? lastIndexRef.current;
        scrollIntoView(index, previous == null || index >= previous);
        lastIndexRef.current = index;
      } else lastIndexRef.current = null;
      const element = document.querySelector<HTMLElement>(selector);
      if (element != null) {
        versionRef.current += 1;
        element.focus();
        return;
      }
      if (index != null) focusWhenRendered(listId, itemIdForIndex(index), versionRef);
    },
    [itemIdForIndex, listId, parseIndex, scrollIntoView],
  );
  const focusIndex = useCallback(
    (index: number, forward: boolean) => {
      scrollIntoView(index, forward);
      lastIndexRef.current = index;
      focusWhenRendered(listId, itemIdForIndex(index), versionRef);
    },
    [itemIdForIndex, listId, scrollIntoView],
  );
  const scrollToStart = useCallback(
    () =>
      new Promise<void>((resolve) => {
        categoryListRef.current?.scrollTo(0);
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      }),
    [categoryListRef],
  );
  const scrollToEnd = useCallback(
    () =>
      new Promise<void>((resolve) => {
        const end = categoryListRef.current?.getListDimensions().totalHeight ?? Number.MAX_SAFE_INTEGER;
        categoryListRef.current?.scrollTo(end);
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      }),
    [categoryListRef],
  );
  const navigator = useListNavigator({
    id: listId,
    isEnabled: navigable && keyboardModeEnabled,
    setFocus,
    scrollToStart,
    scrollToEnd,
    onNavigateNextAtEnd: () => {
      const index = focusedIndex(parseIndex) ?? lastIndexRef.current;
      if (index != null && index < rowCount - 1) focusIndex(index + 1, true);
    },
    onNavigatePreviousAtStart: () => {
      const index = focusedIndex(parseIndex) ?? lastIndexRef.current;
      if (index != null && index > 0) focusIndex(index - 1, false);
    },
  });
  const navigatorSetFocus = navigator.setFocus;
  useEffect(() => {
    if (!navigable || activeIndex < 0 || activeIndex >= rowCount) return;
    if (categoryListRef.current?.getScrollerNode()?.contains(document.activeElement)) return;
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => {
        lastIndexRef.current = activeIndex;
        navigatorSetFocus(itemIdForIndex(activeIndex));
      });
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [activeIndex, categoryListRef, navigable, itemIdForIndex, navigatorSetFocus, rowCount]);
  useScrollActiveCategoryIntoView(activeIndex, categoryListRef, getScrollOffsetForIndex);

  const selectCategory = useCallback(
    (index: number) => {
      const { searchQuery } = store.getState();
      store.setActiveCategoryIndex(index);
      if (searchQuery !== '') store.setSearchQuery('');
      else expressionsListRef.current?.scrollToSectionTop(index, { offset: getScrollOffsetForCategory?.(index) });
    },
    [expressionsListRef, store, getScrollOffsetForCategory],
  );
  const renderRow = useCallback(
    (index: number) =>
      renderCategoryListItem(categories[index], index, () => selectCategory(index), activeIndex === index),
    [activeIndex, categories, selectCategory, renderCategoryListItem],
  );
  const rowHeight = useMemo(
    () =>
      typeof categoryHeight === 'function'
        ? (index: number) => categoryHeight(categories[index], index)
        : categoryHeight,
    [categories, categoryHeight],
  );
  const list = (
    <ExpressionPickerList
      listPadding={listPadding}
      onScroll={onScroll}
      ref={categoryListRef}
      renderListHeader={renderListHeader}
      listHeaderHeight={listHeaderHeight}
      renderRow={renderRow}
      rowCount={rowCount}
      rowHeight={rowHeight}
      hideScrollbar
      rowCountBySection={rowCountBySection}
      renderSection={renderSection}
      role={navigable ? 'none presentation' : undefined}
    />
  );
  const content = (
    <div className={clsx(styles.wrapper, className)}>
      {navigable ? (
        <ListNavigatorContainer>
          {({ ref, ...props }) => (
            <div className={styles.listNavigatorRegion} {...props} ref={ref as RefObject<HTMLDivElement>}>
              {list}
            </div>
          )}
        </ListNavigatorContainer>
      ) : (
        list
      )}
      {/* eslint-disable-next-line react-hooks/refs -- Selecting a category only reads the list's ref when clicked. */}
      {children?.(selectCategory)}
    </div>
  );
  return navigable ? <ListNavigatorProvider navigator={navigator}>{content}</ListNavigatorProvider> : content;
};

ExpressionPickerCategoryList.displayName = 'ExpressionPickerCategoryList';

const useActiveCategoryIndex = (store: ExpressionPickerStore) =>
  useSyncExternalStore(store.subscribeAll, () => store.getState().activeCategoryIndex);

// Scrolls the rail so the category of the section the list scrolled to stays visible.
const useScrollActiveCategoryIntoView = (
  activeIndex: number,
  categoryListRef: RefObject<ExpressionPickerListHandle | null>,
  getScrollOffsetForIndex?: (index: number, forward: boolean) => number,
) => {
  const frameRef = useRef(0);
  const previousRef = useRef<number | null>(activeIndex);
  useEffect(() => {
    if (activeIndex == null || activeIndex === previousRef.current) return;
    if (frameRef.current !== 0) cancelAnimationFrame(frameRef.current);
    frameRef.current = requestAnimationFrame(() => {
      if (categoryListRef.current == null) return;
      const forward = activeIndex > (previousRef.current ?? -1);
      const offset = getScrollOffsetForIndex != null ? getScrollOffsetForIndex(activeIndex, forward) : 0;
      categoryListRef.current.scrollRowIntoView(activeIndex, { animate: true, offset });
      frameRef.current = 0;
      previousRef.current = activeIndex;
    });
  }, [activeIndex, categoryListRef, getScrollOffsetForIndex]);
};
