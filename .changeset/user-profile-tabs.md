---
'@discord-mana/messages': minor
---

User profile fixes and server tag badges.

- The profile modal's Mutual Friends and Mutual Servers tabs work like the client's: they're always selectable, list their rows from the top in a scroller (avatar with status, name with server tag and activity line for friends; icon, name and nickname for servers), show the client's empty states, and open a friend's profile (`onOpenMutualFriend`) or go to a server (`onOpenMutualGuild`). `mutualFriends` entries can carry their `presence`, `mutualGuilds` entries their `nick`. Activities are ordered as the client's presence store orders them.
- Connected accounts show the client's platform logos, bundled with the package; `getConnectedAccountIconURL` still overrides them.
- `showNote={false}` on `UserPopout`, `UserProfileModal`, `UserPopoutContainer` and `openUserProfileModal` leaves the note out.
- Server tags can use the client's preset badges: `primary_guild.badge_preset` (see `GuildTagBadgePresets`) with `badge_color_primary` and `badge_color_secondary` draws the bundled badge, tinted like the client does, without a network request. A `badge` hash still loads from the CDN or `getGuildTagBadgeURL`.
- With no actions, nothing is left behind: an empty note is hidden when `onUpdateNote` and `onEditNote` are missing, and label-only activity buttons are hidden without `onActivityButtonClick`.
- `UserPopoutContainer` passes `profileEffect` and `avatarDecoration` on to the popout.
