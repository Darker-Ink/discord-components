import type { ReactNode } from 'react';
import { CircleErrorIcon } from '@discord-mana/icons';
import { Text } from '../Text';

export interface PermissionWarningProps {
  children?: ReactNode;
}

/** The red warning the client puts inside a permission's description, e.g. when a recommended permission is denied. */
export const PermissionWarning = ({ children }: PermissionWarningProps) => (
  <Text
    color="text-feedback-critical"
    style={{ display: 'flex', gap: '4px', margin: '8px 0 4px 0', alignItems: 'center' }}
    variant="body-sm/normal"
  >
    <CircleErrorIcon size="custom" color="currentColor" width={14} height={14} />
    {children}
  </Text>
);

PermissionWarning.displayName = 'PermissionWarning';
