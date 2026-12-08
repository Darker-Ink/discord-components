import { memo } from 'react';
import clsx from 'clsx';
import { Clickable, Text, Tooltip } from '@discord-mana/components';
import { CircleXIcon } from '@discord-mana/icons';
import type {
  ApplicationCommand,
  ApplicationCommandOption,
  ApplicationCommandSection,
} from '../../core/applicationCommands';
import type { ApplicationCommandOptionState } from '../../core/applicationCommandStore';
import { ApplicationCommandSectionIcon } from './ApplicationCommandSectionIcon';
import styles from './ApplicationCommandBar.module.css';
import closeStyles from './ChannelTextAreaBarCloseButton.module.css';
import iconStyles from './ApplicationCommandIcon.module.css';

export interface ChannelTextAreaBarCloseButtonProps {
  onClick: () => void;
  'aria-label': string;
}

/** The close button at the end of a bar above the chat input. */
export const ChannelTextAreaBarCloseButton = ({
  onClick,
  'aria-label': ariaLabel,
}: ChannelTextAreaBarCloseButtonProps) => (
  <Clickable className={closeStyles.closeButton} onClick={onClick} aria-label={ariaLabel}>
    <CircleXIcon size="md" color="currentColor" className={closeStyles.closeIcon} />
  </Clickable>
);

ChannelTextAreaBarCloseButton.displayName = 'ChannelTextAreaBarCloseButton';

export interface ApplicationCommandBarProps {
  className?: string;
  activeCommand: ApplicationCommand | null;
  activeOption: ApplicationCommandOption | null;
  optionStates: Record<string, ApplicationCommandOptionState>;
  onClose: () => void;
}

/**
 * The bar above the chat input while a command is picked: the command (or the option being filled) and its
 * description, or why the option's value isn't valid.
 */
export const ApplicationCommandBar = ({
  className,
  activeCommand,
  activeOption,
  optionStates,
  onClose,
}: ApplicationCommandBarProps) => {
  if (activeCommand == null) return null;
  let name: string;
  let description: string;
  let error: string | null | undefined;
  if (activeOption != null) {
    const result = optionStates[activeOption.name]?.lastValidationResult;
    name = activeOption.displayName;
    description = activeOption.displayDescription;
    error = result?.success ? null : result?.error;
  } else {
    name = `/${activeCommand.displayName}`;
    description = activeCommand.displayDescription;
    error = null;
  }
  return (
    <div className={clsx(className, styles.bar)}>
      <div className={styles.commandInfo}>
        <Text variant="body-md/semibold" color="interactive-text-active" tag="span">
          {name}
        </Text>
        {error != null ? (
          <span className={styles.error}>{error}</span>
        ) : (
          <span className={styles.description}>{description}</span>
        )}
      </div>
      <div className={styles.actions}>
        <ChannelTextAreaBarCloseButton onClick={onClose} aria-label="Close" />
      </div>
    </div>
  );
};

ApplicationCommandBar.displayName = 'ApplicationCommandBar';

export interface ApplicationCommandIconProps {
  className?: string;
  command: ApplicationCommand;
  section: ApplicationCommandSection | null;
}

/** The picked command's application icon, in place of the attach button. */
export const ApplicationCommandIcon = memo(({ className, section }: ApplicationCommandIconProps) => {
  return (
    <div className={clsx(className, iconStyles.wrapper)}>
      <div className={iconStyles.icon}>
        {section != null ? (
          <Tooltip __unsupportedReactNodeAsText={section.name} position="top">
            <ApplicationCommandSectionIcon section={section} width={24} height={24} />
          </Tooltip>
        ) : null}
      </div>
    </div>
  );
});

ApplicationCommandIcon.displayName = 'ApplicationCommandIcon';
