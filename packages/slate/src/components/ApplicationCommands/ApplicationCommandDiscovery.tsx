import {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type Ref,
} from 'react';
import clsx from 'clsx';
import { Clickable, Tooltip } from '@discord-mana/components';
import {
  ExpressionPickerCategoryList,
  ExpressionPickerList,
  ExpressionPickerListSectionHeading,
  createExpressionPickerStore,
  useActiveCategoryOnScroll,
  type ExpressionPickerListHandle,
  type ExpressionPickerListRowPosition,
  type ExpressionPickerStore,
} from '@discord-mana/messages';
import {
  ApplicationCommandInputType,
  ApplicationCommandSectionType,
  BUILT_IN_SECTION,
  BuiltInSectionId,
  createPlaceholderCommands,
  queryApplicationCommands,
  type ApplicationCommand,
  type ApplicationCommandSection,
  type ApplicationCommandSectionResult,
} from '../../core/applicationCommands';
import type { ApplicationCommandContext } from '../../core/context';
import { AutocompleteRow, rowId } from '../Autocomplete/Autocomplete';
import { ApplicationCommandItem, ApplicationCommandItemPlaceholder } from './ApplicationCommandItem';
import { ApplicationCommandSectionIcon } from './ApplicationCommandSectionIcon';
import rowStyles from '../Autocomplete/AutocompleteRow.module.css';
import styles from './ApplicationCommandDiscovery.module.css';
import sectionStyles from './ApplicationCommandDiscoverySections.module.css';
import emptyStyles from './EmptyAutocompleteResults.module.css';

// The command picker the chat input opens on a lone `/`: a rail of application icons next to the commands,
// grouped by application under sticky headings. Clicking an icon shows only that application's commands.

const PLACEHOLDER_COUNT = 7;
const RAIL_PADDING: [number, number, number, number] = [16, 8, 8, 8];
const LIST_PADDING: [number, number, number, number] = [8, 8, 0, 8];

export interface ApplicationCommandDiscoveryHandle {
  onTabOrEnter: (isEnter: boolean) => boolean;
  onMoveSelection: (delta: number) => boolean;
}

interface SectionListProps {
  className?: string;
  sections: ApplicationCommandSection[];
  activeCategoryIndex: number;
  filteredSectionId: string | null;
  store: ExpressionPickerStore;
  onSectionClick: (section: ApplicationCommandSection) => void;
  applicationCommandListRef: React.RefObject<ExpressionPickerListHandle | null>;
}

/** The rail of application icons. */
const ApplicationCommandDiscoverySectionList = ({
  className,
  sections,
  activeCategoryIndex,
  filteredSectionId,
  store,
  onSectionClick,
  applicationCommandListRef,
}: SectionListProps) => {
  const categoryListRef = useRef<ExpressionPickerListHandle>(null);
  const categoryHeight = useCallback(
    (_section: ApplicationCommandSection, index: number) => {
      let margin = 8;
      if (sections[index + 1]?.type === ApplicationCommandSectionType.BUILT_IN) margin += 8;
      return 32 + margin;
    },
    [sections],
  );
  const getScrollOffsetForIndex = useCallback(
    (index: number, forward: boolean) =>
      forward
        ? 8 * Number(sections[index + 1]?.type !== ApplicationCommandSectionType.BUILT_IN)
        : 8 * Number(index !== 0),
    [sections],
  );
  const renderCategoryListItem = useCallback(
    (section: ApplicationCommandSection, index: number) => {
      if (section == null) return null;
      const padding = 4 * Number(section.type === ApplicationCommandSectionType.BUILT_IN);
      const size = 32 - 2 * padding;
      const separator =
        section.type !== ApplicationCommandSectionType.BUILT_IN &&
        index < sections.length - 1 &&
        sections[index + 1].type === ApplicationCommandSectionType.BUILT_IN;
      return (
        <div key={section.id} className={sectionStyles.section}>
          <Tooltip text={section.name} position="right" asContainer>
            <Clickable aria-label={section.name} onClick={() => onSectionClick(section)}>
              <ApplicationCommandSectionIcon
                section={section}
                isSelected={
                  filteredSectionId != null ? section.id === filteredSectionId : activeCategoryIndex === index
                }
                padding={padding}
                width={size}
                height={size}
                selectable
              />
            </Clickable>
          </Tooltip>
          {separator ? <hr className={sectionStyles.builtInSeparator} /> : null}
        </div>
      );
    },
    [activeCategoryIndex, filteredSectionId, onSectionClick, sections],
  );
  if (sections.length === 0) return null;
  return (
    <div className={clsx(className, sectionStyles.wrapper)}>
      <ExpressionPickerCategoryList
        categoryListRef={categoryListRef}
        expressionsListRef={applicationCommandListRef}
        store={store}
        categories={sections}
        className={sectionStyles.list}
        renderCategoryListItem={renderCategoryListItem}
        rowCount={sections.length}
        categoryHeight={categoryHeight}
        listPadding={RAIL_PADDING}
        getScrollOffsetForIndex={getScrollOffsetForIndex}
      />
    </div>
  );
};

ApplicationCommandDiscoverySectionList.displayName = 'ApplicationCommandDiscoverySectionList';

export interface ApplicationCommandDiscoveryProps {
  ref?: Ref<ApplicationCommandDiscoveryHandle>;
  commands: ApplicationCommandContext;
  /** The selected row, for the input's `aria-activedescendant`. */
  onPopupChange?: (popup: { id: string | null; activeDescendant: string | null }) => void;
}

/** The command picker. Picking a command makes it the input's command. */
export const ApplicationCommandDiscovery = ({
  ref,
  commands: context,
  onPopupChange,
}: ApplicationCommandDiscoveryProps) => {
  const isScrolling = useRef(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(0);
  const listRef = useRef<ExpressionPickerListHandle>(null);
  const [keyboardMoved, setKeyboardMoved] = useState(false);
  const [store] = useState(() => createExpressionPickerStore());
  const activeCategoryIndex = useSyncExternalStore(store.subscribeAll, () => store.getState().activeCategoryIndex);
  const [filteredSectionId, setFilteredSectionId] = useState<string | null>(null);

  const { sectionDescriptors, activeSections, commandsByActiveSection, commandList } = useMemo(() => {
    const { commands, descriptors, sectionedCommands } = queryApplicationCommands({
      commands: context.commands,
      sections: context.sections,
    });
    let active: ApplicationCommandSection[] = descriptors;
    let bySection: ApplicationCommandSectionResult[] = sectionedCommands;
    let list: ApplicationCommand[] = commands;
    if (filteredSectionId != null) {
      const filtered = sectionedCommands.find((entry) => entry.section.id === filteredSectionId);
      active = filtered != null ? [filtered.section] : [];
      bySection = filtered != null ? [filtered] : [];
    }
    if (context.loading) {
      const placeholders = createPlaceholderCommands(PLACEHOLDER_COUNT);
      const first = sectionedCommands[0];
      if (first != null)
        bySection = [{ section: first.section, data: [...first.data, ...placeholders] }, ...bySection.slice(1)];
      else {
        active = [BUILT_IN_SECTION];
        bySection = [{ section: BUILT_IN_SECTION, data: placeholders }];
      }
      list = [...commands, ...placeholders];
    }
    return {
      sectionDescriptors: descriptors,
      activeSections: active,
      commandsByActiveSection: bySection,
      commandList: list,
    };
  }, [context.commands, context.loading, context.sections, filteredSectionId]);

  const handleActiveCategoryScroll = useActiveCategoryOnScroll({
    activeCategoryIndex,
    isScrolling,
    listRef,
    scrollOffset: 20,
    onActiveCategoryIndexChange: (index) => {
      const section = activeSections[index];
      if (section != null)
        store.setActiveCategoryIndex(sectionDescriptors.findIndex((entry) => entry.id === section.id));
    },
  });
  const sectionMarginBottom = useCallback(
    (index: number) => (index !== activeSections.length - 1 ? 16 : 0),
    [activeSections.length],
  );
  const rowCountBySection = commandsByActiveSection.map((entry) => entry.data.length);

  useEffect(() => {
    if (listRef.current != null && keyboardMoved && selectedIndex != null)
      listRef.current.scrollRowIntoView(selectedIndex);
  }, [keyboardMoved, selectedIndex]);
  useLayoutEffect(() => {
    if (filteredSectionId != null) listRef.current?.scrollToSectionTop(0);
  }, [commandList, filteredSectionId]);

  const handleSectionClick = useCallback(
    (section: ApplicationCommandSection) => {
      if (section.id === filteredSectionId || section.id === BuiltInSectionId.FRECENCY) {
        setFilteredSectionId(null);
        listRef.current?.scrollToSectionTop(0);
      } else setFilteredSectionId(section.id);
    },
    [filteredSectionId],
  );
  const selectCommand = useCallback(
    (command: ApplicationCommand, section: ApplicationCommandSection | null | undefined) => {
      context.store.setActiveCommand({ command, section: section ?? null });
    },
    [context.store],
  );

  useImperativeHandle(
    ref,
    () => ({
      onTabOrEnter: (isEnter) => {
        if (selectedIndex == null) {
          if (isEnter) return false;
          setSelectedIndex(0);
          return true;
        }
        let start = 0;
        let end = 0;
        for (const entry of commandsByActiveSection) {
          start = end;
          end += entry.data.length;
          if (selectedIndex < end) {
            const command = entry.data[selectedIndex - start];
            if (command.inputType !== ApplicationCommandInputType.PLACEHOLDER)
              selectCommand(
                command,
                sectionDescriptors.find((section) => section.id === command.applicationId),
              );
            break;
          }
        }
        return true;
      },
      onMoveSelection: (delta) => {
        if (commandList.length === 0) return true;
        const count = commandList.length;
        let next = selectedIndex == null ? 0 : selectedIndex + delta;
        if (next >= count) next = count - 1;
        else if (next < 0) next = 0;
        setSelectedIndex(next);
        setKeyboardMoved(true);
        return true;
      },
    }),
    [commandList.length, commandsByActiveSection, sectionDescriptors, selectCommand, selectedIndex],
  );

  // The input points at the selected row once the selection moves (on open, the chat's autocomplete, which has
  // nothing to show, has the last word, like in the client).
  const id = `uid_${useId().replace(/[^a-z0-9]/gi, '')}`;
  const reportedIndexRef = useRef(selectedIndex);
  useEffect(() => {
    if (selectedIndex === reportedIndexRef.current) return;
    reportedIndexRef.current = selectedIndex;
    onPopupChange?.({ id, activeDescendant: rowId(selectedIndex) });
  }, [id, onPopupChange, selectedIndex]);
  useEffect(() => () => onPopupChange?.({ id: null, activeDescendant: null }), [onPopupChange]);

  const renderSectionHeader = useCallback(
    (index: number) => {
      const section = activeSections[index];
      if (section == null) return null;
      return (
        <ExpressionPickerListSectionHeading
          key={index}
          className={styles.categoryHeader}
          icon={<ApplicationCommandSectionIcon section={section} width={16} height={16} padding={0} />}
        >
          {section.name}
        </ExpressionPickerListSectionHeading>
      );
    },
    [activeSections],
  );
  const renderSection = useCallback(
    (index: number, children: ReactNode[]) => {
      const section = activeSections[index];
      const { data } = commandsByActiveSection[index];
      return (
        <ul
          key={index}
          role="group"
          aria-label={section.name}
          className={clsx(styles.categorySection, {
            [styles.categorySectionLast]: index === activeSections.length - 1,
          })}
        >
          {children}
          {data.length === 0 ? (
            <div className={styles.noSearchResults}>
              <div className={emptyStyles.wrapper}>
                <div>{`You don't have permission to use any commands from ${section.name}`}</div>
              </div>
            </div>
          ) : null}
        </ul>
      );
    },
    [activeSections, commandsByActiveSection],
  );
  const renderRow = useCallback(
    (row: number, { sectionIndex, sectionRowIndex }: ExpressionPickerListRowPosition) => {
      const entry = commandsByActiveSection[sectionIndex];
      const command = entry.data[sectionRowIndex];
      const key = `${entry.section.id}:${command?.id ?? row}`;
      if (
        command == null ||
        (entry.section.id !== command.applicationId && entry.section.id !== BuiltInSectionId.FRECENCY) ||
        command.inputType === ApplicationCommandInputType.PLACEHOLDER
      )
        return <ApplicationCommandItemPlaceholder key={key} />;
      const section = sectionDescriptors.find((descriptor) => descriptor.id === command.applicationId);
      return (
        <AutocompleteRow
          key={key}
          index={row}
          className={styles.itemWrapper}
          selected={selectedIndex === row}
          onClick={() => selectCommand(command, section)}
          onHover={() => {
            setSelectedIndex(null);
            setKeyboardMoved(false);
          }}
        >
          {(hovered) => (
            <ApplicationCommandItem
              command={command}
              section={section}
              showImage={entry.section.id !== command.applicationId}
              showOptions={hovered || selectedIndex === row}
            />
          )}
        </AutocompleteRow>
      );
    },
    [commandsByActiveSection, sectionDescriptors, selectCommand, selectedIndex],
  );

  return (
    <div className={clsx(rowStyles.autocomplete, styles.outerWrapper)}>
      <div
        className={clsx(rowStyles.autocompleteInner, styles.wrapper)}
        onMouseDown={(event) => event.preventDefault()}
      >
        <ApplicationCommandDiscoverySectionList
          className={styles.rail}
          sections={sectionDescriptors}
          filteredSectionId={filteredSectionId}
          activeCategoryIndex={activeCategoryIndex}
          store={store}
          onSectionClick={handleSectionClick}
          applicationCommandListRef={listRef}
        />
        <ExpressionPickerList
          role="listbox"
          className={styles.list}
          listPadding={LIST_PADDING}
          onScroll={handleActiveCategoryScroll}
          renderRow={renderRow}
          renderSection={renderSection}
          renderSectionHeader={renderSectionHeader}
          rowCount={activeSections.length}
          rowCountBySection={rowCountBySection}
          rowHeight={56}
          sectionHeaderHeight={32}
          sectionMarginBottom={sectionMarginBottom}
          ref={listRef}
          stickyHeaders
        />
      </div>
    </div>
  );
};

ApplicationCommandDiscovery.displayName = 'ApplicationCommandDiscovery';
