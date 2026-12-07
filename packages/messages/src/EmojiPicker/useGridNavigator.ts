/* eslint-disable react-hooks/set-state-in-effect -- A port of the client's grid navigator, which moves focus
   through state set in effects. */
import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type Ref,
} from 'react';

export const GridActionType = {
  NAVIGATE_UP: 'NAVIGATE_UP',
  NAVIGATE_DOWN: 'NAVIGATE_DOWN',
  NAVIGATE_LEFT: 'NAVIGATE_LEFT',
  NAVIGATE_RIGHT: 'NAVIGATE_RIGHT',
  NAVIGATE_START: 'NAVIGATE_START',
  NAVIGATE_END: 'NAVIGATE_END',
  NAVIGATE_INLINE_START: 'NAVIGATE_INLINE_START',
  NAVIGATE_INLINE_END: 'NAVIGATE_INLINE_END',
  SELECT_FOCUSED_ITEM: 'SELECT_FOCUSED_ITEM',
  UPDATE_COLUMN_COUNTS: 'UPDATE_COLUMN_COUNTS',
  SET_FOCUSED_POSITION: 'SET_FOCUSED_POSITION',
} as const;

type GridAction =
  | {
      type: Exclude<
        (typeof GridActionType)[keyof typeof GridActionType],
        'UPDATE_COLUMN_COUNTS' | 'SET_FOCUSED_POSITION'
      >;
    }
  | { type: 'UPDATE_COLUMN_COUNTS'; columnCounts: number[] }
  | { type: 'SET_FOCUSED_POSITION'; x: number; y: number };

interface GridState {
  focusedX: number;
  focusedY: number;
  columnCounts: number[];
}

const max = (a: number, b: number) => (Number.isNaN(a) ? b : Number.isNaN(b) ? a : Math.max(a, b));
const min = (a: number, b: number) => (Number.isNaN(a) ? b : Number.isNaN(b) ? a : Math.min(a, b));

const gridReducer = (state: GridState, action: GridAction): GridState => {
  const { columnCounts, focusedX, focusedY } = state;
  switch (action.type) {
    case 'NAVIGATE_UP': {
      const y = max(0, focusedY - 1);
      return { ...state, focusedX: min(columnCounts[y] - 1, focusedX), focusedY: y };
    }
    case 'NAVIGATE_DOWN': {
      const y = min(focusedY + 1, columnCounts.length - 1);
      return { ...state, focusedX: min(columnCounts[y] - 1, focusedX), focusedY: y };
    }
    case 'NAVIGATE_RIGHT': {
      const wrap = focusedY !== columnCounts.length - 1 && focusedX + 1 === columnCounts[focusedY];
      return {
        ...state,
        focusedX: wrap ? 0 : min(focusedX + 1, columnCounts[focusedY] - 1),
        focusedY: wrap ? focusedY + 1 : focusedY,
      };
    }
    case 'NAVIGATE_LEFT': {
      const wrap = focusedY !== 0 && focusedX === 0;
      const y = wrap ? focusedY - 1 : focusedY;
      return { ...state, focusedX: wrap ? columnCounts[y] - 1 : max(0, focusedX - 1), focusedY: y };
    }
    case 'NAVIGATE_INLINE_START':
      return { ...state, focusedX: 0 };
    case 'NAVIGATE_INLINE_END':
      return { ...state, focusedX: columnCounts[focusedY] - 1 };
    case 'NAVIGATE_START':
      return { ...state, focusedX: 0, focusedY: 0 };
    case 'NAVIGATE_END': {
      const y = columnCounts.length - 1;
      return { ...state, focusedX: columnCounts[y] - 1, focusedY: y };
    }
    case 'UPDATE_COLUMN_COUNTS': {
      const counts = action.columnCounts;
      const y = min(max(0, counts.length - 1), focusedY);
      return {
        ...state,
        columnCounts: counts,
        focusedX: min(counts[y] == null ? 0 : counts[y] - 1, focusedX),
        focusedY: y,
      };
    }
    case 'SET_FOCUSED_POSITION': {
      const y = max(0, min(action.y, columnCounts.length - 1));
      return { ...state, focusedX: max(0, min(action.x, columnCounts[y] - 1)), focusedY: y };
    }
    default:
      return state;
  }
};

export const getGridItemId = (navId: string, x: number, y: number) => `${navId}-${x}-${y}`;

const selectorFor = (navId: string, x?: number, y?: number) =>
  x != null && y != null ? `#${getGridItemId(navId, x, y)}` : `[data-ref-id=${navId}]`;

const query = (selector: string) => document.querySelector<HTMLElement>(selector);

const throttle = <A extends unknown[]>(fn: (...args: A) => void, wait: number) => {
  let blocked = false;
  return (...args: A) => {
    if (blocked) return;
    fn(...args);
    blocked = true;
    setTimeout(() => (blocked = false), wait);
  };
};

const actionForKey = (event: KeyboardEvent) => {
  switch (event.key) {
    case 'Enter':
      return GridActionType.SELECT_FOCUSED_ITEM;
    case 'ArrowUp':
      return GridActionType.NAVIGATE_UP;
    case 'ArrowDown':
      return GridActionType.NAVIGATE_DOWN;
    case 'ArrowRight':
      return GridActionType.NAVIGATE_RIGHT;
    case 'ArrowLeft':
      return GridActionType.NAVIGATE_LEFT;
    case 'Home':
      return event.ctrlKey ? GridActionType.NAVIGATE_START : GridActionType.NAVIGATE_INLINE_START;
    case 'End':
      return event.ctrlKey ? GridActionType.NAVIGATE_END : GridActionType.NAVIGATE_INLINE_END;
    default:
      return undefined;
  }
};

export interface GridItemProps {
  role: 'gridcell';
  'aria-rowindex': number;
  'aria-colindex': number;
  id: string;
  tabIndex: number;
  onFocus: () => void;
  ref?: Ref<HTMLElement>;
}

export interface GridContainerProps {
  role: 'grid';
  'aria-rowcount': number;
  'aria-colcount': number;
  tabIndex: number;
  'data-ref-id': string;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  onFocus: (event: FocusEvent<HTMLElement>) => void;
  onBlur: (event: FocusEvent<HTMLElement>) => void;
}

interface UseGridNavigatorOptions {
  navId: string;
  columnCounts: number[];
  onSelect?: (x: number, y: number, event: KeyboardEvent) => void;
  onDispatch?: (state: GridState, nextState: GridState, action: GridAction) => void;
  autoFocusElement?: boolean;
  useVirtualFocus?: boolean;
}

/** The client's keyboard navigation over a grid of rows with different lengths. */
export const useGridNavigator = ({
  navId,
  columnCounts: initialColumnCounts,
  onSelect,
  onDispatch,
  autoFocusElement = true,
  useVirtualFocus = false,
}: UseGridNavigatorOptions) => {
  const reducer = useCallback(
    (state: GridState, action: GridAction) => {
      const next = gridReducer(state, action);
      onDispatch?.(state, next, action);
      return next;
    },
    [onDispatch],
  );
  const [state, rawDispatch] = useReducer(reducer, {
    focusedX: 0,
    focusedY: 0,
    columnCounts: initialColumnCounts,
  });
  const { columnCounts, focusedX, focusedY } = state;
  const [dispatch] = useState(() => throttle(rawDispatch, 16));
  useEffect(() => {
    rawDispatch({ type: 'UPDATE_COLUMN_COUNTS', columnCounts: initialColumnCounts });
  }, [initialColumnCounts]);

  const focusedElement = query(selectorFor(navId, focusedX, focusedY));
  const [hasFocus, setHasFocus] = useState(false);
  const [pendingFocus, setPendingFocus] = useState(false);
  const [skipFocus, setSkipFocus] = useState(false);
  const [focusHandlers] = useState(() => new Map<string, () => void>());
  const getFocusHandler = (key: string) => {
    let handler = focusHandlers.get(key);
    if (handler == null) {
      const [x, y] = key.split(',').map(Number);
      handler = () => {
        setHasFocus(true);
        rawDispatch({ type: 'SET_FOCUSED_POSITION', x, y });
      };
      focusHandlers.set(key, handler);
    }
    return handler;
  };

  const focusElement = useCallback(
    (element: HTMLElement) => {
      if (!autoFocusElement) return false;
      element.focus();
    },
    [autoFocusElement],
  );
  const focusPosition = useCallback(
    (x: number, y: number) => {
      const element = query(selectorFor(navId, x, y));
      if (element != null) {
        focusElement(element);
        setPendingFocus(false);
      } else requestAnimationFrame(() => setPendingFocus(true));
    },
    [navId, focusElement],
  );
  const focusCurrent = useCallback(
    (focus = true) => {
      if (!focus) {
        setSkipFocus(true);
        return;
      }
      const element = query(selectorFor(navId, focusedX, focusedY));
      if (element != null) {
        setSkipFocus(true);
        focusElement(element);
      }
    },
    [focusedX, focusedY, navId, focusElement],
  );
  const [lostFocus, setLostFocus] = useState(false);
  useEffect(() => {
    if (!lostFocus || !hasFocus) return;
    setLostFocus(false);
    const element = query(selectorFor(navId, focusedX, focusedY));
    if (element != null) {
      focusElement(element);
      return;
    }
    setHasFocus(false);
    const container = query(selectorFor(navId));
    if (container != null) focusElement(container);
  }, [navId, lostFocus, hasFocus, focusElement, focusedX, focusedY]);
  const focusedItemRef = useCallback((element: HTMLElement | null) => {
    if (element == null) setLostFocus(true);
  }, []);
  useEffect(() => {
    if (hasFocus && pendingFocus && focusedElement != null) {
      focusElement(focusedElement);
      setPendingFocus(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingFocus, focusedElement]);
  useEffect(() => {
    if (!hasFocus) return;
    if (!skipFocus) focusPosition(focusedX, focusedY);
    setSkipFocus(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusedX, focusedY]);

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (
        !useVirtualFocus &&
        event.key === 'Tab' &&
        !(event.shiftKey || event.altKey || event.metaKey || event.ctrlKey) &&
        event.currentTarget === event.target
      ) {
        event.preventDefault();
        event.stopPropagation();
        focusCurrent();
        return;
      }
      const type = actionForKey(event);
      switch (type) {
        case 'NAVIGATE_UP':
        case 'NAVIGATE_DOWN':
        case 'NAVIGATE_RIGHT':
        case 'NAVIGATE_LEFT':
        case 'NAVIGATE_INLINE_START':
        case 'NAVIGATE_INLINE_END':
        case 'NAVIGATE_START':
        case 'NAVIGATE_END':
          if (columnCounts.length !== 0 && (focusedX !== 0 || focusedY !== 0 || type !== 'NAVIGATE_LEFT')) {
            event.preventDefault();
            event.stopPropagation();
          }
          dispatch({ type });
          return;
        case 'SELECT_FOCUSED_ITEM':
          if ((autoFocusElement && focusedElement?.ownerDocument.activeElement !== focusedElement) || event.repeat)
            return;
          event.preventDefault();
          event.stopPropagation();
          dispatch({ type });
          if (onSelect != null) onSelect(focusedX, focusedY, event);
          else focusedElement?.click();
      }
    },
    [
      focusCurrent,
      dispatch,
      autoFocusElement,
      focusedElement,
      onSelect,
      focusedX,
      focusedY,
      columnCounts,
      useVirtualFocus,
    ],
  );
  const onFocus = useCallback(
    (event: FocusEvent<HTMLElement>) => {
      if (event.currentTarget !== event.target) {
        if (!hasFocus) {
          setHasFocus(true);
          setSkipFocus(true);
        }
        return;
      }
      if (hasFocus) {
        focusCurrent(false);
        return;
      }
      if (focusedElement != null) focusPosition(focusedX, focusedY);
      else focusCurrent(true);
    },
    [hasFocus, focusedElement, focusCurrent, focusPosition, focusedX, focusedY],
  );
  const onBlur = useCallback((event: FocusEvent<HTMLElement>) => {
    if (event.target === event.currentTarget) return;
    if (event.currentTarget.contains(event.relatedTarget)) return;
    setHasFocus(false);
  }, []);
  const maxColumns = useMemo(() => Math.max(...columnCounts), [columnCounts]);
  const getContainerProps = useCallback(
    (): GridContainerProps => ({
      role: 'grid',
      'aria-rowcount': columnCounts.length,
      'aria-colcount': maxColumns,
      tabIndex: hasFocus ? -1 : 0,
      'data-ref-id': navId,
      onKeyDown,
      onFocus,
      onBlur,
    }),
    [columnCounts.length, maxColumns, hasFocus, navId, onKeyDown, onFocus, onBlur],
  );
  const getItemProps = useCallback(
    (x: number, y: number): GridItemProps => {
      const props: GridItemProps = {
        role: 'gridcell',
        'aria-rowindex': y + 1,
        'aria-colindex': x + 1,
        id: getGridItemId(navId, x, y),
        tabIndex: x === focusedX && y === focusedY ? 0 : -1,
        onFocus: getFocusHandler(`${x},${y}`),
      };
      if (x === focusedX && y === focusedY) props.ref = focusedItemRef;
      return props;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [navId, focusedX, focusedY, focusedItemRef],
  );
  const getRowProps = useCallback((y: number) => ({ role: 'row' as const, 'aria-rowindex': y + 1 }), []);
  return useMemo(
    () => ({ dispatch, getContainerProps, getItemProps, getRowProps }),
    [dispatch, getContainerProps, getItemProps, getRowProps],
  );
};
