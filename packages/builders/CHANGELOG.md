# @discord-mana/builders

## 1.2.0

### Patch Changes

- Updated dependencies [7071109]
- Updated dependencies [61c670a]
- Updated dependencies [408d50e]
- Updated dependencies [84dd46b]
- Updated dependencies [10718a6]
- Updated dependencies [de3f850]
- Updated dependencies [70a6082]
- Updated dependencies [1eadadb]
- Updated dependencies [bf32be8]
- Updated dependencies [8ff5e8f]
- Updated dependencies [233fb81]
- Updated dependencies [d9604d2]
- Updated dependencies [2d708e8]
- Updated dependencies [f25fa28]
- Updated dependencies [349f2e7]
- Updated dependencies [c4f8697]
- Updated dependencies [34e227c]
- Updated dependencies [77f6123]
- Updated dependencies [779fbb3]
- Updated dependencies [180ab1b]
- Updated dependencies [5854df0]
- Updated dependencies [7d6e795]
- Updated dependencies [892136c]
- Updated dependencies [b29da7a]
- Updated dependencies [177fa59]
- Updated dependencies [3ed665d]
- Updated dependencies [d2aceb1]
- Updated dependencies [9e2ca90]
- Updated dependencies [5983e80]
- Updated dependencies [f3faf03]
- Updated dependencies [17ae267]
- Updated dependencies [d2aceb1]
- Updated dependencies [2952ab1]
- Updated dependencies [df819b7]
  - @discord-mana/components@1.2.0
  - @discord-mana/messages@1.2.0
  - @discord-mana/slate@1.2.0
  - @discord-mana/icons@1.2.0
  - @discord-mana/tokens@1.2.0
  - @discord-mana/markdown@1.2.0

## 1.1.0

### Minor Changes

- 0c9aca9: Collapsibles (type 24) and overflow menus (type 25, with menu items of type 26), two Components v2 types that are in Discord's client but not yet in its docs.

  - **messages:** `<MessageComponents>` renders a Collapsible: items that open and close on their own, start from their `expanded`, animate their height (not with reduced motion) and drop their box inside a container. An Overflow Menu is a "more" button that opens a menu of the app's actions, grouped, with emojis, descriptions, danger and link styles. Menu items report through `onInteraction` like buttons do (link items open their URL), and the menu closes once the app has answered. Read-only messages show both without acting on them.
  - **builders:** both are in the palette. A collapsible's items are edited in place (title and description) and in its Items popout; its chevron opens an item, which sets `expanded`, and components can be dropped into an open item. An overflow menu can be a section's accessory or sit in an action row with buttons; its Menu items popout edits groups and items (label, description, emoji, style, URL or custom ID, disabled). Validation, the 40-component count, restrictions (`collapsible`, `overflowMenu`) and conversion to classic messages cover them. Their rules come from the client and are marked `inferred` in `ruleSources`.
  - **components:** menu items render their `leadingAccessory` (icon, emoji, image, avatar, status, guild tag) and `trailingIndicator`.

### Patch Changes

- 073cb6a: Builder fixes, and American English throughout.

  - **builders:** color pickers (and other popouts opened from a node's toolbar) no longer close when you pick something in them, or after uploading a file from one. An empty button label shows a "Label" placeholder while selected, and selecting a button goes straight to typing its label. Separators, empty text displays and empty embeds are easy to select (invisible hit areas that don't change layout; about 44px on touch screens).
  - **All packages:** labels, validation messages, docs and comments use American English ("Color", "Accent color", "No color", "canceled"…). The builder's `Embed color` / `Accent color` labels and the issue messages for colors changed accordingly.

- Updated dependencies [f79a0a3]
- Updated dependencies [073cb6a]
- Updated dependencies [0c9aca9]
- Updated dependencies [9df5af3]
- Updated dependencies [fd5c8cf]
- Updated dependencies [6e8e5ba]
- Updated dependencies [595e175]
- Updated dependencies [0d69486]
- Updated dependencies [07d0c26]
- Updated dependencies [bd485be]
- Updated dependencies [603606e]
- Updated dependencies [4a0820e]
  - @discord-mana/components@1.1.0
  - @discord-mana/messages@1.1.0
  - @discord-mana/markdown@1.1.0
  - @discord-mana/slate@1.1.0
  - @discord-mana/icons@1.1.0
  - @discord-mana/tokens@1.1.0

## 1.0.0

### Major Changes

- 5d1a7da: First stable release.

### Patch Changes

- Updated dependencies [5d1a7da]
  - @discord-mana/tokens@1.0.0
  - @discord-mana/icons@1.0.0
  - @discord-mana/components@1.0.0
  - @discord-mana/messages@1.0.0
  - @discord-mana/markdown@1.0.0
  - @discord-mana/slate@1.0.0
