---
'@discord-mana/markdown': patch
---

Fix turning off the `mention` or `channelMention` rule crashing the render: a rule turned off stops matching but still renders the nodes other rules produce (role mentions, channel links).
