import type { MouseEvent, ReactNode } from 'react';
import { TextButton } from '../TextButton';
import { Tooltip } from '../Tooltip';
import styles from './RolePermissions.module.css';

export interface ClearPermissionsButtonProps {
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  /** Shown on hover, e.g. why the permissions can't be cleared. */
  tooltip?: string | null;
  text?: ReactNode;
}

/**
 * The "Clear permissions" text button at the top right of a role's permission list. It's positioned against
 * the list, so render it inside `PermissionsList` (pass `onClear`) or another `position: relative` box.
 */
export const ClearPermissionsButton = ({
  onClick,
  disabled,
  tooltip,
  text = 'Clear permissions',
}: ClearPermissionsButtonProps) => (
  <Tooltip text={tooltip ?? null} position="top">
    <div className={styles.clearButtonWrapper}>
      <TextButton variant="primary" textVariant="body-sm/semibold" onClick={onClick} disabled={disabled} text={text} />
    </div>
  </Tooltip>
);

ClearPermissionsButton.displayName = 'ClearPermissionsButton';
