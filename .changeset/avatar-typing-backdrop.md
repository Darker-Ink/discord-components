---
'@discord-mana/components': patch
---

Draw the status backdrop behind the typing indicator as a pill around it, at every size, on `Avatar` and `AnimatedAvatar`. Discord's client draws a circle centered on the pill's left edge, which shows as a dark blob over the avatar at small sizes; this intentionally differs from the client. `AnimatedAvatar` now also moves its backdrop with the status while it morphs. Every other backdrop is unchanged.
