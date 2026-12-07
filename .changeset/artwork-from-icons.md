---
'@discord-mana/components': patch
'@discord-mana/messages': patch
'@discord-mana/slate': patch
---

Load Discord's artwork from `@discord-mana/icons` instead of shipping copies: images, the icons and illustrations drawn inline in components, the server tag badges, the chat input's Lottie animations and the CDN URLs of artwork such as the Rive animations. Exports such as `CONNECTED_ACCOUNT_ICONS`, `getDefaultConnectedAccountIconURL`, `GUILD_TAG_BADGES` and `WELCOME_STICKERS` stay where they were. Images are now separate files that your bundler emits, instead of data URLs inside the JavaScript and CSS, and the chat input loads its Lottie animations on demand. `LottieIcon` also accepts a function that loads the animation data.
