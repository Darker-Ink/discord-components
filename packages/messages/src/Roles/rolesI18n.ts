import { createContext, useContext } from 'react';

const formatNumber = (value: number) => value.toLocaleString('en-US');

// Strings role pieces render, in the client's en-US wording. Apps can provide translations through RolesI18nContext.
export const DEFAULT_ROLES_I18N = {
  ROLE_ICON_ALT: (name: string) => `Role icon, ${name}`,
  REMOVE_ROLE: 'Remove Role',
  REMOVE_ROLE_NAMED: (name: string) => `Remove role ${name}`,
  ROLE_ROW_LABEL: (name: string, count: number) =>
    `${name}, ${formatNumber(count)} ${count === 1 ? 'member' : 'members'}, edit`,
  VIEW_MEMBERS: 'View members',
  VIEW: 'View',
  EDIT: 'Edit',
  MORE: 'More',
  SUBSCRIPTION_ROLE: 'Server Subscriptions role',
  LOCKED_HIGHEST_ROLE:
    'Role is locked because it is your highest ranked role. Please ask a higher rank or Server Owner for help.',
  LOCKED_HIGHER_ROLE: 'Role is locked because it is a higher rank than your highest role.',
  DEFAULT_PERMISSIONS: 'Default Permissions',
  APPLIES_TO_ALL_MEMBERS: 'applies to all server members',
};

export type RolesI18n = typeof DEFAULT_ROLES_I18N;

export const RolesI18nContext = createContext<RolesI18n>(DEFAULT_ROLES_I18N);

RolesI18nContext.displayName = 'RolesI18nContext';

export const useRolesI18n = () => useContext(RolesI18nContext);
