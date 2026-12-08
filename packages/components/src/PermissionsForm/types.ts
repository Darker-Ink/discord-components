import type { ReactNode } from 'react';

/** A three-state channel overwrite: the client's deny (red X), passthrough (slash) and allow (green check). */
export type PermissionOverwriteValue = 'deny' | 'passthrough' | 'allow';

/** A role permission is on or off; a channel overwrite denies, passes through or allows. */
export type PermissionValue = boolean | PermissionOverwriteValue;

export type PermissionValues = Record<string, PermissionValue | undefined>;

/** A role's switches or a channel overwrite's three-state toggles. */
export type PermissionsFormType = 'role' | 'overwrite';

export interface Permission {
  id: string;
  title: string;
  description?: ReactNode;
  /** The section the permission is listed under when a flat list is grouped. */
  section?: string;
  /**
   * Disables the row. A string also explains why under the row, with the client's deny icon before the title
   * (e.g. "You cannot modify this permission because none of your roles have it.").
   */
  disabled?: boolean | string;
  /** The permission's bit, for turning bitfields into values and back. */
  flag?: bigint | string;
}

export interface PermissionSection {
  id?: string;
  title?: ReactNode;
  description?: ReactNode;
  permissions: Permission[];
}

/** The client's `permissionRender`: a string disables the row and explains why, `true` only disables it. */
export type PermissionRender = (permission: Permission) => string | boolean | null | undefined;

export type PermissionChangeHandler = (id: string, value: PermissionValue, permission: Permission) => void;
