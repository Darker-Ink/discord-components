---
'@discord-mana/slate': minor
'@discord-mana/icons': minor
'@discord-mana/tokens': patch
---

Slash command attachment options in the chat input: a picked command shows a tile per attachment option above the input to drop a file on or click to pick one, then the file's preview with a button that removes it, and the option's pill shows the file's name. The option validates once it has a file, and `onSubmit` gets the files as `command.attachments` (`{ id, optionName, file, filename }`), with each attachment option's `value` set to its file's `id`. Adds `CHAT_INPUT_UPLOAD_FILE` to `@discord-mana/icons/artwork`.
