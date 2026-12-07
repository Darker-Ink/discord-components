import { createContext, createElement, Fragment, useContext, type ReactNode } from 'react';

// System message strings in the client's en-US wording. The client formats ICU messages with "hooks": a
// placeholder like <usernameHook>{username}</usernameHook> is rendered by a function that gets the formatted
// children (and a key). Here each string is a function of those hooks; apps can translate them through
// SystemMessageI18nContext.

/** Wraps a part of a string, e.g. a user name in its profile link. */
export type Hook = (children: ReactNode, key: string) => ReactNode;

// Adjacent strings (a hook that returns its text as is) become one text node, as in the client: text nodes
// shape separately, so a split string draws slightly differently.
const parts = (...nodes: ReactNode[]) =>
  createElement(
    Fragment,
    null,
    ...nodes.reduce<ReactNode[]>((merged, node) => {
      const last = merged.length - 1;
      if (typeof node === 'string' && typeof merged[last] === 'string') merged[last] += node;
      else merged.push(node);
      return merged;
    }, []),
  );
const bold = (children: ReactNode) => createElement('strong', null, children);
const number = (value: number) => new Intl.NumberFormat('en-US').format(value);
const plural = (count: number, one: string, other: string) => `${number(count)}${count === 1 ? one : other}`;

/** `<usernameHook>{username}</usernameHook>`, the most common pair. */
interface User {
  username: string;
  usernameHook: Hook;
}

export const DEFAULT_SYSTEM_MESSAGE_I18N = {
  RECIPIENT_ADD: ({ username, usernameHook, otherUsername, otherUsernameHook }: User & OtherUser) =>
    parts(usernameHook(username, '0'), ' added ', otherUsernameHook(otherUsername, '2'), ' to the group.'),
  RECIPIENT_REMOVE: ({ username, usernameHook, otherUsername, otherUsernameHook }: User & OtherUser) =>
    parts(usernameHook(username, '0'), ' removed ', otherUsernameHook(otherUsername, '2'), ' from the group.'),
  RECIPIENT_LEFT: ({ username, usernameHook }: User) => parts(usernameHook(username, '0'), ' left the group.'),
  THREAD_MEMBER_ADD: ({ actorName, actorHook, targetName, targetHook }: ActorTarget) =>
    parts(actorHook(actorName, '0'), ' added ', targetHook(targetName, '2'), ' to the thread.'),
  THREAD_MEMBER_REMOVE: ({ actorName, actorHook, targetName, targetHook }: ActorTarget) =>
    parts(actorHook(actorName, '0'), ' removed ', targetHook(targetName, '2'), ' from the thread.'),

  // A template literal: a quoted string ending in "from " reads as an import to check-dist.
  CALL_MISSED: ({ username, usernameHook }: User) => parts(`You missed a call from `, usernameHook(username, '1'), '.'),
  CALL_MISSED_WITH_DURATION: ({ username, usernameHook, callDuration }: User & { callDuration: string }) =>
    parts(`You missed a call from `, usernameHook(username, '1'), ` that lasted ${callDuration}.`),
  CALL_STARTED: ({ username, usernameHook }: User) => parts(usernameHook(username, '0'), ' started a call.'),
  CALL_STARTED_WITH_DURATION: ({ username, usernameHook, callDuration }: User & { callDuration: string }) =>
    parts(usernameHook(username, '0'), ` started a call that lasted ${callDuration}.`),
  JOIN_CALL: 'Join the call',
  /** moment's `duration.humanize()` wording for call lengths. */
  DURATION: {
    seconds: 'a few seconds',
    minute: 'a minute',
    minutes: (count: number) => `${count} minutes`,
    hour: 'an hour',
    hours: (count: number) => `${count} hours`,
    day: 'a day',
    days: (count: number) => `${count} days`,
    month: 'a month',
    months: (count: number) => `${count} months`,
    year: 'a year',
    years: (count: number) => `${count} years`,
  },

  CHANNEL_NAME_CHANGE: ({ username, usernameHook, channelName }: User & { channelName: ReactNode }) =>
    parts(usernameHook(username, '0'), ' changed the channel name: ', bold(channelName)),
  POST_TITLE_CHANGE: ({ username, usernameHook, channelName }: User & { channelName: ReactNode }) =>
    parts(usernameHook(username, '0'), ' changed the post title: ', bold(channelName)),
  GROUP_NAME_CHANGE: ({ username, usernameHook, channelName, editGroupLink }: User & GroupName) =>
    parts(usernameHook(username, '0'), ' changed the group name: ', bold(channelName), '. ', editGroupLink),
  GROUP_NAME_REMOVE: ({ username, usernameHook, editGroupLink }: User & Omit<GroupName, 'channelName'>) =>
    parts(usernameHook(username, '0'), ' removed the custom group name. ', editGroupLink),
  GROUP_ICON_CHANGE: ({ username, usernameHook, editGroupLink }: User & Omit<GroupName, 'channelName'>) =>
    parts(usernameHook(username, '0'), ' changed the group icon. ', editGroupLink),
  EDIT_GROUP: 'Edit Group',

  PINNED_MESSAGE_WITH_PINS: ({ username, usernameHook, pinsLink }: User & { pinsLink: Hook }) =>
    parts(
      usernameHook(username, '0'),
      ' pinned a message to this channel. See all ',
      pinsLink('pinned messages', '2'),
      '.',
    ),
  PINNED_MESSAGE_WITH_LINK_AND_PINS: ({
    username,
    usernameHook,
    messageLink,
    pinsLink,
  }: User & { messageLink: Hook; pinsLink: Hook }) =>
    parts(
      usernameHook(username, '0'),
      ' pinned ',
      messageLink('a message', '2'),
      ' to this channel. See all ',
      pinsLink('pinned messages', '4'),
      '.',
    ),

  /** The welcome lines; the client picks one from the join message's timestamp. */
  USER_JOIN: [
    ({ username, usernameHook }: User) => parts(usernameHook(username, '0'), ' joined the party.'),
    ({ username, usernameHook }: User) => parts(usernameHook(username, '0'), ' is here.'),
    ({ username, usernameHook }: User) =>
      parts('Welcome, ', usernameHook(username, '1'), '. We hope you brought pizza.'),
    ({ username, usernameHook }: User) => parts('A wild ', usernameHook(username, '1'), ' appeared.'),
    ({ username, usernameHook }: User) => parts(usernameHook(username, '0'), ' just landed.'),
    ({ username, usernameHook }: User) => parts(usernameHook(username, '0'), ' just slid into the server.'),
    ({ username, usernameHook }: User) => parts(usernameHook(username, '0'), ' just showed up!'),
    ({ username, usernameHook }: User) => parts('Welcome ', usernameHook(username, '1'), '. Say hi!'),
    ({ username, usernameHook }: User) => parts(usernameHook(username, '0'), ' hopped into the server.'),
    ({ username, usernameHook }: User) => parts('Everyone welcome ', usernameHook(username, '1'), '!'),
    ({ username, usernameHook }: User) => parts("Glad you're here, ", usernameHook(username, '1'), '.'),
    ({ username, usernameHook }: User) => parts('Good to see you, ', usernameHook(username, '1'), '.'),
    ({ username, usernameHook }: User) => parts('Yay you made it, ', usernameHook(username, '1'), '!'),
  ],
  BOT_JOIN: ({ appName, appNameHook }: { appName: string; appNameHook: Hook }) =>
    parts(appNameHook(appName, '0'), ' was added to the server.'),
  BOT_JOIN_BY_USER: ({ username, usernameHook, appName, appNameHook }: User & { appName: string; appNameHook: Hook }) =>
    parts(usernameHook(username, '0'), ' has added ', appNameHook(appName, '2'), ' to the server.'),
  WAVE_TO_SAY_HI: 'Wave to say hi!',

  GUILD_BOOST: ({ username, usernameHook }: User) => parts(usernameHook(username, '0'), ' just boosted the server!'),
  GUILD_BOOST_MULTIPLE: ({ username, usernameHook, numSubscriptions }: User & { numSubscriptions: number }) =>
    parts(usernameHook(username, '0'), ' just boosted the server ', bold(number(numSubscriptions)), ' times!'),
  GUILD_BOOST_TIER: ({ username, usernameHook, guildName, newTierName }: User & BoostTier) =>
    parts(usernameHook(username, '0'), ` just boosted the server! ${guildName} has achieved `, bold(`${newTierName}!`)),
  GUILD_BOOST_TIER_MULTIPLE: ({
    username,
    usernameHook,
    numSubscriptions,
    guildName,
    newTierName,
  }: User & BoostTier & { numSubscriptions: number }) =>
    parts(
      usernameHook(username, '0'),
      ' just boosted the server ',
      bold(number(numSubscriptions)),
      ` times! ${guildName} has achieved `,
      bold(`${newTierName}!`),
    ),
  BOOST_TIER_NAMES: { 1: 'Level 1', 2: 'Level 2', 3: 'Level 3' } as Record<number, string>,

  CHANNEL_FOLLOW_ADD: ({
    username,
    usernameHook,
    webhookName,
    webhookNameHook,
  }: User & { webhookName: string; webhookNameHook: Hook }) =>
    parts(
      usernameHook(username, '0'),
      ' has added ',
      bold(webhookNameHook(webhookName, '0')),
      ' to this channel. Its most important updates will show up here.',
    ),

  /** The guild name when the client doesn't know the guild. */
  THIS_SERVER: 'this server',
  GUILD_DISCOVERY_DISQUALIFIED: ({ guildName, guildLink, settingsLink }: DiscoveryGuild & { settingsLink: Hook }) =>
    parts(
      guildLink(guildName, '0'),
      ' has been removed from Server Discovery because it no longer passes all the requirements. Check ',
      settingsLink('Server Settings', '2'),
      ' for more details.',
    ),
  GUILD_DISCOVERY_REQUALIFIED:
    'This server is eligible for Server Discovery again and has been automatically relisted!',
  GUILD_DISCOVERY_GRACE_PERIOD_INITIAL_WARNING: ({ guildName, guildLink }: DiscoveryGuild) =>
    parts(
      guildLink(guildName, '0'),
      ' has failed Discovery activity requirements for 1 week. If it fails for 4 weeks in a row, it will be automatically removed from Discovery.',
    ),
  GUILD_DISCOVERY_GRACE_PERIOD_FINAL_WARNING: ({ guildName, guildLink }: DiscoveryGuild) =>
    parts(
      guildLink(guildName, '0'),
      ' has failed Discovery activity requirements for 3 weeks in a row. If it fails for 1 more week, it will be removed from Discovery.',
    ),

  THREAD_CREATED: ({
    actorName,
    actorHook,
    threadName,
    threadLink,
    threadsLink,
  }: {
    actorName: string;
    actorHook: Hook;
    threadName: string;
    threadLink: Hook;
    threadsLink: Hook;
  }) =>
    parts(
      actorHook(actorName, '0'),
      ' started a thread: ',
      bold(threadLink(threadName, '0')),
      '. See all ',
      threadsLink('threads', '4'),
      '.',
    ),
  THREAD_STARTER_MESSAGE_NOT_LOADED: "Sorry, we couldn't load the first message in this thread",
  THREAD_STARTER_MESSAGE_DELETED: 'Original message was deleted',

  STAGE_START: ({ username, usernameHook, topic }: User & { topic: string }) =>
    parts(usernameHook(username, '0'), ' started ', bold(topic)),
  STAGE_END: ({ username, usernameHook, topic }: User & { topic: string }) =>
    parts(usernameHook(username, '0'), ' ended ', bold(topic)),
  STAGE_SPEAKER: ({ username, usernameHook }: User) => parts(usernameHook(username, '0'), ' is now a speaker.'),
  STAGE_RAISE_HAND: ({ username, usernameHook }: User) => parts(usernameHook(username, '0'), ' requested to speak.'),
  STAGE_TOPIC: ({ username, usernameHook, topic }: User & { topic: string }) =>
    parts(usernameHook(username, '0'), ' changed the Stage topic: ', bold(topic)),

  GUILD_APPLICATION_PREMIUM_SUBSCRIPTION: ({
    username,
    usernameHook,
    applicationName,
  }: User & { applicationName: string }) =>
    parts(usernameHook(username, '0'), ` upgraded ${applicationName} to premium for this server! 🎉`),
  GUILD_APPLICATION_PREMIUM_SUBSCRIPTION_DELETED: ({ username, usernameHook }: User) =>
    parts(usernameHook(username, '0'), ' upgraded a deleted application to premium for this server! 🎉'),

  PRIVATE_CHANNEL_INTEGRATION_ADDED: ({
    username,
    usernameHook,
    otherUsername,
    otherUsernameHook,
    helpCenterLink,
  }: User & OtherUser & { helpCenterLink: Hook }) =>
    parts(
      usernameHook(username, '0'),
      ' added the ',
      otherUsernameHook(otherUsername, '2'),
      ' app. See our ',
      helpCenterLink('help center', '4'),
      ' for more info.',
    ),
  PRIVATE_CHANNEL_INTEGRATION_ADDED_DELETED: ({ username, usernameHook, helpCenterLink }: User & HelpCenter) =>
    parts(
      usernameHook(username, '0'),
      ' added a deleted application. See our ',
      helpCenterLink('help center', '2'),
      ' for more info.',
    ),
  PRIVATE_CHANNEL_INTEGRATION_REMOVED: ({
    username,
    usernameHook,
    otherUsername,
    otherUsernameHook,
    helpCenterLink,
  }: User & OtherUser & HelpCenter) =>
    parts(
      usernameHook(username, '0'),
      ' removed the ',
      otherUsernameHook(otherUsername, '2'),
      ' app. See our ',
      helpCenterLink('help center', '4'),
      ' for more info.',
    ),
  PRIVATE_CHANNEL_INTEGRATION_REMOVED_DELETED: ({ username, usernameHook, helpCenterLink }: User & HelpCenter) =>
    parts(
      usernameHook(username, '0'),
      ' removed a deleted application. See our ',
      helpCenterLink('help center', '2'),
      ' for more info.',
    ),

  GUILD_STREAM_LIVE: ({
    username,
    usernameHook,
    activityName,
    joinLink,
  }: User & { activityName: string; joinLink: Hook }) =>
    parts(usernameHook(username, '0'), ` is live! Now streaming ${activityName}. `, joinLink('Join Stream', '2')),
  GUILD_STREAM_ENDED: ({
    username,
    usernameHook,
    duration,
    channelName,
  }: User & { duration: string; channelName: string }) =>
    parts(usernameHook(username, '0'), ` was live for ${duration} in ${channelName}`),
  /** The live badge of an ongoing stream. */
  LIVE: 'Live',
  /** The client's activity name when it doesn't know what the streamer plays. */
  UNKNOWN_ACTIVITY: 'unknown',
  CHANNEL_LINKED_TO_LOBBY: ({
    username,
    usernameHook,
    applicationName,
    applicationNameHook,
    learnMoreLink,
  }: User & { applicationName: string; applicationNameHook: Hook; learnMoreLink: Hook }) =>
    parts(
      usernameHook(username, '0'),
      ' has linked this channel to ',
      applicationNameHook(applicationName, '2'),
      '. Messages are now syncing. ',
      learnMoreLink('Learn More', '4'),
    ),
  VOICE_SESSION_STARTED: ({ username, usernameHook, channelHook }: User & { channelHook: Hook }) =>
    parts(usernameHook(username, '0'), ' started ', channelHook('a voice hangout', '2'), '.'),
  /** "A, B, and 3 others were hanging out for an hour." `others` are the participants besides the author. */
  VOICE_SESSION_ENDED: ({
    username,
    usernameHook,
    others,
    othersHook,
    duration,
  }: User & { others: { name: string; hook: Hook }[]; othersHook: Hook; duration: string }) => {
    const userCount = others.length + 1;
    const first = usernameHook(username, '0');
    let names: ReactNode;
    if (userCount === 1) names = first;
    else if (userCount === 2) names = parts(first, ' and ', others[0].hook(others[0].name, '2'));
    else if (userCount === 3)
      names = parts(first, ', ', others[0].hook(others[0].name, '2'), ', and ', others[1].hook(others[1].name, '4'));
    else
      names = parts(
        first,
        ', ',
        others[0].hook(others[0].name, '2'),
        ', and ',
        othersHook(`${number(userCount - 2)} others`, '4'),
      );
    return parts(names, ` ${userCount === 1 ? 'was' : 'were'} hanging out for ${duration}.`);
  },

  ROLE_SUBSCRIPTION_JOINED: ({ username, usernameHook, tierName, guildName, guildLink }: User & RoleSubscription) =>
    parts(
      usernameHook(username, '0'),
      ' joined ',
      bold(tierName),
      ' as a subscriber of ',
      guildLink(guildName, '4'),
      '!',
    ),
  ROLE_SUBSCRIPTION_RENEWED: ({ username, usernameHook, tierName, guildName, guildLink }: User & RoleSubscription) =>
    parts(
      usernameHook(username, '0'),
      ' renewed ',
      bold(tierName),
      ' in their ',
      guildLink(guildName, '4'),
      ' membership!',
    ),
  ROLE_SUBSCRIPTION_JOINED_WITH_DURATION: ({
    username,
    usernameHook,
    tierName,
    guildName,
    guildLink,
    months,
  }: User & RoleSubscription & { months: number }) =>
    parts(
      usernameHook(username, '0'),
      ' joined ',
      bold(tierName),
      ' and has been a subscriber of ',
      guildLink(guildName, '4'),
      ` for ${plural(months, ' month', ' months')}!`,
    ),
  ROLE_SUBSCRIPTION_RENEWED_WITH_DURATION: ({
    username,
    usernameHook,
    tierName,
    guildName,
    guildLink,
    months,
  }: User & RoleSubscription & { months: number }) =>
    parts(
      usernameHook(username, '0'),
      ' renewed ',
      bold(tierName),
      ' and has been a subscriber of ',
      guildLink(guildName, '4'),
      ` for ${plural(months, ' month', ' months')}!`,
    ),
  /** Button labels of the sticker CTA under a role subscription purchase (picked like the sticker). */
  ROLE_SUBSCRIPTION_CTA: ['Welcome them aboard!', 'Wave to say hi!'],
  ROLE_SUBSCRIPTION_RENEWAL_CTA: ['Say congrats!', 'Give them a high five!'],
  WELCOME_CARD: ({ username, usernameHook }: User) => parts('Welcome,\n', usernameHook(username, '1')),
  WELCOME_CARD_LABEL: (username: string) =>
    `A special access badge containing ${username}'s avatar. Next to it reads, "Welcome, ${username}!"`,

  PURCHASE_NOTIFICATION: ({
    username,
    usernameHook,
    productName,
    productLink,
  }: User & { productName: string; productLink: Hook }) =>
    parts(usernameHook(username, '0'), ' has purchased ', productLink(productName, '2'), '!'),
  THANK_YOU_CARD: ({ username, usernameHook }: User) => parts('Thank you,\n', usernameHook(username, '1')),

  POLL_RESULT: ({ username, usernameHook, title, titleLink }: User & { title: string; titleLink: Hook }) =>
    parts(usernameHook(username, '0'), "'s poll ", titleLink(title, '2'), ' has closed.'),
  POLL_RESULT_NO_WINNER: 'There was no winner',
  POLL_RESULT_WINNING_ANSWER: 'Winning answer',
  POLL_RESULT_TIED: 'The results were tied',
  VIEW_POLL: 'View Poll',

  FRIEND_REQUEST_ACCEPTED_BY_YOU: ({ username, usernameHook }: User) =>
    parts('You accepted ', usernameHook(username, '1'), "'s friend request."),
  FRIEND_REQUEST_ACCEPTED_BY_THEM: ({ username, usernameHook }: User) =>
    parts(usernameHook(username, '0'), ' accepted your friend request.'),
  FRIEND_REQUEST_ACCEPTED_BY_YOU_WITH_NOTE: ({ username, usernameHook, note }: User & { note: ReactNode }) =>
    parts('You accepted ', usernameHook(username, '1'), "'s friend request. They said: ", bold(note)),
  FRIEND_REQUEST_ACCEPTED_BY_THEM_WITH_NOTE: ({ username, usernameHook, note }: User & { note: ReactNode }) =>
    parts(usernameHook(username, '0'), ' accepted your friend request. You said: ', bold(note)),

  REPORT_TO_MOD_BAN_USER: ({ actorName, actorHook, targetName, targetHook }: ActorTarget) =>
    parts(actorHook(actorName, '0'), ' banned ', targetHook(targetName, '2')),
  REPORT_TO_MOD_KICK_USER: ({ actorName, actorHook, targetName, targetHook }: ActorTarget) =>
    parts(actorHook(actorName, '0'), ' kicked ', targetHook(targetName, '2')),
  REPORT_TO_MOD_TIMEOUT_USER: ({ actorName, actorHook, targetName, targetHook }: ActorTarget) =>
    parts(actorHook(actorName, '0'), ' timed out ', targetHook(targetName, '2')),
  REPORT_TO_MOD_DELETED_MESSAGE: ({ actorName, actorHook }: Actor) =>
    parts(actorHook(actorName, '0'), ' deleted the message'),
  REPORT_TO_MOD_CLOSED_REPORT: ({ actorName, actorHook }: Actor) =>
    parts(actorHook(actorName, '0'), ' resolved this flag'),

  GUILD_JOIN_REQUEST_ACCEPTED: ({ username, usernameHook, guildName, guildLink }: User & JoinRequestGuild) =>
    parts(usernameHook(`${username}'s`, '0'), ' application to ', guildLink(guildName, '2'), ' was approved! Welcome!'),
  GUILD_JOIN_REQUEST_ACCEPTED_FALLBACK: 'This application was approved! Welcome!',
  GUILD_JOIN_REQUEST_REJECTED: ({ username, usernameHook, guildName, guildLink }: User & JoinRequestGuild) =>
    parts(usernameHook(`${username}'s`, '0'), ' application to ', guildLink(guildName, '2'), ' was rejected.'),
  GUILD_JOIN_REQUEST_REJECTED_FALLBACK: 'This application was rejected.',
  GUILD_JOIN_REQUEST_WITHDRAWN: ({ username, usernameHook, guildName, guildLink }: User & JoinRequestGuild) =>
    parts(usernameHook(`${username}'s`, '0'), ' application to ', guildLink(guildName, '2'), ' has been withdrawn.'),
  GUILD_JOIN_REQUEST_WITHDRAWN_FALLBACK: 'This application has been withdrawn.',

  /** The AutoMod and safety alert header name. */
  AUTOMOD: 'AutoMod',
  SAFETY_ALERT: 'safety alert!',
  INCIDENT_ALERT_MODE_ENABLED: ({ username, usernameHook, time }: User & { time: string }) =>
    parts(usernameHook(username, '0'), ` enabled security actions until ${time}.`),
  INCIDENT_ALERT_MODE_DISABLED: ({ username, usernameHook }: User) =>
    parts(usernameHook(username, '0'), ' disabled security actions.'),
  INCIDENT_REPORT_RAID: ({ username, usernameHook, guildName }: User & { guildName: string }) =>
    parts(usernameHook(username, '0'), ` reported a raid in ${guildName}.`),
  INCIDENT_REPORT_FALSE_ALARM: ({ username, usernameHook }: User) =>
    parts(usernameHook(username, '0'), ' resolved an Activity Alert.'),

  /** The leaderboard's name for a user it can't find. */
  UNKNOWN_USER: 'unknown-user',
  LEADERBOARD_GAME_TIME_MINUTES: (minutes: number) => `${minutes}m`,
  LEADERBOARD_GAME_TIME: (hours: number, minutes: number) => `${hours}h ${minutes}m`,
  LEADERBOARD_ENDED_HOURS: ({ username, usernameHook, gameTime }: User & GameTime) =>
    parts(usernameHook(username, '0'), ` won this week’s competition with ${gameTime} of game time.`),
  LEADERBOARD_ENDED_DAYS: ({ username, usernameHook, value, gameTime }: User & GameTime) =>
    parts(
      usernameHook(username, '0'),
      ` won this week’s competition with ${plural(value, ' game day', ' game days')} and ${gameTime} of game time.`,
    ),
  LEADERBOARD_ENDED_GAMES: ({ username, usernameHook, value, gameTime }: User & GameTime) =>
    parts(
      usernameHook(username, '0'),
      ` won this week’s competition with ${plural(value, ' unique game', ' unique games')} and ${gameTime} of game time.`,
    ),
  LEADERBOARD_STARTED_HOURS: ({ username, usernameHook }: User & GameTime) =>
    parts(
      'A new leaderboard begins! Who will be this week’s winner with the most game time? So far ',
      usernameHook(username, '1'),
      ' is in the lead.',
    ),
  LEADERBOARD_STARTED_DAYS: ({ username, usernameHook }: User & GameTime) =>
    parts(
      'A new leaderboard begins! Who will be this week’s winner with the most game days? So far ',
      usernameHook(username, '1'),
      ' is in the lead.',
    ),
  LEADERBOARD_STARTED_GAMES: ({ username, usernameHook }: User & GameTime) =>
    parts(
      'A new leaderboard begins! Who will be this week’s winner with the most unique games played? So far ',
      usernameHook(username, '1'),
      ' is in the lead.',
    ),
  LEADERBOARD_LEADER_CHANGED_HOURS: ({
    username,
    usernameHook,
    previousUsername,
    previousUsernameHook,
    gameTime,
  }: User & PreviousLeader & GameTime) =>
    parts(
      usernameHook(username, '0'),
      ' took 1st Place from ',
      previousUsernameHook(previousUsername, '2'),
      ` on the leaderboard with ${gameTime} of game time.`,
    ),
  LEADERBOARD_LEADER_CHANGED_DAYS: ({
    username,
    usernameHook,
    previousUsername,
    previousUsernameHook,
    value,
    gameTime,
  }: User & PreviousLeader & GameTime) =>
    parts(
      usernameHook(username, '0'),
      ' took 1st Place from ',
      previousUsernameHook(previousUsername, '2'),
      ` on the leaderboard with ${plural(value, ' game day', ' game days')} and ${gameTime} of game time.`,
    ),
  LEADERBOARD_LEADER_CHANGED_GAMES: ({
    username,
    usernameHook,
    previousUsername,
    previousUsernameHook,
    value,
    gameTime,
  }: User & PreviousLeader & GameTime) =>
    parts(
      usernameHook(username, '0'),
      ' took 1st Place from ',
      previousUsernameHook(previousUsername, '2'),
      ` on the leaderboard with ${plural(value, ' unique game', ' unique games')} and ${gameTime} of game time.`,
    ),
  SEE_THE_LEADERBOARD: 'See the leaderboard',
  MUSIC_TOP_SONG: ({ trackTitle }: { trackTitle: string }) => `${trackTitle} is the new top song!`,
  MUSIC_NEW_TOP_SONG: 'There’s a new top song in Popular Music.',
  MUSIC_TOP_ARTIST: ({ artistName }: { artistName: string }) => `${artistName} is the new top artist!`,
  MUSIC_NEW_TOP_ARTIST: 'There’s a new top artist in Popular Music.',
  MUSIC_TOP_LISTENER: ({ username, usernameHook }: User) =>
    parts(usernameHook(username, '0'), ' is the new top listener!'),
  MUSIC_NEW_TOP_LISTENER: 'There’s a new top listener in Popular Music.',
  WHITEBOARD_ACTIVE: 'The whiteboard is active.',
  WHITEBOARD_USERS: ({
    displayCount,
    username,
    usernameHook,
    username2,
    username2Hook,
    additionalCount,
  }: User & { displayCount: number; username2: string; username2Hook: Hook; additionalCount: number }) =>
    parts(
      usernameHook(username, '0'),
      ...(displayCount === 1 ? [] : [', ', username2Hook(username2, '2'), ',']),
      ` and ${plural(additionalCount, ' other person', ' others')} are using the whiteboard.`,
    ),
  CHECK_IT_OUT: 'Check it out',
};

interface GameTime {
  value: number;
  gameTime: string;
}

interface PreviousLeader {
  previousUsername: string;
  previousUsernameHook: Hook;
}

interface OtherUser {
  otherUsername: string;
  otherUsernameHook: Hook;
}

interface Actor {
  actorName: string;
  actorHook: Hook;
}

interface ActorTarget extends Actor {
  targetName: string | undefined;
  targetHook: Hook;
}

interface GroupName {
  channelName: ReactNode;
  editGroupLink: ReactNode;
}

interface BoostTier {
  guildName: string;
  newTierName: string;
}

interface HelpCenter {
  helpCenterLink: Hook;
}

interface RoleSubscription {
  tierName: string | undefined;
  guildName: string | undefined;
  guildLink: Hook;
}

interface DiscoveryGuild {
  guildName: string;
  guildLink: Hook;
}

interface JoinRequestGuild {
  guildName: string;
  guildLink: Hook;
}

export type SystemMessageI18n = typeof DEFAULT_SYSTEM_MESSAGE_I18N;

export const SystemMessageI18nContext = createContext<SystemMessageI18n>(DEFAULT_SYSTEM_MESSAGE_I18N);

SystemMessageI18nContext.displayName = 'SystemMessageI18nContext';

export const useSystemMessageI18n = () => useContext(SystemMessageI18nContext);
