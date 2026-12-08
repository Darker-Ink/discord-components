---
'@discord-mana/icons': minor
'@discord-mana/messages': minor
---

Add display name styles: `UserNameWithEffects` draws a user's or member's `display_name_styles` (font, effect and colors) like the client, in message authors and replies (the effect in DMs, the font everywhere), member list rows (the effect outside servers, the font in them), system message names and the user popout and profile modal. `DisplayNameStylesContext` turns them off. The fonts ship in `@discord-mana/icons` (`DISPLAY_NAME_FONTS`).
