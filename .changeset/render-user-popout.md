---
'@discord-mana/messages': minor
'@discord-mana/markdown': minor
---

Add `renderUserPopout` to `MessageActions`: it replaces the popout a message's author (name or avatar) and user mentions open, e.g. with a `UserPopout` that has `disableUserProfileLink`. Message headers also read the server from the message's channel (`resolveChannel`) when the message has no `guild_id`, so the popout shows the member's server profile and roles.

Markdown with the `emoji` rule turned off no longer throws on unicode emoji: they're shown as plain text.
