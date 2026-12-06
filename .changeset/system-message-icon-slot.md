---
'@discord-mana/components': patch
'@discord-mana/messages': patch
---

Fix the AutoMod avatar on safety alerts sitting too high and touching the name. `AppRoot` now sets the client's `font-size-16` root class, and each system message type's styles now override the base system message styles.
