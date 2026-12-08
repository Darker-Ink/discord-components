import { useCallback, useSyncExternalStore, type ReactNode } from 'react';
import clsx from 'clsx';
import type { NodeEntry, Range } from 'slate';
import {
  useFocused,
  useSelected,
  useSlateStatic,
  type RenderElementProps,
  type RenderLeafProps,
} from '../../slate-react';
import { ApplicationCommandOptionType } from '../../core/applicationCommands';
import type { ApplicationCommandStore } from '../../core/applicationCommandStore';
import { getCommandOptionNames } from '../../core/applicationCommandEditor';
import { EditorUtils, NodeUtils, PathUtils, TextUtils } from '../../core/slateUtils';
import { SlateTransforms } from '../../core/transforms';
import type { ApplicationCommandOptionElement, DiscordEditor, RichElement } from '../../core/types';
import inlineStyles from '../RichEditor/inlineElements.module.css';

// How the chat input draws a picked command: the command's line with a "+N options" hint after it, its option
// pills (a key and an editable value) and the command's name in bold.

const useStoreVersion = (store: ApplicationCommandStore) => useSyncExternalStore(store.subscribe, store.getVersion);

const optionsHint = (unset: number, set: number) =>
  set > 0 ? `+${unset} more` : `+${unset} ${unset === 1 ? 'option' : 'options'}`;

export interface ApplicationCommandOptionPillProps {
  attributes: RenderElementProps['attributes'];
  element: ApplicationCommandOptionElement;
  store: ApplicationCommandStore;
  children: ReactNode;
}

/** An option of the picked command: its name and the value typed into it. */
export const ApplicationCommandOptionPill = ({
  attributes,
  element,
  store,
  children,
}: ApplicationCommandOptionPillProps) => {
  useStoreVersion(store);
  const focused = useFocused();
  const selected = useSelected();
  const editor = useSlateStatic();
  const optionType = store.getOption(element.optionName)?.type;
  const errored = store.getOptionState(element.optionName)?.lastValidationResult?.success !== true;
  const handleKeyClick = useCallback(() => {
    if (!editor.isVoid(element)) SlateTransforms.selectCommandOption(editor, element.optionName, true);
  }, [editor, element]);
  const upload = store.getUpload(element.optionName);
  const value =
    optionType === ApplicationCommandOptionType.ATTACHMENT ? (
      upload?.filename != null ? (
        <span className={clsx(inlineStyles.optionPillValue, inlineStyles.attachmentFilename)} contentEditable={false}>
          {upload.filename}
          {children}
        </span>
      ) : (
        <span className={clsx(inlineStyles.optionPillValue, inlineStyles.readonlyPillValue)} contentEditable={false}>
          Please attach a file
          {children}
        </span>
      )
    ) : (
      <span className={inlineStyles.optionPillValue}>{children}</span>
    );
  return (
    <span
      {...attributes}
      className={clsx(inlineStyles.inlineElement, inlineStyles.optionPill, {
        [inlineStyles.selectedPill]: selected && focused,
        [inlineStyles.erroredPill]: (!selected || !focused) && errored,
      })}
    >
      <span className={inlineStyles.optionPillKey} contentEditable={false} onClick={handleKeyClick}>
        {element.optionDisplayName}
        {'​'}
      </span>
      {value}
      <span contentEditable={false}>{'​'}</span>
    </span>
  );
};

ApplicationCommandOptionPill.displayName = 'ApplicationCommandOptionPill';

/** Renders the command's block and option pills; null for other elements. */
export const renderApplicationCommandElement = (
  editor: DiscordEditor,
  store: ApplicationCommandStore | null | undefined,
  { attributes, children, element: node }: RenderElementProps,
) => {
  if (store == null) return null;
  const element = node as RichElement;
  switch (element.type) {
    case 'applicationCommand': {
      const command = store.getActiveCommand();
      let unset = 0;
      let set = 0;
      if (command != null && command.id === element.command.id) {
        const names = getCommandOptionNames(editor);
        for (const option of command.options ?? [])
          if (names.includes(option.name)) set++;
          else unset++;
      }
      return (
        <div
          className={inlineStyles.applicationCommand}
          {...attributes}
          {...(unset > 0 ? { 'data-trailing-placeholder': optionsHint(unset, set) } : {})}
        >
          {children}
        </div>
      );
    }
    case 'applicationCommandOption':
      return (
        <ApplicationCommandOptionPill attributes={attributes} element={element} store={store}>
          {children}
        </ApplicationCommandOptionPill>
      );
    default:
      return null;
  }
};

/** The command's name (`/name`) in the first text of its block. */
export const decorateApplicationCommand = (editor: DiscordEditor, [node, path]: NodeEntry): Range[] => {
  if (EditorUtils.areStylesDisabled(editor) || !TextUtils.isText(node)) return [];
  const [parent] = EditorUtils.node(editor, PathUtils.parent(path));
  if (!NodeUtils.isType(parent, 'applicationCommand') || node !== parent.children[0]) return [];
  return [
    {
      anchor: { path, offset: 0 },
      focus: { path, offset: parent.command.displayName.length + 1 },
      commandName: true,
    },
  ];
};

export const renderApplicationCommandLeaf = ({ attributes, children, leaf, text }: RenderLeafProps) =>
  leaf.commandName ? (
    <span
      {...attributes}
      className={clsx(inlineStyles.commandName, { [inlineStyles.emptyText]: text.text === '' })}
      spellCheck={false}
    >
      {children}
    </span>
  ) : null;
