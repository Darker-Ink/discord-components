---
'@discord-mana/messages': patch
---

Fall back to the user object's `banner` and `accent_color` in profiles when the profile has no `user_profile`, so a plain user payload shows its banner.
