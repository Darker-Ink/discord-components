import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ElementType,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type UIEvent,
} from 'react';
import clsx from 'clsx';
import { Button, PopoutDialog, Text } from '@discord-mana/components';
import { EMOJI_SPRITE_SRC } from '../Emoji/Emoji';
import { getEmojiWithSkinTone } from '../Emoji/unicodeEmoji';
import { createResolver, useMessageResolvers } from '../MessageComponents/resolvers';
import { EmojiPickerCategoryList, ExpressionGuildIcon } from './EmojiPickerCategoryList';
import { EmojiPickerDiversitySelector } from './EmojiPickerDiversitySelector';
import { EmojiPickerList, type EmojiSelectOptions } from './EmojiPickerList';
import { EmojiPickerSearchBar, type EmojiPickerSearchBarHandle } from './EmojiPickerSearchBar';
import { ExpressionPickerInspector } from './ExpressionPickerInspector';
import type { ExpressionPickerListHandle } from './ExpressionPickerList';
import {
  EmojiIntention,
  EmojiSize,
  getEmojiNames,
  isUnicodeEmoji,
  resolveEmojiReferences,
  searchEmojis,
  useCustomEmoji,
  useEmojiCategories,
  useEmojiGrid,
  type EmojiGridItem,
  type EmojiPickerEmoji,
  type EmojiPickerEmojiReference,
  type EmojiPickerGuild,
} from './emojiPickerData';
import { getUnicodeEmojiImage } from './emojiImage';
import { useEmojiPickerI18n } from './emojiPickerI18n';
import {
  ExpressionPickerStoreContext,
  InspectedExpressionChangeSource,
  createExpressionPickerStore,
  useExpressionPickerState,
  useExpressionPickerStore,
} from './emojiPickerStore';
import { GridActionType, useGridNavigator } from './useGridNavigator';
import inspectorEmojiStyles from './EmojiPickerInspectorEmoji.module.css';
import styles from './EmojiPicker.module.css';

const GRID_NAVIGATOR_ID = 'emoji-picker-grid';
const EMOJI_PICKER_TAB_PANEL_ID = 'emoji-picker-tab-panel';
const EMOJI_PICKER_TAB_ID = 'emoji-picker-tab';
// The client's picker constants (px).
const EMOJI_CONTAINER_PADDING_HORIZONTAL = 4;
const EMOJI_LIST_PADDING_LEFT = 8;
const LIST_SCROLLBAR_WIDTH = 8;

/** The emoji the picker reports, in the API's partial emoji format (`name` is the unicode emoji itself). */
export interface EmojiPickerSelectedEmoji {
  id: string | null;
  name: string;
  animated: boolean;
  /** The unicode emoji's shortcodes. */
  names?: string[];
  /** The custom emoji's server. */
  guildId?: string;
}

export interface EmojiPickerSelection {
  emoji: EmojiPickerSelectedEmoji;
  /** False when Shift is held, which picks several emoji in a row. */
  willClose: boolean;
}

export interface EmojiPickerSearchProps {
  onFocus?: (event: FocusEvent<HTMLInputElement>) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
  autoFocus?: boolean;
  /** Replaces the skin tone selector next to the search bar. */
  accessory?: ReactNode;
}

export interface EmojiPickerProps {
  /** What the emoji is for; it decides whose custom emoji can be used. */
  pickerIntention?: EmojiIntention;
  /** The current server: its emoji come first, and some intentions only allow them. */
  guildId?: string | null;
  /** Servers with custom emoji, each a section of the grid and an icon in the rail. */
  guilds?: EmojiPickerGuild[];
  /** The app's frequently used emoji, most used first. */
  frequentlyUsedEmojis?: EmojiPickerEmojiReference[];
  /** The skin tone modifier (`🏻`…`🏿`, or `''` for none). Controlled when given. */
  diversitySurrogate?: string;
  defaultDiversitySurrogate?: string;
  onDiversitySurrogateChange?: (diversitySurrogate: string) => void;
  onSelectEmoji: (selection: EmojiPickerSelection) => void;
  /** Closes the picker's popout; called after a selection that closes it. */
  closePopout?: () => void;
  emojiSize?: EmojiSize;
  /** Inside the expression picker's tabs. */
  hasTabWrapper?: boolean;
  /** The width the picker was given, when it changes the layout. */
  containerWidth?: number;
  /** Keeps the search between openings. */
  persistSearch?: boolean;
  className?: string;
  headerClassName?: string;
  searchProps?: EmojiPickerSearchProps;
  /** The root element (a focus-locked dialog by default, a `div` in the expression picker's tabs). */
  wrapper?: ElementType;
  /** Shows only the header and inspector. */
  shouldHidePickerActions?: boolean;
  renderHeader?: (header: ReactNode) => ReactNode;
  listHeaderClassName?: string;
  categoryListClassName?: string;
  showOnlyUnicode?: boolean;
  /** Shows the client's "Add Emoji" button in the header, which calls this. */
  onAddEmoji?: () => void;
  showAddEmojiButton?: boolean;
}

const stopPropagation = (event: UIEvent) => event.stopPropagation();

const toSelectedEmoji = (emoji: EmojiPickerEmoji, surrogate: string): EmojiPickerSelectedEmoji => {
  if (isUnicodeEmoji(emoji)) {
    const shown = getEmojiWithSkinTone(emoji, surrogate);
    return { id: null, name: shown.surrogates, animated: false, names: shown.names };
  }
  return { id: emoji.id, name: emoji.originalName ?? emoji.name, animated: emoji.animated, guildId: emoji.guildId };
};

// Measures the grid's width (the client's `useEmojiGridWidth`).
const useGridWidth = (
  gridWrapperRef: { current: HTMLElement | null },
  containerWidth: number | undefined,
  listPaddingLeft: number,
  listScrollbarWidth: number,
) => {
  const [width, setWidth] = useState<number | undefined>(undefined);
  const measure = useCallback(() => {
    if (gridWrapperRef.current == null) return;
    setWidth(gridWrapperRef.current.offsetWidth - listPaddingLeft - listScrollbarWidth);
  }, [gridWrapperRef, listPaddingLeft, listScrollbarWidth]);
  useLayoutEffect(() => {
    measure();
  }, [containerWidth, measure]);
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const handleResize = () => {
      clearTimeout(timeout);
      timeout = setTimeout(measure, 250);
    };
    window.addEventListener('resize', handleResize);
    return () => {
      clearTimeout(timeout);
      window.removeEventListener('resize', handleResize);
    };
  }, [measure]);
  return width;
};

const EmojiPickerInspector = memo(
  ({
    className,
    emojiGrid,
    diversitySurrogate,
    guilds,
  }: {
    className?: string;
    emojiGrid: EmojiGridItem[][];
    diversitySurrogate: string;
    guilds: EmojiPickerGuild[];
  }) => {
    const resolvers = useMessageResolvers();
    const inspected = useExpressionPickerState((state) => state.inspectedExpressionPosition);
    const i18n = useEmojiPickerI18n();
    const item = emojiGrid[inspected.rowIndex]?.[inspected.columnIndex];
    if (item == null) return null;
    const { emoji } = item;
    const names = getEmojiNames(emoji);
    let graphic: ReactNode;
    let guild: EmojiPickerGuild | undefined;
    if (isUnicodeEmoji(emoji)) {
      const image = getUnicodeEmojiImage(resolvers, getEmojiWithSkinTone(emoji, diversitySurrogate).surrogates, 28);
      graphic =
        image == null ? (
          <Text variant="body-md/normal" className={inspectorEmojiStyles.glyphEmoji}>
            {getEmojiWithSkinTone(emoji, diversitySurrogate).surrogates}
          </Text>
        ) : (
          <img
            key={image.type}
            alt={names}
            src={image.type === 'url' ? image.url : EMOJI_SPRITE_SRC}
            style={image.type === 'sprite' ? image.style : undefined}
            className={inspectorEmojiStyles.emoji}
          />
        );
    } else {
      guild = guilds.find((candidate) => candidate.id === emoji.guildId);
      const src = createResolver(resolvers, null).emojiURL({ id: emoji.id, animated: emoji.animated, size: 28 });
      graphic =
        src == null || src === '' ? (
          <Text variant="body-md/normal" className={inspectorEmojiStyles.glyphEmoji}>
            {null}
          </Text>
        ) : (
          <img key="custom" alt={names} src={src} className={inspectorEmojiStyles.emoji} />
        );
    }
    return (
      <ExpressionPickerInspector
        className={className}
        graphicPrimary={graphic}
        graphicSecondary={guild != null ? <ExpressionGuildIcon guild={guild} /> : null}
        titlePrimary={names}
        titleSecondary={
          guild != null ? (
            <>
              {i18n.FROM_GUILD} <strong>{guild.name}</strong>
            </>
          ) : null
        }
      />
    );
  },
);

EmojiPickerInspector.displayName = 'EmojiPickerInspector';

interface EmojiPickerHeaderProps {
  pickerIntention: EmojiIntention;
  headerClassName?: string;
  emojiListRef: { current: ExpressionPickerListHandle | null };
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  onFocus?: (event: FocusEvent<HTMLInputElement>) => void;
  autoFocus: boolean;
  searchBarRef: { current: EmojiPickerSearchBarHandle | null };
  accessory?: ReactNode;
  diversitySurrogate: string;
  onDiversitySurrogateChange: (surrogate: string) => void;
  renderHeader?: (header: ReactNode) => ReactNode;
  showAddEmojiButton: boolean;
  onAddEmoji?: () => void;
}

const EmojiPickerHeader = ({
  pickerIntention,
  headerClassName,
  emojiListRef,
  onKeyDown,
  onFocus,
  autoFocus,
  searchBarRef,
  accessory,
  diversitySurrogate,
  onDiversitySurrogateChange,
  renderHeader,
  showAddEmojiButton,
  onAddEmoji,
}: EmojiPickerHeaderProps) => {
  const i18n = useEmojiPickerI18n();
  const content = (
    <>
      <EmojiPickerSearchBar
        emojiListRef={emojiListRef}
        gridNavigatorId={GRID_NAVIGATOR_ID}
        onKeyDown={onKeyDown}
        ref={searchBarRef}
        onFocus={onFocus}
        autoFocus={autoFocus}
        defaultSearchPlaceholder={
          pickerIntention === EmojiIntention.REACTION ? i18n.SEARCH_REACTION_PLACEHOLDER : i18n.SEARCH_PLACEHOLDER
        }
      />
      {accessory ?? (
        <EmojiPickerDiversitySelector
          searchBarRef={searchBarRef}
          className={styles.diversitySelector}
          selectedSurrogate={diversitySurrogate}
          onChange={onDiversitySurrogateChange}
        />
      )}
      {pickerIntention !== EmojiIntention.NO_CUSTOM_EMOJI && showAddEmojiButton && onAddEmoji != null ? (
        <Button text={i18n.ADD_EMOJI} variant="secondary" onClick={onAddEmoji} />
      ) : null}
    </>
  );
  return (
    <div className={clsx(styles.header, headerClassName)}>{renderHeader != null ? renderHeader(content) : content}</div>
  );
};

EmojiPickerHeader.displayName = 'EmojiPickerHeader';

const EMPTY_GUILDS: EmojiPickerGuild[] = [];
const EMPTY_REFERENCES: EmojiPickerEmojiReference[] = [];

const EmojiPickerContent = ({
  pickerIntention = EmojiIntention.CHAT,
  guildId = null,
  guilds = EMPTY_GUILDS,
  frequentlyUsedEmojis = EMPTY_REFERENCES,
  diversitySurrogate: diversitySurrogateProp,
  defaultDiversitySurrogate = '',
  onDiversitySurrogateChange,
  onSelectEmoji,
  closePopout,
  emojiSize = EmojiSize.MEDIUM,
  hasTabWrapper = false,
  containerWidth,
  className,
  headerClassName,
  searchProps = {},
  wrapper,
  shouldHidePickerActions = false,
  renderHeader,
  listHeaderClassName,
  categoryListClassName,
  showOnlyUnicode = false,
  onAddEmoji,
  showAddEmojiButton = true,
}: EmojiPickerProps) => {
  const { onFocus, onKeyDown, autoFocus = true, accessory } = searchProps;
  const i18n = useEmojiPickerI18n();
  const store = useExpressionPickerStore();
  const searchQuery = useExpressionPickerState((state) => state.searchQuery);
  const gridWrapperRef = useRef<HTMLDivElement>(null);
  const emojiListRef = useRef<ExpressionPickerListHandle>(null);
  const searchBarRef = useRef<EmojiPickerSearchBarHandle>(null);
  const [uncontrolledSurrogate, setUncontrolledSurrogate] = useState(defaultDiversitySurrogate);
  const diversitySurrogate = diversitySurrogateProp ?? uncontrolledSurrogate;
  const setDiversitySurrogate = useCallback(
    (surrogate: string) => {
      setUncontrolledSurrogate(surrogate);
      onDiversitySurrogateChange?.(surrogate);
    },
    [onDiversitySurrogateChange],
  );
  const custom = useCustomEmoji(guilds, guildId);
  const frequentlyUsed = useMemo(
    () => resolveEmojiReferences(frequentlyUsedEmojis, custom),
    [frequentlyUsedEmojis, custom],
  );
  const searchResults = useMemo(() => {
    const query = searchQuery.replace(/^:/, '').replace(/:$/, '');
    return query === '' ? null : searchEmojis({ query, custom, intention: pickerIntention, guildId, showOnlyUnicode });
  }, [searchQuery, custom, pickerIntention, guildId, showOnlyUnicode]);
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(() => new Set());
  const gridWidth = useGridWidth(gridWrapperRef, containerWidth, EMOJI_LIST_PADDING_LEFT, LIST_SCROLLBAR_WIDTH);
  const { rowCountBySection, sectionDescriptors, emojiGrid, columnCounts } = useEmojiGrid({
    gridWidth,
    intention: pickerIntention,
    guildId,
    guilds,
    custom,
    frequentlyUsed,
    searchResults,
    collapsedSections,
    emojiPaddingHorizontal: EMOJI_CONTAINER_PADDING_HORIZONTAL,
    emojiSpriteSize: emojiSize,
    showOnlyUnicode,
  });
  const categories = useEmojiCategories({
    intention: pickerIntention,
    guildId,
    guilds,
    custom,
    frequentlyUsed,
    showOnlyUnicode,
    recentName: i18n.FREQUENTLY_USED,
  });
  const selectEmoji = useCallback(
    (emoji: EmojiPickerEmoji, willClose: boolean) => {
      onSelectEmoji({ emoji: toSelectedEmoji(emoji, diversitySurrogate), willClose });
      if (willClose) closePopout?.();
    },
    [onSelectEmoji, closePopout, diversitySurrogate],
  );
  const handleEmojiSelect = useCallback(
    (descriptor: EmojiGridItem, { isFinalSelection, toggleFavorite }: EmojiSelectOptions) => {
      // Favorites live in the user's settings, which the picker doesn't have.
      if (toggleFavorite) return;
      if (descriptor.isDisabled) return;
      selectEmoji(descriptor.emoji, isFinalSelection);
    },
    [selectEmoji],
  );

  // Keyboard navigation over the grid (the client's `useEmojiGridNavigation`).
  const isUsingKeyboardNavigation = useRef(false);
  const getGridItem = useCallback((x: number, y: number) => emojiGrid[y]?.[x], [emojiGrid]);
  const handleDispatch = useCallback(
    (_state: unknown, next: { focusedX: number; focusedY: number }, action: { type: string }) => {
      switch (action.type) {
        case GridActionType.NAVIGATE_UP:
        case GridActionType.NAVIGATE_DOWN:
        case GridActionType.NAVIGATE_RIGHT:
        case GridActionType.NAVIGATE_LEFT:
        case GridActionType.NAVIGATE_INLINE_START:
        case GridActionType.NAVIGATE_INLINE_END:
        case GridActionType.NAVIGATE_START:
        case GridActionType.NAVIGATE_END: {
          isUsingKeyboardNavigation.current = true;
          const item = getGridItem(next.focusedX, next.focusedY);
          if (item == null) return;
          store.setInspectedExpressionPosition(
            item.columnIndex,
            item.visibleRowIndex,
            InspectedExpressionChangeSource.GRID_NAVIGATOR_EVENT,
          );
          emojiListRef.current?.scrollRowIntoView(next.focusedY);
        }
      }
    },
    [getGridItem, store],
  );
  const handleGridSelect = useCallback(
    (x: number, y: number, event: KeyboardEvent) => {
      const item = getGridItem(x, y);
      if (item == null) return;
      if (event.altKey) return;
      selectEmoji(item.emoji, !event.shiftKey);
    },
    [getGridItem, selectEmoji],
  );
  const {
    dispatch: gridDispatch,
    getItemProps,
    getRowProps,
    getContainerProps,
  } = useGridNavigator({
    navId: GRID_NAVIGATOR_ID,
    columnCounts,
    onDispatch: handleDispatch,
    onSelect: handleGridSelect,
    autoFocusElement: false,
    useVirtualFocus: true,
  });
  const gridContainerProps = useMemo(() => getContainerProps(), [getContainerProps]);
  useEffect(() => {
    const handleMouseMove = () => {
      isUsingKeyboardNavigation.current = false;
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);
  useEffect(
    () =>
      store.subscribe(
        (state) => state.inspectedExpressionPosition,
        ({ columnIndex, rowIndex, source }) => {
          if (source !== InspectedExpressionChangeSource.GRID_NAVIGATOR_EVENT)
            gridDispatch({ type: 'SET_FOCUSED_POSITION', x: columnIndex, y: rowIndex });
        },
      ),
    [gridDispatch, store],
  );

  // A new width keeps the list at the active category.
  const [pendingCategory, setPendingCategory] = useState<number | null>(null);
  useEffect(() => {
    if (pendingCategory == null) return;
    emojiListRef.current?.scrollToSectionTop(pendingCategory);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPendingCategory(null);
  }, [pendingCategory]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPendingCategory(store.getState().activeCategoryIndex);
  }, [containerWidth, store]);
  useLayoutEffect(() => {
    if (autoFocus) searchBarRef.current?.focus();
  }, [containerWidth, diversitySurrogate, autoFocus]);
  useLayoutEffect(() => {
    const { columnIndex, rowIndex } = store.getState().inspectedExpressionPosition;
    if (emojiGrid[rowIndex]?.[columnIndex] == null && columnIndex !== 0) store.setInspectedExpressionPosition(0, 0);
  }, [emojiGrid, store]);

  const header = (
    <EmojiPickerHeader
      pickerIntention={pickerIntention}
      emojiListRef={emojiListRef}
      onKeyDown={(event) => {
        gridContainerProps.onKeyDown(event);
        onKeyDown?.(event);
      }}
      searchBarRef={searchBarRef}
      onFocus={onFocus}
      autoFocus={autoFocus}
      accessory={accessory}
      headerClassName={headerClassName}
      diversitySurrogate={diversitySurrogate}
      onDiversitySurrogateChange={setDiversitySurrogate}
      renderHeader={renderHeader}
      showAddEmojiButton={showAddEmojiButton}
      onAddEmoji={onAddEmoji}
    />
  );
  const body = (
    <>
      {hasTabWrapper ? header : null}
      <div className={styles.bodyWrapper} ref={gridWrapperRef}>
        <div />
        {shouldHidePickerActions ? null : (
          <div className={styles.emojiPickerListWrapper} id={GRID_NAVIGATOR_ID} {...gridContainerProps}>
            {gridWidth != null ? (
              <EmojiPickerList
                collapsedSections={collapsedSections}
                diversitySurrogate={diversitySurrogate}
                emojiGrid={emojiGrid}
                emojiListRef={emojiListRef}
                emojiSize={emojiSize}
                getEmojiItemProps={getItemProps}
                getEmojiRowProps={getRowProps}
                isUsingKeyboardNavigation={isUsingKeyboardNavigation}
                onEmojiSelect={handleEmojiSelect}
                rowCount={emojiGrid.length}
                rowCountBySection={rowCountBySection}
                sectionDescriptors={sectionDescriptors}
                setCollapsedSections={setCollapsedSections}
                listHeaderClassName={listHeaderClassName}
                guilds={guilds}
              />
            ) : null}
          </div>
        )}
      </div>
      <EmojiPickerInspector
        emojiGrid={emojiGrid}
        className={styles.inspector}
        diversitySurrogate={diversitySurrogate}
        guilds={guilds}
      />
    </>
  );
  const Wrapper = wrapper ?? (hasTabWrapper ? 'div' : PopoutDialog);
  return (
    <Wrapper
      id={EMOJI_PICKER_TAB_PANEL_ID}
      aria-labelledby={hasTabWrapper ? EMOJI_PICKER_TAB_ID : undefined}
      role={hasTabWrapper ? 'tabpanel' : undefined}
      className={clsx(styles.wrapper, { [styles.emojiPickerHasTabWrapper]: hasTabWrapper })}
    >
      {hasTabWrapper ? null : header}
      <div className={clsx(styles.emojiPicker, className)} onScroll={stopPropagation}>
        {body}
      </div>
      {shouldHidePickerActions ? null : (
        <EmojiPickerCategoryList
          className={clsx(styles.categoryList, categoryListClassName)}
          emojiListRef={emojiListRef}
          sectionDescriptors={sectionDescriptors}
          categories={categories}
        />
      )}
    </Wrapper>
  );
};

EmojiPickerContent.displayName = 'EmojiPickerContent';

/**
 * Discord's emoji picker: search, a rail of categories, the grid with sticky category headings, the hovered emoji
 * at the bottom and the skin tone selector. Put it in a `Popout`, as the chat input and reactions do.
 */
export const EmojiPicker = memo((props: EmojiPickerProps) => {
  const [store] = useState(() => createExpressionPickerStore(props.persistSearch));
  return (
    <ExpressionPickerStoreContext.Provider value={store}>
      <EmojiPickerContent {...props} />
    </ExpressionPickerStoreContext.Provider>
  );
});

EmojiPicker.displayName = 'EmojiPicker';
