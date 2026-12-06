# @discord-mana/playground

Every component with live props, in all four themes. Live at https://play.discord-mana.dev.

```bash
pnpm dev
```

This runs from the repo root and starts at http://localhost:5173. Add `?embed&collection=<id>&story=<id>&theme=<theme>` to show one story by itself, which is what the compare scripts use.

```bash
pnpm deploy:playground
```

Deploying builds the playground and serves it from Cloudflare Workers on `play.discord-mana.dev`. Run `npx wrangler login` first. The build is about 205 MB, mostly syntax highlighting grammars and Rive files.
