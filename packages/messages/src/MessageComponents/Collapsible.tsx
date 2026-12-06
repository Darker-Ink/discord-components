import {
  createContext,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import clsx from 'clsx';
import { Button as AriaButton, Disclosure, DisclosureGroup } from 'react-aria-components';
import { FocusRing, Stack, Text, tokens, useMergeRefs, useResizeObserver } from '@discord-mana/components';
import { ChevronLargeDownIcon } from '@discord-mana/icons';
import type { CollapsibleComponent, CollapsibleItem as CollapsibleItemRecord, MessageComponent } from './types';
import styles from './Collapsible.module.css';

// Containers tell collapsibles inside them to drop their own box and use dividers instead.
const InContainerContext = createContext(false);

InContainerContext.displayName = 'InContainerContext';

export const InContainerProvider = ({ children }: { children: ReactNode }) => (
  <InContainerContext.Provider value>{children}</InContainerContext.Provider>
);

InContainerProvider.displayName = 'InContainerProvider';

type RenderComponents = (components: readonly MessageComponent[]) => ReactNode;

type ContentRef = (element: HTMLDivElement | null) => void;

interface CollapsiblePanelProps {
  id: string;
  triggerId: string;
  isExpanded: boolean;
  contentRef?: ContentRef;
  children: ReactNode;
}

// The panel animates its height (in CSS, with full motion) between 0 and its content's measured height.
const CollapsiblePanel = ({ id, triggerId, isExpanded, contentRef: externalRef, children }: CollapsiblePanelProps) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const mergedRef = useMergeRefs<HTMLDivElement>(contentRef, externalRef);
  const [height, setHeight] = useState<number | undefined>(undefined);
  const isFirstRender = useRef(true);
  const measure = useCallback(() => {
    if (contentRef.current != null) setHeight(contentRef.current.scrollHeight);
  }, []);
  useResizeObserver(contentRef, measure, [], { fireOnMount: true });
  useLayoutEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      if (!isExpanded) measure();
      return;
    }
    measure();
  }, [isExpanded, measure]);
  return (
    <div
      id={id}
      role="group"
      aria-labelledby={triggerId}
      inert={!isExpanded || undefined}
      className={styles.panel}
      style={{ '--__panel-height': isExpanded ? (height != null ? `${height}px` : 'auto') : '0px' } as CSSProperties}
    >
      <div ref={mergedRef} className={styles.panelContent}>
        {children}
      </div>
    </div>
  );
};

CollapsiblePanel.displayName = 'CollapsiblePanel';

const CollapsibleItem = ({
  id,
  item,
  index,
  renderComponents,
  itemContentRef,
}: {
  id: string;
  item: CollapsibleItemRecord;
  index: number;
  renderComponents: RenderComponents;
  itemContentRef?: CollapsibleProps['itemContentRef'];
}) => {
  const triggerId = useId();
  const contentRef = useCallback<ContentRef>((element) => itemContentRef?.(index, element), [itemContentRef, index]);
  const panelId = `${triggerId}-panel`;
  return (
    <Disclosure id={id} className={styles.collapsibleItem}>
      {({ isExpanded }) => (
        <>
          <FocusRing>
            <AriaButton slot="trigger" id={triggerId} aria-controls={panelId} className={styles.trigger}>
              <Stack gap={0}>
                <Text color="text-default" variant="body-sm/medium">
                  {item.label}
                </Text>
                {item.description != null && (
                  <Text color="text-muted" variant="body-xs/normal">
                    {item.description}
                  </Text>
                )}
              </Stack>
              <ChevronLargeDownIcon
                className={clsx(styles.chevron, { [styles.chevronCollapsed]: !isExpanded })}
                color={tokens.colors.ICON_STRONG}
                size="sm"
              />
            </AriaButton>
          </FocusRing>
          <CollapsiblePanel id={panelId} triggerId={triggerId} isExpanded={isExpanded} contentRef={contentRef}>
            {renderComponents(item.components)}
          </CollapsiblePanel>
        </>
      )}
    </Disclosure>
  );
};

CollapsibleItem.displayName = 'CollapsibleItem';

export interface CollapsibleProps extends CollapsibleComponent {
  renderComponents: RenderComponents;
  /**
   * Not in the client, for editors: with it, which items are open follows their `expanded` (instead of starting
   * from it), and toggling one reports the open items' indexes (as strings) here.
   */
  onExpandedChange?: (keys: Set<string>) => void;
  /** Not in the client, for editors: the element that holds each item's components. */
  itemContentRef?: (index: number, element: HTMLDivElement | null) => void;
}

/** A Collapsible: items that open and close independently, each showing its components when open. */
export const Collapsible = ({ items, renderComponents, onExpandedChange, itemContentRef }: CollapsibleProps) => {
  const inContainer = useContext(InContainerContext);
  const expandedKeys = useMemo(() => items.flatMap((item, index) => (item.expanded ? [String(index)] : [])), [items]);
  if (items.length === 0) return null;
  return (
    <DisclosureGroup
      allowsMultipleExpanded
      {...(onExpandedChange != null
        ? {
            expandedKeys,
            onExpandedChange: (keys: Set<string | number>) => onExpandedChange(new Set([...keys].map(String))),
          }
        : { defaultExpandedKeys: expandedKeys })}
      className={clsx(styles.collapsibleGroup, {
        [styles.inContainer]: inContainer,
        [styles.standalone]: !inContainer,
      })}
    >
      {items.map((item, index) => (
        <CollapsibleItem
          key={index}
          id={String(index)}
          item={item}
          renderComponents={renderComponents}
          index={index}
          itemContentRef={itemContentRef}
        />
      ))}
    </DisclosureGroup>
  );
};

Collapsible.displayName = 'Collapsible';
