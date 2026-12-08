import { createContext, createElement, Fragment, useContext, type ReactNode } from 'react';

const formatNumber = (value: number) => value.toLocaleString('en-US');

// Strings the invite, server template and build override cards render, in the client's en-US wording. Apps can
// provide translations through LinkEmbedI18nContext.
export const DEFAULT_LINK_EMBED_I18N = {
  RESOLVING_INVITE: 'Resolving Invite',
  INVALID_INVITE: 'Invalid Invite',
  INVITE_SENT_BUT: 'You sent an invite, but',
  INVITE_RECEIVED_BUT: "You've been invited, but",
  INVITE_SENT_NEW: 'Try sending a new invite',
  INVITE_ASK_NEW: 'Ask for a new invite',
  INVITE_BANNED: "Uh-oh. Looks like you've been banned.",
  INVITE_ERROR_SENT: 'You sent an invite, but...',
  INVITE_ERROR_RECEIVED: 'You received an invite, but...',
  INVITE_HEADER_SERVER: "You've been invited to join a server",
  INVITE_HEADER_SERVER_OWN: 'You sent an invite to join a server',
  INVITE_HEADER_HUB: "You've been invited to join a Hub",
  INVITE_HEADER_HUB_OWN: 'You sent an invite to join a Hub',
  INVITE_HEADER_VOICE: "You've been invited to join a voice channel",
  INVITE_HEADER_VOICE_OWN: 'You sent an invite to join a voice channel',
  INVITE_HEADER_VOICE_GUEST: 'You received a guest invite to join a voice channel',
  INVITE_HEADER_VOICE_GUEST_OWN: 'You sent a guest invite to join a voice channel',
  INVITE_HEADER_STAGE: "You've been invited to join a stage channel",
  INVITE_HEADER_STAGE_OWN: 'You sent an invite to join a stage channel',
  INVITE_HEADER_STREAM: "You've been invited to watch a stream",
  INVITE_HEADER_STREAM_OWN: 'You sent an invite to watch a stream',
  GUEST_INVITE_INFO:
    'Guests are automatically kicked when they leave the voice channel. They cannot see other channels in the server.',
  IN_GUILD: (guildName: string) => `in ${guildName}`,
  JOIN: 'Join',
  JOINED: 'Joined',
  JOIN_VOICE: 'Join Voice',
  JOIN_STAGE: 'Join Stage',
  HUB_JOIN_DIFFERENT_SCHOOL: 'Go to a different school?',
  HUB_JOIN_HERE: 'Join here',
  MEMBERS_ONLINE: (count: number) => `${formatNumber(count)} Online`,
  MEMBERS: (count: number) => `${formatNumber(count)} ${count === 1 ? 'Member' : 'Members'}`,
  EXPAND: 'Expand',
  HIDE_DETAILS: 'Hide Details',
  ROLES_GRANTED: 'Roles Granted',
  REMOVE_ROLE: (roleName: string) => `Remove role ${roleName}`,
  ROLES_LABEL: (count: number) => (count === 0 ? 'No Roles' : count === 1 ? 'Role' : 'Roles'),
  GROUP_DM_INVITE_HEADER: "You've been invited to",
  GROUP_DM_INVITE_HEADER_OWN: 'You sent an invite to',
  JOIN_GROUP_DM: 'Join Group DM',
  UNNAMED: 'Unnamed',
  TWO_NAMES: (first: string, second: string) => `${first}, ${second}`,
  THREE_NAMES: (first: string, second: string, third: string) => `${first}, ${second}, and ${third}`,
  NAMES_AND_OTHERS: (first: string, second: string) => `${first}, ${second} and others`,
  FRIEND_INVITE_HEADER: "You've got a friend link",
  FRIEND_INVITE_HEADER_OWN: 'You sent a friend link',
  ADD_FRIEND: 'Add Friend',
  SEND_A_MESSAGE: 'Send a Message',
  UNABLE_TO_ACCEPT_INVITE: 'Unable to accept invite',
  GUILD_LIMIT: (quantity: number) => `You are at the ${formatNumber(quantity)} server limit.`,
  GUILD_LIMIT_BODY: 'You must leave a server first to join.',
  GUILD_FULL: 'This server is currently full.',
  GUILD_FULL_BODY: 'This server is currently full. Please try again later.',
  TRY_AGAIN_LATER: 'Please try again later.',
  GUILD_LIMITED_ACCESS: "This server's features are limited",
  UNABLE_TO_JOIN_SERVER: 'Unable to join server',
  AGE_GROUP_DISALLOWED: 'We use age groups to determine access to certain experiences',
  UNDER_MINIMUM_AGE: "You can't join this server because of your age group.",
  AGE_UNVERIFIED: 'Confirm your age to join',
  AGE_UNVERIFIED_BODY: 'Confirm your age to join this server.',
  LOADING_SERVER_TEMPLATE: 'Loading server template',
  INVALID_SERVER_TEMPLATE: 'Invalid server template',
  INVALID_SERVER_TEMPLATE_BODY: 'You can ask the owner to make a new one though',
  SERVER_TEMPLATE: 'Server template',
  VIEW_TEMPLATE: 'View Template',
  AVAILABLE_IN_APP: 'Available in App',
  TEMPLATE_USAGE: (count: number): ReactNode =>
    count === 0
      ? 'Be the first to use this!'
      : count === 1
        ? createElement(Fragment, null, createElement('strong', null, '1'), ' person used this template')
        : createElement(
            Fragment,
            null,
            createElement('strong', null, formatNumber(count)),
            ' people used this template',
          ),
  BUILD_OVERRIDE: 'Build Override',
  BUILD_OVERRIDE_FOR: (releaseChannel: string) => `Build Override for ${releaseChannel}`,
  BUILD_OVERRIDE_ADS_MANAGER: 'Ads Manager Build Override',
  BUILD_OVERRIDE_ADS_MANAGER_STAGING: 'Ads Manager Build Override (Staging)',
  BUILD_OVERRIDE_OPEN_ADS_MANAGER: 'Open Ads Manager to check this link.',
  BUILD_OVERRIDE_OPEN_IN_BROWSER: 'Open in Browser',
  BUILD_OVERRIDE_BRANCH: 'Branch',
  BUILD_OVERRIDE_COMMIT_HASH: 'Commit Hash',
  BUILD_OVERRIDE_EXPIRES: (time: string) => `Expires ${time}`,
  BUILD_OVERRIDE_EXPIRED_AT: (time: string) => `Expired ${time}`,
  BUILD_OVERRIDE_APPLY: 'Apply Build Override',
  BUILD_OVERRIDE_CLEAR: 'Clear Build Override',
  BUILD_OVERRIDE_INVALID: 'Invalid build override',
  BUILD_OVERRIDE_INVALID_BUTTON: 'Invalid',
  BUILD_OVERRIDE_NOT_AVAILABLE: "Build isn't available",
  BUILD_OVERRIDE_TARGETS: (targets: string) => `This build override is only valid for targets: ${targets}`,
  BUILD_OVERRIDE_CLIENT_ONLY: (releaseChannel: string) => `${releaseChannel} client only`,
  BUILD_OVERRIDE_EXPIRED: 'Build expired',
  BUILD_OVERRIDE_INCORRECT_USER: 'Incorrect user',
  COPY_LINK: 'Copy Link',
  LINK_COPIED: 'Link Copied!',
};

export type LinkEmbedI18n = typeof DEFAULT_LINK_EMBED_I18N;

export const LinkEmbedI18nContext = createContext<LinkEmbedI18n>(DEFAULT_LINK_EMBED_I18N);

LinkEmbedI18nContext.displayName = 'LinkEmbedI18nContext';

export const useLinkEmbedI18n = () => useContext(LinkEmbedI18nContext);
