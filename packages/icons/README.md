# @discord-mana/icons

Every icon in the Discord client as a React component, under the same names Discord uses.

```bash
npm i @discord-mana/icons
```

```tsx
import { SettingsIcon } from '@discord-mana/icons';

<SettingsIcon size="md" color="var(--interactive-icon-default)" />;
```

`size` is one of `xxs` (12), `xs` (16), `sm` (18), `md` (24), `lg` (32) or `custom`, which uses `width` and `height`. `color` takes any CSS color. Icons are hidden from screen readers unless you give them an `aria-label`.

## Discord's artwork

This package holds all of Discord's artwork that discord-mana uses. Besides the icon set, that covers the icons and illustrations Discord draws inline in its components, the images that ship as files (connection logos, file type icons, system message icons, sticker frames and the chat input's emoji sprite), the server tag badges, the chat input's Lottie animations, and the addresses of artwork the client loads from its CDN, such as the Rive animations. The other discord-mana packages import all of it from here, so replacing this one package replaces every piece of Discord's art.

```tsx
import { FILE_ICONS, CONNECTED_ACCOUNT_ICONS } from '@discord-mana/icons/artwork';

<img src={FILE_ICONS.archive} alt="" />;
```

The images are separate files under `@discord-mana/icons/assets/`, which your bundler copies into your app. The Lottie animations are large, so load them on demand with `import('@discord-mana/icons/lottie')`.

The fonts of display name styles are here too, as the client ships them under `assets/fonts/display-names/`, and `DISPLAY_NAME_FONTS` lists their URLs by font family. `@discord-mana/messages` declares them with `@font-face`, so a browser only downloads a font when a name on the page uses it. Discord renamed them (Sakura is Cherry Bomb One, Jellybean is Chicle, Modern is MuseoModerno, Medieval is Neo Castel, 8Bit is Pixelify Sans, Vampyre is Sinistre, Tempo is Zilla Slab, Monkey Bars is Playpen Sans, Mainframe is Orbitron, Headbang is New Rocker and Journal is Kalam). Those eleven name the SIL Open Font License 1.1 in their metadata. Pricedown is Typodermic Fonts' "Pricedown For Discord" and names no license.

Part of [discord-mana](https://github.com/Darker-Ink/discord-components).
