# @discord-mana/components

Discord's design system for React: buttons, inputs, selects, modals, tooltips, menus, date pickers, toasts and more.

```bash
npm i @discord-mana/components
```

Wrap your app in `AppRoot`. It sets the theme and the layers that popouts, tooltips and modals render into.

```tsx
import { AppRoot, Button } from '@discord-mana/components';

export const App = () => (
  <AppRoot theme="darker">
    <Button text="Click me" onClick={() => console.log('clicked')} />
  </AppRoot>
);
```

Some components play Rive animations. Discord's CDN blocks other sites from loading the `.riv` files, so host them yourself and point to them:

```ts
import { setRiveAssetUrlResolver } from '@discord-mana/components';

setRiveAssetUrlResolver((url) => `/rive/${url.split('/').pop()}`);
```

Components take the same props as Discord's. You can try them all in the [playground](https://play.discord-mana.dev).

Part of [discord-mana](https://github.com/Darker-Ink/discord-components).
