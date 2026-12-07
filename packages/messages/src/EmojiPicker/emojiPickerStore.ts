import { createContext, useContext, useSyncExternalStore } from 'react';

/** What moved the inspected emoji: the mouse or the grid's keyboard navigation. */
export const InspectedExpressionChangeSource = {
  MOUSE_EVENT: 'MOUSE_EVENT',
  GRID_NAVIGATOR_EVENT: 'GRID_NAVIGATOR_EVENT',
} as const;

export type InspectedExpressionChangeSource =
  (typeof InspectedExpressionChangeSource)[keyof typeof InspectedExpressionChangeSource];

export interface InspectedExpressionPosition {
  rowIndex: number;
  columnIndex: number;
  source?: InspectedExpressionChangeSource;
}

export interface ExpressionPickerState {
  inspectedExpressionPosition: InspectedExpressionPosition;
  hasInteracted: boolean;
  activeCategoryIndex: number;
  searchPlaceholder: string | null;
  searchQuery: string;
}

const INITIAL_STATE: ExpressionPickerState = Object.freeze({
  inspectedExpressionPosition: { rowIndex: 0, columnIndex: 0 },
  hasInteracted: false,
  activeCategoryIndex: 0,
  searchPlaceholder: null,
  searchQuery: '',
});

// The last search, for pickers that keep it between openings (`persistSearch`).
let persistedSearchQuery = '';

/** The picker's state (the client keeps it in a store shared by the picker's parts). */
export const createExpressionPickerStore = (persistSearch = false) => {
  let state: ExpressionPickerState = {
    ...INITIAL_STATE,
    searchQuery: persistSearch ? persistedSearchQuery : '',
  };
  const listeners = new Set<() => void>();
  const getState = () => state;
  const setState = (partial: Partial<ExpressionPickerState>) => {
    state = { ...state, ...partial };
    if (partial.searchQuery != null) persistedSearchQuery = partial.searchQuery;
    for (const listener of listeners) listener();
  };
  const subscribeAll = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };
  return {
    getState,
    subscribeAll,
    /** Calls `listener` when the selected part of the state changes. */
    subscribe: <T>(selector: (state: ExpressionPickerState) => T, listener: (value: T) => void) => {
      let previous = selector(state);
      return subscribeAll(() => {
        const next = selector(state);
        if (Object.is(next, previous)) return;
        previous = next;
        listener(next);
      });
    },
    setInspectedExpressionPosition: (columnIndex: number, rowIndex: number, source?: InspectedExpressionChangeSource) =>
      setState({ inspectedExpressionPosition: { rowIndex, columnIndex, source }, hasInteracted: true }),
    setActiveCategoryIndex: (activeCategoryIndex: number) => setState({ activeCategoryIndex }),
    setSearchPlaceholder: (searchPlaceholder: string | null) => setState({ searchPlaceholder }),
    setSearchQuery: (searchQuery: string) => setState({ searchQuery }),
    resetStoreState: () => setState({ ...INITIAL_STATE, searchQuery: state.searchQuery }),
  };
};

export type ExpressionPickerStore = ReturnType<typeof createExpressionPickerStore>;

export const ExpressionPickerStoreContext = createContext<ExpressionPickerStore | null>(null);

ExpressionPickerStoreContext.displayName = 'ExpressionPickerStoreContext';

export const useExpressionPickerStore = () => useContext(ExpressionPickerStoreContext)!;

/** A part of the picker's state; the component re-renders when it changes. */
export const useExpressionPickerState = <T>(selector: (state: ExpressionPickerState) => T): T => {
  const store = useExpressionPickerStore();
  return useSyncExternalStore(store.subscribeAll, () => selector(store.getState()));
};
