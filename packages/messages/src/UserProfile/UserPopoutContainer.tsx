import type { ReactNode } from 'react';
import { Popout, type PopoutProps, type PopoutRenderProps } from '@discord-mana/components';
import { useMessageResolvers } from '../MessageComponents/resolvers';
import type { APIProfileUser } from './types';
import { UserPopout } from './UserPopout';
import { omitUserProfileDataProps, pickUserProfileDataProps, type UserProfileDataProps } from './useUserProfileData';

const NOOP = () => {};

const NO_POPOUT_PROPS = {
  onMouseDown: NOOP,
  onClick: NOOP,
  onKeyDown: NOOP,
  'aria-controls': undefined,
  'aria-expanded': false,
};

const NO_POPOUT_STATE = { isShown: false, position: null };

/** The built-in popout's data can be given directly, like `UserPopout`'s (`profile`, `presence`…). */
export interface UserPopoutContainerProps extends Omit<PopoutProps, 'renderPopout'>, UserProfileDataProps {
  user: APIProfileUser;
  guildId?: string | null;
  channelId?: string | null;
  disableUserProfileLink?: boolean;
  /** Shows the note in the built-in popout and the profile it opens. Defaults to `true`. */
  showNote?: boolean;
  /** Shows the online status on the avatar in the built-in popout and the profile it opens. Defaults to `true`. */
  showStatus?: boolean;
  /** Replaces the built-in `UserPopout`. */
  renderPopout?: (props: PopoutRenderProps) => ReactNode;
}

/**
 * A trigger that opens a user's popout: the built-in `UserPopout` once there's a `profile` prop or the resolvers have
 * `getUserProfile`, or `renderPopout`. Without any, `children` gets trigger props that do nothing.
 */
export const UserPopoutContainer = ({
  user,
  guildId = null,
  channelId = null,
  disableUserProfileLink,
  renderPopout,
  children,
  showNote,
  showStatus,
  ...rest
}: UserPopoutContainerProps) => {
  const resolvers = useMessageResolvers();
  const dataProps = pickUserProfileDataProps(rest);
  const props = omitUserProfileDataProps(rest);
  if (renderPopout == null && resolvers.getUserProfile == null && dataProps.profile === undefined)
    return children(NO_POPOUT_PROPS, NO_POPOUT_STATE);
  return (
    <Popout
      ignoreModalClicks
      {...props}
      renderPopout={
        renderPopout ??
        (({ closePopout }) => (
          <UserPopout
            {...dataProps}
            user={user}
            guildId={guildId}
            channelId={channelId}
            disableUserProfileLink={disableUserProfileLink}
            showNote={showNote}
            showStatus={showStatus}
            closePopout={closePopout}
          />
        ))
      }
    >
      {children}
    </Popout>
  );
};

UserPopoutContainer.displayName = 'UserPopoutContainer';
