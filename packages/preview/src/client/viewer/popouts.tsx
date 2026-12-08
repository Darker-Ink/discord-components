import { useEffect, useSyncExternalStore } from 'react';
import { Markdown } from '@discord-mana/markdown';
import { UserPopout, type RenderMessageMarkdown, type UserPopoutTarget } from '@discord-mana/messages';

// How many user popouts are open, so an auto-height iframe can make room for them.
let openCount = 0;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const setOpenCount = (count: number) => {
  openCount = count;
  for (const listener of listeners) listener();
};

export const useHasUserPopoutOpen = () => useSyncExternalStore(subscribe, () => openCount > 0);

/**
 * The popout a message's author and user mentions open: the profile, without a way into the full profile or a note.
 * No profile actions are given, so it has no buttons, menus or message input.
 */
const PreviewUserPopout = ({ user, guildId, channelId, closePopout }: UserPopoutTarget) => {
  useEffect(() => {
    setOpenCount(openCount + 1);
    return () => setOpenCount(openCount - 1);
  }, []);
  return (
    <UserPopout
      user={user}
      guildId={guildId}
      channelId={channelId}
      closePopout={closePopout}
      disableUserProfileLink
      showNote={false}
    />
  );
};

PreviewUserPopout.displayName = 'PreviewUserPopout';

export const renderUserPopout = (target: UserPopoutTarget) => <PreviewUserPopout {...target} />;

const MENTION_RULES = ['mention', 'roleMention'] as const;

const PRESETS = {
  content: 'message',
  'text-display': 'textDisplay',
  'reply-preview': 'reply',
  'profile-bio': 'profileBio',
  'forum-post': 'forumPost',
  'forum-post-grid': 'forumPostGrid',
} as const;

/** Text stays as written, except for user and role mentions, which render (and open popouts) like the client's. */
export const renderMentions: RenderMessageMarkdown = (text, { kind, messageId, channelId }) => (
  <Markdown content={text} preset={PRESETS[kind]} rules={MENTION_RULES} context={{ messageId, channelId }} />
);
