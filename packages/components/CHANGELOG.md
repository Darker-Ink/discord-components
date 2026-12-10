# @discord-mana/components

## 1.2.0

### Minor Changes

- 3ed665d: Add Discord's permission settings pieces: `PermissionsForm` (a section), `PermissionRow` (a role's switch or a channel override's deny / passthrough / allow toggle, with disabled reasons), `PermissionOverwriteToggle`, `PermissionOverwriteField`, `PermissionsSearch`, `ClearPermissionsButton`, `PermissionsEmptyState`, `PermissionWarning` and `PermissionsList`. They take permissions as data (`{ id, title, description, section, disabled }`) with values by id. `getDiscordPermissionSections()` lists Discord's own permissions, titles, descriptions and sections for roles and for each channel type, `DiscordPermissionFlags` has their bits, and `permissionsToValues`, `valuesToPermissions`, `overwriteToValues` and `valuesToOverwrite` convert between bitfields and values. `@discord-mana/icons` ships the client's empty search artwork.

### Patch Changes

- 7071109: Load Discord's artwork from `@discord-mana/icons` instead of shipping copies: images, the icons and illustrations drawn inline in components, the server tag badges, the chat input's Lottie animations and the CDN URLs of artwork such as the Rive animations. Exports such as `CONNECTED_ACCOUNT_ICONS`, `getDefaultConnectedAccountIconURL`, `GUILD_TAG_BADGES` and `WELCOME_STICKERS` stay where they were. Images are now separate files that your bundler emits, instead of data URLs inside the JavaScript and CSS, and the chat input loads its Lottie animations on demand. `LottieIcon` also accepts a function that loads the animation data.
- 61c670a: Draw the status backdrop behind the typing indicator as a pill around it, at every size, on `Avatar` and `AnimatedAvatar`. Discord's client draws a circle centered on the pill's left edge, which shows as a dark blob over the avatar at small sizes; this intentionally differs from the client. `AnimatedAvatar` now also moves its backdrop with the status while it morphs. Every other backdrop is unchanged.
- de3f850: Put Discord's full theme classes on the root. `themeClassName` (and so `AppRoot` and `getThemeClassName`) now returns `theme-dark theme-darker images-dark` for Dark, `theme-dark theme-midnight images-dark` for Onyx, `theme-dark images-dark` for Ash and `theme-light images-light` for Light, as the client does, so styles keyed off `.theme-dark` (message hover and selected backgrounds, for one) apply in Dark and Onyx. `ThemeProvider` also passes a gradient's theme to the theme context, like the client.
- 779fbb3: Fix the loading dots (and the typing dots on avatars) never animating. `AppRoot` now provides the root element context with the window's focus, as the client does, and the dots keep animating under React StrictMode.
- Updated dependencies [408d50e]
- Updated dependencies [de3f850]
- Updated dependencies [1eadadb]
- Updated dependencies [d9604d2]
- Updated dependencies [f25fa28]
- Updated dependencies [34e227c]
- Updated dependencies [77f6123]
- Updated dependencies [3ed665d]
- Updated dependencies [17ae267]
- Updated dependencies [d2aceb1]
- Updated dependencies [2952ab1]
  - @discord-mana/icons@1.2.0
  - @discord-mana/tokens@1.2.0

## 1.1.0

### Minor Changes

- f79a0a3: Add `AnimatedAvatar`, which animates status changes, typing and a status pulse like the client, and `Status`, the standalone status shape (online, idle, do not disturb, streaming, offline, mobile and VR) with `size` and `color`. Also exports `getStatusBackdropColor`, and `Avatar` now labels mobile and VR statuses ("Online via mobile") like the client.
- 0c9aca9: Collapsibles (type 24) and overflow menus (type 25, with menu items of type 26), two Components v2 types that are in Discord's client but not yet in its docs.

  - **messages:** `<MessageComponents>` renders a Collapsible: items that open and close on their own, start from their `expanded`, animate their height (not with reduced motion) and drop their box inside a container. An Overflow Menu is a "more" button that opens a menu of the app's actions, grouped, with emojis, descriptions, danger and link styles. Menu items report through `onInteraction` like buttons do (link items open their URL), and the menu closes once the app has answered. Read-only messages show both without acting on them.
  - **builders:** both are in the palette. A collapsible's items are edited in place (title and description) and in its Items popout; its chevron opens an item, which sets `expanded`, and components can be dropped into an open item. An overflow menu can be a section's accessory or sit in an action row with buttons; its Menu items popout edits groups and items (label, description, emoji, style, URL or custom ID, disabled). Validation, the 40-component count, restrictions (`collapsible`, `overflowMenu`) and conversion to classic messages cover them. Their rules come from the client and are marked `inferred` in `ruleSources`.
  - **components:** menu items render their `leadingAccessory` (icon, emoji, image, avatar, status, guild tag) and `trailingIndicator`.

### Patch Changes

- 073cb6a: Builder fixes, and American English throughout.

  - **builders:** color pickers (and other popouts opened from a node's toolbar) no longer close when you pick something in them, or after uploading a file from one. An empty button label shows a "Label" placeholder while selected, and selecting a button goes straight to typing its label. Separators, empty text displays and empty embeds are easy to select (invisible hit areas that don't change layout; about 44px on touch screens).
  - **All packages:** labels, validation messages, docs and comments use American English ("Color", "Accent color", "No color", "canceled"…). The builder's `Embed color` / `Accent color` labels and the issue messages for colors changed accordingly.

- 0d69486: Fix the AutoMod avatar on safety alerts sitting too high and touching the name. `AppRoot` now sets the client's `font-size-16` root class, and each system message type's styles now override the base system message styles.
- bd485be: Fix `Tooltip` around a button replacing the button's `buttonRef`, which stopped a popout from opening when its trigger had a tooltip.
- Updated dependencies [073cb6a]
  - @discord-mana/icons@1.1.0
  - @discord-mana/tokens@1.1.0

## 1.0.0

### Major Changes

- 5d1a7da: First stable release.

### Patch Changes

- Updated dependencies [5d1a7da]
  - @discord-mana/tokens@1.0.0
  - @discord-mana/icons@1.0.0
