# @discord-mana/messages

## 1.2.0

### Minor Changes

- 1eadadb: Add display name styles: `UserNameWithEffects` draws a user's or member's `display_name_styles` (font, effect and colors) like the client, in message authors and replies (the effect in DMs, the font everywhere), member list rows (the effect outside servers, the font in them), system message names and the user popout and profile modal. `DisplayNameStylesContext` turns them off. The fonts ship in `@discord-mana/icons` (`DISPLAY_NAME_FONTS`).
- 8ff5e8f: Add `EmojiPicker`, Discord's emoji picker: search, the category rail, sticky category headings, the hovered emoji's names, the skin tone selector, frequently used emoji and server emoji sections. The chat input's emoji button opens it (`emojiPickerProps` passes servers and frequently used emoji).

  Unicode emoji can be drawn from sprite sheets through the new `getEmojiSprite` resolver (which `@discord-mana/emoji` provides), in messages, markdown, reactions, the chat input and its autocomplete. `Emoji` gains the client's `surrogate` and `canSelect` props. The unicode emoji table and its helpers now live in `@discord-mana/messages` (markdown re-exports them), with categories and skin tone variants. `ChannelTextArea` and `InlineEditor` add their `resolvers` to the surrounding ones. In `discord-mana`, `EmojiPicker` is now the picker; the builder's emoji field is `BuilderEmojiPicker`.

- d9604d2: Add the forum post cards from Discord's client. `ForumPost` is a post in a forum's list layout and `ForumPostGridCard` is a post in the gallery layout and in media channels. Their pieces are exported on their own: `ForumTag` and `ForumTagOverflow` (the tag pills), `ForumPostTags`, `ForumPostAuthor`, `ForumPostMessagePreview`, `ForumPostMessageCount`, `ForumPostActivity`, `ForumPostDefaultReaction`, `ForumPostTopReaction`, `ForumPostMediaPreview`, `ForumPostMediaMosaic` and `MediaPostThumbnail`. The cards take the post's thread channel, its forum and its first message in the API's shapes as props, falling back to the new `resolveForumChannel`, `getForumPostFirstMessage` and `getForumPostReadState` resolvers. Clicking a card and reacting from it are opt-in handlers.

  `Reaction` (one reaction pill, with `hideCount` and pixel sizing through `useChatFontScaling={false}`), `Reactions` and `FocusBlock` are now exported too. Markdown renderers get two new contexts, `forum-post` and `forum-post-grid`, and `@discord-mana/markdown` has matching `forumPost` and `forumPostGrid` presets.

- f25fa28: Add the server profile popout (`GuildProfilePopout`, `GuildProfilePopoutContainer`, `GuildProfile` and its parts) that server tags open. Its data comes from the new `getGuildProfile` and `getGuildViewerState` resolvers or from props, and its buttons (Go to Server, Join, Apply to Join, View Application Status, Adopt Tag) call the new `GuildProfileActions`. Server tags open it by default when there's profile data; `onOpenGuildProfile` still replaces it. `useGuildProfilePopoutOpen` tells pages when one is open, e.g. to make room for it. Tokens gain the raw colors components set from JavaScript.
- c4f8697: Render server space updates (message type 69, `GUILD_SPACE_MESSAGE`) like the client: the weekly gaming leaderboard (a competition started, a new leader, the winner with a crown), Popular Music's new top song, artist or listener, and who is using the whiteboard. Their links call the new `onOpenGuildSpace` action. Exports the `APIGuildSpaceData` types for the message's `guild_space_data`.
- 77f6123: Draw the cards Discord shows for links in a message's content. Invite links (`discord.gg/…`, `discord.com/invite/…`) get the invite card: the server's profile with Join (Go to Server or Accept for members), the compact card for Hubs and voice channels, group DM and friend invites, and the loading, invalid, banned and failed states. Server template links (`discord.new/…`, `discord.com/template/…`) get the template card, and the markdown renderer draws build override links (`discord.com/__development/link?s=…`) as their card. The data comes from the new `getInvite`, `getGuildTemplate`, `getBuildOverride` and `getCurrentBuildOverride` resolvers (links without their resolver stay plain links), and buttons show when their action (`onAcceptInvite`, `onUseGuildTemplate`, `onApplyBuildOverride`…) is given. `<Message renderCodedLinks={false}>` leaves the cards out. The cards are also exported on their own (`InviteEmbed`, `GuildTemplateEmbed`, `BuildOverrideEmbed`, `InviteButton`…), with `getCodedLinks` to find the links. Server profiles get the Accept button for invites that grant roles (`GuildProfileCTATypes.ACCEPT_ROLES`). Adds `ServerTemplateIcon` and `BuildOverrideIllustration` to `@discord-mana/icons`.
- 5854df0: Add the member list row and role pieces from Discord's client. `MemberListItem` draws a member with their avatar, status, avatar decoration and nameplate, the name in its role color (solid, gradient or holographic), the server tag, the app tag, the owner crown, the boosting gem and the activity or custom status under it, dimmed while offline. It takes the user, member and presence as the API sends them, falls back to the resolvers, and opens the user popout when the resolvers have `getUserProfile`. `Nameplate` draws a nameplate collectible behind a row: its palette's tint and its art, which plays while the row is hovered or selected (the new `getNameplateURL` resolver serves the art; it defaults to the CDN). `MembersGroup` is the section heading above a group of members, with its count, and `MemberListItemPlaceholder` stands in for members that are still loading.

  For roles there are `RolePill` (shared with the profile role list), `RoleRow` and `EveryoneRoleRow` from the server settings role list (with its hover, dragging and drop indicator states), `RoleDot`, `RoleCircle`, `NameWithRole`, `RoleIcon`, `RoleShieldIcon` and `LinkedRoleIcon`. Role icons follow the new `getRoleIconURL` resolver. `ActivityStatus` now also shows screen shares and voice channels, takes the client's `textSize`, `animateEmoji`, `hideEmoji`, `hideTooltip` and `hasQuest` props, and its tooltips show the activity's icon like the client's.

- 7d6e795: Add the compact message display: `Message` takes `compact`, and `MessageDisplayCompactContext` switches every message in a list. Compact messages show the time first, the name with a colon and no avatar, and compact reply bars and "used /command" lines. Follow-up messages now show their time on hover in the gutter, in both displays.
- 892136c: Add the message hover bar (`HoverBar`, `HoverBarButton`, `HoverBarSeparator`, the quick reactions, Add Reaction, Reply, Edit, Forward, Create Thread, Delete and More buttons, and `MessageHoverBarButtons`), shown through `Message`'s new `hoverBar` prop. `Message` also takes `selected` and `replying`. Add `MessageDivider` for date and "new" dividers, and `ChannelWelcome` and `ThreadWelcome` with their building blocks for the top of a channel.
- b29da7a: Add the chat's bars: `NewMessagesBar` ("12 new messages since 3:45 PM" with Mark As Read, including the estimated "50+" count), `JumpToPresentBar` (older messages or a reply, with its loading state) and `MessagesErrorBar` ("Messages Failed To Load" with Try Again), plus `MessagesWrapper` to place them over a message list. Buttons only show when their handler is passed. A forwarded message's footer now shows the client's relative date ("Tuesday", "Yesterday at …") and calls `onJumpToMessage` when clicked.
- 177fa59: Add the thread card under messages that started a thread, like the client's: the thread's name, its message count, its last message and how long ago, or a notice when it's archived or empty, with the thread line from the avatar. `Message` takes the thread through the new `thread` prop (falling back to the API's `message.thread`) and its last message through `threadMostRecentMessage` or the `getThreadMostRecentMessage` resolver; clicking the card calls `onOpenThread`. Exports `ThreadMessageAccessory` and the `APIThreadChannel` and `APIThreadMetadata` types.
- d2aceb1: Draw profile frames around the user popout and the profile modal's profile column (`ProfileFrame`, with the frame's layers from `getProfileFrame` or the `profileFrame` prop), and show profile widgets: a Board tab in the profile modal with games widgets (favorite game, games in rotation, want to play, games I like) and app widgets, and widget previews in the popout. Games and apps come from the `widgetGames` and `widgetApplications` props or the `getWidgetGame`, `getWidgetApplication`, `getApplicationWidgetConfig` and `getApplicationIdentity` resolvers.
- 9e2ca90: Add `showStatus` to `UserPopout`, `UserProfileModal`, `UserPopoutContainer` and `openUserProfileModal` to leave the online status off the profile avatar.
- f3faf03: Add slash commands to `ChannelTextArea`, like Discord's chat input. A lone `/` opens the command picker: commands grouped by application under sticky headings, with the applications' icons in a rail beside them, option hints on the selected row, and placeholder rows while `applicationCommandsLoading` is set. Typing after `/` searches the commands. Picking one turns the line into the command with a pill for each required option, shows the command's (or the active option's) description in a bar above the input, and puts the application's icon in place of the attach button. Options suggest their choices, `true`/`false` for booleans, members, roles and channels for those types, and what `getApplicationCommandAutocomplete` returns for `autocomplete` options. Tab moves between options, `name:` adds one, and values are checked as you type and before sending, with the client's messages.

  Commands come in as API objects through the new `applicationCommands` and `applications` props (or the `getApplicationCommands` and `getApplications` resolvers). `onSubmit` now gets the sent command as a second argument: the command, its section, the values typed into its options and the same values as the API's interaction options.

  The emoji autocomplete now searches the built-in emoji table when `searchEmojis` leaves out unicode emoji, ranks results like the client and shows up to 50 of them. The autocomplete's list is as tall as the client's (up to 490px above the chat bar), shows members' status, and its rows can be tabbed to like the client's. `@discord-mana/messages` exports the expression pickers' list, category rail and section heading.

### Patch Changes

- 7071109: Load Discord's artwork from `@discord-mana/icons` instead of shipping copies: images, the icons and illustrations drawn inline in components, the server tag badges, the chat input's Lottie animations and the CDN URLs of artwork such as the Rive animations. Exports such as `CONNECTED_ACCOUNT_ICONS`, `getDefaultConnectedAccountIconURL`, `GUILD_TAG_BADGES` and `WELCOME_STICKERS` stay where they were. Images are now separate files that your bundler emits, instead of data URLs inside the JavaScript and CSS, and the chat input loads its Lottie animations on demand. `LottieIcon` also accepts a function that loads the animation data.
- 84dd46b: Fix message components staying disabled after an interaction settles when rendered under React StrictMode.
- 10718a6: Stop the profile's custom status bubble from clipping its text. It measured its text while the profile modal was still scaling in, so the bubble was cut to a scaled-down height; it now waits for the modal to finish opening, measures layout heights that transforms don't change, and measures again when the text rewraps (fonts or emoji images that load late). The bubble also animates its height like the client's.
- 70a6082: Draw a display name style with no colors in its effect's default colors, so Gradient, Glow and Prism names don't turn invisible.
- 233fb81: Stop passing `allowFullSizedIcon` to the DOM in server badges, which logged a React warning.
- 2d708e8: Stop GIFV embeds from throwing an unhandled "play() request was interrupted" error when their video reloads while starting (React StrictMode).
- 349f2e7: Fix the server profile failing to load on Windows, where a helper file's name clashed with `GuildProfile.tsx`.
- 5983e80: Fall back to the user object's `banner` and `accent_color` in profiles when the profile has no `user_profile`, so a plain user payload shows its banner.
- Updated dependencies [7071109]
- Updated dependencies [61c670a]
- Updated dependencies [408d50e]
- Updated dependencies [de3f850]
- Updated dependencies [1eadadb]
- Updated dependencies [d9604d2]
- Updated dependencies [f25fa28]
- Updated dependencies [34e227c]
- Updated dependencies [77f6123]
- Updated dependencies [779fbb3]
- Updated dependencies [3ed665d]
- Updated dependencies [17ae267]
- Updated dependencies [d2aceb1]
- Updated dependencies [2952ab1]
  - @discord-mana/components@1.2.0
  - @discord-mana/icons@1.2.0
  - @discord-mana/tokens@1.2.0

## 1.1.0

### Minor Changes

- 0c9aca9: Collapsibles (type 24) and overflow menus (type 25, with menu items of type 26), two Components v2 types that are in Discord's client but not yet in its docs.

  - **messages:** `<MessageComponents>` renders a Collapsible: items that open and close on their own, start from their `expanded`, animate their height (not with reduced motion) and drop their box inside a container. An Overflow Menu is a "more" button that opens a menu of the app's actions, grouped, with emojis, descriptions, danger and link styles. Menu items report through `onInteraction` like buttons do (link items open their URL), and the menu closes once the app has answered. Read-only messages show both without acting on them.
  - **builders:** both are in the palette. A collapsible's items are edited in place (title and description) and in its Items popout; its chevron opens an item, which sets `expanded`, and components can be dropped into an open item. An overflow menu can be a section's accessory or sit in an action row with buttons; its Menu items popout edits groups and items (label, description, emoji, style, URL or custom ID, disabled). Validation, the 40-component count, restrictions (`collapsible`, `overflowMenu`) and conversion to classic messages cover them. Their rules come from the client and are marked `inferred` in `ruleSources`.
  - **components:** menu items render their `leadingAccessory` (icon, emoji, image, avatar, status, guild tag) and `trailingIndicator`.

- 9df5af3: Render `components` embeds (link previews that websites build from Components v2): the embed's Container is laid out like the client, inside the embed list, with link buttons working and other actions disabled. `APIEmbed` and the embed record gain `components`, and `ComponentEmbed` and `isComponentEmbed` are exported.
- 595e175: Add `renderUserPopout` to `MessageActions`: it replaces the popout a message's author (name or avatar) and user mentions open, e.g. with a `UserPopout` that has `disableUserProfileLink`. Message headers also read the server from the message's channel (`resolveChannel`) when the message has no `guild_id`, so the popout shows the member's server profile and roles.

  Markdown with the `emoji` rule turned off no longer throws on unicode emoji: they're shown as plain text.

- 07d0c26: System messages: `<Message>` renders every message type the client draws as a system message, the way the client does.

  - Joins (with the 13 welcome lines, app joins and the "Wave to say hi!" sticker button), pins, boosts and boost levels, DM and group DM calls (missed, ongoing with "Join the call", durations), group DM members, names and icons, followed channels, Discovery notices, threads and thread starters, Stage events, poll results, role subscription purchases and renewals, server shop purchases, app subscriptions, safety alerts (security actions, raids, false alarms), live streams and voice hangouts, apps added to group DMs, channels linked to game lobbies, report-to-mod actions, friend requests and join request notifications.
  - `MessageType` gains the grace period, incident and purchase notification types; `UndocumentedMessageType` lists the client-only types, and `USER_MESSAGE_TYPES` now matches the client's.
  - `APIMessage` gains `call`, `role_subscription_data`, `purchase_notification`, `guild_id` and `actor`; channels gain `can_send_messages` and `recipients`, guilds `system_channel_flags`, and the resolvers `getPlayingActivityName`.
  - New `MessageActions` callbacks for the links and buttons: `onClickUser`, `onJumpToMessage`, `onOpenPins`, `onWave`, `onJoinCall`, `onJoinStream`, `onOpenThread`, `onViewThreads`, `onOpenGuild`, `onOpenGuildSettings`, `onEditGroup`, `onClickBoost`, `onOpenRoleSubscriptions` and `onOpenGuildProduct`.
  - `SystemMessage`, `SystemMessageContent`, `SystemMessageUsername`, the strings (`SystemMessageI18nContext`) and the welcome stickers are exported. Icons, the AutoMod avatar and the welcome stickers' first frames are bundled; nothing loads from Discord's CDN.

- 603606e: User profile fixes and server tag badges.

  - The profile modal's Mutual Friends and Mutual Servers tabs work like the client's: they're always selectable, list their rows from the top in a scroller (avatar with status, name with server tag and activity line for friends; icon, name and nickname for servers), show the client's empty states, and open a friend's profile (`onOpenMutualFriend`) or go to a server (`onOpenMutualGuild`). `mutualFriends` entries can carry their `presence`, `mutualGuilds` entries their `nick`. Activities are ordered as the client's presence store orders them.
  - Connected accounts show the client's platform logos, bundled with the package; `getConnectedAccountIconURL` still overrides them.
  - `showNote={false}` on `UserPopout`, `UserProfileModal`, `UserPopoutContainer` and `openUserProfileModal` leaves the note out.
  - Server tags can use the client's preset badges: `primary_guild.badge_preset` (see `GuildTagBadgePresets`) with `badge_color_primary` and `badge_color_secondary` draws the bundled badge, tinted like the client does, without a network request. A `badge` hash still loads from the CDN or `getGuildTagBadgeURL`.
  - With no actions, nothing is left behind: an empty note is hidden when `onUpdateNote` and `onEditNote` are missing, and label-only activity buttons are hidden without `onActivityButtonClick`.
  - `UserPopoutContainer` passes `profileEffect` and `avatarDecoration` on to the popout.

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

- fd5c8cf: Fix a custom status with a unicode emoji putting its text on a second line when the app gives no emoji images: an emoji shown as text now keeps its layout classes.
- 6e8e5ba: Fix the video player's controls, play/pause pop and progress bar overshooting: their springs now convert the client's Origami tension and friction like its Animated library does.
- 0d69486: Fix the AutoMod avatar on safety alerts sitting too high and touching the name. `AppRoot` now sets the client's `font-size-16` root class, and each system message type's styles now override the base system message styles.
- Updated dependencies [f79a0a3]
- Updated dependencies [073cb6a]
- Updated dependencies [0c9aca9]
- Updated dependencies [0d69486]
- Updated dependencies [bd485be]
  - @discord-mana/components@1.1.0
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
