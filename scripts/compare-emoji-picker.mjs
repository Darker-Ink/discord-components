// Renders Discord's emoji picker (through the reference server) and ours (the playground's `emoji-picker-fixtures`
// story) from the same fixture, runs the fixture's steps on both, then diffs pixels and DOM.
//
//   node scripts/compare-emoji-picker.mjs [<fixture>] [--theme light|dark|darker|midnight|all] [--dom] [--out dir]
//
// Fixtures live in scripts/fixtures/emoji-picker/<fixture>.json (`"sample": true` adds _sample.json's data):
//   { "data": { "picker_intention": "CHAT", guild_id, guilds: [{ id, name, emojis }], frequently_used,
//               diversity_surrogate, emoji_urls },
//     "steps": [ { "type": "text" } | { "press": "ArrowDown" } | { "hover": "<selector>" } | { "click": "<selector>" }
//                | { "scroll": px } | { "wait": ms } ] }
// Selectors run inside the picker on both sides, so they use attributes rather than class names. Both sides draw
// unicode emoji from emoji-sprites' Twemoji sheets: the reference's sprite sheets and sprite indexes are swapped
// for them (scripts/fixtures/emoji-picker/reference.js). "{{assets}}" stands for the playground's /messages folder.
//
// Needs both servers: the playground (OURS_URL, default http://localhost:5173) and the reference renderer for
// build 688118 (REF_URL, default http://localhost:5177).
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import { chromium } from 'playwright-core';

const OURS = process.env.OURS_URL ?? 'http://localhost:5173';
const REF = process.env.REF_URL ?? 'http://localhost:5177';
const THEMES = ['light', 'dark', 'darker', 'midnight'];
const DIR = path.resolve('scripts/fixtures/emoji-picker');

const args = process.argv.slice(2);
let only = null;
let themes = ['dark'];
let showDom = false;
let out = path.resolve('.cache/compare');
while (args.length) {
  const arg = args.shift();
  if (arg === '--theme') {
    const value = args.shift();
    themes = value === 'all' ? THEMES : [value];
  } else if (arg === '--dom') showDom = true;
  else if (arg === '--out') out = path.resolve(args.shift());
  else only = arg;
}
fs.mkdirSync(out, { recursive: true });

const names = only
  ? [only]
  : fs
      .readdirSync(DIR)
      .filter((f) => f.endsWith('.json') && !f.startsWith('_'))
      .map((f) => f.slice(0, -5));
const referenceSource = fs.readFileSync(path.join(DIR, 'reference.js'), 'utf8').trim().replace(/;$/, '');

// The Twemoji sheets of emoji-sprites, served by the playground, and each emoji's tile on them.
const require = createRequire(path.resolve('packages/emoji/package.json'));
const spritesDir = path.dirname(require.resolve('emoji-sprites/data/emojis.json')).replace(/\/data$/, '');
const sheet = (file) => `${OURS}/@fs${fs.realpathSync(path.join(spritesDir, 'sprites/twemoji', file))}`;
const SPRITE_SHEETS = {
  emoji: sheet('base_sprites.webp'),
  '': sheet('skin_tone_1.webp'),
  '1f3fb': sheet('skin_tone_2.webp'),
  '1f3fc': sheet('skin_tone_3.webp'),
  '1f3fd': sheet('skin_tone_4.webp'),
  '1f3fe': sheet('skin_tone_5.webp'),
  '1f3ff': sheet('skin_tone_6.webp'),
};
const SPRITE_INDEXES = Object.fromEntries(
  JSON.parse(fs.readFileSync(path.join(spritesDir, 'data/emojis.json'), 'utf8'))
    .emojis.filter((emoji) => emoji.spriteIndex != null)
    .map((emoji) => [emoji.surrogates, emoji.spriteIndex]),
);

const normalizeHtml = (html) =>
  html
    .replace(/(?<=["\s])_([\w/-]+?)_[a-z0-9]{5}_\d+(?=["\s])/g, '$1')
    .replace(/(?<=["\s])([\w/-]+?)_[\w-]{6}(?=["\s])/g, '$1')
    .replace(/ style="padding: 24px;"/, '')
    .replace(/\b_r_[0-9a-z]+_/g, '_r_')
    .replace(/\buid_\w+/g, 'uid')
    .replace(/></g, '>\n<');

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

const newPage = async () => {
  const page = await browser.newPage({ viewport: { width: 640, height: 600 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return { page, errors };
};

const runSteps = async (page, steps) => {
  const root = page.locator('[data-story]');
  for (const step of steps ?? []) {
    if (step.type != null) await page.keyboard.type(step.type, { delay: 20 });
    else if (step.press != null) await page.keyboard.press(step.press);
    else if (step.hover != null) await root.locator(step.hover).first().hover();
    else if (step.click != null) await root.locator(step.click).first().click();
    else if (step.scroll != null) {
      const grid = root.locator('#emoji-picker-grid');
      const box = await grid.boundingBox();
      await page.mouse.move(box.x + box.width - 4, box.y + 4);
      await page.evaluate((top) => {
        const scroller = document.querySelector('#emoji-picker-grid [dir="ltr"]');
        scroller.scrollTop = top;
      }, step.scroll);
      await page.waitForTimeout(300);
    } else if (step.wait != null) await page.waitForTimeout(step.wait);
    await page.waitForTimeout(120);
  }
};

const capture = async (page, errors, fixture) => {
  const root = page.locator('[data-story]');
  await root.waitFor({ timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  // Sprite sheets and the lazily loaded emoji lookup.
  await page.waitForTimeout(1500);
  await runSteps(page, fixture.steps);
  await page.waitForTimeout(700);
  const box = await root.boundingBox();
  const shot = await page.screenshot({
    clip: { x: 0, y: 0, width: 640, height: Math.max(1, Math.ceil(box.y + box.height)) },
    animations: 'disabled',
    caret: 'hide',
  });
  const html = await root.evaluate((el) => el.outerHTML);
  const selected = await page.evaluate(() => window.__selected ?? window.__selectedEmoji ?? null);
  return { png: PNG.sync.read(shot), html, selected, errors };
};

const captureRef = async (fixture, theme) => {
  const { page, errors } = await newPage();
  await page.goto(`${REF}/`);
  await page.evaluate(
    async ([source, data, theme]) => {
      ref.setTheme(theme);
      const render = (0, eval)(`(${source}\n)`);
      const element = await render(ref, data);
      await ref.loadTranslations();
      await ref.render(
        ref.React.createElement('div', { 'data-story': 'emoji-picker-fixtures', style: { padding: 24 } }, element),
      );
      // Strings load with the chunks the picker requires while it renders.
      await new Promise((resolve) => setTimeout(resolve, 500));
      await ref.loadTranslations();
    },
    [referenceSource, { ...fixture.data, sprite_sheets: SPRITE_SHEETS, sprite_indexes: SPRITE_INDEXES }, theme],
  );
  const result = await capture(page, errors, fixture);
  await page.close();
  return result;
};

const captureOurs = async (fixture, name, theme) => {
  const { page, errors } = await newPage();
  await page.goto(
    `${OURS}/?embed&collection=messages&story=emoji-picker-fixtures&fixture=emoji-picker/${name}&theme=${theme}`,
  );
  const result = await capture(page, errors, fixture);
  await page.close();
  return result;
};

const pad = (png, width, height) => {
  if (png.width === width && png.height === height) return png;
  const padded = new PNG({ width, height, fill: true });
  PNG.bitblt(png, padded, 0, 0, png.width, png.height, 0, 0);
  return padded;
};

const assets = `${OURS}/messages`;
let failures = 0;
for (const name of names) {
  const read = (file) => JSON.parse(fs.readFileSync(path.join(DIR, file), 'utf8').replaceAll('{{assets}}', assets));
  const fixture = read(`${name}.json`);
  if (fixture.sample) fixture.data = { ...read('_sample.json'), ...fixture.data };
  console.log(`# emoji-picker/${name}`);
  for (const theme of themes) {
    const ref = await captureRef(fixture, theme);
    const ours = await captureOurs(fixture, name, theme);
    const width = Math.max(ref.png.width, ours.png.width);
    const height = Math.max(ref.png.height, ours.png.height);
    const a = pad(ref.png, width, height);
    const b = pad(ours.png, width, height);
    const diff = new PNG({ width, height });
    const changed = pixelmatch(a.data, b.data, diff.data, width, height, { threshold: 0.1 });
    const base = path.join(out, `emoji-picker-${name}-${theme}`);
    fs.writeFileSync(`${base}-ref.png`, PNG.sync.write(a));
    fs.writeFileSync(`${base}-ours.png`, PNG.sync.write(b));
    fs.writeFileSync(`${base}-diff.png`, PNG.sync.write(diff));
    const refDom = normalizeHtml(ref.html);
    const ourDom = normalizeHtml(ours.html);
    const domMatch = refDom === ourDom;
    const selectedMatch = JSON.stringify(ref.selected) === JSON.stringify(ours.selected);
    if (changed > 0 || !domMatch || !selectedMatch) failures++;
    console.log(
      `${theme}: ${changed} px differ (${((changed / (width * height)) * 100).toFixed(3)}%), DOM ${domMatch ? 'identical' : 'differs'}, selection ${selectedMatch ? 'identical' : `differs: ref=${JSON.stringify(ref.selected)} ours=${JSON.stringify(ours.selected)}`} -> ${base}-*.png`,
    );
    for (const [label, result] of [
      ['ref', ref],
      ['ours', ours],
    ])
      if (result.errors.length) console.log(`  ${label} errors: ${result.errors.join(' | ')}`);
    if (showDom) {
      console.log('--- ref DOM\n' + refDom);
      console.log('--- our DOM\n' + ourDom);
    } else if (!domMatch) {
      fs.writeFileSync(`${base}-ref.html`, refDom);
      fs.writeFileSync(`${base}-ours.html`, ourDom);
      const r = refDom.split('\n');
      const o = ourDom.split('\n');
      const at = r.findIndex((line, i) => line !== o[i]);
      console.log(
        `  first DOM difference at line ${at} (full DOMs in ${base}-*.html):\n  ref:  ${r[at]}\n  ours: ${o[at]}`,
      );
    }
  }
}
await browser.close();
process.exitCode = failures > 0 ? 1 : 0;
