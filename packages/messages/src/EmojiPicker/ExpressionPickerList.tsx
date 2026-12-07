import {
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react';
import clsx from 'clsx';
import { AdvancedScrollerNone, AdvancedScrollerThin, type AdvancedScrollerHandle } from '@discord-mana/components';
import styles from './ExpressionPickerList.module.css';

export interface ExpressionPickerListRowPosition {
  sectionIndex: number;
  sectionRowIndex: number;
}

interface Offset {
  top: number;
  bottom: number;
}

export interface ExpressionPickerListSectionDescriptor {
  firstRowIndex: number;
  offset: Offset;
}

export interface ExpressionPickerListRowDescriptor {
  sectionIndex: number;
  offset: Offset;
}

export interface ExpressionPickerListHandle {
  scrollTo: (to: number, options?: { animate?: boolean }) => void;
  scrollToSync: (to: number) => void;
  scrollRowIntoView: (row: number, options?: { animate?: boolean; offset?: number }) => void;
  scrollToSectionTop: (section: number, options?: { animate?: boolean; offset?: number }) => void;
  getListDimensions: () => { height: number; totalHeight: number };
  getSectionDescriptors: () => ExpressionPickerListSectionDescriptor[];
  getRowDescriptors: () => ExpressionPickerListRowDescriptor[];
  getScrollerNode: () => HTMLDivElement | null | undefined;
  scrollIntoViewNode: (node: HTMLElement) => void;
}

type ValueOrGetter<A extends unknown[]> = number | ((...args: A) => number) | null | undefined;

export interface ExpressionPickerListProps {
  onScroll?: (scrollTop: number) => void;
  onResize?: (size: { width: number; height: number }) => void;
  /** Top, right, bottom and left padding. */
  listPadding?: [number, number, number, number];
  renderRow: (row: number, position: ExpressionPickerListRowPosition) => ReactNode;
  renderSection?: (section: number, children: ReactNode[]) => ReactNode;
  renderSectionHeader?: (section: number) => ReactNode;
  renderSectionFooter?: (section: number) => ReactNode;
  renderListHeader?: () => ReactNode;
  rowCount: number;
  rowCountBySection?: number[];
  rowHeight: number | ((row: number, position: ExpressionPickerListRowPosition) => number);
  sectionMarginBottom?: ValueOrGetter<[number]>;
  sectionHeaderHeight?: ValueOrGetter<[number]>;
  sectionFooterHeight?: ValueOrGetter<[number]>;
  listHeaderHeight?: ValueOrGetter<[]>;
  stickyHeaders?: boolean;
  className?: string;
  hideScrollbar?: boolean;
  fade?: boolean;
  initialScrollTop?: number;
  role?: string;
  ref?: Ref<ExpressionPickerListHandle>;
}

const resolve = <A extends unknown[]>(value: ValueOrGetter<A>, ...args: A) =>
  (typeof value === 'function' ? value(...args) : value) ?? 0;

/** The client's virtualized list of the expression pickers: sections of fixed-height rows, with sticky headers. */
export const ExpressionPickerList = memo(
  ({
    onScroll,
    onResize,
    listPadding = [0, 0, 0, 0],
    renderRow,
    renderSection,
    renderSectionHeader,
    renderSectionFooter,
    renderListHeader,
    rowCount,
    rowCountBySection,
    rowHeight,
    sectionMarginBottom,
    sectionHeaderHeight,
    sectionFooterHeight,
    listHeaderHeight,
    stickyHeaders = false,
    className,
    hideScrollbar = false,
    fade = false,
    initialScrollTop = 0,
    role = 'list',
    ref,
  }: ExpressionPickerListProps) => {
    const [scrollTop, setScrollTop] = useState(-1);
    const [height, setHeight] = useState(-1);
    const scrollerRef = useRef<AdvancedScrollerHandle>(null);
    const scrollTopRef = useRef(0);
    const frameRef = useRef(-1);
    useLayoutEffect(() => {
      const node = scrollerRef.current?.getScrollerNode();
      if (node != null) node.scrollTop = initialScrollTop;
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const getListHeaderHeight = useCallback(() => resolve(listHeaderHeight), [listHeaderHeight]);
    const getRowHeight = useCallback(
      (section: number, sectionRow: number, row: number) =>
        typeof rowHeight === 'function'
          ? rowHeight(row, { sectionIndex: section, sectionRowIndex: sectionRow })
          : rowHeight,
      [rowHeight],
    );
    const getSectionHeaderHeight = useCallback(
      (section: number) => resolve(sectionHeaderHeight, section),
      [sectionHeaderHeight],
    );
    const getSectionFooterHeight = useCallback(
      (section: number) => resolve(sectionFooterHeight, section),
      [sectionFooterHeight],
    );
    const getSectionMarginBottom = useCallback(
      (section: number) => resolve(sectionMarginBottom, section),
      [sectionMarginBottom],
    );
    const sectionsRef = useRef<ExpressionPickerListSectionDescriptor[]>([]);
    const rowsRef = useRef<ExpressionPickerListRowDescriptor[]>([]);
    const { totalHeight, rowDescriptors, sectionDescriptors } = useMemo(() => {
      let row = 0;
      const hasSections = rowCountBySection != null;
      const sectionCount = hasSections ? rowCountBySection.length : 1;
      let top = listPadding[0];
      const rows: ExpressionPickerListRowDescriptor[] = [];
      const sections: ExpressionPickerListSectionDescriptor[] = [];
      top += getListHeaderHeight();
      for (let section = 0; section < sectionCount; section++) {
        const rowsInSection = hasSections ? rowCountBySection[section] : rowCount;
        const visible = rowCountBySection?.[section] !== 0;
        sections[section] = { firstRowIndex: row, offset: { top, bottom: -1 } };
        top += getSectionHeaderHeight(section);
        for (let sectionRow = 0; sectionRow < rowsInSection; sectionRow++) {
          const bottom = top + (visible ? getRowHeight(section, sectionRow, row) : 0);
          rows[row] = { sectionIndex: section, offset: { top, bottom } };
          top = bottom;
          row++;
        }
        top += getSectionFooterHeight(section) + getSectionMarginBottom(section);
        sections[section].offset.bottom = top;
      }
      top += listPadding[2];
      return { totalHeight: top, rowDescriptors: rows, sectionDescriptors: sections };
    }, [
      getRowHeight,
      getSectionFooterHeight,
      getSectionHeaderHeight,
      getSectionMarginBottom,
      listPadding,
      rowCount,
      rowCountBySection,
      getListHeaderHeight,
    ]);
    sectionsRef.current = sectionDescriptors;
    rowsRef.current = rowDescriptors;

    const measure = useCallback(() => {
      const node = scrollerRef.current?.getScrollerNode();
      if (node == null) return;
      const { offsetWidth, offsetHeight, scrollTop: top } = node;
      setHeight(offsetHeight);
      setScrollTop(top);
      onResize?.({ width: offsetWidth, height: offsetHeight });
    }, [onResize]);
    useLayoutEffect(() => {
      if (height === -1) measure();
    }, [height, measure]);
    useEffect(() => {
      const node = scrollerRef.current?.getScrollerNode();
      if (node == null) return;
      const observer = new ResizeObserver(measure);
      observer.observe(node);
      return () => observer.disconnect();
    }, [measure]);
    const handleScroll = useCallback(() => {
      const node = scrollerRef.current?.getScrollerNode();
      if (node == null) return;
      cancelAnimationFrame(frameRef.current);
      frameRef.current = requestAnimationFrame(() => {
        const { scrollTop: top } = node;
        scrollTopRef.current = top;
        onScroll?.(top);
        setScrollTop(top);
      });
    }, [onScroll]);

    useImperativeHandle(
      ref,
      () => ({
        scrollTo: (to, { animate = false } = {}) => scrollerRef.current?.scrollTo({ to, animate }),
        scrollToSync: (to) => {
          const node = scrollerRef.current?.getScrollerNode();
          if (node == null) return;
          cancelAnimationFrame(frameRef.current);
          node.scrollTop = to;
          const { scrollTop: top } = node;
          scrollTopRef.current = top;
          onScroll?.(top);
          setScrollTop(top);
        },
        scrollRowIntoView: (row, { animate = false, offset = 0 } = {}) => {
          const descriptor = rowsRef.current[row];
          if (descriptor == null) return;
          requestAnimationFrame(() => {
            const {
              sectionIndex,
              offset: { top, bottom },
            } = descriptor;
            const headerHeight = getSectionHeaderHeight(sectionIndex);
            const above = top - (stickyHeaders ? headerHeight : 0) - offset <= scrollTopRef.current;
            const below = bottom + offset >= scrollTopRef.current + height;
            if (above) {
              const delta = scrollTopRef.current + headerHeight - top;
              const to = stickyHeaders ? scrollTopRef.current - delta : top;
              scrollerRef.current?.scrollTo({ to: row === 0 ? 0 : to - offset, animate });
            } else if (below) {
              const delta = bottom - (scrollTopRef.current + height);
              scrollerRef.current?.scrollTo({ to: scrollTopRef.current + delta + offset, animate });
            }
          });
        },
        scrollToSectionTop: (section, { animate = false, offset = 0 } = {}) => {
          const descriptor = sectionsRef.current[section];
          if (descriptor == null) return;
          requestAnimationFrame(() => {
            scrollerRef.current?.scrollTo({ to: (section === 0 ? 0 : descriptor.offset.top) + offset, animate });
          });
        },
        getListDimensions: () => ({ height, totalHeight }),
        getSectionDescriptors: () => sectionsRef.current,
        getRowDescriptors: () => rowsRef.current,
        getScrollerNode: () => scrollerRef.current?.getScrollerNode(),
        scrollIntoViewNode: (node) => scrollerRef.current?.scrollIntoViewNode({ node }),
      }),
      [getSectionHeaderHeight, stickyHeaders, totalHeight, height, onScroll],
    );

    const { visibleItems, listOffset } = useMemo(() => {
      if (height === -1 || scrollTop === -1) return { visibleItems: null, listOffset: 0 };
      const viewportBottom = scrollTop + height;
      let row = 0;
      let offset = listPadding[0];
      let items: ReactNode[] = [];
      const headerHeight = getListHeaderHeight();
      if (renderListHeader != null && scrollTop < headerHeight) items.push(renderListHeader());
      else offset += headerHeight;
      for (let section = 0; section < sectionDescriptors.length; section++) {
        const {
          firstRowIndex,
          offset: { top, bottom },
        } = sectionDescriptors[section];
        const sectionHeight = bottom - top;
        if (sectionHeight === 0) continue;
        const sectionHeaderHeight = getSectionHeaderHeight(section);
        const footerHeight = getSectionFooterHeight(section);
        const marginBottom = getSectionMarginBottom(section);
        if (bottom <= scrollTop) offset = bottom;
        else if (bottom > scrollTop && top < viewportBottom) {
          row = firstRowIndex;
          const children: ReactNode[] = [];
          let rowsHeight = 0;
          let sectionRow = 0;
          const headerVisible = top + sectionHeaderHeight >= scrollTop && top <= viewportBottom;
          if (renderSectionHeader != null && (stickyHeaders || headerVisible))
            children.push(renderSectionHeader(section));
          if (!headerVisible && !stickyHeaders) offset += sectionHeaderHeight;
          while (rowsHeight + sectionHeaderHeight + footerHeight < sectionHeight - marginBottom) {
            const rowHeightValue = getRowHeight(section, sectionRow, row);
            const rowTop = top + rowsHeight + sectionHeaderHeight;
            const rowBottom = rowTop + rowHeightValue;
            if (rowBottom <= scrollTop) offset = rowBottom - (stickyHeaders ? sectionHeaderHeight : 0);
            else if (rowBottom > scrollTop && rowTop < viewportBottom)
              children.push(renderRow(row, { sectionIndex: section, sectionRowIndex: sectionRow }));
            else break;
            rowsHeight += rowHeightValue;
            sectionRow++;
            row++;
          }
          const footerTop = top + sectionHeaderHeight + rowsHeight;
          const footerVisible = footerTop + footerHeight >= scrollTop && footerTop <= viewportBottom;
          if (renderSectionFooter != null && footerVisible) children.push(renderSectionFooter(section));
          if (renderSection != null) items.push(renderSection(section, children));
          else items = [...items, ...children];
        } else break;
      }
      return { visibleItems: items, listOffset: offset };
    }, [
      getRowHeight,
      getSectionFooterHeight,
      getSectionHeaderHeight,
      getSectionMarginBottom,
      listPadding,
      renderRow,
      renderSection,
      renderSectionFooter,
      renderSectionHeader,
      scrollTop,
      sectionDescriptors,
      stickyHeaders,
      renderListHeader,
      getListHeaderHeight,
      height,
    ]);
    const itemsStyle = useMemo(
      () => ({ top: listOffset, right: listPadding[1] ?? 0, bottom: listPadding[2] ?? 0, left: listPadding[3] ?? 0 }),
      [listOffset, listPadding],
    );
    const heightStyle = useMemo(() => ({ height: totalHeight }), [totalHeight]);
    const Scroller = hideScrollbar ? AdvancedScrollerNone : AdvancedScrollerThin;
    return (
      <Scroller fade={fade} className={clsx(styles.scroller, className)} ref={scrollerRef} onScroll={handleScroll}>
        <div role={role} className={styles.listItems} style={itemsStyle}>
          {visibleItems}
        </div>
        <div className={styles.listHeight} style={heightStyle} />
      </Scroller>
    );
  },
);

ExpressionPickerList.displayName = 'ExpressionPickerList';
