# @discord-mana/site

The home page at https://discord-mana.dev.

```bash
pnpm --filter @discord-mana/site dev
```

```bash
pnpm deploy:site
```

Deploying builds the page and serves it from Cloudflare Workers on `discord-mana.dev`. A second Worker (`wrangler.www.jsonc`) redirects `www.discord-mana.dev` to it. The `discord-mana.dev` zone has to be on the same Cloudflare account, and you'll need `npx wrangler login` first.
