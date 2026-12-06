---
'@discord-mana/messages': minor
'@discord-mana/builders': minor
'@discord-mana/components': minor
---

Collapsibles (type 24) and overflow menus (type 25, with menu items of type 26), two Components v2 types that are in Discord's client but not yet in its docs.

- **messages:** `<MessageComponents>` renders a Collapsible: items that open and close on their own, start from their `expanded`, animate their height (not with reduced motion) and drop their box inside a container. An Overflow Menu is a "more" button that opens a menu of the app's actions, grouped, with emojis, descriptions, danger and link styles. Menu items report through `onInteraction` like buttons do (link items open their URL), and the menu closes once the app has answered. Read-only messages show both without acting on them.
- **builders:** both are in the palette. A collapsible's items are edited in place (title and description) and in its Items popout; its chevron opens an item, which sets `expanded`, and components can be dropped into an open item. An overflow menu can be a section's accessory or sit in an action row with buttons; its Menu items popout edits groups and items (label, description, emoji, style, URL or custom ID, disabled). Validation, the 40-component count, restrictions (`collapsible`, `overflowMenu`) and conversion to classic messages cover them. Their rules come from the client and are marked `inferred` in `ruleSources`.
- **components:** menu items render their `leadingAccessory` (icon, emoji, image, avatar, status, guild tag) and `trailingIndicator`.
