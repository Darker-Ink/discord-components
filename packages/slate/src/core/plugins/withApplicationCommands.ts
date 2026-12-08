import type { Descendant, Editor, Range } from 'slate';
import {
  ApplicationCommandInputType,
  ApplicationCommandOptionType,
  CommandScoreMethod,
  parseCommandQuery,
  queryApplicationCommands,
  validateCommandOption,
  type ApplicationCommand,
  type CommandOptionValidationContext,
  type CommandOptionValues,
} from '../applicationCommands';
import type { ApplicationCommandOptionStateChange, ApplicationCommandStore } from '../applicationCommandStore';
import {
  getCommandBlock,
  getCommandOptionNames,
  getCommandOptionValues,
  parseTypedCommandOptions,
} from '../applicationCommandEditor';
import { FIRST_BLOCK_PATH, FIRST_TEXT_PATH } from '../constants';
import type { ApplicationCommandContext } from '../context';
import { HistoryUtils } from '../history';
import { serializeNode, toTextValue } from '../serialize';
import { EditorUtils, NodeUtils, PathUtils, PointUtils, RangeUtils, SelectionUtils, TextUtils } from '../slateUtils';
import { SlateTransforms } from '../transforms';
import type { ApplicationCommandElement, ApplicationCommandOptionElement } from '../types';

// The client's `withApplicationCommands`: picking a command turns the first line into the command's block with a
// pill per required option; typing `/name ` picks a command; options typed as `name:` become pills; leaving the
// command's text clears it. Option values are validated into the command store as they change.

const INLINE_TYPES = new Set(['applicationCommandOption']);
const VOID_OPTION_TYPES = new Set<number>([ApplicationCommandOptionType.ATTACHMENT]);
const COMMAND_BLOCK_TYPES = new Set(['line', 'applicationCommand']);

const getCommands = (editor: Editor): ApplicationCommandContext | null => editor.context.applicationCommands ?? null;

/** The validation context: typed text as mentions, from the editor's resolvers. */
export const getOptionValidationContext = (
  editor: Editor,
  store: ApplicationCommandStore,
  optionName: string,
  text: string,
): CommandOptionValidationContext => ({
  autocompleteChoices: store.getAutocompleteChoices(optionName, text.trim().toLocaleLowerCase()) ?? null,
  getUpload: () => store.getUpload(optionName),
  resolveMention: (value) => {
    const { resolvers } = editor.context;
    const trimmed = value.trim();
    const syntax = trimmed.match(/^<(@!?|@&|#)(\d+)>$/);
    if (syntax != null)
      return syntax[1] === '@&'
        ? { type: 'roleMention', roleId: syntax[2] }
        : syntax[1] === '#'
          ? { type: 'channelMention', channelId: syntax[2] }
          : { type: 'userMention', userId: syntax[2] };
    if (trimmed === '@everyone' || trimmed === '@here') return { type: 'textMention', text: trimmed };
    const query = trimmed.replace(/^[@#]/, '');
    if (query === '') return null;
    const user = resolvers.getMentionableUsers?.().find((entry) => entry.username === query);
    if (user != null) return { type: 'userMention', userId: user.id };
    const role = resolvers.getRoles?.().find((entry) => entry.name === query);
    if (role != null) return { type: 'roleMention', roleId: role.id };
    const channel = resolvers.getChannels?.().find((entry) => entry.name === query);
    if (channel != null) return { type: 'channelMention', channelId: channel.id };
    return null;
  },
});

/** Replaces the command with its text as plain lines (or nothing) and clears the store's command. */
export const clearApplicationCommand = (editor: Editor, keepText: boolean, clearStore = true) => {
  const [first] = EditorUtils.blocks(editor)[0];
  const lines = (keepText ? serializeNode(first, { mode: 'plain' }).trimEnd() : '')
    .split('\n')
    .map((text): Descendant => ({ type: 'line', children: [{ text }] }));
  const last = [lines.length - 1];
  SlateTransforms.insertNodes(editor, lines, { at: FIRST_BLOCK_PATH });
  for (const [, path] of EditorUtils.blocks(editor).reverse())
    if (PathUtils.isAfter(path, last)) SlateTransforms.removeNodes(editor, { at: path, voids: true });
  const commands = getCommands(editor);
  if (clearStore && commands?.store.getActiveCommand() != null) commands.store.setActiveCommand({ command: null });
};

// A command with one optional option takes text typed after its name as that option's value.
const inlineSingleOption = (editor: Editor, command: ApplicationCommand) => {
  if (
    command.options == null ||
    command.options.length !== 1 ||
    command.options[0].required === true ||
    VOID_OPTION_TYPES.has(command.options[0].type) ||
    getCommandOptionNames(editor).length > 0 ||
    getCommandBlock(editor) == null
  )
    return false;
  const first = EditorUtils.getFirstText(editor);
  if (first == null) return false;
  const option = command.options[0];
  const start = { path: FIRST_TEXT_PATH, offset: command.displayName.length + 2 };
  const end = { path: FIRST_TEXT_PATH, offset: first.text.length };
  if (!first.text.startsWith(`/${command.displayName} `.toLocaleLowerCase()) || PointUtils.equals(start, end))
    return false;
  SlateTransforms.textToInline(
    editor,
    {
      type: 'applicationCommandOption',
      optionName: option.name,
      optionDisplayName: option.displayName,
      optionType: option.type,
      children: [{ text: first.text.substring(command.displayName.length + 2) }],
    },
    { anchor: start, focus: end },
  );
  return true;
};

/** Validates the options whose state may have changed and writes the results to the store. */
export const validateCommandOptions = ({
  editor,
  store,
  command,
  activeOption,
  currentValues,
  previousValues,
  validateAll,
  allowEmpty,
}: {
  editor: Editor;
  store: ApplicationCommandStore;
  command: ApplicationCommand;
  activeOption: string | null;
  currentValues: CommandOptionValues | null;
  previousValues: CommandOptionValues | null;
  validateAll: boolean;
  allowEmpty: boolean;
}) => {
  if (command.options == null) return;
  const previousActive = validateAll ? null : store.getActiveOptionName();
  const states = store.getOptionStates();
  const changes: Record<string, ApplicationCommandOptionStateChange> = {};
  let changed = false;
  for (const option of command.options) {
    const state = states[option.name];
    const validate =
      validateAll ||
      (option.name === previousActive && previousActive !== activeOption) ||
      (state?.lastValidationResult?.success === false &&
        currentValues?.[option.name] !== previousValues?.[option.name]);
    const content = currentValues?.[option.name] ?? null;
    const next = {
      hasValue: currentValues != null && option.name in currentValues,
      isActive: option.name === activeOption,
      lastValidationResult: validate
        ? validateCommandOption({
            option,
            content,
            allowEmptyValues: allowEmpty,
            context: getOptionValidationContext(
              editor,
              store,
              option.name,
              content?.map((part) => ('text' in part ? part.text : '')).join('') ?? '',
            ),
          })
        : (state?.lastValidationResult ?? null),
    };
    if (
      state == null ||
      state.hasValue !== next.hasValue ||
      state.isActive !== next.isActive ||
      (validate && state.lastValidationResult?.success === false)
    ) {
      changes[option.name] = next;
      changed = true;
    }
  }
  if (changed) store.updateOptions(changes);
};

/** Validates every option with its current value (before sending) and returns the values and results. */
export const validateAllCommandOptions = (
  editor: Editor,
  store: ApplicationCommandStore,
  command: ApplicationCommand,
  allowEmptyValues: boolean,
) => {
  const values = getCommandOptionValues(editor, command);
  const results = Object.fromEntries(
    (command.options ?? []).map((option) => {
      const content = values[option.name] ?? null;
      return [
        option.name,
        validateCommandOption({
          option,
          content,
          allowEmptyValues,
          context: getOptionValidationContext(
            editor,
            store,
            option.name,
            content?.map((part) => ('text' in part ? part.text : '')).join('') ?? '',
          ),
        }),
      ];
    }),
  );
  store.updateOptions(
    Object.fromEntries(Object.entries(results).map(([name, result]) => [name, { lastValidationResult: result }])),
  );
  return { values, results };
};

const getCommandInfo = (editor: Editor) => {
  const block = getCommandBlock(editor);
  if (block == null) return { command: null, commandText: null };
  const [element] = block;
  const first = element.children[0];
  return TextUtils.isText(first)
    ? { command: element.command, commandText: first.text }
    : { command: element.command, commandText: null };
};

// Deleting the space after the command's name puts it back while options follow.
const keepSpaceAfterName = (editor: Editor, run: () => void) => {
  const before = getCommandOptionNames(editor)[0];
  run();
  const point = RangeUtils.toPoint(editor.selection);
  if (point == null || before === getCommandOptionNames(editor)[0]) return;
  const { command, commandText } = getCommandInfo(editor);
  if (
    command != null &&
    commandText != null &&
    !commandText.endsWith(' ') &&
    PointUtils.equals(point, { path: FIRST_TEXT_PATH, offset: command.displayName.length + 1 })
  )
    SlateTransforms.insertText(editor, ' ');
};

const getInitialValueText = (store: ApplicationCommandStore, optionName: string) => {
  const { activeCommand, initialValues } = store.getState();
  const option = activeCommand?.options?.find((entry) => entry.name === optionName);
  const initial = initialValues[optionName];
  if (option == null || initial == null) return null;
  if (option.choices != null) return option.choices.find((choice) => choice.value === initial.value)?.displayName;
  const value = initial.value?.toString();
  switch (option.type) {
    case ApplicationCommandOptionType.CHANNEL:
      return `<#${value}>`;
    case ApplicationCommandOptionType.USER:
      return `<@${value}>`;
    case ApplicationCommandOptionType.ROLE:
      return `<@&${value}>`;
    default:
      return value;
  }
};

// Builds the command's block from the first line when a command is picked; returns the option to select.
const insertCommandBlock = (editor: Editor, store: ApplicationCommandStore) => {
  const { activeCommand: command, initialValues } = store.getState();
  if (command == null) return null;
  const typed = (command.options?.length ?? 0) > 0 ? parseTypedCommandOptions(editor, command) : null;
  const raw = toTextValue(EditorUtils.richValue(editor), {
    mode: 'raw',
    range: { anchor: EditorUtils.start(editor, []), focus: typed?.[0]?.keyRange.anchor ?? EditorUtils.end(editor, []) },
  });
  let rest = '';
  const lower = raw.toLocaleLowerCase();
  const displayPrefix = `/${command.displayName} `.toLocaleLowerCase();
  const namePrefix = `/${command.untranslatedName} `.toLocaleLowerCase();
  if (lower.startsWith(displayPrefix)) rest = raw.substring(displayPrefix.length).trim();
  else if (lower.startsWith(namePrefix)) rest = raw.substring(namePrefix.length).trim();
  const children: (ApplicationCommandOptionElement | { text: string })[] = [];
  let firstEmpty: ApplicationCommandOptionElement | null = null;
  let lastWithoutInitial: ApplicationCommandOptionElement | null = null;
  if (command.options != null) {
    const seen = new Set<string>();
    for (const option of typed ?? []) {
      seen.add(option.name);
      const element: ApplicationCommandOptionElement = {
        type: 'applicationCommandOption',
        optionName: option.name,
        optionDisplayName: option.displayName,
        optionType: option.type,
        children: [{ text: getInitialValueText(store, option.name) ?? option.text }],
      };
      children.push(element);
      if (option.text.length === 0 && firstEmpty == null) firstEmpty = element;
    }
    for (const option of command.options)
      if (!seen.has(option.name) && (option.required || initialValues[option.name] != null)) {
        let text: string;
        let initial: string | null | undefined = null;
        if (rest.length > 0 && !VOID_OPTION_TYPES.has(option.type)) {
          text = rest;
          rest = '';
        } else text = (initial = getInitialValueText(store, option.name)) ?? '';
        const element: ApplicationCommandOptionElement = {
          type: 'applicationCommandOption',
          optionName: option.name,
          optionDisplayName: option.displayName,
          optionType: option.type,
          children: [{ text }],
        };
        children.push(element);
        if (text.length === 0 && firstEmpty == null) firstEmpty = element;
        if (initial == null) lastWithoutInitial = element;
      }
  }
  const commandText =
    rest.length > 0
      ? `/${command.displayName} ${rest.replace(/\r|\n/g, ' ')}`
      : children.length === 0
        ? `/${command.displayName} `
        : `/${command.displayName}`;
  children.unshift({ text: commandText });
  const block: ApplicationCommandElement = {
    type: 'applicationCommand',
    children: children as Descendant[],
    command: { id: command.id, name: command.untranslatedName, displayName: command.displayName },
  };
  EditorUtils.withoutNormalizing(editor, () => {
    SlateTransforms.insertNodes(editor, [block], { at: FIRST_BLOCK_PATH });
    for (const [, path] of EditorUtils.blocks(editor).reverse())
      if (PathUtils.isAfter(path, FIRST_BLOCK_PATH)) SlateTransforms.removeNodes(editor, { at: path, voids: true });
  });
  let selected: string | null = null;
  if (firstEmpty != null) {
    SlateTransforms.selectCommandOption(editor, firstEmpty.optionName);
    selected = firstEmpty.optionName;
  } else if (lastWithoutInitial != null) {
    SlateTransforms.selectCommandOption(editor, lastWithoutInitial.optionName, false);
    selected = lastWithoutInitial.optionName;
  } else SlateTransforms.resetSelectionToEditorEnd(editor);
  if (lastWithoutInitial == null) inlineSingleOption(editor, command);
  return selected;
};

// `/name ` typed in full picks the command with that name.
const findTypedCommand = (editor: Editor, text: string) => {
  const commands = getCommands(editor);
  if (commands == null || !text.startsWith('/')) return null;
  const query = parseCommandQuery(text.substring(1));
  if (!query.hasSpaceTerminator) return null;
  const { commands: found, descriptors } = queryApplicationCommands({
    commands: commands.commands,
    sections: commands.sections,
    text: query.text,
    scoreMethod: CommandScoreMethod.COMMAND_OR_APPLICATION,
  });
  if (found.length === 0) return null;
  const name = query.text.trim();
  const matches = found.filter(
    (command) =>
      command.inputType !== ApplicationCommandInputType.PLACEHOLDER &&
      (command.displayName === name || command.displayName.startsWith(name + ' ')),
  );
  if (matches.length === 1 && matches[0].displayName === name) {
    const command = matches[0];
    return { command, section: descriptors.find((section) => section.id === command.applicationId) ?? null };
  }
  return null;
};

// Option keys typed as `name:` become pills.
const convertTypedOptions = (editor: Editor, command: ApplicationCommand) => {
  if (command.options == null || command.options.length === 0) return false;
  const typed = parseTypedCommandOptions(editor, command);
  if (typed.length === 0) return false;
  EditorUtils.withoutNormalizing(editor, () => {
    for (let i = typed.length - 1; i >= 0; i--) {
      const option = typed[i];
      SlateTransforms.textToInline(
        editor,
        {
          type: 'applicationCommandOption',
          optionName: option.name,
          optionDisplayName: option.displayName,
          optionType: option.type,
          children: [{ text: option.text }],
        },
        { anchor: option.keyRange.anchor, focus: option.valueRange.focus } as Range,
      );
    }
    const first = EditorUtils.getFirstText(editor);
    if (first == null) return;
    const trimmed = first.text.trim();
    if (first.text !== trimmed)
      SlateTransforms.textToText(editor, trimmed, {
        anchor: { path: FIRST_TEXT_PATH, offset: 0 },
        focus: { path: FIRST_TEXT_PATH, offset: first.text.length },
      });
  });
  return true;
};

export const withApplicationCommands = (editor: Editor) => {
  const { isInline, isVoid, onChange, deleteBackward, deleteForward, deleteFragment } = editor;
  editor.isInline = (element) => INLINE_TYPES.has(element.type) || isInline(element);
  editor.isVoid = (element) =>
    (element.type === 'applicationCommandOption' && VOID_OPTION_TYPES.has(element.optionType)) || isVoid(element);
  editor.deleteBackward = (unit) => keepSpaceAfterName(editor, () => deleteBackward(unit));
  editor.deleteForward = (unit) => keepSpaceAfterName(editor, () => deleteForward(unit));
  editor.deleteFragment = (direction) => keepSpaceAfterName(editor, () => deleteFragment(direction));

  let lastValue: Descendant[] | null = null;
  let lastSelection: typeof editor.selection = null;
  let lastCommand: ApplicationCommand | null = null;
  let lastCommands: ApplicationCommand[] | null = null;
  let previousValues: CommandOptionValues | null = null;

  const update = (store: ApplicationCommandStore, commandChanged: boolean): CommandOptionValues | null => {
    const { command: blockCommand, commandText } = getCommandInfo(editor);
    const active = store.getActiveCommand();
    if (blockCommand != null) {
      if (EditorUtils.isEditorEmpty(editor) || active == null) {
        clearApplicationCommand(editor, false);
        return null;
      }
      const prefix = `/${blockCommand.displayName}`;
      if (
        commandText == null ||
        !commandText.startsWith(prefix) ||
        (getCommandOptionNames(editor).length === 0 &&
          (commandText.length < prefix.length + 1 || commandText[prefix.length] !== ' '))
      ) {
        clearApplicationCommand(editor, true);
        return null;
      }
    } else {
      if (active != null && commandChanged) {
        const selected = insertCommandBlock(editor, store);
        const values = getCommandOptionValues(editor, active);
        validateCommandOptions({
          editor,
          store,
          command: active,
          activeOption: selected,
          currentValues: values,
          previousValues: null,
          validateAll: true,
          allowEmpty: true,
        });
        return values;
      }
      if (active != null && !commandChanged) {
        store.setActiveCommand({ command: null });
        return null;
      }
      const first = EditorUtils.richValue(editor)[0] as ApplicationCommandElement | undefined;
      const text = first?.children[0];
      if (first != null && COMMAND_BLOCK_TYPES.has(first.type) && TextUtils.isText(text)) {
        const found = findTypedCommand(editor, text.text);
        if (found != null) {
          store.setActiveCommand({ command: found.command, section: found.section });
          return null;
        }
      }
    }
    if (active != null && blockCommand != null) {
      if (!convertTypedOptions(editor, active)) inlineSingleOption(editor, active);
      const values = getCommandOptionValues(editor, active);
      const selected = EditorUtils.above<ApplicationCommandOptionElement>(editor, {
        match: (node) => NodeUtils.isType(node, 'applicationCommandOption'),
        mode: 'lowest',
      });
      validateCommandOptions({
        editor,
        store,
        command: active,
        activeOption: (selected?.[0] as ApplicationCommandOptionElement | undefined)?.optionName ?? null,
        currentValues: values,
        previousValues,
        validateAll: false,
        allowEmpty: false,
      });
      return values;
    }
    return null;
  };

  editor.onChange = (options) => {
    const commands = getCommands(editor);
    if (commands != null) {
      const { store } = commands;
      const active = store.getActiveCommand();
      if (
        EditorUtils.richValue(editor) !== lastValue ||
        !SelectionUtils.equals(editor.selection, lastSelection) ||
        active !== lastCommand ||
        commands.commands !== lastCommands
      ) {
        const commandChanged = active?.id !== lastCommand?.id;
        previousValues = HistoryUtils.withMergedEntry(editor, () => update(store, commandChanged));
        lastValue = EditorUtils.richValue(editor);
        lastSelection = editor.selection;
        lastCommand = active;
        lastCommands = commands.commands;
      }
    }
    onChange(options);
  };
  return editor;
};
