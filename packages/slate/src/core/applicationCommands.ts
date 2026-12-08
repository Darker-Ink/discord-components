// Discord's application commands in the chat input: the API shapes they come in, the client's command records
// (subcommands flattened into `/name sub` commands), search, option validation and option values.

export const ApplicationCommandType = {
  CHAT: 1,
  USER: 2,
  MESSAGE: 3,
  PRIMARY_ENTRY_POINT: 4,
} as const;
export type ApplicationCommandType = (typeof ApplicationCommandType)[keyof typeof ApplicationCommandType];

export const ApplicationCommandOptionType = {
  SUB_COMMAND: 1,
  SUB_COMMAND_GROUP: 2,
  STRING: 3,
  INTEGER: 4,
  BOOLEAN: 5,
  USER: 6,
  CHANNEL: 7,
  ROLE: 8,
  MENTIONABLE: 9,
  NUMBER: 10,
  ATTACHMENT: 11,
} as const;
export type ApplicationCommandOptionType =
  (typeof ApplicationCommandOptionType)[keyof typeof ApplicationCommandOptionType];

export const ApplicationCommandSectionType = { BUILT_IN: 0, APPLICATION: 1 } as const;
export type ApplicationCommandSectionType =
  (typeof ApplicationCommandSectionType)[keyof typeof ApplicationCommandSectionType];

export const ApplicationCommandInputType = {
  BUILT_IN: 0,
  BUILT_IN_TEXT: 1,
  BUILT_IN_INTEGRATION: 2,
  BOT: 3,
  PLACEHOLDER: 4,
} as const;
export type ApplicationCommandInputType =
  (typeof ApplicationCommandInputType)[keyof typeof ApplicationCommandInputType];

/** The client's ids for its own sections. */
export const BuiltInSectionId = { BUILT_IN: '-1', FRECENCY: '-2' } as const;

export interface APIApplicationCommandOptionChoice {
  name: string;
  /** The name in the user's locale, when the API was asked for one. */
  name_localized?: string;
  name_localizations?: Record<string, string> | null;
  value: string | number;
}

export interface APIApplicationCommandOption {
  type: ApplicationCommandOptionType;
  name: string;
  name_localized?: string;
  name_localizations?: Record<string, string> | null;
  description: string;
  description_localized?: string;
  description_localizations?: Record<string, string> | null;
  required?: boolean;
  choices?: APIApplicationCommandOptionChoice[];
  options?: APIApplicationCommandOption[];
  channel_types?: number[];
  min_value?: number;
  max_value?: number;
  min_length?: number;
  max_length?: number;
  autocomplete?: boolean;
  /** For attachments: the file types it takes (`image`, `video`, `audio` and extensions such as `.pdf`). */
  file_types?: string[];
}

/** An application command as the API returns it. */
export interface APIApplicationCommand {
  id: string;
  type?: ApplicationCommandType;
  application_id: string;
  guild_id?: string;
  name: string;
  name_localized?: string;
  name_localizations?: Record<string, string> | null;
  description: string;
  description_localized?: string;
  description_localizations?: Record<string, string> | null;
  options?: APIApplicationCommandOption[];
  default_member_permissions?: string | null;
  dm_permission?: boolean;
  nsfw?: boolean;
  integration_types?: number[];
  contexts?: number[] | null;
  version: string;
}

/** The application a command belongs to: its section in the command picker. */
export interface APIApplicationCommandApplication {
  id: string;
  name: string;
  icon: string | null;
  description?: string;
  /** The application's bot; its name and avatar win over the application's. */
  bot?: { id: string; username: string; avatar?: string | null; discriminator?: string } | null;
}

export interface ApplicationCommandOptionChoice extends APIApplicationCommandOptionChoice {
  displayName: string;
}

export interface ApplicationCommandOption extends Omit<APIApplicationCommandOption, 'choices' | 'options'> {
  choices?: ApplicationCommandOptionChoice[];
  options?: ApplicationCommandOption[];
  serverLocalizedName?: string;
  displayName: string;
  displayDescription: string;
  channelTypes?: number[];
  minValue?: number;
  maxValue?: number;
  minLength?: number;
  maxLength?: number;
  fileTypes?: string[];
}

export interface ApplicationCommandSubCommandPathPart {
  name: string;
  type: ApplicationCommandOptionType;
  displayName: string;
}

/** The client's command record: a command, or one of its subcommands as `/name sub`. */
export interface ApplicationCommand {
  id: string;
  version?: string;
  guildId?: string;
  untranslatedName: string;
  serverLocalizedName?: string;
  displayName: string;
  untranslatedDescription: string;
  displayDescription: string;
  applicationId: string;
  type: ApplicationCommandType;
  inputType: ApplicationCommandInputType;
  options?: ApplicationCommandOption[];
  rootCommand?: APIApplicationCommand;
  subCommandPath?: ApplicationCommandSubCommandPathPart[];
  nsfw?: boolean;
  integration_types?: number[];
  contexts?: number[] | null;
}

export interface ApplicationCommandSection {
  type: ApplicationCommandSectionType;
  id: string;
  name: string;
  icon?: string | null;
  application?: APIApplicationCommandApplication;
  botId?: string;
}

const toOption = (option: APIApplicationCommandOption): ApplicationCommandOption => {
  const record: ApplicationCommandOption = {
    ...option,
    choices: option.choices?.map((choice) => ({ ...choice, displayName: choice.name_localized ?? choice.name })),
    options: option.options?.map(toOption),
    serverLocalizedName: option.name_localized,
    displayName: option.name_localized ?? option.name,
    displayDescription: option.description_localized ?? option.description,
  };
  if (option.type === ApplicationCommandOptionType.CHANNEL && 'channel_types' in option)
    return { ...record, channelTypes: option.channel_types };
  if (
    (option.type === ApplicationCommandOptionType.NUMBER || option.type === ApplicationCommandOptionType.INTEGER) &&
    ('min_value' in option || 'max_value' in option)
  )
    return { ...record, minValue: option.min_value, maxValue: option.max_value };
  if (option.type === ApplicationCommandOptionType.STRING && ('min_length' in option || 'max_length' in option))
    return { ...record, minLength: option.min_length, maxLength: option.max_length };
  if (option.type === ApplicationCommandOptionType.ATTACHMENT && 'file_types' in option)
    return { ...record, fileTypes: option.file_types };
  return record;
};

const toCommand = (
  rootCommand: APIApplicationCommand,
  command: APIApplicationCommand | APIApplicationCommandOption,
  applicationId: string,
  subCommandPath?: ApplicationCommandSubCommandPathPart[],
): ApplicationCommand => {
  const names = (subCommandPath ?? []).map((part) => part.name);
  const displayNames = (subCommandPath ?? []).map((part) => part.displayName);
  return {
    version: rootCommand.version,
    guildId: rootCommand.guild_id,
    id: [rootCommand.id, ...names].join('\0'),
    untranslatedName: [rootCommand.name, ...names].join(' '),
    serverLocalizedName: command.name_localized,
    applicationId,
    type: rootCommand.type ?? ApplicationCommandType.CHAT,
    inputType: ApplicationCommandInputType.BOT,
    untranslatedDescription: command.description,
    options: command.options?.map(toOption),
    rootCommand,
    subCommandPath,
    displayName: [rootCommand.name_localized ?? rootCommand.name, ...displayNames].join(' '),
    displayDescription: command.description_localized ?? command.description,
    nsfw: rootCommand.nsfw,
    contexts: rootCommand.contexts,
    integration_types: rootCommand.integration_types,
  };
};

const flatten = (
  rootCommand: APIApplicationCommand,
  command: APIApplicationCommand | APIApplicationCommandOption,
  applicationId: string,
  subCommandPath?: ApplicationCommandSubCommandPathPart[],
): ApplicationCommand[] => {
  if ('id' in command) {
    if (command.options == null || command.options.length === 0)
      return [toCommand(rootCommand, command, applicationId, subCommandPath)];
  } else if (
    command.type !== ApplicationCommandOptionType.SUB_COMMAND &&
    command.type !== ApplicationCommandOptionType.SUB_COMMAND_GROUP &&
    (command.options == null || command.options.length === 0)
  )
    return [toCommand(rootCommand, command, applicationId, subCommandPath)];
  const commands: ApplicationCommand[] = [];
  if (command.options == null) return commands;
  const pathPart = (option: APIApplicationCommandOption) => ({
    name: option.name,
    type: option.type,
    displayName: option.name_localized ?? option.name,
  });
  const groups = command.options.filter((option) => option.type === ApplicationCommandOptionType.SUB_COMMAND_GROUP);
  for (const group of groups)
    commands.push(...flatten(rootCommand, group, applicationId, [...(subCommandPath ?? []), pathPart(group)]));
  const subCommands = command.options.filter((option) => option.type === ApplicationCommandOptionType.SUB_COMMAND);
  for (const subCommand of subCommands)
    commands.push(toCommand(rootCommand, subCommand, applicationId, [...(subCommandPath ?? []), pathPart(subCommand)]));
  if (groups.length === 0 && subCommands.length === 0)
    commands.push(toCommand(rootCommand, command, applicationId, subCommandPath));
  return commands;
};

/** API commands as the client's records: one per command, subcommand group and subcommand. */
export const buildApplicationCommands = (commands: APIApplicationCommand[]) =>
  commands.flatMap((command) => flatten(command, command, command.application_id));

/** An application as its section of the command picker (named after its bot, like the client). */
export const buildApplicationCommandSection = (
  application: APIApplicationCommandApplication,
): ApplicationCommandSection => ({
  type: ApplicationCommandSectionType.APPLICATION,
  id: application.id,
  name: application.bot?.username ?? application.name,
  icon: application.icon,
  application,
  botId: application.bot?.id,
});

export const BUILT_IN_SECTION: ApplicationCommandSection = {
  id: BuiltInSectionId.BUILT_IN,
  type: ApplicationCommandSectionType.BUILT_IN,
  name: 'Built-In',
};

/** The text after `/`: up to the first option (`name:`) and at most three words. */
export const parseCommandQuery = (query: string) => {
  const original = query;
  let text = query;
  let hasSpaceTerminator = false;
  const colon = text.indexOf(':');
  if (colon >= 0) {
    const space = text.lastIndexOf(' ', colon);
    if (space >= 0) {
      text = text.substring(0, space);
      hasSpaceTerminator = true;
    } else text = text.substring(0, colon);
  }
  const parts = text.split(' ', 4);
  if (parts.length > 3) {
    hasSpaceTerminator = true;
    parts.pop();
  }
  text = parts.join(' ');
  if (original.length > text.length || text.endsWith(' ')) {
    hasSpaceTerminator = true;
    text = text.trimEnd();
  }
  return { text, parts, hasSpaceTerminator };
};

// Whether the characters of `needle` appear in order in `haystack`.
const fuzzyMatch = (needle: string, haystack: string) => {
  if (needle.length > haystack.length) return false;
  if (needle.length === haystack.length) return needle === haystack;
  let from = 0;
  outer: for (const char of needle) {
    while (from < haystack.length) if (haystack[from++] === char) continue outer;
    return false;
  }
  return true;
};

const collator = new Intl.Collator(undefined, { sensitivity: 'base' });
const compareNames = (a: string, b: string) => collator.compare(a, b);

export const CommandScoreMethod = {
  NONE: 'none',
  APPLICATION_ONLY: 'application_only',
  COMMAND_ONLY: 'command_only',
  COMMAND_OR_APPLICATION: 'command_or_application',
} as const;
export type CommandScoreMethod = (typeof CommandScoreMethod)[keyof typeof CommandScoreMethod];

const scoreCommand = (command: ApplicationCommand, query: string, firstWord: string, rest: string) => {
  const name = command.untranslatedName.toLocaleLowerCase();
  const displayName = command.displayName.toLocaleLowerCase();
  if (name.startsWith(query) || displayName.startsWith(query)) return 0;
  if (
    (name.startsWith(firstWord) && name.split(' ').slice(1).join(' ').startsWith(rest)) ||
    (displayName.startsWith(firstWord) && displayName.split(' ').slice(1).join(' ').startsWith(rest))
  )
    return 1;
  if (name.includes(query) || displayName.includes(query)) return 2;
  let optionContains = false;
  for (const { name: optionName, serverLocalizedName } of command.options ?? []) {
    if (
      optionName.startsWith(query) ||
      `${name} ${optionName}`.startsWith(query) ||
      `${displayName} ${optionName}`.startsWith(query) ||
      (serverLocalizedName != null &&
        (serverLocalizedName.startsWith(query) ||
          `${name} ${serverLocalizedName}`.startsWith(query) ||
          `${displayName} ${serverLocalizedName}`.startsWith(query)))
    )
      return 3;
    if (optionName.includes(query) || serverLocalizedName?.includes(query)) optionContains = true;
  }
  if (optionContains) return 4;
  const description = command.untranslatedDescription.toLocaleLowerCase();
  const displayDescription = command.displayDescription.toLocaleLowerCase();
  if (description.includes(query) || displayDescription.includes(query)) return 7;
  if (fuzzyMatch(query, name) || fuzzyMatch(query, displayName)) return 9;
  for (const { name: optionName, serverLocalizedName } of command.options ?? [])
    if (fuzzyMatch(query, optionName) || (serverLocalizedName != null && fuzzyMatch(query, serverLocalizedName)))
      return 10;
  if (fuzzyMatch(query, description) || fuzzyMatch(query, displayDescription)) return 12;
  return undefined;
};

const scoreSection = (section: ApplicationCommandSection, query: string) => {
  const name = section.name.toLocaleLowerCase();
  if (name.startsWith(query)) return 5;
  if (name.includes(query)) return 6;
  if (section.application?.description?.toLocaleLowerCase().includes(query)) return 8;
  if (fuzzyMatch(query, name)) return 11;
  return undefined;
};

export interface ScoredApplicationCommand extends ApplicationCommand {
  score?: number;
  section?: ApplicationCommandSection;
}

export interface ApplicationCommandSectionResult {
  section: ApplicationCommandSection;
  data: ScoredApplicationCommand[];
}

/**
 * The client's command index query: sections (by name) with their commands, and every command in one list. With a
 * query and a score method, commands are matched and scored like the client (names, then options, descriptions,
 * then fuzzy matches) and the flat list is ordered by score, then name.
 */
export const queryApplicationCommands = ({
  commands,
  sections,
  text,
  scoreMethod = CommandScoreMethod.NONE,
  allowEmptySections = false,
}: {
  commands: ApplicationCommand[];
  sections: ApplicationCommandSection[];
  text?: string;
  scoreMethod?: CommandScoreMethod;
  allowEmptySections?: boolean;
}) => {
  const query = text?.toLowerCase();
  const splitQuery = query?.split(' ');
  const results: ApplicationCommandSectionResult[] = [];
  for (const section of sections) {
    const sectionCommands = commands.filter((command) => command.applicationId === section.id);
    let data: ScoredApplicationCommand[];
    if (scoreMethod !== CommandScoreMethod.NONE && query != null && splitQuery != null) {
      data = [];
      const sectionScore =
        scoreMethod === CommandScoreMethod.APPLICATION_ONLY || scoreMethod === CommandScoreMethod.COMMAND_OR_APPLICATION
          ? scoreSection(section, query)
          : undefined;
      const firstWord = splitQuery[0];
      const rest = splitQuery.slice(1).join(' ');
      for (const command of sectionCommands) {
        let score =
          scoreMethod === CommandScoreMethod.COMMAND_ONLY || scoreMethod === CommandScoreMethod.COMMAND_OR_APPLICATION
            ? scoreCommand(command, query, firstWord, rest)
            : undefined;
        if (score === undefined || (sectionScore !== undefined && sectionScore < score)) score = sectionScore;
        if (score !== undefined) data.push({ ...command, score });
      }
    } else data = [...sectionCommands];
    if (data.length === 0 && !allowEmptySections) continue;
    if (scoreMethod === CommandScoreMethod.NONE || scoreMethod === CommandScoreMethod.APPLICATION_ONLY)
      data.sort((a, b) => compareNames(a.displayName, b.displayName));
    results.push({ section, data });
  }
  results.sort((a, b) => {
    if (scoreMethod === CommandScoreMethod.APPLICATION_ONLY) {
      const scoreA = a.data[0]?.score ?? Number.MAX_VALUE;
      const scoreB = b.data[0]?.score ?? Number.MAX_VALUE;
      if (scoreA !== scoreB) return scoreA - scoreB;
    }
    return compareNames(a.section.name, b.section.name);
  });
  const flat = results.flatMap((result) => result.data.map((command) => ({ ...command, section: result.section })));
  if (scoreMethod === CommandScoreMethod.COMMAND_ONLY || scoreMethod === CommandScoreMethod.COMMAND_OR_APPLICATION)
    flat.sort((a, b) => {
      const scoreA = a.score ?? 0;
      const scoreB = b.score ?? 0;
      if (scoreA !== scoreB) return scoreA - scoreB;
      return compareNames(a.displayName, b.displayName);
    });
  return { commands: flat, descriptors: results.map((result) => result.section), sectionedCommands: results };
};

/** Rows the picker shows while commands load. */
export const createPlaceholderCommands = (count: number): ApplicationCommand[] =>
  Array.from({ length: count }, (_, index) => ({
    type: ApplicationCommandType.CHAT,
    inputType: ApplicationCommandInputType.PLACEHOLDER,
    id: `placeholder-${index}`,
    untranslatedName: '',
    displayName: '',
    untranslatedDescription: '',
    displayDescription: '',
    applicationId: '',
  }));

/** A part of an option's value: text, or the pill a mention or emoji became. */
export type CommandOptionValuePart =
  | { type: 'text'; text: string }
  | { type: 'textMention'; text: string }
  | { type: 'userMention'; userId: string }
  | { type: 'channelMention'; channelId: string }
  | { type: 'roleMention'; roleId: string }
  | { type: 'emoji'; name: string; surrogate: string }
  | { type: 'customEmoji'; emojiId: string; name: string; animated: boolean };

export type CommandOptionValues = Record<string, CommandOptionValuePart[]>;

/** An option's value as text, mentions in message syntax. */
export const getCommandOptionText = (values: CommandOptionValues, name: string) => {
  let text = '';
  for (const part of values[name] ?? [])
    switch (part.type) {
      case 'text':
      case 'textMention':
        text += part.text;
        break;
      case 'userMention':
        text += `<@${part.userId}>`;
        break;
      case 'channelMention':
        text += `<#${part.channelId}>`;
        break;
      case 'roleMention':
        text += `<@&${part.roleId}>`;
        break;
      case 'emoji':
        text += part.surrogate;
        break;
      case 'customEmoji':
        text += `<${part.animated ? 'a' : ''}:${part.name.replace(/:/g, '').split('~')[0]}:${part.emojiId}>`;
    }
  return text;
};

export const BOOLEAN_CHOICES: ApplicationCommandOptionChoice[] = [
  { name: 'True', displayName: 'True', value: 'true' },
  { name: 'False', displayName: 'False', value: 'false' },
];

/** The error an option shows when its value doesn't fit its type. */
export const getOptionTypeError = (option: ApplicationCommandOption) => {
  if (option.choices != null) return 'Not a valid choice.';
  switch (option.type) {
    case ApplicationCommandOptionType.BOOLEAN:
      return 'Pick either true or false.';
    case ApplicationCommandOptionType.CHANNEL:
      return 'Not a valid channel.';
    case ApplicationCommandOptionType.INTEGER:
      return 'Input a valid integer.';
    case ApplicationCommandOptionType.NUMBER:
      return 'Input a valid number.';
    case ApplicationCommandOptionType.ROLE:
      return 'Not a valid role.';
    case ApplicationCommandOptionType.USER:
      return 'Not a valid user.';
    case ApplicationCommandOptionType.MENTIONABLE:
      return 'Not a valid user or role.';
    default:
      return 'Not a valid value.';
  }
};

export interface CommandOptionValidationResult {
  success: boolean;
  error?: string;
}

export interface CommandOptionValidationContext {
  /** Choices the autocomplete resolver returned for the option's current text. */
  autocompleteChoices?: ApplicationCommandOptionChoice[] | null;
  /** Typed text as a mention: the user, role or channel it names, if any. */
  resolveMention?: (text: string) => CommandOptionValuePart | null;
  /** The file attached to the option, if any. */
  getUpload?: () => { filename: string } | null | undefined;
}

const SNOWFLAKE_RE = /^\d{17,19}$/;
const formatNumber = (value: number) => value.toLocaleString('en-US', { useGrouping: false });

const checkRange = (value: number, option: ApplicationCommandOption): CommandOptionValidationResult => {
  const { minValue, maxValue } = option;
  if ((minValue != null && value < minValue) || (maxValue != null && value > maxValue)) {
    if (maxValue != null && minValue != null)
      return {
        success: false,
        error: `Enter a number between ${formatNumber(minValue)} and ${formatNumber(maxValue)}.`,
      };
    if (minValue != null)
      return { success: false, error: `Enter a number greater than or equal to ${formatNumber(minValue)}.` };
    if (maxValue != null)
      return { success: false, error: `Enter a number less than or equal to ${formatNumber(maxValue)}.` };
  }
  return { success: true };
};

const findChoiceByName = (choices: ApplicationCommandOptionChoice[], text: string) =>
  choices.find((choice) => choice.displayName === text || choice.name === text);

const findNumericChoice = (choices: ApplicationCommandOptionChoice[], text: string) =>
  choices.find((choice) => choice.displayName === text || String(choice.value) === text);

const isRoleLike = (part: CommandOptionValuePart) =>
  part.type === 'roleMention' || (part.type === 'textMention' && part.text === '@everyone');

const VALIDATORS: Record<
  ApplicationCommandOptionType,
  (
    part: CommandOptionValuePart,
    option: ApplicationCommandOption,
    context: CommandOptionValidationContext,
  ) => CommandOptionValidationResult
> = {
  [ApplicationCommandOptionType.SUB_COMMAND]: () => ({ success: false }),
  [ApplicationCommandOptionType.SUB_COMMAND_GROUP]: () => ({ success: false }),
  [ApplicationCommandOptionType.BOOLEAN]: (part) => {
    if (part.type !== 'text') return { success: false };
    const text = part.text.trim().toLowerCase();
    return { success: text === 'true' || text === 'false' };
  },
  [ApplicationCommandOptionType.STRING]: (part, option, context) => {
    let text: string;
    if (part.type === 'emoji') text = part.surrogate;
    else if (part.type === 'text') text = part.text.trim();
    else return { success: false };
    if (option.choices != null) return { success: findChoiceByName(option.choices, text) != null };
    if (option.autocomplete && context.autocompleteChoices?.some((choice) => choice.displayName === text))
      return { success: true };
    const { minLength, maxLength } = option;
    if ((minLength !== undefined && text.length < minLength) || (maxLength !== undefined && text.length > maxLength)) {
      if (maxLength !== undefined && minLength !== undefined && minLength === maxLength)
        return { success: false, error: `Enter ${formatNumber(minLength)} characters.` };
      if (maxLength !== undefined && minLength !== undefined)
        return {
          success: false,
          error: `Enter between ${formatNumber(minLength)} and ${formatNumber(maxLength)} characters.`,
        };
      if (minLength !== undefined)
        return { success: false, error: `Enter ${formatNumber(minLength)} or more characters.` };
      if (maxLength !== undefined)
        return { success: false, error: `Enter ${formatNumber(maxLength)} or fewer characters.` };
    }
    return { success: true };
  },
  [ApplicationCommandOptionType.INTEGER]: (part, option, context) => {
    const text = part.type === 'text' ? part.text.trim() : null;
    if (text == null || text.length === 0) return { success: false };
    if (option.choices != null) return { success: findNumericChoice(option.choices, text) != null };
    if (option.autocomplete && context.autocompleteChoices?.some((choice) => choice.displayName === text))
      return { success: true };
    const value = Number(text.replace(/,/g, ''));
    return isNaN(value) || !Number.isInteger(value) || !Number.isSafeInteger(value)
      ? { success: false }
      : checkRange(value, option);
  },
  [ApplicationCommandOptionType.NUMBER]: (part, option, context) => {
    const text = part.type === 'text' ? part.text.trim() : null;
    if (text == null || text.length === 0) return { success: false };
    if (option.choices != null) return { success: findNumericChoice(option.choices, text) != null };
    if (option.autocomplete && context.autocompleteChoices?.some((choice) => choice.displayName === text))
      return { success: true };
    const value = Number(text.replace(/,/g, ''));
    return isNaN(value) || value > Number.MAX_SAFE_INTEGER || value < Number.MIN_SAFE_INTEGER
      ? { success: false }
      : checkRange(value, option);
  },
  [ApplicationCommandOptionType.USER]: (part, _option, context) => {
    if (part.type !== 'text') return { success: part.type === 'userMention' };
    if (SNOWFLAKE_RE.test(part.text.trim())) return { success: true };
    return { success: context.resolveMention?.(part.text)?.type === 'userMention' };
  },
  [ApplicationCommandOptionType.CHANNEL]: (part, _option, context) => {
    if (part.type !== 'text') return { success: part.type === 'channelMention' };
    if (SNOWFLAKE_RE.test(part.text.trim())) return { success: true };
    return { success: context.resolveMention?.(part.text)?.type === 'channelMention' };
  },
  [ApplicationCommandOptionType.ROLE]: (part, _option, context) => {
    if (part.type !== 'text') return { success: isRoleLike(part) };
    if (SNOWFLAKE_RE.test(part.text.trim())) return { success: true };
    return { success: context.resolveMention?.(part.text)?.type === 'roleMention' };
  },
  [ApplicationCommandOptionType.MENTIONABLE]: (part, _option, context) => {
    if (part.type !== 'text') return { success: part.type === 'userMention' || isRoleLike(part) };
    if (SNOWFLAKE_RE.test(part.text.trim())) return { success: true };
    const resolved = context.resolveMention?.(part.text);
    return { success: resolved != null && (resolved.type === 'userMention' || isRoleLike(resolved)) };
  },
  [ApplicationCommandOptionType.ATTACHMENT]: (part, _option, context) => {
    if (part.type !== 'text') return { success: false };
    const upload = context.getUpload?.();
    return { success: upload != null && upload.filename === part.text };
  },
};

/** Checks an option's value like the client before the option bar and the send show it as valid. */
export const validateCommandOption = ({
  option,
  content,
  allowEmptyValues,
  context = {},
}: {
  option: ApplicationCommandOption;
  content: CommandOptionValuePart[] | null;
  allowEmptyValues: boolean;
  context?: CommandOptionValidationContext;
}): CommandOptionValidationResult => {
  const text = content != null ? getCommandOptionText({ content }, 'content').trim() : '';
  if (content == null)
    return option.required ? { success: false, error: 'This option is required. Specify a value.' } : { success: true };
  if (text === '')
    return allowEmptyValues
      ? { success: true }
      : option.required
        ? { success: false, error: 'This option is required. Specify a value.' }
        : { success: false, error: getOptionTypeError(option) };
  const part: CommandOptionValuePart = content.length > 1 ? { type: 'text', text } : content[0];
  const result = VALIDATORS[option.type](part, option, context);
  if (!result.success && result.error == null) result.error = getOptionTypeError(option);
  return result;
};

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const scoreChoice = (name: string, query: string, exact: RegExp, contains: RegExp) => {
  if (exact.test(name)) return name.toLocaleLowerCase() === query ? 10 : 7;
  if (contains.test(name)) return 5;
  if (query.split(/(?:,| )+/).every((word) => new RegExp(escapeRegExp(word), 'i').test(name))) return 3;
  if (fuzzyMatch(query, name)) return 1;
  return 0;
};

/** Choices that match the typed text, best first (the client's choice search). */
export const queryChoices = (query: string, choices: ApplicationCommandOptionChoice[]) => {
  const lower = query.toLocaleLowerCase();
  const exact = new RegExp(`^${escapeRegExp(lower)}`, 'i');
  const contains = new RegExp(escapeRegExp(lower), 'i');
  return choices
    .map((choice, index) => ({
      choice,
      index,
      score: scoreChoice(choice.displayName.toLocaleLowerCase(), lower, exact, contains),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((entry) => entry.choice);
};

/** An option value in the API's interaction shape (`{ name, type, value }`). */
export interface APIApplicationCommandInteractionDataOption {
  name: string;
  type: ApplicationCommandOptionType;
  value?: string | number | boolean;
  options?: APIApplicationCommandInteractionDataOption[];
  focused?: boolean;
}

const mentionId = (part: CommandOptionValuePart | undefined) =>
  part?.type === 'userMention'
    ? part.userId
    : part?.type === 'roleMention'
      ? part.roleId
      : part?.type === 'channelMention'
        ? part.channelId
        : null;

const toInteractionValue = (
  option: ApplicationCommandOption,
  content: CommandOptionValuePart[],
  autocompleteChoices?: ApplicationCommandOptionChoice[] | null,
): string | number | boolean => {
  const text = getCommandOptionText({ content }, 'content').trim();
  const choices = option.choices ?? (option.autocomplete ? autocompleteChoices : null);
  const choice = choices?.find((entry) => entry.displayName === text || String(entry.value) === text);
  if (choice != null) return choice.value;
  switch (option.type) {
    case ApplicationCommandOptionType.INTEGER:
    case ApplicationCommandOptionType.NUMBER:
      return Number(text.replace(/,/g, ''));
    case ApplicationCommandOptionType.BOOLEAN:
      return text.toLowerCase() === 'true';
    case ApplicationCommandOptionType.USER:
    case ApplicationCommandOptionType.CHANNEL:
    case ApplicationCommandOptionType.ROLE:
    case ApplicationCommandOptionType.MENTIONABLE:
      return mentionId(content.find((part) => part.type !== 'text')) ?? text;
    default:
      return text;
  }
};

/**
 * The command's option values as the API's interaction options, nested under its subcommand and group like the
 * interaction payload the client sends. An attachment option's value is the id its file has in `attachmentIds`
 * (options without a file are left out).
 */
export const toInteractionOptions = (
  command: ApplicationCommand,
  values: CommandOptionValues,
  getAutocompleteChoices?: (optionName: string) => ApplicationCommandOptionChoice[] | null | undefined,
  attachmentIds?: Record<string, string>,
): APIApplicationCommandInteractionDataOption[] => {
  let options: APIApplicationCommandInteractionDataOption[] = [];
  for (const option of command.options ?? []) {
    if (option.type === ApplicationCommandOptionType.ATTACHMENT) {
      const id = attachmentIds?.[option.name];
      if (id != null && option.name in values) options.push({ name: option.name, type: option.type, value: id });
      continue;
    }
    const content = values[option.name];
    if (content == null || getCommandOptionText(values, option.name).trim() === '') continue;
    options.push({
      name: option.name,
      type: option.type,
      value: toInteractionValue(option, content, getAutocompleteChoices?.(option.name)),
    });
  }
  for (const part of [...(command.subCommandPath ?? [])].reverse())
    options = [{ name: part.name, type: part.type, options }];
  return options;
};
