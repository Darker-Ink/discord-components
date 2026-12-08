import type { ReactNode } from 'react';
import { DenyIcon } from '@discord-mana/icons';
import { Stack } from '../Stack';
import { Switch } from '../Switch';
import { Text } from '../Text';
import { PermissionOverwriteField } from './PermissionOverwriteToggle';
import type { PermissionOverwriteValue } from './types';

interface PermissionRowBaseProps {
  title: string;
  description?: ReactNode;
  /**
   * Disables the row. A string also explains why under the row and puts the client's deny icon before the
   * title, the way Discord marks permissions you can't grant.
   */
  disabled?: boolean | string;
}

export interface RolePermissionRowProps extends PermissionRowBaseProps {
  type?: 'role';
  value?: boolean;
  onChange?: (value: boolean) => void;
}

export interface OverwritePermissionRowProps extends PermissionRowBaseProps {
  type: 'overwrite';
  value?: PermissionOverwriteValue;
  onChange?: (value: PermissionOverwriteValue) => void;
}

export type PermissionRowProps = RolePermissionRowProps | OverwritePermissionRowProps;

/** One permission: a switch for a role, or the deny / passthrough / allow toggle for a channel overwrite. */
export const PermissionRow = (props: PermissionRowProps) => {
  const { title, description, disabled } = props;
  const reason = typeof disabled === 'string' && disabled !== '' ? disabled : null;
  const icon = reason != null ? DenyIcon : undefined;
  return (
    <Stack gap={8}>
      {props.type === 'overwrite' ? (
        <PermissionOverwriteField
          label={title}
          permissionName={title}
          description={description}
          icon={icon}
          disabled={!!disabled}
          value={props.value ?? 'passthrough'}
          onChange={props.onChange}
        />
      ) : (
        <Switch
          label={title}
          description={description}
          icon={icon}
          disabled={!!disabled}
          checked={props.value ?? false}
          onChange={props.onChange}
        />
      )}
      {reason != null && (
        <Text variant="body-xs/medium" color="text-feedback-critical">
          {reason}
        </Text>
      )}
    </Stack>
  );
};

PermissionRow.displayName = 'PermissionRow';
