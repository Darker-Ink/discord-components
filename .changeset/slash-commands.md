---
'@discord-mana/slate': minor
'@discord-mana/messages': minor
'discord-mana': minor
---

Add slash commands to `ChannelTextArea`, like Discord's chat input. A lone `/` opens the command picker: commands grouped by application under sticky headings, with the applications' icons in a rail beside them, option hints on the selected row, and placeholder rows while `applicationCommandsLoading` is set. Typing after `/` searches the commands. Picking one turns the line into the command with a pill for each required option, shows the command's (or the active option's) description in a bar above the input, and puts the application's icon in place of the attach button. Options suggest their choices, `true`/`false` for booleans, members, roles and channels for those types, and what `getApplicationCommandAutocomplete` returns for `autocomplete` options. Tab moves between options, `name:` adds one, and values are checked as you type and before sending, with the client's messages.

Commands come in as API objects through the new `applicationCommands` and `applications` props (or the `getApplicationCommands` and `getApplications` resolvers). `onSubmit` now gets the sent command as a second argument: the command, its section, the values typed into its options and the same values as the API's interaction options.

The emoji autocomplete now searches the built-in emoji table when `searchEmojis` leaves out unicode emoji, ranks results like the client and shows up to 50 of them. The autocomplete's list is as tall as the client's (up to 490px above the chat bar), shows members' status, and its rows can be tabbed to like the client's. `@discord-mana/messages` exports the expression pickers' list, category rail and section heading.
