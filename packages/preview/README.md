# @discord-mana/preview

A Cloudflare Worker that turns Discord messages into hosted pages you can link to or embed. Create an API key, `POST` messages in Discord's API format, and get back a URL. Good for ticket transcripts, logs and docs.

Live at https://preview.discord-mana.dev. The full docs are at https://preview.discord-mana.dev/docs.

## Develop

```bash
cd packages/preview
cp .dev.vars.example .dev.vars
pnpm dev
```

`pnpm dev` applies the local database migrations before it starts.

## Deploy

```bash
npx wrangler login
npx wrangler d1 create discord-mana-preview
npx wrangler r2 bucket create discord-mana-preview-payloads
pnpm db:migrate:remote
openssl rand -base64 32 | npx wrangler secret put SIGNING_SECRET
pnpm run deploy
```

Put the `database_id` that `d1 create` prints into `wrangler.jsonc`. The Worker runs on `preview.discord-mana.dev`, so the `discord-mana.dev` zone has to be on the same Cloudflare account. Large previews take more CPU time than the Workers Free plan allows, so use Workers Paid or lower `MAX_BODY_BYTES`. After that first setup, `pnpm deploy:preview` from the repo root is enough.

Rotating `SIGNING_SECRET` breaks every signed link.

## Limits

These are vars in `wrangler.jsonc`. `GET /api/limits` returns the values in effect.

| Var                              | Default            | Meaning                                                  |
| -------------------------------- | ------------------ | -------------------------------------------------------- |
| `MAX_BODY_BYTES`                 | 10485760 (10 MiB)  | Largest request body (at most 100 MiB).                  |
| `MAX_MESSAGES_PER_PREVIEW`       | 10000              | A sanity cap; the body size is the real limit.           |
| `MAX_PREVIEWS_PER_KEY`           | 1000               | Live (unexpired) previews per key.                       |
| `MAX_STORAGE_BYTES_PER_KEY`      | 1073741824 (1 GiB) | Combined JSON size of a key's live previews.             |
| `DEFAULT_PREVIEW_TTL_SECONDS`    | 2592000 (30 days)  | Lifetime when the request has no `expiresIn`.            |
| `MAX_PREVIEW_TTL_SECONDS`        | 31536000 (1 year)  | Longest `expiresIn` accepted.                            |
| `DEFAULT_SIGNED_URL_TTL_SECONDS` | 3600 (1 hour)      | Signed link lifetime when signing without `expiresIn`.   |
| `MAX_SIGNED_URL_TTL_SECONDS`     | 604800 (7 days)    | Longest signed link lifetime (never past the preview's). |
| `KEY_CREATION_LIMIT`             | 5                  | Keys one IP may create per window.                       |
| `KEY_CREATION_WINDOW_SECONDS`    | 3600               | The key-creation window.                                 |

Expired previews are deleted once a day.

## API

Send the key as `Authorization: Bearer dm_<id>_<secret>`. Errors look like `{ "error": { "code", "message", "details"? } }`.

| Method   | Path                         | Auth              | Does                                                                                    |
| -------- | ---------------------------- | ----------------- | --------------------------------------------------------------------------------------- |
| `POST`   | `/api/keys`                  | none (IP limited) | Creates a key: `{ name? }` → `201 { id, key, name, createdAt }`. The key is shown once. |
| `GET`    | `/api/keys/current`          | key               | The calling key, its usage (`previews`, `bytes`) and the limits.                        |
| `DELETE` | `/api/keys/current`          | key               | Revokes the key and deletes all its previews → `204`.                                   |
| `POST`   | `/api/previews`              | key               | Creates a preview → `201 { id, url, secret, messageCount, size, expiresAt }`.           |
| `GET`    | `/api/previews?limit&cursor` | key               | Your previews, newest first → `{ previews, nextCursor }` (limit 1–100, default 25).     |
| `GET`    | `/api/previews/:id`          | key               | One of your previews.                                                                   |
| `POST`   | `/api/previews/:id`          | key               | Signs a link: `{ expiresIn? }` → `{ url, expiresAt, expiresIn }`.                       |
| `DELETE` | `/api/previews/:id`          | key               | Deletes one of your previews → `204`. Others' previews are `404`.                       |
| `GET`    | `/api/previews/:id/content`  | public / signed   | What the viewer renders. Secret previews need `exp` and `sig`.                          |
| `GET`    | `/api/limits`                | none              | The limits in effect.                                                                   |

`POST /api/previews` takes:

```jsonc
{
  "data": {
    "messages": [/* APIMessage */], // or send the array itself as `data`
    "members": [/* guild members, optional */],
    "roles": [/* roles, optional */],
    "guild": { "id": "1300000000000000001", "name": "My server" }, // optional
  },
  "secret": false, // true: only signed links open it; `url` is null
  "options": {
    "interactive": false, // true: buttons and selects look enabled (clicking does nothing)
    "interactions": false, // true: the embedding page handles interactions (see Interactions)
    "allowedOrigins": ["https://app.example.com"], // optional: who may handle them
    "title": "ticket-1042", // channel-style header and page title
    "theme": "dark", // default theme: light | ash | dark | onyx
  },
  "expiresIn": 604800, // seconds
}
```

Messages are checked against the fields `<Message>` reads, and missing ids and timestamps are filled in. Images and videos aren't re-hosted, so host them yourself. Markdown isn't parsed, apart from user and role mentions.

`members`, `roles` and `guild` show the transcript the way someone in the server sees it. Authors get their nickname, role color, avatar decoration and server tag, mentions show names and role colors, and clicking an author or a user mention opens a view-only profile popout. Each member is a guild member in Discord's API shape (`user`, `nick`, `roles`, `joined_at`, `avatar`, `avatar_decoration_data`), and only `user.id` and `user.username` are required. A member can also carry `bio`, `pronouns`, `banner`, `accent_color`, `theme_colors`, `badges`, `connected_accounts`, `premium_since` and `presence` (status and activities). Discord doesn't send those on a member or a message author, since they come from the user profile endpoint or the gateway, so they're optional extras for a fuller popout. Roles take `id`, `name`, `color`, `colors` (gradients), `icon`, `unicode_emoji` and `position`, and the guild takes `id`, `name` and `icon`, plus `description`, `approximate_member_count` and `approximate_presence_count` for the server profile a member's server tag opens (the counts default to the preview's members). A preview holds up to 1,000 members and 250 roles. Image fields take Discord's hash, loaded from Discord's CDN, or an http(s) URL of your own. `/docs#members` has an example.

## Embedding

Preview pages can be put in an iframe on any site. Add these to the URL to change how they look:

| Param           | Values                 | Default                    |
| --------------- | ---------------------- | -------------------------- |
| `theme`         | light, ash, dark, onyx | `options.theme`, then dark |
| `spacing`       | 0, 4, 8, 16, 24        | 16 (px between groups)     |
| `density`       | compact, default, cozy | default                    |
| `padding`       | 0–64                   | 16 (px)                    |
| `bg`            | default, transparent   | default                    |
| `fontScale`     | 0.75–1.5               | 1                          |
| `saturation`    | 0–1                    | 1                          |
| `chrome`        | 0, 1                   | 1 directly, 0 in an iframe |
| `dates`         | 0, 1                   | 1                          |
| `welcome`       | 0, 1                   | same as `chrome`           |
| `reducedMotion` | 0, 1                   | the viewer's OS setting    |

In an iframe, the page posts its height to the parent whenever it changes:

```js
window.addEventListener('message', (event) => {
  if (event.data?.type === 'discord-mana:resize') iframe.style.height = `${event.data.height}px`;
});
```

With `options.interactions: true` and `?interactions=1`, button clicks, select changes and modal submits are sent to the parent page, which can answer by adding, editing or deleting messages and opening modals. `https://preview.discord-mana.dev/sdk/connect-preview.js` wraps this up, and `/docs#interactions` has an example.
