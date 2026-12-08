import { createContext, useContext } from 'react';

const formatNumber = (value: number) => value.toLocaleString('en-US');

// Strings member list pieces render, in the client's en-US wording. Apps can provide translations through
// MemberListI18nContext.
export const DEFAULT_MEMBER_LIST_I18N = {
  GUILD_OWNER: 'Server Owner',
  PREMIUM_GUILD_SUBSCRIPTION_TOOLTIP: (date: Date) =>
    `Server boosting since ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`,
  /** What screen readers hear for a section heading: "Online, 12 members". */
  MEMBERS_GROUP_LABEL: (title: string, count: number) =>
    `${title}, ${formatNumber(count)} ${count === 1 ? 'member' : 'members'}`,
  STATUS_ONLINE: 'Online',
  STATUS_OFFLINE: 'Offline',
  /** The thread member list's text for members who lost access to the thread. */
  CANNOT_VIEW_THREAD: 'Cannot view this thread',
};

export type MemberListI18n = typeof DEFAULT_MEMBER_LIST_I18N;

export const MemberListI18nContext = createContext<MemberListI18n>(DEFAULT_MEMBER_LIST_I18N);

MemberListI18nContext.displayName = 'MemberListI18nContext';

export const useMemberListI18n = () => useContext(MemberListI18nContext);
