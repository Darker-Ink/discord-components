import { Fragment, type ReactNode } from 'react';
import { Divider } from '../Divider';
import { FieldSet } from '../FieldSet';
import { PermissionRow } from './PermissionRow';
import type {
  Permission,
  PermissionChangeHandler,
  PermissionOverwriteValue,
  PermissionRender,
  PermissionsFormType,
  PermissionValue,
  PermissionValues,
} from './types';

export interface PermissionsFormProps {
  /** The section heading. */
  title?: ReactNode;
  description?: ReactNode;
  permissions: Permission[];
  /** Each permission's value by id: booleans for a role, `'deny' | 'passthrough' | 'allow'` for an overwrite. */
  values?: PermissionValues;
  type?: PermissionsFormType;
  onChange?: PermissionChangeHandler;
  /** Disables every row, as when the role is above your highest role. */
  locked?: boolean;
  permissionRender?: PermissionRender;
  className?: string;
}

const isOverwriteValue = (value: unknown): value is PermissionOverwriteValue =>
  value === 'deny' || value === 'passthrough' || value === 'allow';

// The client trims string descriptions before rendering them.
const trim = (node: ReactNode) => (typeof node === 'string' ? node.trim() : node);

export const getRoleValue = (value: PermissionValue | undefined) => value === true || value === 'allow';

export const getOverwriteValue = (value: PermissionValue | undefined): PermissionOverwriteValue =>
  isOverwriteValue(value) ? value : 'passthrough';

/** A section of permissions under a heading, with a divider between rows. */
export const PermissionsForm = ({
  title,
  description,
  permissions,
  values,
  type = 'role',
  onChange,
  locked,
  permissionRender,
  className,
}: PermissionsFormProps) => (
  <div className={className}>
    <FieldSet label={title} description={trim(description) ?? undefined}>
      {permissions.map((permission, index) => {
        const rendered = permissionRender?.(permission);
        const reason = rendered != null && rendered !== false ? rendered : permission.disabled;
        const disabled = typeof reason === 'string' && reason !== '' ? reason : !!(locked || reason);
        const value = values?.[permission.id];
        return (
          <Fragment key={permission.id}>
            {index > 0 && <Divider />}
            {type === 'overwrite' ? (
              <PermissionRow
                type="overwrite"
                title={permission.title}
                description={trim(permission.description)}
                disabled={disabled}
                value={getOverwriteValue(value)}
                onChange={(next) => onChange?.(permission.id, next, permission)}
              />
            ) : (
              <PermissionRow
                title={permission.title}
                description={trim(permission.description)}
                disabled={disabled}
                value={getRoleValue(value)}
                onChange={(next) => onChange?.(permission.id, next, permission)}
              />
            )}
          </Fragment>
        );
      })}
    </FieldSet>
  </div>
);

PermissionsForm.displayName = 'PermissionsForm';
