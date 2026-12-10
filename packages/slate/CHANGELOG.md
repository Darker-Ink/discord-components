# @discord-mana/slate

## 1.2.0

### Minor Changes

- 408d50e: Slash command attachment options in the chat input: a picked command shows a tile per attachment option above the input to drop a file on or click to pick one, then the file's preview with a button that removes it, and the option's pill shows the file's name. The option validates once it has a file, and `onSubmit` gets the files as `command.attachments` (`{ id, optionName, file, filename }`), with each attachment option's `value` set to its file's `id`. Adds `CHAT_INPUT_UPLOAD_FILE` to `@discord-mana/icons/artwork`.
- 8ff5e8f: Add `EmojiPicker`, Discord's emoji picker: search, the category rail, sticky category headings, the hovered emoji's names, the skin tone selector, frequently used emoji and server emoji sections. The chat input's emoji button opens it (`emojiPickerProps` passes servers and frequently used emoji).

  Unicode emoji can be drawn from sprite sheets through the new `getEmojiSprite` resolver (which `@discord-mana/emoji` provides), in messages, markdown, reactions, the chat input and its autocomplete. `Emoji` gains the client's `surrogate` and `canSelect` props. The unicode emoji table and its helpers now live in `@discord-mana/messages` (markdown re-exports them), with categories and skin tone variants. `ChannelTextArea` and `InlineEditor` add their `resolvers` to the surrounding ones. In `discord-mana`, `EmojiPicker` is now the picker; the builder's emoji field is `BuilderEmojiPicker`.

- f3faf03: Add slash commands to `ChannelTextArea`, like Discord's chat input. A lone `/` opens the command picker: commands grouped by application under sticky headings, with the applications' icons in a rail beside them, option hints on the selected row, and placeholder rows while `applicationCommandsLoading` is set. Typing after `/` searches the commands. Picking one turns the line into the command with a pill for each required option, shows the command's (or the active option's) description in a bar above the input, and puts the application's icon in place of the attach button. Options suggest their choices, `true`/`false` for booleans, members, roles and channels for those types, and what `getApplicationCommandAutocomplete` returns for `autocomplete` options. Tab moves between options, `name:` adds one, and values are checked as you type and before sending, with the client's messages.

  Commands come in as API objects through the new `applicationCommands` and `applications` props (or the `getApplicationCommands` and `getApplications` resolvers). `onSubmit` now gets the sent command as a second argument: the command, its section, the values typed into its options and the same values as the API's interaction options.

  The emoji autocomplete now searches the built-in emoji table when `searchEmojis` leaves out unicode emoji, ranks results like the client and shows up to 50 of them. The autocomplete's list is as tall as the client's (up to 490px above the chat bar), shows members' status, and its rows can be tabbed to like the client's. `@discord-mana/messages` exports the expression pickers' list, category rail and section heading.

### Patch Changes

- 7071109: Load Discord's artwork from `@discord-mana/icons` instead of shipping copies: images, the icons and illustrations drawn inline in components, the server tag badges, the chat input's Lottie animations and the CDN URLs of artwork such as the Rive animations. Exports such as `CONNECTED_ACCOUNT_ICONS`, `getDefaultConnectedAccountIconURL`, `GUILD_TAG_BADGES` and `WELCOME_STICKERS` stay where they were. Images are now separate files that your bundler emits, instead of data URLs inside the JavaScript and CSS, and the chat input loads its Lottie animations on demand. `LottieIcon` also accepts a function that loads the animation data.
- bf32be8: Fix the edit-message input (and other inputs that focus on mount) throwing "Cannot resolve a DOM node from Slate node" under React StrictMode.
- df819b7: Show mentions, channels and custom emoji in a chat input's starting value (`defaultValue`, `value`) as pills under React StrictMode, like Discord does.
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
  - @discord-mana/components@1.2.0
  - @discord-mana/messages@1.2.0
  - @discord-mana/icons@1.2.0
  - @discord-mana/tokens@1.2.0
  - @discord-mana/markdown@1.2.0

## 1.1.0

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
