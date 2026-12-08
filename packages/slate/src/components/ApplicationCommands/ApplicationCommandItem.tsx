import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Clickable, Heading, Text, Tooltip } from '@discord-mana/components';
import type {
  ApplicationCommand,
  ApplicationCommandOption,
  ApplicationCommandSection,
} from '../../core/applicationCommands';
import type { ApplicationCommandOptionState } from '../../core/applicationCommandStore';
import { useEditorContext } from '../../core/context';
import { ApplicationCommandSectionIcon } from './ApplicationCommandSectionIcon';
// The row's own classes come after the autocomplete row's, which they override.
import rowStyles from '../Autocomplete/AutocompleteRow.module.css';
import styles from './ApplicationCommandItem.module.css';
import optionStyles from './ApplicationCommandOptionName.module.css';
import placeholderStyles from './ApplicationCommandItemPlaceholder.module.css';

// A command in the picker: its icon, `/name`, option hints and description, and the application it's from.

export interface ApplicationCommandOptionNameProps {
  name: string;
  className?: string;
  state?: ApplicationCommandOptionState | null;
  isInline?: boolean;
  onClick?: (name: string) => void;
}

/** An option's name as a small pill: highlighted while active, faded once set, red when invalid. */
export const ApplicationCommandOptionName = ({
  name,
  className,
  state,
  isInline,
  onClick,
}: ApplicationCommandOptionNameProps) => {
  let stateClassName: string | null = null;
  if (state?.isActive && !isInline) stateClassName = optionStyles.active;
  else if (state?.lastValidationResult?.success === false) stateClassName = optionStyles.error;
  else if (state?.hasValue && !isInline) stateClassName = optionStyles.set;
  const pill = (
    <Text
      variant={isInline ? 'body-md/normal' : 'body-sm/normal'}
      color="text-strong"
      className={clsx(optionStyles.option, { [optionStyles.inline]: isInline }, stateClassName, className)}
    >
      {name + (isInline ? ':' : '')}
    </Text>
  );
  return onClick == null ? (
    pill
  ) : (
    <Clickable className={optionStyles.clickable} onClick={() => onClick(name)}>
      {pill}
    </Clickable>
  );
};

ApplicationCommandOptionName.displayName = 'ApplicationCommandOptionName';

interface ApplicationCommandOptionsProps {
  command: ApplicationCommand;
  optionStates?: Record<string, ApplicationCommandOptionState> | null;
  onOptionClick?: (name: string) => void;
}

const renderOption = (
  option: ApplicationCommandOption,
  state: ApplicationCommandOptionState | undefined,
  onClick?: (name: string) => void,
) => (
  <ApplicationCommandOptionName
    key={option.name}
    className={styles.option}
    name={option.displayName}
    state={state}
    onClick={onClick}
  />
);

/** The required options' names, then the optional ones that are set and a count of the rest. */
const ApplicationCommandOptions = ({ command, optionStates, onOptionClick }: ApplicationCommandOptionsProps) => {
  const { requiredOptions, setOptionalOptions, unsetOptionalOptions } = useMemo(() => {
    const required = command.options?.filter((option) => option.required) ?? [];
    const optional = command.options?.filter((option) => !option.required) ?? [];
    return {
      requiredOptions: required,
      setOptionalOptions: optional.filter((option) => optionStates?.[option.name]?.hasValue),
      unsetOptionalOptions: optional.filter((option) => !optionStates?.[option.name]?.hasValue),
    };
  }, [command.options, optionStates]);
  const optionalNames = (
    <div className={styles.optionalNames}>
      {unsetOptionalOptions.map((option) => (
        <Text key={option.name} variant="body-sm/normal">
          {option.displayName}
        </Text>
      ))}
    </div>
  );
  const optionalHeader =
    setOptionalOptions.length > 0 ? (
      <>
        <Heading className={styles.optionalHeader} variant="body-xs/semibold">
          Optional
        </Heading>
        {setOptionalOptions.map((option) => renderOption(option, optionStates?.[option.name], onOptionClick))}
      </>
    ) : null;
  const optionalCount =
    unsetOptionalOptions.length > 0 ? (
      <Tooltip __unsupportedReactNodeAsText={optionalNames} delay={200}>
        <Text className={styles.optionalCount} color="text-muted" variant="body-sm/normal">
          {setOptionalOptions.length === 0
            ? `+${unsetOptionalOptions.length} optional`
            : `+${unsetOptionalOptions.length} more`}
        </Text>
      </Tooltip>
    ) : null;
  return (
    <>
      {requiredOptions.map((option) => renderOption(option, optionStates?.[option.name], onOptionClick))}
      {optionalHeader != null || optionalCount != null ? (
        <div className={styles.optionals}>
          {optionalHeader}
          {optionalCount}
        </div>
      ) : null}
    </>
  );
};

ApplicationCommandOptions.displayName = 'ApplicationCommandOptions';

export interface ApplicationCommandItemProps {
  command: ApplicationCommand;
  section?: ApplicationCommandSection | null;
  activeOptionName?: string | null;
  showOptions?: boolean;
  showImage?: boolean;
  optionStates?: Record<string, ApplicationCommandOptionState> | null;
  onOptionClick?: (name: string) => void;
  isSelectable?: boolean;
}

/** A command row's content. */
export const ApplicationCommandItem = ({
  command,
  activeOptionName,
  showOptions,
  showImage,
  optionStates,
  onOptionClick,
  section,
  isSelectable = true,
}: ApplicationCommandItemProps) => {
  const { resolvers } = useEditorContext();
  const activeOption = useMemo(
    () => command.options?.find((option) => option.name === activeOptionName),
    [activeOptionName, command],
  );
  const activeState = activeOptionName != null ? optionStates?.[activeOptionName] : null;
  const error =
    activeState != null && activeState.lastValidationResult?.success === false
      ? (activeState.lastValidationResult.error ?? '')
      : null;
  const botNick = section?.botId != null ? resolvers.resolveMember?.(section.botId)?.nick : undefined;
  return (
    <div className={clsx(styles.wrapper, isSelectable ? null : styles.disabled)}>
      {showImage && section != null ? (
        <ApplicationCommandSectionIcon className={styles.image} section={section} width={32} height={32} />
      ) : null}
      <div className={styles.infoWrapper}>
        <div className={styles.usageWrapper}>
          <Text
            className={clsx(styles.title, rowStyles.autocompleteRowHeading)}
            color="interactive-text-active"
            variant="body-md/normal"
          >
            {'/' + command.displayName}
          </Text>
          {showOptions ? (
            <ApplicationCommandOptions command={command} optionStates={optionStates} onOptionClick={onOptionClick} />
          ) : null}
        </div>
        <Text
          className={clsx(
            clsx(styles.description, error != null ? styles.error : null),
            rowStyles.autocompleteRowSubheading,
          )}
          color="interactive-text-default"
          variant="body-xs/normal"
        >
          {error ?? activeOption?.displayDescription ?? command.displayDescription}
        </Text>
      </div>
      <Text
        className={clsx(styles.source, rowStyles.autocompleteRowContentSecondary)}
        color="interactive-text-default"
        variant="body-xs/normal"
      >
        {botNick ?? section?.name}
      </Text>
    </div>
  );
};

ApplicationCommandItem.displayName = 'ApplicationCommandItem';

const toRem = (px: number) => `${px / 16}rem`;

const random = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

/** A loading command row: gray bars in place of the name, description and application. */
export const ApplicationCommandItemPlaceholder = ({ showImage }: { showImage?: boolean }) => {
  const [{ usageWidth, descriptionWidth, sourceWidth }] = useState(() => ({
    usageWidth: random(60, 120),
    descriptionWidth: random(200, 600),
    sourceWidth: random(45, 90),
  }));
  return (
    <div className={placeholderStyles.wrapper}>
      {showImage ? <div className={placeholderStyles.image} /> : null}
      <div className={placeholderStyles.infoWrapper}>
        <div style={{ maxWidth: toRem(usageWidth) }} className={placeholderStyles.usageWrapper} />
        <div style={{ maxWidth: toRem(descriptionWidth) }} className={placeholderStyles.description} />
      </div>
      <div style={{ width: toRem(sourceWidth) }} className={placeholderStyles.source} />
    </div>
  );
};

ApplicationCommandItemPlaceholder.displayName = 'ApplicationCommandItemPlaceholder';
