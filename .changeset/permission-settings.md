---
'@discord-mana/components': minor
'@discord-mana/icons': minor
---

Add Discord's permission settings pieces: `PermissionsForm` (a section), `PermissionRow` (a role's switch or a channel override's deny / passthrough / allow toggle, with disabled reasons), `PermissionOverwriteToggle`, `PermissionOverwriteField`, `PermissionsSearch`, `ClearPermissionsButton`, `PermissionsEmptyState`, `PermissionWarning` and `PermissionsList`. They take permissions as data (`{ id, title, description, section, disabled }`) with values by id. `getDiscordPermissionSections()` lists Discord's own permissions, titles, descriptions and sections for roles and for each channel type, `DiscordPermissionFlags` has their bits, and `permissionsToValues`, `valuesToPermissions`, `overwriteToValues` and `valuesToOverwrite` convert between bitfields and values. `@discord-mana/icons` ships the client's empty search artwork.
