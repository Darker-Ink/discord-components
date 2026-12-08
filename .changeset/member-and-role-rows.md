---
'@discord-mana/messages': minor
---

Add the member list row and role pieces from Discord's client. `MemberListItem` draws a member with their avatar, status and avatar decoration, the name in its role color (solid, gradient or holographic), the server tag, the app tag, the owner crown, the boosting gem and the activity or custom status under it, dimmed while offline. It takes the user, member and presence as the API sends them, falls back to the resolvers, and opens the user popout when the resolvers have `getUserProfile`. `MembersGroup` is the section heading above a group of members, with its count, and `MemberListItemPlaceholder` stands in for members that are still loading.

For roles there are `RolePill` (shared with the profile role list), `RoleRow` and `EveryoneRoleRow` from the server settings role list (with its hover, dragging and drop indicator states), `RoleDot`, `RoleCircle`, `NameWithRole`, `RoleIcon`, `RoleShieldIcon` and `LinkedRoleIcon`. Role icons follow the new `getRoleIconURL` resolver. `ActivityStatus` now also shows screen shares and voice channels, takes the client's `textSize`, `animateEmoji`, `hideEmoji`, `hideTooltip` and `hasQuest` props, and its tooltips show the activity's icon like the client's.
