# @discord-mana/tokens

## 1.2.0

### Patch Changes

- 408d50e: Slash command attachment options in the chat input: a picked command shows a tile per attachment option above the input to drop a file on or click to pick one, then the file's preview with a button that removes it, and the option's pill shows the file's name. The option validates once it has a file, and `onSubmit` gets the files as `command.attachments` (`{ id, optionName, file, filename }`), with each attachment option's `value` set to its file's `id`. Adds `CHAT_INPUT_UPLOAD_FILE` to `@discord-mana/icons/artwork`.
- de3f850: Put Discord's full theme classes on the root. `themeClassName` (and so `AppRoot` and `getThemeClassName`) now returns `theme-dark theme-darker images-dark` for Dark, `theme-dark theme-midnight images-dark` for Onyx, `theme-dark images-dark` for Ash and `theme-light images-light` for Light, as the client does, so styles keyed off `.theme-dark` (message hover and selected backgrounds, for one) apply in Dark and Onyx. `ThemeProvider` also passes a gradient's theme to the theme context, like the client.
- d9604d2: Add the forum post cards from Discord's client. `ForumPost` is a post in a forum's list layout and `ForumPostGridCard` is a post in the gallery layout and in media channels. Their pieces are exported on their own: `ForumTag` and `ForumTagOverflow` (the tag pills), `ForumPostTags`, `ForumPostAuthor`, `ForumPostMessagePreview`, `ForumPostMessageCount`, `ForumPostActivity`, `ForumPostDefaultReaction`, `ForumPostTopReaction`, `ForumPostMediaPreview`, `ForumPostMediaMosaic` and `MediaPostThumbnail`. The cards take the post's thread channel, its forum and its first message in the API's shapes as props, falling back to the new `resolveForumChannel`, `getForumPostFirstMessage` and `getForumPostReadState` resolvers. Clicking a card and reacting from it are opt-in handlers.

  `Reaction` (one reaction pill, with `hideCount` and pixel sizing through `useChatFontScaling={false}`), `Reactions` and `FocusBlock` are now exported too. Markdown renderers get two new contexts, `forum-post` and `forum-post-grid`, and `@discord-mana/markdown` has matching `forumPost` and `forumPostGrid` presets.

- f25fa28: Add the server profile popout (`GuildProfilePopout`, `GuildProfilePopoutContainer`, `GuildProfile` and its parts) that server tags open. Its data comes from the new `getGuildProfile` and `getGuildViewerState` resolvers or from props, and its buttons (Go to Server, Join, Apply to Join, View Application Status, Adopt Tag) call the new `GuildProfileActions`. Server tags open it by default when there's profile data; `onOpenGuildProfile` still replaces it. `useGuildProfilePopoutOpen` tells pages when one is open, e.g. to make room for it. Tokens gain the raw colors components set from JavaScript.
- 77f6123: Draw the cards Discord shows for links in a message's content. Invite links (`discord.gg/…`, `discord.com/invite/…`) get the invite card: the server's profile with Join (Go to Server or Accept for members), the compact card for Hubs and voice channels, group DM and friend invites, and the loading, invalid, banned and failed states. Server template links (`discord.new/…`, `discord.com/template/…`) get the template card, and the markdown renderer draws build override links (`discord.com/__development/link?s=…`) as their card. The data comes from the new `getInvite`, `getGuildTemplate`, `getBuildOverride` and `getCurrentBuildOverride` resolvers (links without their resolver stay plain links), and buttons show when their action (`onAcceptInvite`, `onUseGuildTemplate`, `onApplyBuildOverride`…) is given. `<Message renderCodedLinks={false}>` leaves the cards out. The cards are also exported on their own (`InviteEmbed`, `GuildTemplateEmbed`, `BuildOverrideEmbed`, `InviteButton`…), with `getCodedLinks` to find the links. Server profiles get the Accept button for invites that grant roles (`GuildProfileCTATypes.ACCEPT_ROLES`). Adds `ServerTemplateIcon` and `BuildOverrideIllustration` to `@discord-mana/icons`.
- 17ae267: Add the client variables that the emoji picker, user profiles, menus and the chat input use but the tokens were missing (emoji picker and profile layout constants, white and black opacity steps, button heights and the premium gradient colors).
- d2aceb1: Add `--opacity-32`, which app widgets' progress bars use.
- 2952ab1: Add `--primary-800`, which the slash command option hints use.

## 1.1.0

No changes in this release.

## 1.0.0

### Major Changes

- 5d1a7da: First stable release.
