import { useEffect, useMemo, useState } from 'react';
import {
  MediaViewerProvider,
  Message,
  MessageListItem,
  type APIEmbed,
  type APIMessage,
  type APIMessageComponent,
} from '@discord-mana/messages';
import { renderEmbedMarkdown, renderMessageMarkdown } from '@discord-mana/markdown';
import { EXAMPLE_MESSAGES } from '../../../../preview/src/shared/example';
import {
  byteLength,
  previewEmbedJSON,
  summarizeMessages,
  type PreviewCard,
} from '../../../../preview/src/worker/linkPreview';
import siteEmbed from '../../../../site/public/discord-embed.json';
import playgroundEmbed from '../../../../playground/public/discord-embed.json';
import builderEmbed from '../../../../builder-site/public/discord-embed.json';
import previewEmbed from '../../../../preview/public/discord-embed.json';
import siteHtml from '../../../../site/index.html?raw';
import playgroundHtml from '../../../../playground/index.html?raw';
import builderHtml from '../../../../builder-site/index.html?raw';
import previewHtml from '../../../../preview/index.html?raw';
import type { StoryGroup } from '../../types';
import { BASE_MESSAGE, ChatList } from './message';

// The sites' link previews as Discord shows them: each page's component embed (its discord-embed.json, the same
// file the page links to) and the Open Graph card Discord falls back to (read from the page's own <head>).

interface Site {
  host: string;
  embed: { component: unknown };
  html: string;
}

const SITES: Site[] = [
  { host: 'discord-mana.dev', embed: siteEmbed, html: siteHtml },
  { host: 'play.discord-mana.dev', embed: playgroundEmbed, html: playgroundHtml },
  { host: 'builder.discord-mana.dev', embed: builderEmbed, html: builderHtml },
  { host: 'preview.discord-mana.dev', embed: previewEmbed, html: previewHtml },
];

const PACKAGE_HOSTS: Record<string, string> = {
  site: 'discord-mana.dev',
  'builder-site': 'builder.discord-mana.dev',
  preview: 'preview.discord-mana.dev',
};

// The images the payloads name, served from this playground until the sites are deployed. The other sites'
// are bundled; the playground's own are in its public folder.
const LOCAL_IMAGES = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>('../../../../{site,builder-site,preview}/public/link-preview/*.{png,jpg,webp}', {
      eager: true,
      query: '?url',
      import: 'default',
    }),
  ).map(([file, url]) => {
    const [, dir, name] = /([\w-]+)\/public\/link-preview\/([^/]+)$/.exec(file)!;
    return [`https://${PACKAGE_HOSTS[dir]}/link-preview/${name}`, url];
  }),
);

const localUrl = (url: string) =>
  LOCAL_IMAGES[url] ?? url.replace(/^https:\/\/play\.discord-mana\.dev(?=\/link-preview\/)/, window.location.origin);

interface Media {
  url: string;
  proxy_url?: string;
  width?: number;
  height?: number;
  content_type?: string;
  loading_state?: number;
}

const CONTENT_TYPES: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };

const measure = (url: string) =>
  new Promise<{ width: number; height: number }>((resolve) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => resolve({ width: 0, height: 0 });
    image.src = url;
  });

// What Discord's unfurler adds to each media item: a proxy URL, the size and the content type.
const unfurlMedia = async (media: Media): Promise<Media> => {
  const proxy = localUrl(media.url);
  const size = await measure(proxy);
  return {
    ...media,
    proxy_url: proxy,
    ...size,
    content_type: CONTENT_TYPES[/\.(\w+)$/.exec(media.url)?.[1] ?? ''],
    loading_state: 2,
  };
};

type Node = Record<string, unknown> & { media?: Media; items?: { media: Media }[] };

const unfurlComponent = async (component: Node): Promise<Node> => {
  const out: Node = { ...component };
  if (component.media != null) out.media = await unfurlMedia(component.media);
  if (Array.isArray(component.items)) {
    out.items = await Promise.all(
      component.items.map(async (item) => ({ ...item, media: await unfurlMedia(item.media) })),
    );
  }
  if (Array.isArray(component.components)) {
    out.components = await Promise.all((component.components as Node[]).map(unfurlComponent));
  }
  if (component.accessory != null) out.accessory = await unfurlComponent(component.accessory as Node);
  return out;
};

/** A `components` embed as Discord delivers it for a link. */
const unfurlComponentEmbed = async (url: string, component: unknown): Promise<APIEmbed> => ({
  type: 'components',
  url,
  components: [(await unfurlComponent(component as Node)) as unknown as APIMessageComponent],
});

const readMeta = (html: string) => {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return (key: string) =>
    doc.querySelector(`meta[property="${key}"], meta[name="${key}"]`)?.getAttribute('content') ?? undefined;
};

/** The Open Graph fallback, as Discord unfurls a page with a large image (`twitter:card` summary_large_image). */
const unfurlOpenGraph = async (html: string): Promise<APIEmbed> => {
  const meta = readMeta(html);
  const image = meta('og:image')!;
  const proxy = localUrl(image);
  return {
    type: 'article',
    url: meta('og:url'),
    title: meta('og:title'),
    description: meta('og:description'),
    color: parseInt(meta('theme-color')!.slice(1, 7), 16),
    provider: { name: meta('og:site_name') },
    thumbnail: {
      url: image,
      proxy_url: proxy,
      width: Number(meta('og:image:width')),
      height: Number(meta('og:image:height')),
      content_type: meta('og:image:type'),
    },
  };
};

const AUTHOR = {
  id: '1000000000000000001',
  username: 'wumpus',
  global_name: 'Wumpus',
  avatar: null,
  discriminator: '0',
  avatar_url: `${window.location.origin}/messages/avatar.png`,
};

// The demo preview (/p/demo), summarized as the Worker does.
const DEMO_CARD: PreviewCard = {
  title: 'support-tickets',
  messageCount: EXAMPLE_MESSAGES.length,
  first: summarizeMessages(EXAMPLE_MESSAGES),
};

const message = (index: number, content: string, embeds: APIEmbed[]): APIMessage => ({
  ...BASE_MESSAGE,
  id: String(1300000000000000000n + BigInt(index)),
  content,
  // Ten minutes apart, so each message starts its own group.
  timestamp: new Date(Date.UTC(2026, 11, 6, 15, index * 10)).toISOString(),
  author: AUTHOR,
  embeds,
});

const useAsync = <T,>(load: () => Promise<T>, deps: unknown[]) => {
  const [value, setValue] = useState<T | null>(null);
  useEffect(() => {
    let live = true;
    load().then((result) => live && setValue(result));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return value;
};

const Channel = ({ messages }: { messages: APIMessage[] | null }) =>
  messages == null ? null : (
    // Clicking an image opens the media viewer.
    <MediaViewerProvider>
      <ChatList>
        {messages.map((item) => (
          <MessageListItem key={item.id} message={item}>
            <Message message={item} renderMarkdown={renderMessageMarkdown} renderEmbedMarkdown={renderEmbedMarkdown} />
          </MessageListItem>
        ))}
      </ChatList>
    </MediaViewerProvider>
  );

Channel.displayName = 'Channel';

const previewCardEmbed = (card: PreviewCard | null) =>
  (JSON.parse(previewEmbedJSON(card)) as { component: unknown }).component;

const ComponentEmbedsStory = () => {
  const messages = useAsync(
    () =>
      Promise.all([
        ...SITES.map(async ({ host, embed }, index) =>
          message(index, `https://${host}`, [await unfurlComponentEmbed(`https://${host}/`, embed.component)]),
        ),
        unfurlComponentEmbed('https://preview.discord-mana.dev/p/demo', previewCardEmbed(DEMO_CARD)).then((embed) =>
          message(SITES.length, 'https://preview.discord-mana.dev/p/demo', [embed]),
        ),
      ]),
    [],
  );
  return <Channel messages={messages} />;
};

ComponentEmbedsStory.displayName = 'ComponentEmbedsStory';

const OpenGraphStory = () => {
  const messages = useAsync(
    () =>
      Promise.all(
        SITES.map(async ({ host, html }, index) => message(index, `https://${host}`, [await unfurlOpenGraph(html)])),
      ),
    [],
  );
  return <Channel messages={messages} />;
};

OpenGraphStory.displayName = 'OpenGraphStory';

interface PreviewPageProps {
  secret: boolean;
  title: string;
  messageCount: number;
  author: string;
  excerpt: string;
}

const PreviewPageStory = ({ secret, title, messageCount, author, excerpt }: PreviewPageProps) => {
  const card = useMemo<PreviewCard | null>(
    () =>
      secret
        ? null
        : {
            title: title === '' ? null : title,
            messageCount: messageCount ?? 0,
            first: author === '' || excerpt === '' ? null : { author, excerpt },
          },
    [secret, title, messageCount, author, excerpt],
  );
  const json = useMemo(() => previewEmbedJSON(card), [card]);
  const messages = useAsync(
    async () => [
      message(0, 'https://preview.discord-mana.dev/p/AbCdEfGh12345678', [
        await unfurlComponentEmbed(
          'https://preview.discord-mana.dev/p/AbCdEfGh12345678',
          (JSON.parse(json) as { component: unknown }).component,
        ),
      ]),
    ],
    [json],
  );
  return (
    <div>
      <Channel messages={messages} />
      <p style={{ color: 'var(--text-muted)', fontSize: 12, margin: '16px 0 0 72px' }}>
        {byteLength(json).toLocaleString('en-US')} of 3,000 bytes
      </p>
    </div>
  );
};

PreviewPageStory.displayName = 'PreviewPageStory';

const linkPreviews: StoryGroup = {
  title: 'Link Previews',
  stories: [
    {
      name: 'Component embeds',
      id: 'link-previews',
      component: ComponentEmbedsStory,
      docs: 'Each site’s discord-embed.json as Discord shows it when the link is posted, and a public preview page.',
    },
    {
      name: 'Open Graph fallback',
      id: 'link-previews-open-graph',
      component: OpenGraphStory,
      docs: 'What Discord shows when a component embed can’t be used: the Open Graph tags of each page.',
    },
    {
      name: 'Preview page',
      id: 'link-preview-page',
      component: PreviewPageStory,
      docs: 'The card a /p/:id page carries. Secret previews get a generic card with nothing from the preview.',
      controls: {
        secret: { label: 'Secret', type: 'boolean', defaultValue: false },
        // A secret preview's card shows none of these.
        title: { label: 'Title', type: 'text', defaultValue: 'support-tickets', isVisible: ({ secret }) => !secret },
        messageCount: {
          label: 'Messages',
          type: 'number',
          defaultValue: 9,
          minValue: 0,
          isVisible: ({ secret }) => !secret,
        },
        author: {
          label: 'First author',
          hint: 'The first message shows when it has an author and text',
          type: 'text',
          defaultValue: 'Wumpus',
          isVisible: ({ secret }) => !secret,
        },
        excerpt: {
          label: 'First message',
          type: 'text',
          defaultValue: 'Hey! My preview embeds are showing the wrong colors since yesterday.',
          isVisible: ({ secret }) => !secret,
        },
      },
    },
  ],
};

export default linkPreviews;
