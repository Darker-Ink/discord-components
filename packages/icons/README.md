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

Part of [discord-mana](https://github.com/Darker-Ink/discord-components).
