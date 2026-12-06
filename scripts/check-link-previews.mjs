// Checks each site's link preview against Discord's rules for component embeds
// (https://discord.com/developers/docs/link-previews/component-embeds) and its Open Graph fallback, and prints
// each payload's size and component count.
//
//   node scripts/check-link-previews.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SITES = [
  ['packages/site', 'discord-mana.dev'],
  ['packages/playground', 'play.discord-mana.dev'],
  ['packages/builder-site', 'builder.discord-mana.dev'],
  ['packages/preview', 'preview.discord-mana.dev'],
];

const MAX_BYTES = 3000;
const MAX_COMPONENTS = 40;
const MAX_GALLERY_ITEMS = 10;
const ALLOWED_TYPES = new Set([1, 2, 9, 10, 11, 12, 14, 17]);
const BUTTON_KEYS = new Set(['id', 'type', 'url', 'style', 'label', 'emoji', 'disabled']);
const MEDIA_EXTENSIONS = /\.(png|gif|jpe?g|webp|avif|mp4|webm|mov)$/i;
const IMAGE_EXTENSIONS = /\.(png|gif|jpe?g|webp|avif)$/i;

/** Width and height of a PNG, JPEG or WebP file. */
const imageSize = (buffer) => {
  if (buffer.readUInt32BE(0) === 0x89504e47) return [buffer.readUInt32BE(16), buffer.readUInt32BE(20)];
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    const chunk = buffer.toString('ascii', 12, 16);
    if (chunk === 'VP8 ') return [buffer.readUInt16LE(26) & 0x3fff, buffer.readUInt16LE(28) & 0x3fff];
    if (chunk === 'VP8L') {
      const bits = buffer.readUInt32LE(21);
      return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1];
    }
    if (chunk === 'VP8X') return [buffer.readUIntLE(24, 3) + 1, buffer.readUIntLE(27, 3) + 1];
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8) {
    let offset = 2;
    while (offset < buffer.length) {
      const marker = buffer[offset + 1];
      const length = buffer.readUInt16BE(offset + 2);
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return [buffer.readUInt16BE(offset + 7), buffer.readUInt16BE(offset + 5)];
      }
      offset += 2 + length;
    }
  }
  return null;
};

let failed = false;

for (const [dir, host] of SITES) {
  const errors = [];
  const publicDir = path.join(ROOT, dir, 'public');
  const origin = `https://${host}`;

  // A URL on this site must point at a file in its public folder.
  const checkLocalFile = (url, where) => {
    const { hostname, pathname } = new URL(url);
    if (hostname !== host) return null;
    const file = path.join(publicDir, decodeURIComponent(pathname));
    if (!fs.existsSync(file)) {
      errors.push(`${where}: ${pathname} is not in ${path.relative(ROOT, publicDir)}`);
      return null;
    }
    return file;
  };

  const checkUrl = (url, where, { media = false } = {}) => {
    if (typeof url !== 'string' || url.length > 2048) return errors.push(`${where}: missing or too long URL`);
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return errors.push(`${where}: ${url} is not an absolute URL`);
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') errors.push(`${where}: ${url} is not http(s)`);
    if (media) {
      if (!MEDIA_EXTENSIONS.test(parsed.pathname)) errors.push(`${where}: ${url} is not a supported media format`);
      checkLocalFile(url, where);
    }
  };

  // The payload as Discord fetches it.
  const jsonFile = path.join(publicDir, 'discord-embed.json');
  const raw = fs.readFileSync(jsonFile);
  const bytes = raw.byteLength;
  if (bytes > MAX_BYTES) errors.push(`payload is ${bytes} bytes (max ${MAX_BYTES})`);
  const payload = JSON.parse(raw.toString());
  if (Object.keys(payload).join() !== 'component') errors.push('the payload must have only a `component` key');
  const root = payload.component;
  if (root?.type !== 17) errors.push('the top-level component must be a Container (type 17)');

  let count = 0;
  let galleryItems = 0;
  const visit = (component, where, depth) => {
    count++;
    if (!ALLOWED_TYPES.has(component.type)) errors.push(`${where}: type ${component.type} is not allowed`);
    if (component.type === 17 && depth > 0) errors.push(`${where}: containers can't be nested`);
    switch (component.type) {
      case 2: {
        if (component.style !== 5) errors.push(`${where}: buttons must be links (style 5)`);
        const extra = Object.keys(component).filter((key) => !BUTTON_KEYS.has(key));
        if (extra.length > 0) errors.push(`${where}: buttons can't have ${extra.join(', ')}`);
        if (!component.label && !component.emoji) errors.push(`${where}: a button needs a label or an emoji`);
        if (component.label?.length > 80) errors.push(`${where}: label over 80 characters`);
        checkUrl(component.url, where);
        break;
      }
      case 10:
        if (typeof component.content !== 'string' || component.content === '') errors.push(`${where}: empty text`);
        break;
      case 11:
        checkUrl(component.media?.url, where, { media: true });
        if (!IMAGE_EXTENSIONS.test(component.media?.url ?? '')) errors.push(`${where}: thumbnails must be images`);
        break;
      case 12:
        if (!Array.isArray(component.items) || component.items.length === 0) errors.push(`${where}: empty gallery`);
        for (const [index, item] of (component.items ?? []).entries()) {
          galleryItems++;
          checkUrl(item.media?.url, `${where}.items.${index}`, { media: true });
        }
        break;
    }
    for (const [index, child] of (component.components ?? []).entries()) {
      visit(child, `${where}.components.${index}`, depth + 1);
    }
    if (component.accessory != null) visit(component.accessory, `${where}.accessory`, depth + 1);
  };
  if (root != null) visit(root, 'component', 0);
  if (count > MAX_COMPONENTS) errors.push(`${count} components (max ${MAX_COMPONENTS})`);
  if (galleryItems > MAX_GALLERY_ITEMS) errors.push(`${galleryItems} gallery items (max ${MAX_GALLERY_ITEMS})`);

  // The page: the link to the payload and the Open Graph fallback.
  const html = fs.readFileSync(path.join(ROOT, dir, 'index.html'), 'utf8');
  const head = html.slice(0, html.indexOf('</head>'));
  const tags = [...head.matchAll(/<(meta|link)\b([^>]*?)\/?>/gs)].map(([, tag, attributes]) => ({
    tag,
    attributes: Object.fromEntries(
      [...attributes.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value]),
    ),
  }));
  const meta = (key) =>
    tags.find(({ tag, attributes }) => tag === 'meta' && (attributes.property ?? attributes.name) === key)?.attributes
      .content;
  const link = tags.find(({ tag, attributes }) => tag === 'link' && attributes.rel === 'discord:component-embed');
  if (link == null) errors.push('index.html has no <link rel="discord:component-embed">');
  else {
    if (link.attributes.type !== 'application/json') errors.push('the embed link needs type="application/json"');
    if (link.attributes.href !== `${origin}/discord-embed.json`) {
      errors.push(`the embed link must point at ${origin}/discord-embed.json`);
    }
  }
  for (const key of ['og:title', 'og:description', 'og:url', 'og:type', 'og:image', 'theme-color']) {
    if (!meta(key)) errors.push(`index.html has no ${key}`);
  }
  if (meta('og:url') !== `${origin}/`) errors.push(`og:url must be ${origin}/`);
  if (meta('twitter:card') !== 'summary_large_image') errors.push('twitter:card must be summary_large_image');
  if (!/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(meta('theme-color') ?? '')) errors.push('theme-color must be #RRGGBB');
  if (meta('og:image:width') !== '1200' || meta('og:image:height') !== '630') {
    errors.push('og:image:width and og:image:height must be 1200 and 630');
  }
  const ogImage = meta('og:image');
  if (ogImage != null) {
    checkUrl(ogImage, 'og:image', { media: true });
    const file = checkLocalFile(ogImage, 'og:image');
    const size = file != null ? imageSize(fs.readFileSync(file)) : null;
    if (file != null && size?.join('x') !== '1200x630') errors.push(`og:image is ${size?.join('x')}, not 1200x630`);
  }

  console.log(`${host}: ${bytes} bytes, ${count} components, ${galleryItems} gallery items`);
  for (const error of errors) console.log(`  error: ${error}`);
  if (errors.length > 0) failed = true;
}

process.exit(failed ? 1 : 0);
