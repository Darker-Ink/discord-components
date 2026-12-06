# @discord-mana/messages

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
