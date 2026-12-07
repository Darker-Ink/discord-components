import { memo, useCallback, useImperativeHandle, useRef, type FocusEvent, type KeyboardEvent, type Ref } from 'react';
import { SearchBar } from '@discord-mana/components';
import type { ExpressionPickerListHandle } from './ExpressionPickerList';
import { useEmojiPickerI18n } from './emojiPickerI18n';
import { useExpressionPickerState, useExpressionPickerStore } from './emojiPickerStore';
import { getGridItemId } from './useGridNavigator';

export interface EmojiPickerSearchBarHandle {
  focus: () => void;
}

export interface EmojiPickerSearchBarProps {
  emojiListRef: { current: ExpressionPickerListHandle | null };
  gridNavigatorId: string;
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  onFocus?: (event: FocusEvent<HTMLInputElement>) => void;
  autoFocus?: boolean;
  defaultSearchPlaceholder: string;
  ref?: Ref<EmojiPickerSearchBarHandle>;
}

/** The picker's search: it filters the grid and shows the hovered emoji's names as its placeholder. */
export const EmojiPickerSearchBar = memo(
  ({
    emojiListRef,
    gridNavigatorId,
    onKeyDown,
    onFocus,
    autoFocus,
    defaultSearchPlaceholder,
    ref,
  }: EmojiPickerSearchBarProps) => {
    const i18n = useEmojiPickerI18n();
    const inputRef = useRef<HTMLInputElement>(null);
    const store = useExpressionPickerStore();
    const searchQuery = useExpressionPickerState((state) => state.searchQuery);
    const inspected = useExpressionPickerState((state) => state.inspectedExpressionPosition);
    const searchPlaceholder = useExpressionPickerState((state) => state.searchPlaceholder);
    const hasInteracted = useExpressionPickerState((state) => state.hasInteracted);
    const handleChange = useCallback(
      (query: string) => {
        store.setActiveCategoryIndex(query === '' ? 0 : -1);
        store.setInspectedExpressionPosition(0, 0);
        store.setSearchPlaceholder(null);
        store.setSearchQuery(query);
        emojiListRef.current?.scrollTo(0);
      },
      [emojiListRef, store],
    );
    const handleClear = useCallback(() => handleChange(''), [handleChange]);
    useImperativeHandle(ref, () => ({ focus: () => inputRef.current?.focus() }));
    return (
      <SearchBar
        autoFocus={autoFocus}
        query={searchQuery}
        ref={inputRef}
        placeholder={searchPlaceholder ?? defaultSearchPlaceholder}
        onClear={handleClear}
        onKeyDown={(event) => {
          switch (event.key) {
            case 'ArrowLeft':
            case 'ArrowRight':
            case 'ArrowUp':
            case 'ArrowDown':
              if (document.activeElement !== event.target) event.preventDefault();
          }
          onKeyDown(event);
        }}
        onFocus={onFocus}
        onChange={handleChange}
        inputProps={{
          role: 'combobox',
          'aria-label': i18n.SEARCH_EMOJI,
          'aria-haspopup': 'grid',
          'aria-autocomplete': 'list',
          'aria-controls': gridNavigatorId,
          'aria-expanded': true,
          ...(hasInteracted
            ? {
                'aria-activedescendant': getGridItemId(gridNavigatorId, inspected.columnIndex, inspected.rowIndex),
              }
            : null),
        }}
      />
    );
  },
);

EmojiPickerSearchBar.displayName = 'EmojiPickerSearchBar';
