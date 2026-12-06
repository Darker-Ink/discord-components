# @discord-mana/markdown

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
