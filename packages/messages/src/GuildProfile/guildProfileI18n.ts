import { createContext, useContext } from 'react';

const formatNumber = (value: number) => value.toLocaleString('en-US');

const plural = (count: number, one: string, other: string) => `${formatNumber(count)} ${count === 1 ? one : other}`;

// Strings server profiles render, in the client's en-US wording. Apps can provide translations through
// GuildProfileI18nContext.
export const DEFAULT_GUILD_PROFILE_I18N = {
  GO_TO_SERVER: 'Go to Server',
  ADOPT_TAG: 'Adopt Tag',
  VIEW_APPLICATION_STATUS: 'View Application Status',
  APPLY_TO_JOIN: 'Apply to Join',
  JOIN: 'Join',
  MEMBERS_ONLINE: (count: number) => `${formatNumber(count)} Online`,
  MEMBERS: (count: number) => plural(count, 'Member', 'Members'),
  ESTABLISHED: (date: string) => `Est. ${date}`,
  /** The month and year the server was created. */
  CREATED_AT_DATE: (date: Date) => date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' }),
  MORE_COUNT: (count: number) => `+ ${formatNumber(count)} more`,
  UNKNOWN_SERVER: 'Unknown Server',
  UNABLE_TO_LOAD: 'Unable to load server profile',
  PRIVATE_SERVER: 'Private Server',
  PRIVATE_SERVER_BODY: 'The server has limited who can see this profile.',
  CREATE_TAG_UPSELL: 'Want your own Server Tag?',
  CREATE_TAG: 'Create one',
  NO_LEVEL: 'No Level',
  PREMIUM_TIER_1: 'Level 1',
  PREMIUM_TIER_2: 'Level 2',
  PREMIUM_TIER_3: 'Level 3',
  BOOSTS: (count: number) => plural(count, 'Boost', 'Boosts'),
  VERIFIED: 'Verified',
  PARTNERED: 'Discord Partner',
  VERIFIED_AND_PARTNERED: 'Verified & Partnered',
  COMMUNITY_SERVER: 'Community Server',
  DISCOVERABLE_SERVER: 'Discoverable Server',
  STAFF: 'Internal Employee (Staff)',
  UNKNOWN: 'Unknown',
  VISIBILITY_PUBLIC: 'Anyone can join this server.',
  VISIBILITY_APPLY_TO_JOIN: 'People must submit an application to join.',
  VISIBILITY_INVITE_ONLY: 'People with an invite link can join.',
};

export type GuildProfileI18n = typeof DEFAULT_GUILD_PROFILE_I18N;

export const GuildProfileI18nContext = createContext<GuildProfileI18n>(DEFAULT_GUILD_PROFILE_I18N);

GuildProfileI18nContext.displayName = 'GuildProfileI18nContext';

export const useGuildProfileI18n = () => useContext(GuildProfileI18nContext);
