import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';

let nextFocusBlockId = 0;

// Like the client, each instance takes the next number of a page-wide counter for its attribute.
/** Takes the tab stops inside `ref` out of the tab order while `blocked`, including ones added later. */
export const useBlockFocus = (ref: RefObject<HTMLElement | null>, blocked: boolean) => {
  const [id] = useState(() => nextFocusBlockId++);
  const attribute = `data-focus-blocked-${id}`;
  const block = useCallback(
    (node: HTMLElement) => {
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_ELEMENT, {
        acceptNode: (element) =>
          (element as HTMLElement).tabIndex >= 0 && !(element as HTMLButtonElement).disabled
            ? NodeFilter.FILTER_ACCEPT
            : NodeFilter.FILTER_SKIP,
      });
      let current: Node | null = walker.currentNode;
      while (current != null) {
        const element = current as HTMLElement;
        element.setAttribute(attribute, String(element.tabIndex));
        element.tabIndex = -1;
        current = walker.nextNode();
      }
    },
    [attribute],
  );
  useLayoutEffect(() => {
    const node = ref.current;
    if (!blocked || node == null) return;
    block(node);
    return () => {
      node.querySelectorAll<HTMLElement>(`[${attribute}]`).forEach((element) => {
        const tabIndex = element.getAttribute(attribute);
        if (tabIndex != null) {
          element.tabIndex = parseInt(tabIndex, 10);
          element.removeAttribute(attribute);
        }
      });
    };
  }, [ref, blocked, attribute, block]);
  useEffect(() => {
    const node = ref.current;
    if (!blocked || node == null) return;
    const observer = new MutationObserver((mutations) => {
      if (mutations.some((mutation) => mutation.addedNodes.length > 0)) block(node);
    });
    observer.observe(node, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [ref, blocked, block]);
};

export interface FocusBlockProps {
  children?: ReactNode;
  className?: string;
  /** Whether the tab stops inside are blocked. */
  enabled?: boolean;
  'aria-hidden'?: boolean;
}

/** A `div` whose contents can't be tabbed to (e.g. links inside a card that's focusable as a whole). */
export const FocusBlock = ({ children, className, enabled = true, 'aria-hidden': ariaHidden }: FocusBlockProps) => {
  const ref = useRef<HTMLDivElement>(null);
  useBlockFocus(ref, enabled);
  return (
    <div ref={ref} className={className} aria-hidden={ariaHidden}>
      {children}
    </div>
  );
};

FocusBlock.displayName = 'FocusBlock';
