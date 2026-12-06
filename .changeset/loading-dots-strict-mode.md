---
'@discord-mana/components': patch
---

Fix the loading dots (and the typing dots on avatars) never animating. `AppRoot` now provides the root element context with the window's focus, as the client does, and the dots keep animating under React StrictMode.
