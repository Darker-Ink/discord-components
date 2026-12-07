const amazonMusic = new URL('../assets/connections/amazon-music.png', import.meta.url).href;
const battlenet = new URL('../assets/connections/battlenet.png', import.meta.url).href;
const bluesky = new URL('../assets/connections/bluesky.png', import.meta.url).href;
const bungieDark = new URL('../assets/connections/bungie-dark.png', import.meta.url).href;
const bungieLight = new URL('../assets/connections/bungie-light.png', import.meta.url).href;
const crunchyroll = new URL('../assets/connections/crunchyroll.png', import.meta.url).href;
const domainDark = new URL('../assets/connections/domain-dark.png', import.meta.url).href;
const domainLight = new URL('../assets/connections/domain-light.png', import.meta.url).href;
const ebay = new URL('../assets/connections/ebay.png', import.meta.url).href;
const epicgamesDark = new URL('../assets/connections/epicgames-dark.png', import.meta.url).href;
const epicgamesLight = new URL('../assets/connections/epicgames-light.png', import.meta.url).href;
const facebook = new URL('../assets/connections/facebook.png', import.meta.url).href;
const githubDark = new URL('../assets/connections/github-dark.png', import.meta.url).href;
const githubLight = new URL('../assets/connections/github-light.png', import.meta.url).href;
const instagram = new URL('../assets/connections/instagram.png', import.meta.url).href;
const leagueoflegends = new URL('../assets/connections/leagueoflegends.png', import.meta.url).href;
const letterboxdDark = new URL('../assets/connections/letterboxd-dark.png', import.meta.url).href;
const letterboxdLight = new URL('../assets/connections/letterboxd-light.png', import.meta.url).href;
const mastodon = new URL('../assets/connections/mastodon.png', import.meta.url).href;
const metaQuestOrHorizonDark = new URL('../assets/connections/meta_quest_or_horizon-dark.png', import.meta.url).href;
const metaQuestOrHorizonLight = new URL('../assets/connections/meta_quest_or_horizon-light.png', import.meta.url).href;
const paypal = new URL('../assets/connections/paypal.png', import.meta.url).href;
const playstationDark = new URL('../assets/connections/playstation-dark.png', import.meta.url).href;
const playstationLight = new URL('../assets/connections/playstation-light.png', import.meta.url).href;
const reddit = new URL('../assets/connections/reddit.png', import.meta.url).href;
const riotgames = new URL('../assets/connections/riotgames.png', import.meta.url).href;
const robloxDark = new URL('../assets/connections/roblox-dark.png', import.meta.url).href;
const robloxLight = new URL('../assets/connections/roblox-light.png', import.meta.url).href;
const samsung = new URL('../assets/connections/samsung.png', import.meta.url).href;
const skype = new URL('../assets/connections/skype.png', import.meta.url).href;
const spotify = new URL('../assets/connections/spotify.png', import.meta.url).href;
const steamDark = new URL('../assets/connections/steam-dark.png', import.meta.url).href;
const steamLight = new URL('../assets/connections/steam-light.png', import.meta.url).href;
const tiktokDark = new URL('../assets/connections/tiktok-dark.png', import.meta.url).href;
const tiktokLight = new URL('../assets/connections/tiktok-light.png', import.meta.url).href;
const twitch = new URL('../assets/connections/twitch.png', import.meta.url).href;
const twitterDark = new URL('../assets/connections/twitter-dark.png', import.meta.url).href;
const twitterLight = new URL('../assets/connections/twitter-light.png', import.meta.url).href;
const twitterLegacy = new URL('../assets/connections/twitter_legacy.png', import.meta.url).href;
const xboxDark = new URL('../assets/connections/xbox-dark.png', import.meta.url).href;
const xboxLight = new URL('../assets/connections/xbox-light.png', import.meta.url).href;
const youtube = new URL('../assets/connections/youtube.png', import.meta.url).href;

/** The client's connection platform logos (its `lightPNG` and `darkPNG`), by connection type. */
export const CONNECTED_ACCOUNT_ICONS: Record<string, { light: string; dark: string }> = {
  'amazon-music': { light: amazonMusic, dark: amazonMusic },
  battlenet: { light: battlenet, dark: battlenet },
  bluesky: { light: bluesky, dark: bluesky },
  bungie: { light: bungieLight, dark: bungieDark },
  crunchyroll: { light: crunchyroll, dark: crunchyroll },
  domain: { light: domainLight, dark: domainDark },
  ebay: { light: ebay, dark: ebay },
  epicgames: { light: epicgamesLight, dark: epicgamesDark },
  facebook: { light: facebook, dark: facebook },
  github: { light: githubLight, dark: githubDark },
  instagram: { light: instagram, dark: instagram },
  leagueoflegends: { light: leagueoflegends, dark: leagueoflegends },
  letterboxd: { light: letterboxdLight, dark: letterboxdDark },
  mastodon: { light: mastodon, dark: mastodon },
  meta_quest_or_horizon: { light: metaQuestOrHorizonLight, dark: metaQuestOrHorizonDark },
  paypal: { light: paypal, dark: paypal },
  playstation: { light: playstationLight, dark: playstationDark },
  reddit: { light: reddit, dark: reddit },
  riotgames: { light: riotgames, dark: riotgames },
  roblox: { light: robloxLight, dark: robloxDark },
  samsung: { light: samsung, dark: samsung },
  skype: { light: skype, dark: skype },
  spotify: { light: spotify, dark: spotify },
  steam: { light: steamLight, dark: steamDark },
  tiktok: { light: tiktokLight, dark: tiktokDark },
  twitch: { light: twitch, dark: twitch },
  twitter: { light: twitterLight, dark: twitterDark },
  twitter_legacy: { light: twitterLegacy, dark: twitterLegacy },
  xbox: { light: xboxLight, dark: xboxDark },
  youtube: { light: youtube, dark: youtube },
};

/**
 * A connection platform's logo. The profile modal shows the light variant in every theme, as the client does.
 */
export const getDefaultConnectedAccountIconURL = (type: string, variant: 'light' | 'dark' = 'light') =>
  CONNECTED_ACCOUNT_ICONS[type]?.[variant] ?? null;
