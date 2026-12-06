import { PUBLIC_ORIGIN } from '../shared/links';

// The link preview Discord shows for a /p/:id page: a component embed (one Container, see
// https://discord.com/developers/docs/link-previews/component-embeds) inlined in the page's <head>, plus the
// Open Graph tags it falls back to. Public previews show their title, size and opening message; secret ones
// (and links that don't resolve) only a generic card, so a leaked URL reveals nothing.

/** Discord's limit for a component embed payload, in bytes of the JSON as served (escapes included). */
export const MAX_EMBED_BYTES = 3000;
// Room left under the limit, so the card never sits right at the edge.
const EMBED_BYTE_BUDGET = 2800;

const BRAND_COLOR = 0x5865f2;
const LOGO_URL = `${PUBLIC_ORIGIN}/link-preview/logo.png`;

const MAX_TITLE_LENGTH = 80;
const MAX_EXCERPT_LENGTH = 180;

export interface PreviewCard {
  title: string | null;
  messageCount: number;
  /** The opening message: the first one with text. */
  first: { author: string; excerpt: string } | null;
}

interface MessageLike {
  author?: { id?: string; username?: string; global_name?: string | null };
  content?: string;
  embeds?: { title?: string; description?: string; components?: unknown[] }[];
  components?: unknown[];
}

const firstTextDisplay = (components: unknown[] | undefined, depth = 0): string | null => {
  if (components == null || depth > 6) return null;
  for (const component of components) {
    if (component == null || typeof component !== 'object') continue;
    const node = component as { type?: number; content?: unknown; components?: unknown[] };
    if (node.type === 10 && typeof node.content === 'string' && node.content.trim() !== '') return node.content;
    const nested = firstTextDisplay(node.components, depth + 1);
    if (nested != null) return nested;
  }
  return null;
};

const messageText = (message: MessageLike) => {
  if (typeof message.content === 'string' && message.content.trim() !== '') return message.content;
  const embed = message.embeds?.find((item) => item.title || item.description);
  if (embed != null) return embed.title || embed.description || null;
  return firstTextDisplay(message.components);
};

/** One line of plain text, at most `max` characters (by code point), with an ellipsis when cut. */
export const clip = (text: string, max: number) => {
  const chars = Array.from(text.replace(/\s+/g, ' ').trim());
  return chars.length <= max
    ? chars.join('')
    : `${chars
        .slice(0, max - 1)
        .join('')
        .trimEnd()}…`;
};

/** The server nickname of a user in a preview's `members`. */
const findNick = (members: readonly unknown[] | undefined, userId: string | undefined) => {
  if (members == null || userId == null) return null;
  for (const item of members) {
    const member = item as { user?: { id?: string }; nick?: string | null } | null;
    if (member?.user?.id === userId) return member.nick || null;
  }
  return null;
};

/** The opening message of a (normalized, chronological) message list, for the card. */
export const summarizeMessages = (messages: readonly unknown[], members?: readonly unknown[]): PreviewCard['first'] => {
  for (const item of messages) {
    if (item == null || typeof item !== 'object') continue;
    const message = item as MessageLike;
    const text = messageText(message);
    if (text == null) continue;
    const author = findNick(members, message.author?.id) || message.author?.global_name || message.author?.username;
    if (author == null) continue;
    return { author: clip(author, 80), excerpt: clip(text, MAX_EXCERPT_LENGTH) };
  }
  return null;
};

// Shown as typed: nothing a user wrote may turn into markdown, links, mentions or emoji. A line can't start a
// heading, list or quote either (each piece of text starts a line or follows `## `).
const escapeMarkdown = (text: string) => text.replace(/[\\*_~`|<>[\]()@:]/g, '\\$&').replace(/^(#|-|\+|\d+\.)/, '\\$1');

const formatCount = (count: number) => `${count.toLocaleString('en-US')} ${count === 1 ? 'message' : 'messages'}`;

const logo = { type: 11, media: { url: LOGO_URL }, description: 'discord-mana' };

const buildCard = (card: PreviewCard | null, titleLength: number, excerptLength: number) => {
  if (card == null) {
    return {
      type: 17,
      accent_color: BRAND_COLOR,
      components: [
        {
          type: 9,
          components: [{ type: 10, content: '## Discord messages\nShared with discord-mana preview.' }],
          accessory: logo,
        },
      ],
    };
  }
  const title = escapeMarkdown(clip(card.title ?? 'Discord messages', titleLength));
  const components: unknown[] = [
    {
      type: 9,
      components: [{ type: 10, content: `## ${title}\n${formatCount(card.messageCount)}` }],
      accessory: logo,
    },
  ];
  if (card.first != null && excerptLength > 0) {
    components.push(
      { type: 14 },
      {
        type: 10,
        content: `**${escapeMarkdown(card.first.author)}**\n${escapeMarkdown(clip(card.first.excerpt, excerptLength))}`,
      },
    );
  }
  return { type: 17, accent_color: BRAND_COLOR, components };
};

/**
 * JSON safe to place inside `<script type="application/json">`: no `<`, `>` or `&` is left to close the element
 * or start a comment. Discord counts these escapes toward the byte limit.
 */
export const toInlineJSON = (value: unknown) =>
  JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');

export const byteLength = (text: string) => new TextEncoder().encode(text).byteLength;

/** The page's component embed, as inline JSON that fits Discord's byte limit (long text is cut to fit). */
export const previewEmbedJSON = (card: PreviewCard | null) => {
  let titleLength = MAX_TITLE_LENGTH;
  let excerptLength = MAX_EXCERPT_LENGTH;
  for (;;) {
    const json = toInlineJSON({ component: buildCard(card, titleLength, excerptLength) });
    if (byteLength(json) <= EMBED_BYTE_BUDGET || titleLength === 8) return json;
    if (excerptLength > 0) excerptLength = excerptLength > 40 ? excerptLength - 20 : 0;
    else titleLength = Math.max(8, titleLength - 10);
  }
};

/** The Open Graph fallback's title and description. */
export const previewMeta = (card: PreviewCard | null) => {
  if (card == null) return { title: 'Discord messages', description: 'Shared with discord-mana preview.' };
  const count = formatCount(card.messageCount);
  return {
    title: clip(card.title ?? 'Discord messages', MAX_TITLE_LENGTH),
    description: card.first == null ? `${count}.` : `${count}. ${card.first.author}: ${clip(card.first.excerpt, 140)}`,
  };
};
