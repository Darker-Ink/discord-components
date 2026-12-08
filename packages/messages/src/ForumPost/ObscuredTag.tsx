import clsx from 'clsx';
import { EyeIcon, ImageWarningIcon } from '@discord-mana/icons';
import { ObscureReason } from '../media/constants';
import styles from './ObscuredTag.module.css';

export interface ObscuredTagProps {
  obscureReason: ObscureReason | null;
  iconClassName?: string;
}

/** The icon over obscured media in post cards: an eye for spoilers, a warning for sensitive content. */
export const ObscuredTag = ({ obscureReason, iconClassName }: ObscuredTagProps) => {
  switch (obscureReason) {
    case ObscureReason.EXPLICIT_CONTENT:
    case ObscureReason.GORE_CONTENT:
    case ObscureReason.SELF_HARM_CONTENT:
      return <ImageWarningIcon className={clsx(iconClassName, styles.obscuredIcon)} color="white" />;
    case ObscureReason.SPOILER:
      return <EyeIcon size="md" color="currentColor" className={iconClassName} />;
    default:
      return null;
  }
};

ObscuredTag.displayName = 'ObscuredTag';
