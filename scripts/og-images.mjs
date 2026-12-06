// Renders the link preview images of the four sites: the logo thumbnail the component embeds show and a
// 1200x630 Open Graph image per site. Output goes to each site's public/link-preview/ folder (committed).
//
//   CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/og-images.mjs
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const ROOT = path.resolve(import.meta.dirname, '..');
const AVATAR_SVG = fs.readFileSync(path.join(ROOT, 'packages/site/public/avatar.svg'), 'utf8');
const FONTS = path.join(ROOT, 'packages/tokens/src/fonts');

const SITES = [
  { dir: 'packages/site', host: 'discord-mana.dev', headline: 'Discord’s UI components for React.' },
  {
    dir: 'packages/playground',
    host: 'play.discord-mana.dev',
    headline: 'Try every discord-mana component in your browser.',
  },
  {
    dir: 'packages/builder-site',
    host: 'builder.discord-mana.dev',
    headline: 'Make Discord messages and send them with a webhook.',
  },
  {
    dir: 'packages/preview',
    host: 'preview.discord-mana.dev',
    headline: 'Turn Discord messages into a web page you can link to.',
  },
];

const fontFace = (weight, file) =>
  `@font-face{font-family:'gg sans';font-weight:${weight};src:url(data:font/woff2;base64,${fs
    .readFileSync(path.join(FONTS, file))
    .toString('base64')}) format('woff2')}`;
const FONT_CSS = [fontFace(500, 'gg-sans-500.woff2'), fontFace(700, 'gg-sans-700.woff2')].join('');

const ogHtml = (site) => `<!doctype html><html><head><style>${FONT_CSS}
  *{box-sizing:border-box;margin:0}
  body{width:1200px;height:630px;overflow:hidden;background:#121214;font-family:'gg sans',sans-serif;color:#f2f3f5;
    display:flex;flex-direction:column;justify-content:center;padding:0 96px;
    background-image:radial-gradient(900px 520px at 0% 0%,rgba(88,101,242,.28),transparent 70%)}
  svg{width:112px;height:112px;border-radius:28px}
  h1{margin-top:48px;font-size:72px;line-height:1.08;font-weight:700;letter-spacing:-.02em}
  p{margin-top:24px;font-size:30px;font-weight:500;color:#9b9ca3}
</style></head><body>${AVATAR_SVG}<h1>${site.headline}</h1><p>${site.host}</p></body></html>`;

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium' });

const render = async (html, viewport, type, quality) => {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const image = await page.screenshot({ type, quality });
  await page.close();
  return image;
};

const write = (file, data) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, data);
  console.log(`${path.relative(ROOT, file)}  ${(data.length / 1024).toFixed(1)} KB`);
};

try {
  const logo = await render(
    `<!doctype html><style>*{margin:0}svg{display:block;width:256px;height:256px}</style>${AVATAR_SVG}`,
    { width: 256, height: 256 },
    'png',
  );
  for (const site of SITES) {
    const out = path.join(ROOT, site.dir, 'public/link-preview');
    write(path.join(out, 'logo.png'), logo);
    write(path.join(out, 'og.jpg'), await render(ogHtml(site), { width: 1200, height: 630 }, 'jpeg', 90));
  }
} finally {
  await browser.close();
}
