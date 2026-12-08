import { getTextContent } from '../utils/getTextContent';
import type { Permission, PermissionSection } from './types';

/** Groups a flat list into sections by each permission's `section`, in the order sections first appear. */
export const groupPermissions = (permissions: Permission[]): PermissionSection[] => {
  const sections = new Map<string | undefined, PermissionSection>();
  for (const permission of permissions) {
    let section = sections.get(permission.section);
    if (section == null) {
      section = { id: permission.section, title: permission.section, permissions: [] };
      sections.set(permission.section, section);
    }
    section.permissions.push(permission);
  }
  return [...sections.values()];
};

/** The client's permission search: titles and description text containing the query; empty sections drop out. */
export const filterPermissionSections = (sections: PermissionSection[], query: string): PermissionSection[] => {
  const needle = query.trimStart().toLowerCase();
  return sections
    .map((section) => ({
      ...section,
      permissions: section.permissions.filter(
        (permission) =>
          permission.title.toLowerCase().includes(needle) ||
          (getTextContent(permission.description) ?? '').toLowerCase().includes(needle),
      ),
    }))
    .filter((section) => section.permissions.length > 0);
};

/** How many permissions the sections hold, for the search's result count. */
export const countPermissions = (sections: PermissionSection[]) =>
  sections.reduce((count, section) => count + section.permissions.length, 0);
