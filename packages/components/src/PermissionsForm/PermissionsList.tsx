import { useMemo, type MouseEvent } from 'react';
import clsx from 'clsx';
import { Button } from '../Button';
import { ClearPermissionsButton } from './ClearPermissionsButton';
import { PermissionsEmptyState } from './PermissionsEmptyState';
import { PermissionsForm } from './PermissionsForm';
import { filterPermissionSections, groupPermissions } from './permissionSections';
import type {
  Permission,
  PermissionChangeHandler,
  PermissionRender,
  PermissionSection,
  PermissionsFormType,
  PermissionValues,
} from './types';
import channelStyles from './ChannelPermissions.module.css';
import roleStyles from './RolePermissions.module.css';

export interface PermissionsListProps {
  sections?: PermissionSection[];
  /** A flat list, grouped into sections by each permission's `section`. Used when `sections` isn't given. */
  permissions?: Permission[];
  values?: PermissionValues;
  type?: PermissionsFormType;
  onChange?: PermissionChangeHandler;
  locked?: boolean;
  permissionRender?: PermissionRender;
  /** Shows only the permissions whose title or description contains the query. */
  query?: string;
  /** Shows "Clear permissions" at the top right of a role's list. */
  onClear?: (event: MouseEvent<HTMLButtonElement>) => void;
  clearDisabled?: boolean;
  clearTooltip?: string | null;
  /** Shows a "Remove" button under a channel overwrite's list. */
  onRemove?: (event: MouseEvent<HTMLButtonElement>) => void;
  /** The overwrite's role or member, named on the remove button ("Remove Moderators"). */
  overwriteName?: string;
  className?: string;
}

/**
 * Sections of permissions laid out like the client's role and channel permission settings, with an empty
 * state when a search matches nothing.
 */
export const PermissionsList = ({
  sections: sectionsProp,
  permissions,
  values,
  type = 'role',
  onChange,
  locked,
  permissionRender,
  query,
  onClear,
  clearDisabled,
  clearTooltip,
  onRemove,
  overwriteName,
  className,
}: PermissionsListProps) => {
  const sections = useMemo(() => {
    const all = sectionsProp ?? groupPermissions(permissions ?? []);
    return query != null ? filterPermissionSections(all, query) : all;
  }, [sectionsProp, permissions, query]);
  const forms = (formClassName: string) =>
    sections.map((section, index) => (
      <PermissionsForm
        key={section.id ?? index}
        className={formClassName}
        title={section.title}
        description={section.description}
        permissions={section.permissions}
        values={values}
        type={type}
        onChange={onChange}
        locked={locked}
        permissionRender={permissionRender}
      />
    ));

  if (type === 'overwrite') {
    return (
      <>
        {sections.length === 0 ? <PermissionsEmptyState /> : null}
        {forms(channelStyles.permissionsForm)}
        {onRemove != null && (
          <div className={channelStyles.removeButtonContainer}>
            <Button
              variant="critical-secondary"
              text={overwriteName != null ? `Remove ${overwriteName}` : 'Remove'}
              onClick={onRemove}
            />
          </div>
        )}
      </>
    );
  }

  if (sections.length === 0) return <PermissionsEmptyState />;
  return (
    <div className={clsx(roleStyles.permissionsWrapper, className)}>
      {onClear != null && (
        <ClearPermissionsButton onClick={onClear} disabled={clearDisabled || locked} tooltip={clearTooltip} />
      )}
      {forms(roleStyles.permissionsForm)}
    </div>
  );
};

PermissionsList.displayName = 'PermissionsList';
