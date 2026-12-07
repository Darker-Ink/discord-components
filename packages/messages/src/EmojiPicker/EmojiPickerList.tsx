/* eslint-disable react-hooks/refs, react-hooks/immutability -- Rows read the scrolling and keyboard flags from refs,
   and the row and heading renderers cache what they render, like the client's memoized renderers. */
import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import clsx from 'clsx';
import { AccessibilityAnnouncer, FocusRing, HiddenVisually, Text } from '@discord-mana/components';
import { convertSurrogateToName, getEmojiWithSkinTone, type UnicodeEmoji } from '../Emoji/unicodeEmoji';
import { useMessageResolvers, createResolver } from '../MessageComponents/resolvers';
import { ExpressionPickerList, type ExpressionPickerListHandle } from './ExpressionPickerList';
import { ExpressionPickerListSectionHeading } from './ExpressionPickerListSectionHeading';
import { EmojiCategoryIcon, ExpressionGuildIcon } from './EmojiPickerCategoryList';
import {
  getEmojiNames,
  isUnicodeEmoji,
  type EmojiGridItem,
  type EmojiPickerEmoji,
  type EmojiPickerSectionDescriptor,
} from './emojiPickerData';
import { getSpriteTileStyle, getUnicodeEmojiImage } from './emojiImage';
import { useEmojiPickerI18n, type EmojiPickerI18n } from './emojiPickerI18n';
import {
  InspectedExpressionChangeSource,
  useExpressionPickerState,
  useExpressionPickerStore,
} from './emojiPickerStore';
import type { GridItemProps } from './useGridNavigator';
import listStyles from './EmojiPickerList.module.css';
import rowStyles from './EmojiPickerListRow.module.css';
import spriteStyles from './EmojiSpriteImage.module.css';
import imageStyles from './ExpressionPickerImage.module.css';
import emptyStyles from './EmptySearchResults.module.css';

// The client's picker constants (px).
const EMOJI_LIST_PADDING_TOP = 0;
const EMOJI_LIST_PADDING_RIGHT = 0;
const EMOJI_LIST_PADDING_BOTTOM = 8;
const EMOJI_LIST_SEARCH_RESULTS_PADDING_TOP = 8;
const SECTION_HEADING_HEIGHT = 32;
const EMOJI_SECTION_MARGIN_BOTTOM = 12;
const EMOJI_CONTAINER_PADDING_VERTICAL = 4;

export interface EmojiSelectOptions {
  isFinalSelection: boolean;
  toggleFavorite: boolean;
}

const ExpressionPickerImage = ({
  src,
  alt,
  size,
  'aria-label': ariaLabel,
  className,
}: {
  src: string;
  alt: string;
  size: number;
  'aria-label'?: string;
  className?: string;
}) => {
  const ref = useRef<HTMLImageElement>(null);
  const loadedRef = useRef(false);
  const [errored, setErrored] = useState(false);
  // The class swaps on the element once the image loads; keeping the rendered value lets later renders leave it.
  const [loadingClass] = useState(imageStyles.imageLoading);
  const loading = !loadedRef.current && !errored;
  return (
    <img
      className={clsx(loadingClass, className)}
      alt={alt}
      src={src}
      ref={ref}
      data-expression-loading={loading || undefined}
      aria-label={ariaLabel}
      onError={() => setErrored(true)}
      style={{ backgroundSize: size, height: size, width: size }}
      onLoad={
        loadedRef.current
          ? undefined
          : (event) => {
              (event.currentTarget?.ownerDocument?.defaultView ?? window).requestAnimationFrame(() => {
                if (ref.current == null) return;
                loadedRef.current = true;
                ref.current.classList.remove(imageStyles.imageLoading);
                ref.current.classList.add(imageStyles.image);
                ref.current.removeAttribute('data-expression-loading');
              });
            }
      }
    />
  );
};

ExpressionPickerImage.displayName = 'ExpressionPickerImage';

/** An emoji of the grid: unicode emoji from the sprite sheet, custom emoji as an image. */
const EmojiPickerEmojiImage = memo(
  ({
    emoji,
    size,
    surrogate,
    'aria-label': ariaLabel,
  }: {
    emoji: EmojiPickerEmoji;
    size: number;
    surrogate: string;
    'aria-label': string;
  }) => {
    const resolvers = useMessageResolvers();
    if (!isUnicodeEmoji(emoji)) {
      const src = createResolver(resolvers, null).emojiURL({ id: emoji.id, animated: emoji.animated, size: 48 });
      return src != null ? (
        <ExpressionPickerImage
          className={spriteStyles.lockedEmoji}
          aria-label={ariaLabel}
          src={src}
          size={size}
          alt={getEmojiNames(emoji)}
        />
      ) : null;
    }
    const shown = getEmojiWithSkinTone(emoji, surrogate);
    const image = getUnicodeEmojiImage(resolvers, shown.surrogates, size, true);
    if (image?.type === 'url')
      return (
        <ExpressionPickerImage
          className={spriteStyles.lockedEmoji}
          aria-label={ariaLabel}
          src={image.url}
          size={size}
          alt={getEmojiNames(emoji)}
        />
      );
    return (
      <div
        // A new element when the artwork arrives keeps the style in the client's order.
        key={image != null ? 'sprite' : 'text'}
        className={spriteStyles.emojiSpriteImage}
        style={
          image != null
            ? getSpriteTileStyle(image.sprite, size)
            : // Without artwork the emoji's text stands in, filling the tile like the image would.
              { height: size, width: size, fontSize: size * 0.8, lineHeight: `${size}px`, textAlign: 'center' }
        }
      >
        {image == null ? <span aria-hidden>{shown.surrogates}</span> : null}
        <HiddenVisually>{ariaLabel}</HiddenVisually>
      </div>
    );
  },
);

EmojiPickerEmojiImage.displayName = 'EmojiPickerEmojiImage';

// The client names a unicode emoji with its skin tone when one is chosen (`thumbsup::skin-tone-2`).
const unicodeEmojiName = (emoji: UnicodeEmoji, surrogate: string) =>
  emoji.hasDiversity && surrogate !== ''
    ? `${emoji.uniqueName}::${convertSurrogateToName(surrogate, false)}`
    : emoji.uniqueName;

const emojiAriaLabel = (emoji: EmojiPickerEmoji, guildName: string | undefined, i18n: EmojiPickerI18n) => {
  const names = getEmojiNames(emoji);
  return guildName != null ? i18n.EMOJI_FROM_GUILD(names, guildName) : names;
};

interface EmojiPickerListItemProps {
  descriptor: EmojiGridItem;
  emojiItemKey: string;
  isInspected: boolean;
  rowIndex: number;
  onInspect: (descriptor: EmojiGridItem) => void;
  onSelect: (descriptor: EmojiGridItem, options: EmojiSelectOptions) => void;
  isScrolling: RefObject<boolean>;
  isUsingKeyboardNavigation: RefObject<boolean>;
  surrogate: string;
  getEmojiItemProps: (column: number, row: number) => GridItemProps | undefined;
  isMediumSize: boolean;
  isLargeSize: boolean;
  guildName?: string;
}

const EmojiPickerListItem = ({
  descriptor,
  emojiItemKey,
  isInspected,
  rowIndex,
  onInspect,
  onSelect,
  isScrolling,
  isUsingKeyboardNavigation,
  surrogate,
  getEmojiItemProps,
  isMediumSize,
  isLargeSize,
  guildName,
}: EmojiPickerListItemProps) => {
  const i18n = useEmojiPickerI18n();
  const { emoji, size, columnIndex } = descriptor;
  const inspect = () => {
    if (!isScrolling.current && !isUsingKeyboardNavigation.current) onInspect(descriptor);
  };
  const { ref, tabIndex, onFocus, ...itemProps } = getEmojiItemProps(columnIndex, rowIndex) ?? {};
  const handleClick = (event: MouseEvent) => {
    event.stopPropagation();
    if (isScrolling.current || isUsingKeyboardNavigation.current) return;
    onSelect(descriptor, { isFinalSelection: !event.shiftKey, toggleFavorite: event.altKey });
  };
  return (
    <li {...itemProps} key={emojiItemKey}>
      <FocusRing>
        <button
          tabIndex={tabIndex}
          className={clsx(rowStyles.emojiItem, {
            [rowStyles.emojiItemLarge]: isLargeSize,
            [rowStyles.emojiItemMedium]: isMediumSize,
            [rowStyles.emojiItemSelected]: isInspected,
          })}
          data-type="emoji"
          data-id={isUnicodeEmoji(emoji) ? undefined : emoji.id}
          data-name={isUnicodeEmoji(emoji) ? unicodeEmojiName(emoji, surrogate) : emoji.name}
          data-surrogates={isUnicodeEmoji(emoji) ? emoji.surrogates : undefined}
          data-animated={!isUnicodeEmoji(emoji) && emoji.animated ? 'true' : undefined}
          ref={ref as RefObject<HTMLButtonElement>}
          onFocus={onFocus ?? inspect}
          onMouseMove={inspect}
          onClick={handleClick}
        >
          <EmojiPickerEmojiImage
            aria-label={emojiAriaLabel(emoji, guildName, i18n)}
            emoji={emoji}
            size={size}
            surrogate={surrogate}
          />
        </button>
      </FocusRing>
    </li>
  );
};

EmojiPickerListItem.displayName = 'EmojiPickerListItem';

interface EmojiPickerListRowProps {
  emojiDescriptors: EmojiGridItem[];
  emojiSize: number;
  onSelect: (descriptor: EmojiGridItem, options: EmojiSelectOptions) => void;
  onInspect: (descriptor: EmojiGridItem) => void;
  surrogate: string;
  getEmojiItemProps: (column: number, row: number) => GridItemProps | undefined;
  getEmojiRowProps: (row: number) => { role: 'row'; 'aria-rowindex': number };
  isScrolling: RefObject<boolean>;
  isUsingKeyboardNavigation: RefObject<boolean>;
  rowIndex: number;
  guildNames: Map<string, string>;
}

const EmojiPickerListRow = ({
  emojiDescriptors,
  emojiSize,
  onSelect,
  onInspect,
  surrogate,
  getEmojiItemProps,
  getEmojiRowProps,
  isScrolling,
  isUsingKeyboardNavigation,
  rowIndex,
  guildNames,
}: EmojiPickerListRowProps) => {
  const inspected = useExpressionPickerState((state) => state.inspectedExpressionPosition);
  const isLargeSize = emojiSize === 48;
  const isMediumSize = emojiSize === 40;
  return (
    <ul
      {...getEmojiRowProps(rowIndex)}
      className={clsx(rowStyles.emojiListRow, {
        [rowStyles.emojiListRowLargeSize]: isLargeSize,
        [rowStyles.emojiListRowMediumSize]: isMediumSize,
      })}
    >
      {emojiDescriptors.map((descriptor) => {
        const key = `${descriptor.rowIndex}c${descriptor.columnIndex}`;
        return (
          <EmojiPickerListItem
            key={key}
            rowIndex={rowIndex}
            descriptor={descriptor}
            emojiItemKey={key}
            isInspected={
              inspected.rowIndex === descriptor.visibleRowIndex && inspected.columnIndex === descriptor.columnIndex
            }
            isScrolling={isScrolling}
            isUsingKeyboardNavigation={isUsingKeyboardNavigation}
            surrogate={surrogate}
            onSelect={onSelect}
            onInspect={onInspect}
            getEmojiItemProps={getEmojiItemProps}
            isMediumSize={isMediumSize}
            isLargeSize={isLargeSize}
            guildName={isUnicodeEmoji(descriptor.emoji) ? undefined : guildNames.get(descriptor.emoji.guildId)}
          />
        );
      })}
    </ul>
  );
};

EmojiPickerListRow.displayName = 'EmojiPickerListRow';

const sectionName = (descriptor: EmojiPickerSectionDescriptor, i18n: EmojiPickerI18n) => {
  if (descriptor.categoryId == null || descriptor.type === 'GUILD') return descriptor.guild?.name;
  if (descriptor.categoryId === 'recent') return i18n.FREQUENTLY_USED;
  if (descriptor.categoryId === 'favorites') return i18n.FAVORITES;
  return i18n.CATEGORY_NAMES[descriptor.categoryId] ?? descriptor.categoryId;
};

// Updates the active category as the list scrolls (the client's `useActiveCategoryOnScroll`).
const useActiveCategoryOnScroll = ({
  activeCategoryIndex,
  listRef,
  isScrolling,
  scrollOffset = 0,
  onActiveCategoryIndexChange,
}: {
  activeCategoryIndex: number;
  listRef: RefObject<ExpressionPickerListHandle | null>;
  isScrolling: RefObject<boolean>;
  scrollOffset?: number;
  onActiveCategoryIndexChange: (index: number) => void;
}) => {
  const frameRef = useRef(0);
  const activeRef = useRef(activeCategoryIndex);
  activeRef.current = activeCategoryIndex;
  const scrollEndRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const updateRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(
    () => () => {
      clearTimeout(scrollEndRef.current);
      clearTimeout(updateRef.current);
      cancelAnimationFrame(frameRef.current);
    },
    [],
  );
  return useCallback(
    (scrollTop: number) => {
      isScrolling.current = true;
      clearTimeout(scrollEndRef.current);
      scrollEndRef.current = setTimeout(() => {
        isScrolling.current = false;
      }, 250);
      clearTimeout(updateRef.current);
      updateRef.current = setTimeout(() => {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = requestAnimationFrame(() => {
          const sections = listRef.current?.getSectionDescriptors();
          if (sections == null) return;
          const index = sections.findIndex((section, i) => {
            const next = sections[i + 1];
            const reached = scrollTop + scrollOffset >= section.offset.top;
            const beforeNext = next != null && scrollTop + scrollOffset < next.offset.top;
            return (next != null && !reached && !beforeNext) || (reached && beforeNext) || (reached && next == null);
          });
          const active = index === -1 ? 0 : index;
          if (activeRef.current !== active) onActiveCategoryIndexChange(active);
        });
      }, 0);
    },
    [isScrolling, listRef, scrollOffset, onActiveCategoryIndexChange],
  );
};

export interface EmojiPickerListProps {
  diversitySurrogate: string;
  emojiGrid: EmojiGridItem[][];
  emojiListRef: RefObject<ExpressionPickerListHandle | null>;
  emojiSize: number;
  onEmojiSelect: (descriptor: EmojiGridItem, options: EmojiSelectOptions) => void;
  sectionDescriptors: EmojiPickerSectionDescriptor[];
  rowCountBySection: number[];
  collapsedSections: Set<string>;
  setCollapsedSections: (sections: Set<string>) => void;
  getEmojiItemProps: (column: number, row: number) => GridItemProps | undefined;
  getEmojiRowProps: (row: number) => { role: 'row'; 'aria-rowindex': number };
  rowCount: number;
  isUsingKeyboardNavigation: RefObject<boolean>;
  listHeaderClassName?: string;
}

/** The picker's grid: a section per category with a sticky heading, or the search results. */
export const EmojiPickerList = memo(
  ({
    diversitySurrogate,
    emojiGrid,
    emojiListRef,
    emojiSize,
    onEmojiSelect,
    sectionDescriptors,
    rowCountBySection,
    collapsedSections,
    setCollapsedSections,
    getEmojiItemProps,
    getEmojiRowProps,
    rowCount,
    isUsingKeyboardNavigation,
    listHeaderClassName,
  }: EmojiPickerListProps) => {
    const i18n = useEmojiPickerI18n();
    const store = useExpressionPickerStore();
    const searchQuery = useExpressionPickerState((state) => state.searchQuery);
    const activeCategoryIndex = useExpressionPickerState((state) => state.activeCategoryIndex);
    const isScrolling = useRef(false);
    const frameRef = useRef(0);
    const guildNames = useMemo(
      () =>
        new Map(
          sectionDescriptors.flatMap((section) =>
            section.guild != null ? [[section.guild.id, section.guild.name]] : [],
          ),
        ),
      [sectionDescriptors],
    );
    const toggleSection = useCallback(
      (sectionId: string) => {
        const next = new Set(collapsedSections);
        if (collapsedSections.has(sectionId)) next.delete(sectionId);
        else next.add(sectionId);
        setCollapsedSections(next);
      },
      [collapsedSections, setCollapsedSections],
    );
    const handleInspect = useCallback(
      (descriptor: EmojiGridItem) => {
        const { columnIndex, visibleRowIndex } = descriptor;
        if (frameRef.current !== 0) cancelAnimationFrame(frameRef.current);
        frameRef.current = requestAnimationFrame(() => {
          store.setInspectedExpressionPosition(
            columnIndex,
            visibleRowIndex,
            InspectedExpressionChangeSource.MOUSE_EVENT,
          );
          store.setSearchPlaceholder(getEmojiNames(descriptor.emoji));
          frameRef.current = 0;
        });
      },
      [store],
    );
    const renderRow = useMemo(() => {
      const cache = new Map<number, ReactNode>();
      return (row: number) => {
        let element = cache.get(row);
        if (element === undefined) {
          element = (
            <EmojiPickerListRow
              key={row}
              emojiDescriptors={emojiGrid[row]}
              emojiSize={emojiSize}
              surrogate={diversitySurrogate}
              onInspect={handleInspect}
              onSelect={onEmojiSelect}
              getEmojiItemProps={getEmojiItemProps}
              getEmojiRowProps={getEmojiRowProps}
              isScrolling={isScrolling}
              isUsingKeyboardNavigation={isUsingKeyboardNavigation}
              rowIndex={row}
              guildNames={guildNames}
            />
          );
          cache.set(row, element);
        }
        return element;
      };
    }, [
      emojiGrid,
      emojiSize,
      diversitySurrogate,
      handleInspect,
      onEmojiSelect,
      getEmojiItemProps,
      getEmojiRowProps,
      isUsingKeyboardNavigation,
      guildNames,
    ]);
    const renderSectionHeader = useMemo(() => {
      const cache = new Map<number, ReactNode>();
      const renderHeading = (section: number): ReactNode => {
        if (cache.has(section)) return cache.get(section);
        const descriptor = sectionDescriptors[section];
        if (descriptor == null || descriptor.type === 'SEARCH_RESULTS') return undefined;
        const icon =
          descriptor.type === 'GUILD' ? (
            descriptor.guild == null ? null : (
              <ExpressionGuildIcon guild={descriptor.guild} height={16} width={16} />
            )
          ) : descriptor.categoryId == null ? null : (
            <EmojiCategoryIcon categoryId={descriptor.categoryId} height={16} width={16} size="custom" />
          );
        const element = (
          <ExpressionPickerListSectionHeading
            key={descriptor.sectionId}
            className={clsx(listStyles.header, listHeaderClassName)}
            icon={icon}
            isCollapsed={collapsedSections.has(descriptor.sectionId)}
            onClick={() => toggleSection(descriptor.sectionId)}
          >
            {sectionName(descriptor, i18n)}
          </ExpressionPickerListSectionHeading>
        );
        cache.set(section, element);
        return element;
      };
      return renderHeading;
    }, [sectionDescriptors, collapsedSections, toggleSection, listHeaderClassName, i18n]);
    const renderSection = useCallback(
      (section: number, children: ReactNode[]) => {
        const descriptor = sectionDescriptors[section];
        return (
          <div
            key={section}
            role="rowgroup"
            className={clsx(listStyles.categorySection, {
              [listStyles.categorySectionLast]: section === sectionDescriptors.length - 1,
              [listStyles.categorySectionCollapsed]: collapsedSections.has(descriptor.sectionId),
            })}
          >
            {children}
          </div>
        );
      },
      [collapsedSections, sectionDescriptors],
    );
    const sectionMarginBottom = useCallback(
      (section: number) =>
        section === sectionDescriptors.length - 1 || collapsedSections.has(sectionDescriptors[section]?.sectionId)
          ? 0
          : EMOJI_SECTION_MARGIN_BOTTOM,
      [collapsedSections, sectionDescriptors],
    );
    const sectionHeaderHeight = useCallback(
      (section: number) => (sectionDescriptors[section].type === 'SEARCH_RESULTS' ? 0 : SECTION_HEADING_HEIGHT),
      [sectionDescriptors],
    );
    const listPadding = useMemo<[number, number, number, number]>(
      () => [
        searchQuery === '' ? EMOJI_LIST_PADDING_TOP : EMOJI_LIST_SEARCH_RESULTS_PADDING_TOP,
        EMOJI_LIST_PADDING_RIGHT,
        EMOJI_LIST_PADDING_BOTTOM,
        0,
      ],
      [searchQuery],
    );
    const handleActiveCategoryScroll = useActiveCategoryOnScroll({
      activeCategoryIndex,
      isScrolling,
      listRef: emojiListRef,
      onActiveCategoryIndexChange: (index) => {
        if (searchQuery === '') store.setActiveCategoryIndex(index);
      },
    });
    // Back at the top category's section when the search is cleared, and at the active one when the list opens.
    const previousQueryRef = useRef(searchQuery);
    const firstRef = useRef(true);
    useLayoutEffect(() => {
      if (searchQuery === '' && previousQueryRef.current !== '')
        emojiListRef.current?.scrollToSectionTop(activeCategoryIndex);
      previousQueryRef.current = searchQuery;
    }, [searchQuery, activeCategoryIndex, emojiListRef]);
    useLayoutEffect(() => {
      if (firstRef.current) {
        emojiListRef.current?.scrollToSectionTop(activeCategoryIndex);
        firstRef.current = false;
      }
    }, [activeCategoryIndex, emojiListRef]);
    const hasResults = sectionDescriptors.length > 0;
    const announceRef = useRef<ReturnType<typeof setTimeout>>(undefined);
    useEffect(() => {
      clearTimeout(announceRef.current);
      announceRef.current = setTimeout(() => {
        if (hasResults) AccessibilityAnnouncer.announce(i18n.RESULTS_UPDATED, 'polite');
        else AccessibilityAnnouncer.announce(i18n.NO_SEARCH_RESULTS, 'assertive');
        announceRef.current = undefined;
      }, 200);
      return () => clearTimeout(announceRef.current);
    }, [hasResults, searchQuery, i18n]);
    return (
      <div className={listStyles.listWrapper}>
        {hasResults ? (
          <ExpressionPickerList
            role="none presentation"
            className={listStyles.list}
            listPadding={listPadding}
            onScroll={handleActiveCategoryScroll}
            renderRow={renderRow}
            renderSection={renderSection}
            renderSectionHeader={renderSectionHeader}
            rowCount={rowCount}
            rowCountBySection={rowCountBySection}
            rowHeight={emojiSize + 2 * EMOJI_CONTAINER_PADDING_VERTICAL}
            sectionHeaderHeight={sectionHeaderHeight}
            sectionMarginBottom={sectionMarginBottom}
            sectionFooterHeight={0}
            stickyHeaders
            ref={emojiListRef}
          />
        ) : (
          <div className={clsx(listStyles.noSearchResultsContainer)}>
            <div className={emptyStyles.wrapper}>
              <div>
                <Text variant="body-md/normal" color="text-muted">
                  {i18n.NO_SEARCH_RESULTS}
                </Text>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  },
);

EmojiPickerList.displayName = 'EmojiPickerList';
