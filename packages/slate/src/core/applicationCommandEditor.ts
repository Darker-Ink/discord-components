import { Editor } from 'slate';
import type { Descendant, Editor as EditorType, NodeEntry, Point, Range } from 'slate';
import {
  ApplicationCommandOptionType,
  type ApplicationCommand,
  type ApplicationCommandOption,
  type CommandOptionValuePart,
  type CommandOptionValues,
} from './applicationCommands';
import { FIRST_BLOCK_PATH } from './constants';
import { serializeNode, toTextValue } from './serialize';
import { EditorUtils, NodeUtils, RangeUtils, TextUtils } from './slateUtils';
import type { ApplicationCommandElement, ApplicationCommandOptionElement, RichElement } from './types';

// Reading the picked command out of the editor: its block, its option pills and their values, and options typed
// as text (`name:value`) that haven't become pills yet.

const OPTION_KEY_RE = /([\p{L}\p{N}\p{sc=Deva}\p{sc=Thai}_-]+):/gu;

export const getCommandBlock = (editor: EditorType): NodeEntry<ApplicationCommandElement> | null => {
  const block = EditorUtils.richValue(editor)[0] as RichElement | undefined;
  return block == null || block.type !== 'applicationCommand' ? null : [block, FIRST_BLOCK_PATH];
};

/** The names of the options that have a pill. */
export const getCommandOptionNames = (editor: EditorType) => {
  const names: string[] = [];
  for (const child of getCommandBlock(editor)?.[0].children ?? [])
    if (NodeUtils.isType(child, 'applicationCommandOption')) names.push(child.optionName);
  return names;
};

/** The option pill the selection is in. */
export const getSelectedCommandOption = (editor: EditorType): NodeEntry<ApplicationCommandOptionElement> | null => {
  if (editor.selection == null) return null;
  const match = (node: unknown) => NodeUtils.isType(node, 'applicationCommandOption');
  const entry = Editor.above<ApplicationCommandOptionElement>(editor, {
    at: editor.selection.focus,
    match,
  }) as NodeEntry<ApplicationCommandOptionElement> | undefined;
  if (entry != null || !RangeUtils.isCollapsed(editor.selection)) return entry ?? null;
  return (
    (Editor.above<ApplicationCommandOptionElement>(editor, { at: editor.selection.anchor, match }) as
      NodeEntry<ApplicationCommandOptionElement> | undefined) ?? null
  );
};

const toValuePart = (node: RichElement): CommandOptionValuePart | null => {
  switch (node.type) {
    case 'userMention':
      return { type: 'userMention', userId: node.userId };
    case 'roleMention':
      return { type: 'roleMention', roleId: node.roleId };
    case 'channelMention':
      return { type: 'channelMention', channelId: node.channelId };
    case 'textMention':
      return { type: 'textMention', text: node.name };
    case 'emoji':
      return { type: 'emoji', name: node.emoji.name, surrogate: node.emoji.surrogate };
    case 'customEmoji':
      return { type: 'customEmoji', emojiId: node.emoji.emojiId, name: node.emoji.name, animated: node.emoji.animated };
    default:
      return null;
  }
};

/** An option pill's value: its text and the mentions and emoji in it. */
export const getCommandOptionValue = (
  editor: EditorType,
  option: ApplicationCommandOption,
  element: ApplicationCommandOptionElement,
): CommandOptionValuePart[] => {
  const parts = element.children.map((child): CommandOptionValuePart => {
    if (option.type === ApplicationCommandOptionType.ATTACHMENT) {
      const upload = editor.context.applicationCommands?.store.getUpload(option.name);
      if (upload != null) return { type: 'text', text: upload.filename };
    }
    if (TextUtils.isText(child)) return { type: 'text', text: child.text };
    if (EditorUtils.isVoid(editor, child)) {
      const part = toValuePart(child as RichElement);
      if (part != null) return part;
    }
    return { type: 'text', text: serializeNode(child, { mode: 'raw' }) };
  });
  if (option.type !== ApplicationCommandOptionType.STRING) {
    while (parts.length > 0 && parts[0].type === 'text' && parts[0].text.trim() === '') parts.shift();
    while (parts.length > 0 && parts[parts.length - 1].type === 'text') {
      const last = parts[parts.length - 1] as { text: string };
      if (last.text.trim() !== '') break;
      parts.pop();
    }
  }
  return parts;
};

/** Every option pill's value, by option name. */
export const getCommandOptionValues = (editor: EditorType, command: ApplicationCommand): CommandOptionValues => {
  const values: CommandOptionValues = {};
  if (command.options == null) return values;
  const options = Object.fromEntries(command.options.map((option) => [option.name, option]));
  for (const child of getCommandBlock(editor)?.[0].children ?? [])
    if (NodeUtils.isType(child, 'applicationCommandOption')) {
      const option = options[child.optionName];
      if (option != null) values[child.optionName] = getCommandOptionValue(editor, option, child);
    }
  return values;
};

export interface TypedCommandOption {
  name: string;
  displayName: string;
  type: number;
  keyRange: Range;
  valueRange: Range;
  text: string;
}

/** Options typed as text (`name:value`) in the command's line, with where their key and value are. */
export const parseTypedCommandOptions = (editor: EditorType, command: ApplicationCommand): TypedCommandOption[] => {
  if (command.options == null || command.options.length === 0) return [];
  const value = EditorUtils.richValue(editor);
  const found: TypedCommandOption[] = [];
  const withPill = new Set(getCommandOptionNames(editor));
  const byDisplayName: Record<string, ApplicationCommandOption> = {};
  const remaining = new Set<string>();
  for (const option of command.options) {
    byDisplayName[option.displayName] = option;
    if (!withPill.has(option.name)) remaining.add(option.displayName);
  }
  const rawText = (range: Range) => toTextValue(value as Descendant[], { mode: 'raw', range }).trim();
  let current: TypedCommandOption | null = null;
  for (let blockIndex = 0; blockIndex < value.length; blockIndex++) {
    const block = value[blockIndex] as RichElement;
    if (block.type !== 'line' && block.type !== 'applicationCommand') continue;
    for (let childIndex = 0; childIndex < block.children.length; childIndex++) {
      const child = block.children[childIndex];
      const path = [blockIndex, childIndex];
      if (NodeUtils.isType(child, 'applicationCommandOption')) {
        if (current != null) {
          current.valueRange.focus = EditorUtils.before(editor, path) ?? EditorUtils.start(editor, []);
          current.text = rawText(current.valueRange);
          found.push(current);
          current = null;
        }
        continue;
      }
      if (!TextUtils.isText(child)) continue;
      OPTION_KEY_RE.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = OPTION_KEY_RE.exec(child.text)) != null) {
        if (match.index !== 0 && child.text.charAt(match.index - 1).match(/(\t|\s)/) == null) continue;
        const displayName = match[1];
        if (!remaining.has(displayName)) continue;
        remaining.delete(displayName);
        const option = byDisplayName[displayName];
        if (option == null) continue;
        const keyStart: Point = { path, offset: match.index };
        const keyEnd: Point = { path, offset: keyStart.offset + match[0].length };
        const next: TypedCommandOption = {
          name: option.name,
          displayName: option.displayName,
          type: option.type,
          keyRange: { anchor: keyStart, focus: keyEnd },
          valueRange: { anchor: { ...keyEnd }, focus: { ...keyEnd } },
          text: '',
        };
        if (current != null) {
          current.valueRange.focus = next.keyRange.anchor;
          current.text = rawText(current.valueRange);
          found.push(current);
        }
        current = next;
      }
    }
  }
  if (current != null) {
    current.valueRange.focus = EditorUtils.end(editor, []);
    current.text = rawText(current.valueRange);
    found.push(current);
  }
  return found;
};
