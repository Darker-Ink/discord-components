import { useEffect, useState } from 'react';
import { ActivityFlags, ActivityTypes, type APIActivity, type APIPresence } from './types';
import type { UserProfileI18n } from './userProfileI18n';

const SPOTIFY_PARTY_PREFIX = 'spotify:';
const XBOX_APPLICATION_ID = '438122941302046720';
const STREAM_URL = /^https?:\/\/(?:www\.)?(twitch\.tv\/(.+)|youtube.com\/watch\?v=)/;

/** Platforms whose logo the card heading shows when the activity's name is theirs. */
const NAMED_PLATFORMS: Record<string, string> = {
  'League of Legends': 'leagueoflegends',
  Roblox: 'roblox',
  Twitch: 'twitch',
  YouTube: 'youtube',
};

const PLATFORM_NAMES: Record<string, string> = {
  spotify: 'Spotify',
  xbox: 'Xbox',
  playstation: 'PlayStation',
  leagueoflegends: 'League of Legends',
  roblox: 'Roblox',
  twitch: 'Twitch',
  youtube: 'YouTube',
};

export const hasActivityFlag = (activity: APIActivity, flag: number) =>
  flag !== ActivityFlags.INSTANCE && ((activity.flags ?? 0) & flag) === flag;

export const isSpotifyActivity = (activity: APIActivity | null | undefined) =>
  activity != null &&
  activity.type === ActivityTypes.LISTENING &&
  activity.name === 'Spotify' &&
  activity.party?.id?.startsWith(SPOTIFY_PARTY_PREFIX) === true;

export const isEmbeddedActivity = (activity: APIActivity) => hasActivityFlag(activity, ActivityFlags.EMBEDDED);

/** A Twitch or YouTube stream: its card gets a Watch button. */
export const getActivityStreamURL = (activity: APIActivity) =>
  activity.type === ActivityTypes.STREAMING && activity.url != null && STREAM_URL.test(activity.url)
    ? activity.url
    : null;

/** Listening and watching activities with a start and an end show a progress bar instead of a timer. */
export const hasActivityProgress = (activity: APIActivity) =>
  (activity.type === ActivityTypes.LISTENING || activity.type === ActivityTypes.WATCHING) &&
  activity.timestamps?.start != null &&
  activity.timestamps.end != null;

/**
 * The activities a profile shows cards for: not the custom status, one per app or name (the first wins), in
 * the presence's order.
 */
export const getLiveActivities = (presence: APIPresence | null | undefined) => {
  const live: APIActivity[] = [];
  for (const activity of presence?.activities ?? []) {
    if (activity.type === ActivityTypes.CUSTOM_STATUS || activity.type === ActivityTypes.HANG_STATUS) continue;
    const duplicate = live.some(
      (other) =>
        (activity.application_id != null &&
          other.application_id != null &&
          activity.application_id === other.application_id) ||
        (activity.name != null && other.name != null && activity.name === other.name),
    );
    if (!duplicate) live.push(activity);
  }
  return live;
};

/** The platform an activity runs on (its logo shows in the card heading): `spotify`, `xbox`, `twitch`… */
export const getActivityPlatform = (activity: APIActivity) => {
  if (isSpotifyActivity(activity)) return 'spotify';
  if (activity.application_id === XBOX_APPLICATION_ID || activity.platform === 'xbox') return 'xbox';
  if (activity.platform === 'ps4' || activity.platform === 'ps5') return 'playstation';
  return NAMED_PLATFORMS[activity.name] ?? null;
};

/** The card heading: "Playing", "Listening to Spotify", "Streaming Twitch"… */
export const getActivityHeading = (activity: APIActivity, i18n: UserProfileI18n) => {
  const platform = getActivityPlatform(activity);
  const platformLabel = platform != null ? (PLATFORM_NAMES[platform] ?? '') : '';
  const heading = (text: string | undefined) => ({ text, platform, platformLabel });
  const { type, name, details } = activity;
  if (type === ActivityTypes.PLAYING && platform === 'xbox') return heading(i18n.ACTIVITY_PLAYING_ON('Xbox'));
  if (type === ActivityTypes.PLAYING && platform === 'playstation')
    return heading(i18n.ACTIVITY_PLAYING_ON('PlayStation'));
  if (type === ActivityTypes.STREAMING && platform === 'twitch') return heading(i18n.ACTIVITY_STREAMING_ON('Twitch'));
  if (type === ActivityTypes.STREAMING && platform === 'youtube') return heading(i18n.ACTIVITY_STREAMING_ON('YouTube'));
  switch (type) {
    case ActivityTypes.PLAYING:
      return heading(i18n.ACTIVITY_PLAYING);
    case ActivityTypes.STREAMING:
      return heading(i18n.ACTIVITY_STREAMING);
    case ActivityTypes.LISTENING:
      return heading(details != null ? i18n.ACTIVITY_LISTENING_TO(name) : i18n.ACTIVITY_LISTENING);
    case ActivityTypes.WATCHING:
      return heading(details != null ? i18n.ACTIVITY_WATCHING_NAME(name) : i18n.ACTIVITY_WATCHING);
    case ActivityTypes.COMPETING:
      return heading(details != null ? i18n.ACTIVITY_COMPETING_IN(name) : i18n.ACTIVITY_COMPETING);
    default:
      return heading(undefined);
  }
};

/** "In a party (2 of 4)": the state with the party's size. */
export const getActivityPartyText = (activity: APIActivity, i18n: UserProfileI18n) => {
  const [count, max] = activity.party?.size ?? [];
  const size =
    count != null && max != null && count > 0 && max > 0
      ? i18n.ACTIVITY_PARTY_SIZE(count, max)
      : count != null && count > 0
        ? i18n.ACTIVITY_PARTY_SIZE(count, null)
        : null;
  const state = activity.state ?? null;
  return size != null && state != null ? `${state} (${size})` : (state ?? size);
};

/** "S2E5" from a watching activity's "Season 2, Episode 5". */
export const getActivityEpisode = (largeText: string | null | undefined, i18n: UserProfileI18n) => {
  if (largeText == null || largeText === '') return null;
  const match = /\w+ (\d+), \w+ (\d+)/.exec(largeText);
  return match == null ? null : i18n.ACTIVITY_EPISODE(match[1]!, match[2]!);
};

export const splitDuration = (seconds: number) => {
  const total = Math.max(seconds, 0);
  return {
    hours: Math.floor(total / 3600),
    minutes: Math.floor(total / 60) % 60,
    seconds: Math.floor(total) % 60,
  };
};

/** "1 hour, 40 minutes, 0 seconds" for screen readers. */
export const formatDurationA11y = (totalSeconds: number, i18n: UserProfileI18n) => {
  const { hours, minutes, seconds } = splitDuration(totalSeconds);
  const parts: string[] = [];
  if (hours > 0) parts.push(i18n.DURATION_HOURS(hours));
  parts.push(i18n.DURATION_MINUTES(minutes), i18n.DURATION_SECONDS(seconds));
  return parts.join(', ');
};

const pad = (value: number) => String(value).padStart(2, '0');

/** An elapsed timer: "1:40:00", "5:03". */
export const formatElapsed = (totalSeconds: number) => {
  const { hours, minutes, seconds } = splitDuration(totalSeconds);
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
};

/** A progress bar's ends: "02:00", "1:02:03". */
export const formatPlaybackTime = (totalSeconds: number) => {
  const { hours, minutes, seconds } = splitDuration(totalSeconds);
  return hours === 0 ? `${pad(minutes)}:${pad(seconds)}` : `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
};

/** The current time, updated every `interval` milliseconds (rounded down to it). */
export const useNow = (interval: number) => {
  const [now, setNow] = useState(() => Math.floor(Date.now() / interval) * interval);
  useEffect(() => {
    const timer = setInterval(() => setNow(Math.floor(Date.now() / interval) * interval), interval);
    return () => clearInterval(timer);
  }, [interval]);
  return now;
};

const activityRank = (activity: APIActivity) => {
  switch (activity.type) {
    case ActivityTypes.CUSTOM_STATUS:
      return 4;
    case ActivityTypes.COMPETING:
      return 3;
    case ActivityTypes.STREAMING:
      return 2;
    case ActivityTypes.PLAYING:
      return 1;
    default:
      return 0;
  }
};

const isRichPresence = (activity: APIActivity) =>
  activity.type !== ActivityTypes.CUSTOM_STATUS &&
  (activity.details != null ||
    (activity.assets != null && (activity.assets.large_image != null || activity.assets.small_text != null)) ||
    activity.party != null ||
    activity.secrets != null ||
    activity.state != null);

const compareActivities = (a: APIActivity, b: APIActivity) =>
  activityRank(b) - activityRank(a) ||
  Number(isRichPresence(b)) - Number(isRichPresence(a)) ||
  (b.created_at ?? 0) - (a.created_at ?? 0);

/**
 * A presence's activities as the client's presence store keeps them: custom status, competing, streaming, then
 * playing first, rich presence before plain, newest first, and only the first game.
 */
export const sortPresenceActivities = (activities: APIActivity[]) => {
  if (activities.length <= 1) return activities;
  const sorted = [...activities].sort(compareActivities);
  const games = sorted.filter((activity) => activity.type === ActivityTypes.PLAYING);
  return games.length <= 1
    ? sorted
    : sorted.filter((activity) => activity.type !== ActivityTypes.PLAYING || activity === games[0]);
};
