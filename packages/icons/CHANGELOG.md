# @discord-mana/icons

## 1.2.0

### Minor Changes

- 408d50e: Slash command attachment options in the chat input: a picked command shows a tile per attachment option above the input to drop a file on or click to pick one, then the file's preview with a button that removes it, and the option's pill shows the file's name. The option validates once it has a file, and `onSubmit` gets the files as `command.attachments` (`{ id, optionName, file, filename }`), with each attachment option's `value` set to its file's `id`. Adds `CHAT_INPUT_UPLOAD_FILE` to `@discord-mana/icons/artwork`.
- 1eadadb: Add display name styles: `UserNameWithEffects` draws a user's or member's `display_name_styles` (font, effect and colors) like the client, in message authors and replies (the effect in DMs, the font everywhere), member list rows (the effect outside servers, the font in them), system message names and the user popout and profile modal. `DisplayNameStylesContext` turns them off. The fonts ship in `@discord-mana/icons` (`DISPLAY_NAME_FONTS`).
- 34e227c: Hold all of Discord's artwork that discord-mana uses, so replacing this package replaces all of it. New `@discord-mana/icons/artwork` entry with the connection logos (`CONNECTED_ACCOUNT_ICONS`), file type icons (`FILE_ICONS`), system message icons, AutoMod's avatar, sticker frames, expression picker and chat input images, the server tag badge presets (`GUILD_TAG_BADGES` and related constants) and the URLs of artwork the client loads from its CDN (`RIVE_ANIMATION_URLS` and others). The images ship as files under `@discord-mana/icons/assets/`, and the chat input's Lottie animations are in the lazily loaded `@discord-mana/icons/lottie` entry. Also adds the icons and illustrations Discord draws inline in its components, such as `ReplyIcon`, `FlowerStarIcon`, `PartnerIcon` and `RoleSubscriptionBadgeIllustration`.
- 77f6123: Draw the cards Discord shows for links in a message's content. Invite links (`discord.gg/…`, `discord.com/invite/…`) get the invite card: the server's profile with Join (Go to Server or Accept for members), the compact card for Hubs and voice channels, group DM and friend invites, and the loading, invalid, banned and failed states. Server template links (`discord.new/…`, `discord.com/template/…`) get the template card, and the markdown renderer draws build override links (`discord.com/__development/link?s=…`) as their card. The data comes from the new `getInvite`, `getGuildTemplate`, `getBuildOverride` and `getCurrentBuildOverride` resolvers (links without their resolver stay plain links), and buttons show when their action (`onAcceptInvite`, `onUseGuildTemplate`, `onApplyBuildOverride`…) is given. `<Message renderCodedLinks={false}>` leaves the cards out. The cards are also exported on their own (`InviteEmbed`, `GuildTemplateEmbed`, `BuildOverrideEmbed`, `InviteButton`…), with `getCodedLinks` to find the links. Server profiles get the Accept button for invites that grant roles (`GuildProfileCTATypes.ACCEPT_ROLES`). Adds `ServerTemplateIcon` and `BuildOverrideIllustration` to `@discord-mana/icons`.
- 3ed665d: Add Discord's permission settings pieces: `PermissionsForm` (a section), `PermissionRow` (a role's switch or a channel override's deny / passthrough / allow toggle, with disabled reasons), `PermissionOverwriteToggle`, `PermissionOverwriteField`, `PermissionsSearch`, `ClearPermissionsButton`, `PermissionsEmptyState`, `PermissionWarning` and `PermissionsList`. They take permissions as data (`{ id, title, description, section, disabled }`) with values by id. `getDiscordPermissionSections()` lists Discord's own permissions, titles, descriptions and sections for roles and for each channel type, `DiscordPermissionFlags` has their bits, and `permissionsToValues`, `valuesToPermissions`, `overwriteToValues` and `valuesToOverwrite` convert between bitfields and values. `@discord-mana/icons` ships the client's empty search artwork.

## 1.1.0

### Patch Changes

- 073cb6a: Builder fixes, and American English throughout.

  - **builders:** color pickers (and other popouts opened from a node's toolbar) no longer close when you pick something in them, or after uploading a file from one. An empty button label shows a "Label" placeholder while selected, and selecting a button goes straight to typing its label. Separators, empty text displays and empty embeds are easy to select (invisible hit areas that don't change layout; about 44px on touch screens).
  - **All packages:** labels, validation messages, docs and comments use American English ("Color", "Accent color", "No color", "canceled"…). The builder's `Embed color` / `Accent color` labels and the issue messages for colors changed accordingly.

## 1.0.0

### Major Changes

- 5d1a7da: First stable release.
