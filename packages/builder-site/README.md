# @discord-mana/builder-site

The message builder at https://builder.discord-mana.dev. It uses `@discord-mana/builders` and runs entirely in the browser. Drafts are saved to local storage, share links keep the message in the URL hash, and messages are sent to webhooks directly from the page.

```bash
pnpm --filter @discord-mana/builder-site dev
```

This starts at http://localhost:5175. To run the end-to-end tests against it:

```bash
CHROMIUM_PATH=/opt/pw-browsers/chromium pnpm --filter @discord-mana/builder-site test:e2e http://localhost:5175
```

```bash
pnpm deploy:builder
```

Deploying builds the site and serves it from Cloudflare Workers on `builder.discord-mana.dev`. Run `npx wrangler login` first.
