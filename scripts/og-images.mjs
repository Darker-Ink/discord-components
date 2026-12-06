// Renders the link preview images of the four sites from their own UI: the logo thumbnail, a 1200x630 Open
// Graph image per site and the screenshots the component embeds show in their galleries. Output goes to each
// site's public/link-preview/ folder (committed). Rerun after UI changes:
//
//   CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/og-images.mjs [site|playground|builder|preview ...]
//
// Each site is served by its own dev server: one already listening on the port below is reused, otherwise
// the script starts it (and stops it when done).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file));
const AVATAR_SVG = read('packages/site/public/avatar.svg').toString();
const FONTS = path.join(ROOT, 'packages/tokens/src/fonts');

// Two gallery items sit side by side in square tiles; the shots are padded to that shape.
const STORY = { viewport: { width: 720, height: 900 }, scale: 2, element: '[data-story]', aspect: 1 };

const SITES = {
  site: {
    dir: 'packages/site',
    port: 5190,
    command: ['exec', 'vite', '--port', '5190', '--strictPort'],
    host: 'discord-mana.dev',
    headline: 'Discord’s interface, in React.',
    // The hero repeats the headline, so the image shows the live message under it.
    og: { path: '/', viewport: { width: 800, height: 560 }, scrollTo: 'figure' },
    shots: [{ name: 'specimen', path: '/', viewport: { width: 1280, height: 1000 }, element: 'figure ol', scale: 2 }],
  },
  playground: {
    dir: 'packages/playground',
    port: 5173,
    command: ['exec', 'vite', '--port', '5173', '--strictPort'],
    host: 'play.discord-mana.dev',
    headline: 'Every component, with live props.',
    og: { path: '/?collection=messages&story=components-v2&theme=darker', viewport: { width: 1440, height: 900 } },
    // The stories alone (embed mode), so they stay readable in a gallery tile.
    shots: [
      { name: 'components', path: '/?embed&collection=messages&story=components-v2&theme=darker', ...STORY },
      {
        name: 'modal',
        path: '/?embed&collection=messages&story=interaction-modal&theme=darker',
        viewport: { width: 860, height: 860 },
        scale: 1.5,
        clicks: [['button', 'Open modal']],
      },
    ],
  },
  builder: {
    dir: 'packages/builder-site',
    port: 5191,
    command: ['exec', 'vite', '--port', '5191', '--strictPort'],
    host: 'builder.discord-mana.dev',
    headline: 'Build Discord messages where they render.',
    og: { path: '/', viewport: { width: 1440, height: 900 } },
    shots: [
      {
        name: 'components',
        path: '/',
        viewport: { width: 1280, height: 760 },
        clicks: [
          ['button', 'New'],
          ['menuitem', 'Components v2 example'],
        ],
      },
    ],
  },
  preview: {
    dir: 'packages/preview',
    port: 5192,
    command: ['exec', 'vite', 'dev', '--port', '5192', '--strictPort'],
    host: 'preview.discord-mana.dev',
    headline: 'Share Discord messages as a link.',
    og: { path: '/p/demo?theme=dark', viewport: { width: 1280, height: 800 } },
    shots: [{ name: 'viewer', path: '/p/demo?theme=dark', viewport: { width: 960, height: 640 }, scale: 1.5 }],
  },
};

const names = process.argv.slice(2).filter((name) => name in SITES);
const selected = names.length > 0 ? names : Object.keys(SITES);

const reachable = async (url) => {
  try {
    await fetch(url, { signal: AbortSignal.timeout(2000) });
    return true;
  } catch {
    return false;
  }
};

const servers = [];
const ensureServer = async (site) => {
  const url = `http://localhost:${site.port}`;
  if (await reachable(url)) return url;
  console.log(`starting ${site.dir} on ${site.port}`);
  const child = spawn('pnpm', site.command, { cwd: path.join(ROOT, site.dir), stdio: 'ignore', detached: true });
  servers.push(child);
  for (let i = 0; i < 120; i++) {
    if (await reachable(url)) return url;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`${site.dir} did not start on ${site.port}`);
};

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium' });

// Encodes with Chromium's own encoders, so no image library is needed.
const encoder = await browser.newPage();
const encode = async (png, type, quality) => {
  const dataUrl = await encoder.evaluate(
    async ({ base64, type, quality }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${base64}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      canvas.getContext('2d').drawImage(image, 0, 0);
      return canvas.toDataURL(type, quality);
    },
    { base64: png.toString('base64'), type, quality },
  );
  return Buffer.from(dataUrl.split(',')[1], 'base64');
};

const capture = async (
  url,
  { viewport = { width: 1440, height: 900 }, scale = 1, element, clicks = [], scrollTo, aspect } = {},
) => {
  const context = await browser.newContext({ viewport, deviceScaleFactor: scale, colorScheme: 'dark' });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });
  for (const [role, name] of clicks) await page.getByRole(role, { name, exact: true }).first().click();
  if (scrollTo != null) {
    await page.evaluate(
      (selector) =>
        window.scrollTo(0, document.querySelector(selector).getBoundingClientRect().top + window.scrollY - 48),
      scrollTo,
    );
  }
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1200);
  let png = element != null ? await page.locator(element).first().screenshot() : await page.screenshot();
  if (aspect != null) {
    // Gallery tiles crop to their own shape: pad the shot to it, in the color behind the element.
    const background = await page
      .locator(element)
      .first()
      .evaluate((node) => {
        for (let current = node; current != null; current = current.parentElement) {
          const color = getComputedStyle(current).backgroundColor;
          if (color !== 'rgba(0, 0, 0, 0)' && color !== 'transparent') return color;
        }
        return '#000';
      });
    png = await pad(png, aspect, background, 24 * scale);
  }
  await context.close();
  return png;
};

const pad = async (png, aspect, background, margin) => {
  const dataUrl = await encoder.evaluate(
    async ({ base64, aspect, background, margin }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${base64}`;
      await image.decode();
      let width = image.naturalWidth + 2 * margin;
      let height = image.naturalHeight + 2 * margin;
      if (width / height < aspect) width = Math.round(height * aspect);
      else height = Math.round(width / aspect);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      context.fillStyle = background;
      context.fillRect(0, 0, width, height);
      context.drawImage(
        image,
        Math.round((width - image.naturalWidth) / 2),
        Math.round((height - image.naturalHeight) / 2),
      );
      return canvas.toDataURL('image/png');
    },
    { base64: png.toString('base64'), aspect, background, margin },
  );
  return Buffer.from(dataUrl.split(',')[1], 'base64');
};

const write = (file, data) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, data);
  console.log(`  ${path.relative(ROOT, file)}  ${(data.length / 1024).toFixed(1)} KB`);
};

const fontFace = (weight, file) =>
  `@font-face{font-family:'gg sans';font-weight:${weight};src:url(data:font/woff2;base64,${fs
    .readFileSync(path.join(FONTS, file))
    .toString('base64')}) format('woff2')}`;
const FONT_CSS = [
  fontFace(500, 'gg-sans-500.woff2'),
  fontFace(600, 'gg-sans-600.woff2'),
  fontFace(700, 'gg-sans-700.woff2'),
].join('');

// The Open Graph image: the brand and the site's headline on the left, its UI on the right.
const ogHtml = (site, shot) => `<!doctype html><html><head><style>${FONT_CSS}
  *{box-sizing:border-box;margin:0}
  body{width:1200px;height:630px;overflow:hidden;background:#121214;font-family:'gg sans',sans-serif;color:#f2f3f5;position:relative}
  .glow{position:absolute;inset:0;background:radial-gradient(900px 520px at 0% 0%,rgba(88,101,242,.28),transparent 70%)}
  .text{position:absolute;left:72px;top:72px;bottom:72px;width:430px;display:flex;flex-direction:column}
  .brand{display:flex;align-items:center;gap:16px;font-size:30px;font-weight:600;letter-spacing:-.01em}
  .brand svg{width:64px;height:64px;border-radius:16px}
  h1{margin-top:auto;font-size:54px;line-height:1.08;font-weight:700;letter-spacing:-.02em}
  .host{margin-top:24px;font-size:24px;font-weight:500;color:#9b9ca3}
  .shot{position:absolute;left:560px;top:72px;width:760px;border-radius:14px;overflow:hidden;
    border:1px solid rgba(255,255,255,.12);box-shadow:0 24px 64px rgba(0,0,0,.5)}
  .shot img{display:block;width:100%}
</style></head><body><div class="glow"></div>
  <div class="text"><div class="brand">${AVATAR_SVG}discord-mana</div><h1>${site.headline}</h1><div class="host">${site.host}</div></div>
  <div class="shot"><img src="data:image/png;base64,${shot.toString('base64')}"></div>
</body></html>`;

const renderHtml = async (html, viewport) => {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot();
  await context.close();
  return png;
};

try {
  const logo = await renderHtml(
    `<!doctype html><style>*{margin:0}svg{display:block;width:256px;height:256px}</style>${AVATAR_SVG}`,
    { width: 256, height: 256 },
  );
  for (const name of selected) {
    const site = SITES[name];
    console.log(name);
    const base = await ensureServer(site);
    const out = path.join(ROOT, site.dir, 'public/link-preview');
    write(path.join(out, 'logo.png'), logo);
    // Captured at 2x so the scaled-down UI stays crisp.
    const ogShot = await capture(base + site.og.path, { ...site.og, scale: 2 });
    write(
      path.join(out, 'og.jpg'),
      await encode(await renderHtml(ogHtml(site, ogShot), { width: 1200, height: 630 }), 'image/jpeg', 0.9),
    );
    for (const shot of site.shots) {
      write(
        path.join(out, `${shot.name}.webp`),
        await encode(await capture(base + shot.path, shot), 'image/webp', 0.86),
      );
    }
  }
} finally {
  await browser.close();
  for (const child of servers) process.kill(-child.pid);
}
