# @discord-mana/markdown

## 1.2.0

### Minor Changes

- 8ff5e8f: Add `EmojiPicker`, Discord's emoji picker: search, the category rail, sticky category headings, the hovered emoji's names, the skin tone selector, frequently used emoji and server emoji sections. The chat input's emoji button opens it (`emojiPickerProps` passes servers and frequently used emoji).

  Unicode emoji can be drawn from sprite sheets through the new `getEmojiSprite` resolver (which `@discord-mana/emoji` provides), in messages, markdown, reactions, the chat input and its autocomplete. `Emoji` gains the client's `surrogate` and `canSelect` props. The unicode emoji table and its helpers now live in `@discord-mana/messages` (markdown re-exports them), with categories and skin tone variants. `ChannelTextArea` and `InlineEditor` add their `resolvers` to the surrounding ones. In `discord-mana`, `EmojiPicker` is now the picker; the builder's emoji field is `BuilderEmojiPicker`.

- d9604d2: Add the forum post cards from Discord's client. `ForumPost` is a post in a forum's list layout and `ForumPostGridCard` is a post in the gallery layout and in media channels. Their pieces are exported on their own: `ForumTag` and `ForumTagOverflow` (the tag pills), `ForumPostTags`, `ForumPostAuthor`, `ForumPostMessagePreview`, `ForumPostMessageCount`, `ForumPostActivity`, `ForumPostDefaultReaction`, `ForumPostTopReaction`, `ForumPostMediaPreview`, `ForumPostMediaMosaic` and `MediaPostThumbnail`. The cards take the post's thread channel, its forum and its first message in the API's shapes as props, falling back to the new `resolveForumChannel`, `getForumPostFirstMessage` and `getForumPostReadState` resolvers. Clicking a card and reacting from it are opt-in handlers.

  `Reaction` (one reaction pill, with `hideCount` and pixel sizing through `useChatFontScaling={false}`), `Reactions` and `FocusBlock` are now exported too. Markdown renderers get two new contexts, `forum-post` and `forum-post-grid`, and `@discord-mana/markdown` has matching `forumPost` and `forumPostGrid` presets.

- 77f6123: Draw the cards Discord shows for links in a message's content. Invite links (`discord.gg/…`, `discord.com/invite/…`) get the invite card: the server's profile with Join (Go to Server or Accept for members), the compact card for Hubs and voice channels, group DM and friend invites, and the loading, invalid, banned and failed states. Server template links (`discord.new/…`, `discord.com/template/…`) get the template card, and the markdown renderer draws build override links (`discord.com/__development/link?s=…`) as their card. The data comes from the new `getInvite`, `getGuildTemplate`, `getBuildOverride` and `getCurrentBuildOverride` resolvers (links without their resolver stay plain links), and buttons show when their action (`onAcceptInvite`, `onUseGuildTemplate`, `onApplyBuildOverride`…) is given. `<Message renderCodedLinks={false}>` leaves the cards out. The cards are also exported on their own (`InviteEmbed`, `GuildTemplateEmbed`, `BuildOverrideEmbed`, `InviteButton`…), with `getCodedLinks` to find the links. Server profiles get the Accept button for invites that grant roles (`GuildProfileCTATypes.ACCEPT_ROLES`). Adds `ServerTemplateIcon` and `BuildOverrideIllustration` to `@discord-mana/icons`.

### Patch Changes

- 180ab1b: Fix turning off the `mention` or `channelMention` rule crashing the render: a rule turned off stops matching but still renders the nodes other rules produce (role mentions, channel links).
- Updated dependencies [7071109]
- Updated dependencies [61c670a]
- Updated dependencies [408d50e]
- Updated dependencies [84dd46b]
- Updated dependencies [10718a6]
- Updated dependencies [de3f850]
- Updated dependencies [70a6082]
- Updated dependencies [1eadadb]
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
  - @discord-mana/components@1.2.0
  - @discord-mana/messages@1.2.0
  - @discord-mana/icons@1.2.0
  - @discord-mana/tokens@1.2.0

## 1.1.0

### Minor Changes

- 595e175: Add `renderUserPopout` to `MessageActions`: it replaces the popout a message's author (name or avatar) and user mentions open, e.g. with a `UserPopout` that has `disableUserProfileLink`. Message headers also read the server from the message's channel (`resolveChannel`) when the message has no `guild_id`, so the popout shows the member's server profile and roles.

  Markdown with the `emoji` rule turned off no longer throws on unicode emoji: they're shown as plain text.

- 4a0820e: User profiles: the user popout, the full profile modal and server tags.

  - **messages:** `UserPopout` shows a user's banner, avatar with status and decoration, custom status, name, pronouns, badges, server tag, mutuals, bio, roles and a DM input (`renderMessageInput`); apps get Add App and webhooks only their name and bio. `UserProfileModal`, opened with `openUserProfileModal` (or `useOpenUserProfileModal`, which keeps the caller's providers) on the modal stack, adds member since, connections, a note and the Activity, Mutual Friends and Mutual Servers tabs. Nitro theme colors and banners theme both. Their data comes from new `MessageResolvers` (`getUserProfile`, `getUserPresence`, `getRelationshipType`, `getUserNote`, `getCurrentUser`, `getConnectedAccountIconURL` and CDN URL builders with defaults), and their buttons and menus from `UserProfileActionsContext`: a missing action hides its button.
  - **messages:** activity cards for games, Spotify, streams, watching and competing (details, state, timestamps with a timer or progress bar, images, party size, buttons, platform logo) in the popout and the Activity tab, from `presence.activities`. Spotify, stream and custom buttons, Report Issue and View All Activity call new actions (`onActivityButtonClick`, `onWatchStream`, `onOpenSpotify`, `onPlayOnSpotify`, `onListenAlong`, `getSpotifyButtonState`, `onReportActivityIssue`); images come from `getActivityAssetURL`, `getApplicationIconURL` and `getActivityPlatformIconURL`.
  - **messages:** profile effects play over the popout and the modal (`ProfileEffects`, layers from `getProfileEffect`), with the reduced-motion image when motion is reduced or the window is unfocused. The note is editable through `onUpdateNote`.
  - **messages:** `UserPopout`, `UserProfileModal`, `UserPopoutContainer` and `openUserProfileModal` take the data as props (`profile`, `presence`, `activities`, `relationshipType`, `note`, `guild`, `roles`, `mutualGuilds`, `mutualFriends`, `memberSince`, `profileEffect`, `avatarDecoration`); a prop left out falls back to its resolver.
  - **messages:** `<Message>` shows the author's server tag (`author.primary_guild`) after their name and their avatar decoration (the member's `avatar_decoration_data`, else the author's) around the cozy avatar. With `getUserProfile` in the resolvers, clicking the author's name or avatar opens the user popout (`UserPopoutContainer` does the same for any trigger).
  - **markdown:** user mentions open the built-in user popout when the resolvers have `getUserProfile` and no `renderMarkdownPopout` is given. Profile bios render with the `profile-bio` markdown kind.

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
