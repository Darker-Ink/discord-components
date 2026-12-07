---
'@discord-mana/messages': minor
'@discord-mana/tokens': patch
---

Add the server profile popout (`GuildProfilePopout`, `GuildProfilePopoutContainer`, `GuildProfile` and its parts) that server tags open. Its data comes from the new `getGuildProfile` and `getGuildViewerState` resolvers or from props, and its buttons (Go to Server, Join, Apply to Join, View Application Status, Adopt Tag) call the new `GuildProfileActions`. Server tags open it by default when there's profile data; `onOpenGuildProfile` still replaces it. `useGuildProfilePopoutOpen` tells pages when one is open, e.g. to make room for it. Tokens gain the raw colors components set from JavaScript.
