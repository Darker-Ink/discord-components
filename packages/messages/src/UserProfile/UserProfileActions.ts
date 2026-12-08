import { createContext, useContext, type ReactNode } from 'react';
import type { APIActivity, APIProfileApplication, APIProfileUser, APIProfileWidget } from './types';
import type { UserPopoutMessageInputProps } from './UserPopout';

/** The buttons of a Spotify activity card. */
export type SpotifyButton = 'play' | 'listenAlong';

/** What a Spotify card's album art, track title or artist links to. */
export interface SpotifyLinkTarget {
  type: 'album' | 'track' | 'artist';
  activity: APIActivity;
  user: APIProfileUser;
  /** The artist clicked, in `state` ("Artist A; Artist B"). */
  artistIndex?: number;
}

/** What a status reaction or reply was made on: the custom status (more surfaces can come later). */
export type UserProfileInteractionSource = 'STATUS';

/**
 * What the profile's buttons and menus do. Every item and button whose action is missing is left out, like the
 * client leaves out what the viewer can't do; e.g. no `onAddFriend` hides the Add Friend button.
 */
export interface UserProfileActions {
  /** Sends a friend request (Add Friend). The button shows a spinner until a returned promise settles. */
  onAddFriend?: (user: APIProfileUser) => void | Promise<unknown>;
  /** Removes a friend or cancels/ignores a request (the friend menu). */
  onRemoveFriend?: (user: APIProfileUser) => void;
  onIgnore?: (user: APIProfileUser) => void;
  onBlock?: (user: APIProfileUser) => void;
  onReport?: (user: APIProfileUser, guildId: string | null) => void;
  onInviteToServer?: (user: APIProfileUser) => void;
  /** Copies the user's id (the client shows it in developer mode). */
  onCopyUserId?: (user: APIProfileUser) => void;
  /** The viewer's own profile: Edit Profile in the footer. */
  onEditProfile?: (guildId: string | null) => void;
  /** Opens the avatar in the media viewer (users with an uploaded avatar). */
  onOpenAvatar?: (user: APIProfileUser, avatarURL: string) => void;
  /** Opens the note editor; without it the note button opens the full profile at the note. */
  onEditNote?: (user: APIProfileUser) => void;
  /** Saves the note edited in the full profile; without it the note is read-only. */
  onUpdateNote?: (user: APIProfileUser, note: string) => void | Promise<unknown>;
  /** Reacts to or replies to the user's custom status. */
  onReactToStatus?: (user: APIProfileUser, source: UserProfileInteractionSource) => void;
  onReplyToStatus?: (user: APIProfileUser, source: UserProfileInteractionSource) => void;
  /** An app's Add App (or Open App, once it's installed) button. */
  onAddApp?: (application: APIProfileApplication, user: APIProfileUser) => void;
  /** Opens a DM with the user (apps' Send Message button). */
  onSendMessage?: (user: APIProfileUser) => void;
  /** Opens the server profile behind a server tag. */
  onOpenGuildProfile?: (guildId: string) => void;
  /** Goes to a mutual server (Mutual Servers tab); the profile closes first. */
  onOpenMutualGuild?: (guildId: string) => void;
  /**
   * Opens a mutual friend's profile (Mutual Friends tab); the profile closes first. Defaults to opening their
   * `UserProfileModal` with the same resolvers.
   */
  onOpenMutualFriend?: (user: APIProfileUser) => void;
  /** Opens a connected account's profile link (connections tab); without it links open in a new tab. */
  onOpenConnection?: (url: string) => void;
  /**
   * A rich presence button of an activity card. Without it, buttons with a `url` open it in a new tab (the
   * gateway sends only labels).
   */
  onActivityButtonClick?: (activity: APIActivity, index: number, user: APIProfileUser) => void;
  /** A Twitch or YouTube stream's Watch button; without it the stream opens in a new tab. */
  onWatchStream?: (activity: APIActivity, user: APIProfileUser) => void;
  /** Opens a Spotify card's album, track or artist; without it they aren't clickable. */
  onOpenSpotify?: (target: SpotifyLinkTarget) => void;
  /** Spotify cards' Play on Spotify button. The button shows a spinner until a returned promise settles. */
  onPlayOnSpotify?: (activity: APIActivity, user: APIProfileUser) => void | Promise<unknown>;
  /** Spotify cards' Listen Along button. The button shows a spinner until a returned promise settles. */
  onListenAlong?: (activity: APIActivity, user: APIProfileUser) => void | Promise<unknown>;
  /**
   * The label, tooltip and disabled state of a Spotify button, like the client's for the viewer's Spotify account
   * (e.g. "Connect Spotify" when it isn't connected).
   */
  getSpotifyButtonState?: (
    button: SpotifyButton,
    activity: APIActivity,
    user: APIProfileUser,
  ) => { label?: string; tooltip?: string; disabled?: boolean } | null | undefined;
  /** Report Issue in a game card's menu (a wrongly detected game). */
  onReportActivityIssue?: (activity: APIActivity, user: APIProfileUser) => void;
  /** Opens a widget game's profile (its cover and name); without it they aren't clickable. */
  onOpenGameProfile?: (gameId: string) => void;
  /** Report Widget in a widget's menu; without it widgets have no menu. */
  onReportWidget?: (widget: APIProfileWidget, user: APIProfileUser) => void;
  /**
   * The DM input of popouts that don't get a `renderMessageInput` (the ones messages and mentions open), e.g.
   * slate's `ChannelTextArea` with the `USER_PROFILE` type.
   */
  renderMessageInput?: (props: UserPopoutMessageInputProps) => ReactNode;
}

export const UserProfileActionsContext = createContext<UserProfileActions>({});

UserProfileActionsContext.displayName = 'UserProfileActionsContext';

export const useUserProfileActions = () => useContext(UserProfileActionsContext);
