import amazonMusic from '../assets/connections/amazon-music.png';
import battlenet from '../assets/connections/battlenet.png';
import bluesky from '../assets/connections/bluesky.png';
import bungieDark from '../assets/connections/bungie-dark.png';
import bungieLight from '../assets/connections/bungie-light.png';
import crunchyroll from '../assets/connections/crunchyroll.png';
import domainDark from '../assets/connections/domain-dark.png';
import domainLight from '../assets/connections/domain-light.png';
import ebay from '../assets/connections/ebay.png';
import epicgamesDark from '../assets/connections/epicgames-dark.png';
import epicgamesLight from '../assets/connections/epicgames-light.png';
import facebook from '../assets/connections/facebook.png';
import githubDark from '../assets/connections/github-dark.png';
import githubLight from '../assets/connections/github-light.png';
import instagram from '../assets/connections/instagram.png';
import leagueoflegends from '../assets/connections/leagueoflegends.png';
import letterboxdDark from '../assets/connections/letterboxd-dark.png';
import letterboxdLight from '../assets/connections/letterboxd-light.png';
import mastodon from '../assets/connections/mastodon.png';
import metaQuestOrHorizonDark from '../assets/connections/meta_quest_or_horizon-dark.png';
import metaQuestOrHorizonLight from '../assets/connections/meta_quest_or_horizon-light.png';
import paypal from '../assets/connections/paypal.png';
import playstationDark from '../assets/connections/playstation-dark.png';
import playstationLight from '../assets/connections/playstation-light.png';
import reddit from '../assets/connections/reddit.png';
import riotgames from '../assets/connections/riotgames.png';
import robloxDark from '../assets/connections/roblox-dark.png';
import robloxLight from '../assets/connections/roblox-light.png';
import samsung from '../assets/connections/samsung.png';
import skype from '../assets/connections/skype.png';
import spotify from '../assets/connections/spotify.png';
import steamDark from '../assets/connections/steam-dark.png';
import steamLight from '../assets/connections/steam-light.png';
import tiktokDark from '../assets/connections/tiktok-dark.png';
import tiktokLight from '../assets/connections/tiktok-light.png';
import twitch from '../assets/connections/twitch.png';
import twitterDark from '../assets/connections/twitter-dark.png';
import twitterLight from '../assets/connections/twitter-light.png';
import twitterLegacy from '../assets/connections/twitter_legacy.png';
import xboxDark from '../assets/connections/xbox-dark.png';
import xboxLight from '../assets/connections/xbox-light.png';
import youtube from '../assets/connections/youtube.png';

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
