# discord-mana

Discord's UI components for React. The styles, props and markup come from Discord's web client, and each component is compared against the client in all four themes.

[Home](https://discord-mana.dev) · [Playground](https://play.discord-mana.dev) · [Preview](https://preview.discord-mana.dev) · [Builder](https://builder.discord-mana.dev)

## Install

```bash
npm i discord-mana
```

`discord-mana` includes every package below. You can also install them one at a time.

| Package                    | Contents                                                 |
| -------------------------- | -------------------------------------------------------- |
| `@discord-mana/tokens`     | Colors, spacing, fonts and themes                        |
| `@discord-mana/icons`      | Discord's icons                                          |
| `@discord-mana/components` | Buttons, inputs, selects, modals, menus, toasts and more |
| `@discord-mana/messages`   | Messages, embeds, attachments and message components     |
| `@discord-mana/markdown`   | Discord's markdown                                       |
| `@discord-mana/slate`      | The chat input                                           |
| `@discord-mana/builders`   | A message builder for embeds and Components v2           |

## Usage

Wrap your app in `AppRoot`. It sets the theme and the layers that popouts and modals render into.

```tsx
import { AppRoot, Button } from 'discord-mana';

export const App = () => (
  <AppRoot theme="darker">
    <Button text="Click me" onClick={() => console.log('clicked')} />
  </AppRoot>
);
```

Components take the same props as Discord's.

## Themes

| Theme | Value      |
| ----- | ---------- |
| Light | `light`    |
| Ash   | `dark`     |
| Dark  | `darker`   |
| Onyx  | `midnight` |

Use `ThemeProvider` to give part of the page a different theme.

## Messages

`Message` renders a message object in the shape the Discord API returns.

```tsx
import { Message } from '@discord-mana/messages';
import { renderEmbedMarkdown, renderMessageMarkdown } from '@discord-mana/markdown';

<Message
  renderMarkdown={renderMessageMarkdown}
  renderEmbedMarkdown={renderEmbedMarkdown}
  message={{
    id: '1',
    channel_id: '1',
    type: 0,
    timestamp: '2026-01-01T12:00:00.000Z',
    edited_timestamp: null,
    content: 'Hello!',
    author: { id: '1', username: 'wumpus', global_name: 'Wumpus', avatar: null },
    embeds: [{ title: 'An embed', description: 'Some text', color: 0x5865f2 }],
    components: [{ type: 1, components: [{ type: 2, style: 1, label: 'Click me', custom_id: 'click' }] }],
  }}
  onInteraction={({ data }) => console.log(data.custom_id)}
/>;
```

Without `renderMarkdown`, content shows as plain text. `openInteractionModal` shows a modal from the payload a bot would send.

## Markdown

```tsx
import { Markdown } from '@discord-mana/markdown';

<Markdown content="**Hi** <@1234> ||spoiler|| <t:1764158400:R>" />;
```

Code blocks need a grammar for each language. See the [markdown README](packages/markdown/README.md).

## Chat input

```tsx
import { ChannelTextArea } from '@discord-mana/slate';

<ChannelTextArea placeholder="Message #general" onSubmit={(text) => console.log(text)} />;
```

## Message builder

```tsx
import { MessageBuilder, toJSON } from '@discord-mana/builders';

<MessageBuilder defaultValue={{ content: 'Hello!' }} onChange={(doc) => console.log(toJSON(doc))} />;
```

You edit the message in place, and it's checked against Discord's limits as you type. See the [builders README](packages/builders/README.md).

## Rive animations

Some components, like expressive buttons, play Rive animations. Discord's CDN blocks other sites from loading the `.riv` files, so host them yourself and call `setRiveAssetUrlResolver` to point to them.

## Development

```bash
pnpm install
pnpm dev
```

This starts the playground at http://localhost:5173.

The scripts in `scripts/` download Discord's web build and extract styles, tokens and icons from it. To compare a component against Discord, start the reference server and run a compare:

```bash
node scripts/reference/server.mjs 5174
```

```bash
node scripts/compare.mjs mana/button --theme all
```

| Command              | What it does                                        |
| -------------------- | --------------------------------------------------- |
| `pnpm dev`           | Start the playground                                |
| `pnpm build`         | Build the packages                                  |
| `pnpm build:sites`   | Build the sites                                     |
| `pnpm deploy:<name>` | Deploy `playground`, `preview`, `builder` or `site` |
| `pnpm typecheck`     | Type check                                          |
| `pnpm lint`          | Lint                                                |
| `pnpm format`        | Format                                              |

## License

MIT
