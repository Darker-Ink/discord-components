# @discord-mana/builders

A message builder for Discord. You edit embeds and Components v2 in place, and the message is checked against Discord's limits as you type. There is also a headless core you can use with your own UI.

```bash
npm i @discord-mana/builders
```

## The builder

```tsx
import { AppRoot } from '@discord-mana/components';
import { MessageBuilder, toJSON } from '@discord-mana/builders';

<AppRoot theme="darker">
  <MessageBuilder defaultValue={{ content: 'Hello!' }} onChange={(doc) => console.log(toJSON(doc))} />
</AppRoot>;
```

| Prop                | What it does                                                                                |
| ------------------- | ------------------------------------------------------------------------------------------- |
| `defaultValue`      | A message payload to start from                                                             |
| `value`, `onChange` | Controlled mode. `onChange` gets a document; turn it into a payload with `toJSON`           |
| `mode`              | `classic`, `cv2` (Components v2) or `poll`                                                  |
| `target`            | `webhook` (default), `message` for a bot, or `interaction`. Changes which flags are allowed |
| `restrictions`      | Turn off parts of the builder (see below)                                                   |
| `resolvers`         | Users, roles, channels and emoji, the same as for `Message`                                 |
| `author`            | The name and avatar shown on the message                                                    |
| `webhookStorageKey` | Lets people save their webhook URL in local storage                                         |

The pieces are also exported on their own (`BuilderCanvas`, `ComponentPalette`, `ValidationPanel`, `JsonPanel`, `WebhookPanel` and more) if you want your own layout. Put them inside a `BuilderProvider`.

## Restrictions

You can turn off modes, components, embed parts and message fields, and lower limits. You can't raise Discord's limits.

```tsx
import { MessageBuilder, mergeRestrictions, restrictionPresets } from '@discord-mana/builders';

const tagRules = mergeRestrictions(restrictionPresets.textOnly, {
  modes: ['cv2'],
  counts: { container: 1 },
  message: { username: false, avatar_url: false },
  limits: { textDisplay: 1000 },
});

<MessageBuilder restrictions={tagRules} />;
```

- `components` takes names like `file`, `container`, `linkButton` or `stringSelect`, plus `button`, `select` and `default` for groups. `{ button: false, linkButton: true }` allows only link buttons.
- `embeds` is `false` or an object of parts: `{ image: false, fields: false }`.
- `restrictionPresets.textOnly` allows text only. `restrictionPresets.nonInteractive` matches what webhooks without an app can send.
- `mergeRestrictions` combines rules, and the strictest one wins.
- Anything a pasted payload has that isn't allowed shows up as an error. `sanitize(doc, restrictions)` removes it.

## Headless

`@discord-mana/builders/core` has no UI and no CSS.

```tsx
import { useMessageBuilder } from '@discord-mana/builders';

const builder = useMessageBuilder({ defaultValue: { content: 'Hello!' } });

builder.actions.insert(null, 'embeds', 0, 'embed');
builder.undo();
builder.issues; // validation errors and warnings
builder.toJSON(); // the payload
```

The document is the message payload as a tree, and each node has a `uid`. `fromJSON` and `toJSON` convert between the two. Every edit is undoable.

## Validation

```ts
import { validateMessage } from '@discord-mana/builders';

const issues = validateMessage(payload, { target: 'webhook' });
// [{ path: ['embeds', 0, 'title'], code: 'MAX_LENGTH', message: 'Title is too long (300/256)', severity: 'error' }]
```

Every limit is in `limits`, and `limitSources` says where in Discord's docs each one comes from.

Collapsibles and overflow menus aren't in Discord's docs yet. Their rules come from Discord's client and are marked `inferred` in `ruleSources`.

## Sending to a webhook

```ts
import { sendWebhookMessage } from '@discord-mana/builders';

const result = await sendWebhookMessage(webhookUrl, payload, { wait: true });
if (!result.ok) console.log(result.message, result.issues);
```

It doesn't throw. Discord's errors come back as `issues` with the same paths as `validateMessage`. You can also pass `files`, `threadId`, `username` and `avatarUrl`.

Part of [discord-mana](https://github.com/Darker-Ink/discord-components).
