---
'@discord-mana/messages': minor
'@discord-mana/markdown': minor
'@discord-mana/slate': minor
'discord-mana': minor
---

Add `EmojiPicker`, Discord's emoji picker: search, the category rail, sticky category headings, the hovered emoji's names, the skin tone selector, frequently used emoji and server emoji sections. The chat input's emoji button opens it (`emojiPickerProps` passes servers and frequently used emoji).

Unicode emoji can be drawn from sprite sheets through the new `getEmojiSprite` resolver (which `@discord-mana/emoji` provides), in messages, markdown, reactions, the chat input and its autocomplete. `Emoji` gains the client's `surrogate` and `canSelect` props. The unicode emoji table and its helpers now live in `@discord-mana/messages` (markdown re-exports them), with categories and skin tone variants. `ChannelTextArea` and `InlineEditor` add their `resolvers` to the surrounding ones. In `discord-mana`, `EmojiPicker` is now the picker; the builder's emoji field is `BuilderEmojiPicker`.
