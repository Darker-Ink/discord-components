import clsx from 'clsx';
import { HiddenVisually } from '../HiddenVisually';
import { SearchBar, type SearchBarProps } from '../SearchBar';
import type { PermissionsFormType } from './types';
import channelStyles from './ChannelPermissions.module.css';
import roleStyles from './RolePermissions.module.css';

export interface PermissionsSearchProps extends Omit<SearchBarProps, 'query' | 'onChange'> {
  query: string;
  onChange: (query: string) => void;
  /** How many permissions match, announced to screen readers while there's a query. */
  resultCount?: number;
  /** The role page and the channel page space the search bar differently. */
  type?: PermissionsFormType;
  className?: string;
}

export const formatPermissionResultCount = (count: number) =>
  count === 0 ? 'No permissions found' : `${count} ${count === 1 ? 'permission' : 'permissions'} found`;

/** The "Search permissions" bar above a permission list. */
export const PermissionsSearch = ({
  query,
  onChange,
  onClear = () => onChange(''),
  resultCount,
  type = 'role',
  placeholder = 'Search permissions',
  'aria-label': ariaLabel = placeholder,
  className,
  ...props
}: PermissionsSearchProps) => (
  <>
    <div
      className={clsx(type === 'overwrite' ? channelStyles.permissionSearch : roleStyles.searchContainer, className)}
    >
      <SearchBar
        {...props}
        query={query}
        onChange={onChange}
        onClear={onClear}
        placeholder={placeholder}
        aria-label={ariaLabel}
      />
    </div>
    {resultCount != null && (
      <HiddenVisually aria-live="polite" role="status">
        {query.trimStart() !== '' ? formatPermissionResultCount(resultCount) : ''}
      </HiddenVisually>
    )}
  </>
);

PermissionsSearch.displayName = 'PermissionsSearch';
