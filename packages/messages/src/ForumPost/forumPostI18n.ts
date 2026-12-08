import { createContext, useContext } from 'react';

const plural = (count: number | string, one: string, other: string) => (Number(count) === 1 ? one : other);

// Strings forum post cards render, in the client's en-US wording. Apps can provide translations through
// ForumPostI18nContext.
export const DEFAULT_FORUM_POST_I18N = {
  POST_LABEL: (title: string, count: number | string) =>
    `Post ${title}, ${count} ${plural(count, 'message', 'messages')}`,
  ORIGINAL_MESSAGE_DELETED: 'Original message was deleted',
  BLOCKED_MESSAGE: 'Post contains a blocked message',
  IGNORED_MESSAGE: 'Post contains an ignored message',
  NEW_MESSAGE_COUNT: (count: number | string) => `${count} New`,
  POSTED_AT: (timestamp: string) => `Posted ${timestamp}`,
  PINNED: 'Pinned',
  TAGS: 'Tags',
  FILTER_BY_TAG: (tagName: string) => `Filter by tag, ${tagName}`,
  POST_AUTHOR: (name: string) => `${name}, post author`,
  OBSCURED_CONTENT: 'Obscured content',
  SPOILER_HIDDEN: 'spoiler, hidden',
  VIDEO: 'Video',
  TIME_AGO_MINUTES: (count: number) => `${count}m ago`,
  TIME_AGO_HOURS: (count: number) => `${count}h ago`,
  TIME_AGO_DAYS: (count: number) => `${count}d ago`,
  TIME_AGO_MONTHS: '>30d ago',
  POSTED_MINUTES_AGO: (count: number) => `Posted ${count}m ago`,
  POSTED_HOURS_AGO: (count: number) => `Posted ${count}h ago`,
  POSTED_DAYS_AGO: (count: number) => `Posted ${count}d ago`,
  /** A date older than a year ("December 1, 2025"). */
  DATE: (date: Date) => date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
  /** The creation time in the activity tooltip ("Tuesday, December 1, 2026 at 10:00 AM"). */
  DATE_TIME: (date: Date) =>
    `${date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} at ${date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`,
};

export type ForumPostI18n = typeof DEFAULT_FORUM_POST_I18N;

export const ForumPostI18nContext = createContext<ForumPostI18n>(DEFAULT_FORUM_POST_I18N);

ForumPostI18nContext.displayName = 'ForumPostI18nContext';

export const useForumPostI18n = () => useContext(ForumPostI18nContext);
