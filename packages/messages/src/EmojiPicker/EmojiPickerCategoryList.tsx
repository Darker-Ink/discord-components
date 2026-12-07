import {
  Fragment,
  memo,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import clsx from 'clsx';
import {
  AccessibilityPreferencesContext,
  Clickable,
  Mask,
  MaskIDs,
  Tooltip,
  getGuildAcronym,
  getGuildIconURL,
  useListItem,
  useWindowFocused,
} from '@discord-mana/components';
import {
  BicycleIcon,
  ClockIcon,
  FlagIcon,
  FoodIcon,
  GameControllerIcon,
  HeartIcon,
  NatureIcon,
  ObjectIcon,
  ReactionIcon,
  StarIcon,
  type IconProps,
} from '@discord-mana/icons';
import { ExpressionPickerCategoryList, createCategoryItemIds } from './ExpressionPickerCategoryList';
import type { ExpressionPickerListHandle } from './ExpressionPickerList';
import type { EmojiPickerCategory, EmojiPickerGuild, EmojiPickerSectionDescriptor } from './emojiPickerData';
import { useEmojiPickerI18n } from './emojiPickerI18n';
import { useExpressionPickerState, useExpressionPickerStore } from './emojiPickerStore';
import pillStyles from './CategoryPill.module.css';
import styles from './EmojiPickerCategoryList.module.css';
import guildIconStyles from './ExpressionGuildIcon.module.css';

export const CATEGORY_ITEM_ID_PREFIX = 'expression-guild-';

const { itemIdForIndex } = createCategoryItemIds(CATEGORY_ITEM_ID_PREFIX);

// The client's picker constants (px).
const GUILD_CATEGORY_ICON_SIZE = 32;
const GUILD_CATEGORY_ICON_MARGIN_VERTICAL = 8;
const UNICODE_CATEGORY_ICON_SIZE = 24;
const UNICODE_CATEGORY_ICON_MARGIN_VERTICAL = 2;
const UNICODE_CATEGORY_ICON_PADDING = 4;
// The client reads the shortcut's height from a class map key its build doesn't define, so the offset is NaN.
const UNICODE_CATEGORY_SHORTCUT_HEIGHT = Number.NaN;
const CATEGORY_SEPARATOR_SIZE = 1;
const CATEGORY_SEPARATOR_MARGIN_VERTICAL = 12;
const RECENT_CATEGORY_HEIGHT =
  UNICODE_CATEGORY_ICON_SIZE + GUILD_CATEGORY_ICON_MARGIN_VERTICAL + 2 * UNICODE_CATEGORY_ICON_PADDING;
const SEPARATOR_HEIGHT = CATEGORY_SEPARATOR_SIZE + 2 * CATEGORY_SEPARATOR_MARGIN_VERTICAL;
const GUILD_CATEGORY_HEIGHT = GUILD_CATEGORY_ICON_SIZE + GUILD_CATEGORY_ICON_MARGIN_VERTICAL;
const LAST_GUILD_CATEGORY_HEIGHT = GUILD_CATEGORY_HEIGHT + SEPARATOR_HEIGHT;
const UNICODE_CATEGORY_HEIGHT =
  UNICODE_CATEGORY_ICON_SIZE + UNICODE_CATEGORY_ICON_MARGIN_VERTICAL + 2 * UNICODE_CATEGORY_ICON_PADDING;

const CATEGORY_ICONS: Record<string, (props: IconProps) => ReactNode> = {
  recent: ClockIcon,
  favorites: StarIcon,
  people: ReactionIcon,
  nature: NatureIcon,
  food: FoodIcon,
  activity: GameControllerIcon,
  travel: BicycleIcon,
  objects: ObjectIcon,
  symbols: HeartIcon,
  flags: FlagIcon,
};

/** The icon of a picker category. */
export const EmojiCategoryIcon = memo(({ categoryId, ...props }: IconProps & { categoryId: string }) => {
  const Icon = CATEGORY_ICONS[categoryId];
  return Icon == null ? null : <Icon color="currentColor" {...props} />;
});

EmojiCategoryIcon.displayName = 'EmojiCategoryIcon';

export interface CategoryPillProps {
  selected?: boolean;
  hovered?: boolean;
  unread?: boolean;
  disabled?: boolean;
  className?: string;
  overlay?: boolean;
  size?: 'medium' | 'small';
}

/** The white pill left of the server list's (and the picker rail's) items. */
export const CategoryPill = ({
  selected = false,
  hovered = false,
  unread = false,
  disabled = false,
  className,
  overlay = false,
  size = 'medium',
}: CategoryPillProps) => {
  const isSelected = !disabled && selected;
  const isHovered = !disabled && hovered;
  const visible = isSelected || isHovered || (!disabled && unread);
  return (
    <div
      className={clsx(className, pillStyles.wrapper, {
        [pillStyles.overlay]: overlay,
        [pillStyles.small]: size === 'small',
      })}
      aria-hidden
    >
      <span
        className={clsx(pillStyles.item, {
          [pillStyles.visible]: visible,
          [pillStyles.hovered]: isHovered,
          [pillStyles.selected]: isSelected,
        })}
      />
    </div>
  );
};

CategoryPill.displayName = 'CategoryPill';

export interface ExpressionGuildIconProps {
  className?: string;
  guild: EmojiPickerGuild;
  isSelected?: boolean;
  width?: number;
  height?: number;
  shouldAnimate?: boolean;
}

/** A server's squircle icon (or acronym) in the expression pickers. */
export const ExpressionGuildIcon = ({
  className,
  guild,
  isSelected = true,
  width = 32,
  height = 32,
  shouldAnimate = true,
}: ExpressionGuildIconProps) => {
  const src = getGuildIconURL({ id: guild.id, icon: guild.icon, size: 32, canAnimate: shouldAnimate && isSelected });
  return (
    <div>
      <Mask className={clsx(guildIconStyles.mask, className)} mask={MaskIDs.SQUIRCLE} width={width} height={height}>
        {src == null ? (
          <div className={clsx(guildIconStyles.guildIcon, guildIconStyles.guildIconWithoutImage)}>
            <div className={guildIconStyles.guildAcronym}>{getGuildAcronym(guild.name)}</div>
          </div>
        ) : (
          <img alt={guild.name} src={src} className={guildIconStyles.guildIcon} />
        )}
      </Mask>
    </div>
  );
};

ExpressionGuildIcon.displayName = 'ExpressionGuildIcon';

// Hover and keyboard focus of an element (focus only counts in keyboard mode).
const useHoverOrFocus = (ref: RefObject<HTMLElement | null>) => {
  const [hovering, setHovering] = useState(false);
  const [focusing, setFocusing] = useState(false);
  const { keyboardModeEnabled } = useContext(AccessibilityPreferencesContext);
  useEffect(() => {
    const element = ref.current;
    if (element == null) return;
    const enter = () => setHovering(true);
    const leave = (event: MouseEvent) => {
      if (!element.contains(event.relatedTarget as Node | null)) setHovering(false);
    };
    const focusIn = () => setFocusing(true);
    const focusOut = (event: FocusEvent) => {
      if (!element.contains(event.relatedTarget as Node | null)) setFocusing(false);
    };
    element.addEventListener('mouseenter', enter);
    element.addEventListener('mouseleave', leave);
    element.addEventListener('focusin', focusIn);
    element.addEventListener('focusout', focusOut);
    return () => {
      element.removeEventListener('mouseenter', enter);
      element.removeEventListener('mouseleave', leave);
      element.removeEventListener('focusin', focusIn);
      element.removeEventListener('focusout', focusOut);
    };
  }, [ref]);
  return hovering || (keyboardModeEnabled && focusing);
};

interface EmojiPickerCategoryItemProps {
  activeIndex: number;
  categoryIndex: number;
  categories: EmojiPickerCategory[];
  category: EmojiPickerCategory;
  handleCategorySelect: (index: number) => void;
  isWindowFocused: boolean;
  useReducedMotion: boolean;
}

const EmojiPickerCategoryItem = ({
  activeIndex,
  categoryIndex,
  categories,
  category,
  handleCategorySelect,
  isWindowFocused,
  useReducedMotion,
}: EmojiPickerCategoryItemProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const hovered = useHoverOrFocus(ref);
  const listItemProps = useListItem(itemIdForIndex(categoryIndex));
  const isSelected = activeIndex === categoryIndex;
  const guild = category.type === 'GUILD' ? category.guild : null;
  const item = (
    <Clickable
      innerRef={ref}
      {...listItemProps}
      aria-label={category.type === 'GUILD' ? category.guild.name : category.id}
      className={clsx({
        [clsx(styles.categoryItemGuildCategory, styles.categoryItem)]: guild != null,
        [clsx(styles.categoryItemDefaultCategory, styles.categoryItem)]: guild == null,
        [styles.categoryItemDefaultCategorySelected]: guild == null && isSelected,
        [styles.categoryItemRecentEmoji]: category.type === 'RECENT',
      })}
      onClick={() => handleCategorySelect(categoryIndex)}
    >
      <div className={styles.categoryPill}>
        <CategoryPill hovered={hovered} selected={isSelected} size="small" />
      </div>
      {guild != null ? (
        <ExpressionGuildIcon
          guild={guild}
          isSelected={isSelected}
          shouldAnimate={!useReducedMotion && isWindowFocused}
        />
      ) : null}
      {guild == null ? (
        <EmojiCategoryIcon
          categoryId={category.type === 'GUILD' ? '' : category.id}
          className={styles.categoryIcon}
          height={UNICODE_CATEGORY_ICON_SIZE}
          width={UNICODE_CATEGORY_ICON_SIZE}
          size="custom"
        />
      ) : null}
    </Clickable>
  );
  const next = categories[categoryIndex + 1];
  const separator = next != null && category.type === 'GUILD' && next.type !== 'GUILD';
  if (guild == null) return item;
  return (
    <>
      <Tooltip position="right" align="center" text={guild.name}>
        {item}
      </Tooltip>
      {separator ? <hr className={styles.guildCategorySeparator} key="separator" /> : null}
    </>
  );
};

EmojiPickerCategoryItem.displayName = 'EmojiPickerCategoryItem';

export interface EmojiPickerCategoryListProps {
  className?: string;
  emojiListRef: RefObject<ExpressionPickerListHandle | null>;
  sectionDescriptors: EmojiPickerSectionDescriptor[];
  categories: EmojiPickerCategory[];
}

const LIST_PADDING: [number, number, number, number] = [8, 8, 0, 8];

/** The emoji picker's rail: recent, the servers with emoji, then the unicode categories. */
export const EmojiPickerCategoryList = ({ className, emojiListRef, categories }: EmojiPickerCategoryListProps) => {
  const store = useExpressionPickerStore();
  const i18n = useEmojiPickerI18n();
  const activeIndex = useExpressionPickerState((state) => state.activeCategoryIndex);
  const searchQuery = useExpressionPickerState((state) => state.searchQuery);
  const handleCategorySelect = useCallback(
    (index: number) => {
      if (searchQuery !== '') {
        store.setSearchQuery('');
        store.setActiveCategoryIndex(index);
      } else emojiListRef.current?.scrollToSectionTop(index);
    },
    [emojiListRef, searchQuery, store],
  );
  const categoryListRef = useRef<ExpressionPickerListHandle>(null);
  const isWindowFocused = useWindowFocused();
  const { reducedMotion } = useContext(AccessibilityPreferencesContext);
  const renderCategoryListItem = useCallback(
    (category: EmojiPickerCategory, index: number) =>
      category != null ? (
        <EmojiPickerCategoryItem
          key={index}
          activeIndex={activeIndex}
          categories={categories}
          category={category}
          categoryIndex={index}
          handleCategorySelect={handleCategorySelect}
          isWindowFocused={isWindowFocused}
          useReducedMotion={reducedMotion.enabled}
        />
      ) : null,
    [activeIndex, categories, handleCategorySelect, isWindowFocused, reducedMotion.enabled],
  );
  const categoryHeight = useCallback(
    (category: EmojiPickerCategory, index: number) => {
      if (category.type === 'RECENT') return RECENT_CATEGORY_HEIGHT;
      if (category.type === 'GUILD') {
        const next = categories[index + 1];
        return next != null && next.type !== 'GUILD' ? LAST_GUILD_CATEGORY_HEIGHT : GUILD_CATEGORY_HEIGHT;
      }
      return UNICODE_CATEGORY_HEIGHT;
    },
    [categories],
  );
  const { nonUnicodeCategoryCount, firstUnicodeCategoryIndex, firstUnicodeCategoryOffsetTop, rowCountBySection } =
    useMemo(() => {
      let recent = 0;
      let nonUnicode = 0;
      let custom = 0;
      let unicode = 0;
      for (const category of categories) {
        if (category.type === 'GUILD') {
          nonUnicode++;
          custom++;
        } else if (category.type === 'UNICODE') unicode++;
        else {
          recent++;
          nonUnicode++;
        }
      }
      return {
        nonUnicodeCategoryCount: nonUnicode,
        firstUnicodeCategoryIndex: nonUnicode,
        firstUnicodeCategoryOffsetTop:
          RECENT_CATEGORY_HEIGHT + nonUnicode * GUILD_CATEGORY_HEIGHT + LAST_GUILD_CATEGORY_HEIGHT,
        rowCountBySection: [recent, custom, unicode],
      };
    }, [categories]);
  const [showShortcut, setShowShortcut] = useState(true);
  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- The client sets it after layout too.
    setShowShortcut(nonUnicodeCategoryCount >= 7);
  }, [nonUnicodeCategoryCount]);
  const handleScroll = useCallback(
    (scrollTop: number) => {
      const dimensions = categoryListRef.current?.getListDimensions();
      if (dimensions == null) return;
      setShowShortcut(!(scrollTop + dimensions.height - CATEGORY_SEPARATOR_SIZE >= firstUnicodeCategoryOffsetTop));
    },
    [firstUnicodeCategoryOffsetTop],
  );
  const scrollToUnicode = useCallback(
    (selectCategory: (index: number) => void) => {
      selectCategory(firstUnicodeCategoryIndex);
      categoryListRef.current?.scrollTo(firstUnicodeCategoryOffsetTop);
    },
    [firstUnicodeCategoryOffsetTop, firstUnicodeCategoryIndex],
  );
  const getScrollOffsetForIndex = useCallback(
    (index: number, forward: boolean) => {
      const category = categories[index];
      if (category == null) return 0;
      const shortcut = showShortcut ? UNICODE_CATEGORY_SHORTCUT_HEIGHT : 0;
      if (category.type === 'RECENT') return forward ? 0 : UNICODE_CATEGORY_ICON_MARGIN_VERTICAL;
      if (category.type === 'GUILD') {
        const next = categories[index + 1];
        return next != null && next.type !== 'GUILD'
          ? forward
            ? CATEGORY_SEPARATOR_SIZE -
              2 * CATEGORY_SEPARATOR_MARGIN_VERTICAL +
              GUILD_CATEGORY_ICON_MARGIN_VERTICAL +
              shortcut
            : GUILD_CATEGORY_ICON_MARGIN_VERTICAL
          : forward
            ? shortcut
            : GUILD_CATEGORY_ICON_MARGIN_VERTICAL;
      }
      return forward ? GUILD_CATEGORY_ICON_MARGIN_VERTICAL + shortcut : 2 * GUILD_CATEGORY_ICON_MARGIN_VERTICAL;
    },
    [categories, showShortcut],
  );
  const renderSection = useCallback(
    (section: number, children: ReactNode[]) => <Fragment key={section}>{children}</Fragment>,
    [],
  );
  return (
    <ExpressionPickerCategoryList
      categoryListRef={categoryListRef}
      expressionsListRef={emojiListRef}
      className={className}
      store={store}
      categories={categories}
      listPadding={LIST_PADDING}
      onScroll={handleScroll}
      renderCategoryListItem={renderCategoryListItem}
      renderSection={renderSection}
      rowCount={categories.length}
      categoryHeight={categoryHeight}
      getScrollOffsetForIndex={getScrollOffsetForIndex}
      rowCountBySection={rowCountBySection}
      navId="emoji-picker-categories"
      itemIdPrefix={CATEGORY_ITEM_ID_PREFIX}
      listHeaderHeight={0}
    >
      {(selectCategory) =>
        nonUnicodeCategoryCount >= 7 ? (
          <Clickable
            key={showShortcut ? 'shortcut' : 'hiddenshortcut'}
            aria-hidden={!showShortcut}
            aria-label={i18n.SCROLL_TO_UNICODE_EMOJI}
            className={clsx(styles.unicodeShortcut, { [styles.unicodeShortcutInvisible]: !showShortcut })}
            tabIndex={showShortcut ? 0 : -1}
            onClick={() => scrollToUnicode(selectCategory)}
          >
            <ReactionIcon
              size="custom"
              color="currentColor"
              height={UNICODE_CATEGORY_ICON_SIZE}
              width={UNICODE_CATEGORY_ICON_SIZE}
            />
          </Clickable>
        ) : null
      }
    </ExpressionPickerCategoryList>
  );
};

EmojiPickerCategoryList.displayName = 'EmojiPickerCategoryList';
