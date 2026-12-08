/** The kinds of links the client turns into cards under a message (`CodedLinkTypes`). */
export const CodedLinkTypes = {
  INVITE: 'INVITE',
  TEMPLATE: 'TEMPLATE',
  BUILD_OVERRIDE: 'BUILD_OVERRIDE',
  MANUAL_BUILD_OVERRIDE: 'MANUAL_BUILD_OVERRIDE',
  EXPERIMENT: 'EXPERIMENT',
  EVENT: 'EVENT',
  CHANNEL_LINK: 'CHANNEL_LINK',
  APP_DIRECTORY_PROFILE: 'APP_DIRECTORY_PROFILE',
  APP_DIRECTORY_STOREFRONT: 'APP_DIRECTORY_STOREFRONT',
  APP_DIRECTORY_STOREFRONT_SKU: 'APP_DIRECTORY_STOREFRONT_SKU',
  APP_OAUTH2_LINK: 'APP_OAUTH2_LINK',
  ACTIVITY_BOOKMARK: 'ACTIVITY_BOOKMARK',
  EMBEDDED_ACTIVITY_INVITE: 'EMBEDDED_ACTIVITY_INVITE',
  GUILD_PRODUCT: 'GUILD_PRODUCT',
  SERVER_SHOP: 'SERVER_SHOP',
  SOCIAL_LAYER_STOREFRONT: 'SOCIAL_LAYER_STOREFRONT',
  SOCIAL_LAYER_STOREFRONT_APP: 'SOCIAL_LAYER_STOREFRONT_APP',
  QUESTS_EMBED: 'QUESTS_EMBED',
  COLLECTIBLES_SHOP: 'COLLECTIBLES_SHOP',
  GAME_PROFILE: 'GAME_PROFILE',
  GAME_SERVER_SHARE: 'GAME_SERVER_SHARE',
  USER_PROFILE: 'USER_PROFILE',
  USER_WISHLIST: 'USER_WISHLIST',
  GAME_ORGANIZATION_INVITE: 'GAME_ORGANIZATION_INVITE',
  CONJURE_PROJECT: 'CONJURE_PROJECT',
} as const;

export type CodedLinkType = (typeof CodedLinkTypes)[keyof typeof CodedLinkTypes];

/** A link in a message's content the client shows a card for. */
export interface CodedLink {
  type: CodedLinkType;
  /** The invite code (with its `?event=` part), template code, channel path… */
  code: string;
  url: string;
}

/** Where the client's links point: the invite host, the template host and the web app's hosts. */
export interface CodedLinkHosts {
  inviteHost: string;
  guildTemplateHost: string;
  /** `GLOBAL_ENV.WEBAPP_ENDPOINT`. */
  webappEndpoint: string;
}

export const DEFAULT_CODED_LINK_HOSTS: CodedLinkHosts = {
  inviteHost: 'discord.gg',
  guildTemplateHost: 'discord.new',
  webappEndpoint: '//discord.com',
};

const IPV4 = '(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]\\d|\\d)(?:\\.(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]\\d|\\d)){3}';
const URL_PATTERN = `(?:(?:(?:https?:)?//)|www\\.)(?:[^\\s:@]+(?::[^\\s@]*)?@)?(?:localhost|${IPV4}|(?:[a-z\\u00a1-\\uffff0-9-_]+\\.)+(?:(?:[a-z\\u00a1-\\uffff]{2,})))(?::\\d{2,5})?(?:[/?#][^\\s"()\\[\\]<>]*)?`;
const CODE_BLOCKS = /`{3,}[\s\S]*?(?:`{3,}|$)|(`{1,2})[^`]+\1(?!`)/g;
const TRAILING_PUNCTUATION = /[.,;:?'*_~|]+$/;
const DEV_LINK = /dev:\/\/[\w-.~:/?#[\]@!$&'()*+,;=%]+/i;
const SINGLE_SEGMENT = /^\/([a-zA-Z0-9-]+)$/;
const CHANNEL_LINK = /^\/channels\/([0-9]+|@me)\/([0-9]+)$/;
const INVITE_OR_TEMPLATE = /^\/(invite|template)\/([a-zA-Z0-9-]+)\/?\.?$/;
const EVENT_LINK = /^\/events\/(\d+)(?:\/)(\d+)?((?:\/)(\d+))?/;
const MAX_CODED_LINKS = 10;

const escapeRegExp = (value: string) => value.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');

interface Host {
  host: string | null;
  pathPrefix: string | null;
}

const parseURL = (value: string) => {
  try {
    return new URL(value);
  } catch {
    return null;
  }
};

const toHost = (value: string | null | undefined): Host => {
  if (value == null) return { host: null, pathPrefix: null };
  if (value.includes('/')) {
    const url = parseURL(value.startsWith('//') ? `https:${value}` : value);
    return { host: url?.host ?? null, pathPrefix: url != null && url.pathname !== '/' ? url.pathname : null };
  }
  return { host: value, pathPrefix: null };
};

const isHost = (host: Host, url: URL) => url.host.replace(/^www[.]/i, '') === host.host;

const getRemainingPath = (host: Host, url: URL) => {
  if (!isHost(host, url)) return null;
  const path = url.pathname;
  const prefix = host.pathPrefix ?? '';
  if (!path.startsWith(prefix)) return null;
  const rest = path.substring(prefix.length);
  return rest === '' ? null : rest;
};

const SNOWFLAKE = /^\d{17,20}$/;

/** Keeps an invite link's `event`, `channel` and `message` parameters on its code, like the client. */
const getInviteCode = (code: string, search: string) => {
  if (search === '') return code;
  const params = new URLSearchParams(search);
  const kept = new URLSearchParams();
  const event = params.get('event');
  const channel = params.get('channel');
  if (event != null) kept.set('event', event);
  if (channel != null && SNOWFLAKE.test(channel)) {
    kept.set('channel', channel);
    const message = params.get('message');
    if (message != null && SNOWFLAKE.test(message)) kept.set('message', message);
  }
  const query = kept.toString();
  return query === '' ? code : `${code}?${query}`;
};

/** The invite code without its parameters (`abc?event=1` → `abc`). */
export const getInviteBaseCode = (code: string) => code.split('?')[0]!;

/**
 * The invite, template, channel and event links in a message's content, as the client finds them (at most ten,
 * each code once). Links inside code blocks and inline code are skipped.
 */
export const getCodedLinks = (
  content: string | null | undefined,
  hosts: CodedLinkHosts = DEFAULT_CODED_LINK_HOSTS,
): CodedLink[] => {
  if (content == null) return [];
  const inviteHost = toHost(hosts.inviteHost);
  const templateHost = toHost(hosts.guildTemplateHost);
  const webapp = toHost(hosts.webappEndpoint);
  const primaryHosts = [
    webapp,
    toHost('//canary.discord.com'),
    toHost('//ptb.discord.com'),
    toHost('discordapp.com'),
    toHost('discord.com'),
  ];
  const bareHosts = [inviteHost, templateHost, webapp, toHost('discordapp.com'), toHost('discord.com')]
    .map((host) => (host.host != null ? escapeRegExp(host.host) : ''))
    .filter(Boolean);
  const withProtocol = content.replace(
    new RegExp(`((https?://[^ ]*)|^|\\s)(${bareHosts.join('|')})`, 'g'),
    (match, prefix: string, url: string | undefined, host: string) => (url == null ? `${prefix}http://${host}` : match),
  );
  const urls = (withProtocol.replaceAll(CODE_BLOCKS, ' ').match(new RegExp(URL_PATTERN, 'ig')) ?? []).map((url) =>
    url.replace(TRAILING_PUNCTUATION, ''),
  );
  const devLink = withProtocol.match(DEV_LINK);
  const seen = new Set<string>();
  const links: CodedLink[] = [];
  const add = (type: CodedLinkType, code: string, url: string) => {
    if (seen.has(code)) return;
    seen.add(code);
    links.push({ type, code, url });
  };
  for (const link of [...urls, ...(devLink ?? [])]) {
    const url = parseURL(link);
    if (url == null || url.pathname === '') continue;
    const invitePath = getRemainingPath(inviteHost, url);
    const templatePath = getRemainingPath(templateHost, url);
    const primaryPath = primaryHosts.reduce<string | null>((found, host) => found ?? getRemainingPath(host, url), null);
    if (invitePath?.match(SINGLE_SEGMENT) != null && (url.protocol === 'https:' || url.protocol === 'http:')) {
      if (link.includes('\\')) continue;
      add(CodedLinkTypes.INVITE, getInviteCode(invitePath.substring(1), url.search), link);
    }
    if (templatePath?.match(SINGLE_SEGMENT) != null) add(CodedLinkTypes.TEMPLATE, templatePath.substring(1), link);
    const inviteOrTemplate = primaryPath?.match(INVITE_OR_TEMPLATE);
    if (inviteOrTemplate != null) {
      const type = inviteOrTemplate[1]!.toUpperCase();
      if (type === CodedLinkTypes.INVITE) {
        if (link.includes('\\')) continue;
        add(CodedLinkTypes.INVITE, getInviteCode(inviteOrTemplate[2]!, url.search), link);
      } else add(type as CodedLinkType, inviteOrTemplate[2]!, link);
    }
    if (primaryPath?.match(CHANNEL_LINK) != null)
      add(CodedLinkTypes.CHANNEL_LINK, primaryPath.replace('/channels/', ''), link);
    const event = url.pathname.match(EVENT_LINK);
    if (event != null && event[2] != null)
      add(CodedLinkTypes.EVENT, `${event[1]}-${event[2]}${event[4] != null ? `-${event[4]}` : ''}`, link);
  }
  return links.slice(0, MAX_CODED_LINKS);
};

const BUILD_OVERRIDE_LINK = /^https:\/\/(?:ptb\.|canary\.)?(discordapp|discord)\.com\/__development\/link\/?\?[\S]+$/i;
const BRANCH_LINK = /^dev:\/\/branch\/([\w-./]+)$/i;
const ADS_MANAGER_LINK = /^https:\/\/(?:dads|dads-stg)\.discord\.tools\/(?:__development\/link\/?|_dev-tools)\?\S+$/i;

/** A `dev://branch/{name}` link, which the client turns into a branch build override. */
export const isBranchBuildOverrideLink = (url: string | null | undefined) => url != null && BRANCH_LINK.test(url);

/** An Ads Manager build override link (`dads.discord.tools`). */
export const isAdsManagerBuildOverrideLink = (url: string | null | undefined) => {
  if (url == null || !ADS_MANAGER_LINK.test(url)) return false;
  const parsed = parseURL(url);
  if (parsed == null) return false;
  if (parsed.pathname === '/_dev-tools') return parsed.searchParams.has('buildOverride');
  return (
    (parsed.pathname === '/__development/link' || parsed.pathname === '/__development/link/') &&
    parsed.searchParams.has('s')
  );
};

/**
 * A build override link (`discord.com/__development/link?s=…`, or an Ads Manager one): the client's markdown
 * draws the `BuildOverrideEmbed` in place of the link.
 */
export const isBuildOverrideLink = (url: string | null | undefined) =>
  url != null && (BUILD_OVERRIDE_LINK.test(url) || isAdsManagerBuildOverrideLink(url));
