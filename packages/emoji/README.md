# @discord-mana/emoji

Draws the unicode emoji of discord-mana (messages, markdown, reactions, the chat input, profiles and the emoji picker) with emoji artwork instead of the system's emoji font. The artwork comes from [emoji-sprites](https://www.npmjs.com/package/emoji-sprites): Twemoji (what Discord uses, and the default), Noto or Fluent.

```bash
npm i @discord-mana/emoji
```

```tsx
import { AppRoot } from '@discord-mana/components';
import { EmojiProvider } from '@discord-mana/emoji';

<AppRoot theme="darker">
  <EmojiProvider set="twemoji">
    <App />
  </EmojiProvider>
</AppRoot>;
```

`EmojiProvider` adds a `getEmojiSprite` resolver to the `MessageResolvers` of everything inside it. The emoji lookup loads as its own chunk, and each sprite sheet is a WebP file your bundler emits as an asset, so a page only downloads the sheets it shows (about 3 MB for the main Twemoji sheet). Until the lookup has loaded, emoji show as text.

If you pass resolvers yourself (a `MessageResolversContext.Provider` that doesn't spread its parent), merge them in with `useEmojiResolvers(set)`, or get them once with `await loadEmojiResolvers(set)`.

The emoji artwork has its own licenses: Twemoji graphics are CC-BY 4.0, Noto Emoji is under the SIL Open Font License 1.1 and Fluent UI Emoji is MIT. See emoji-sprites for attribution.

Part of [discord-mana](https://github.com/Darker-Ink/discord-components).
