import { useContext, type ReactNode } from 'react';
import { openModal } from '@discord-mana/components';
import { MessageI18nContext } from '../Message/messageI18n';
import { MessageMarkdownRendererContext } from '../Message/markdown';
import { MessageActionsContext } from '../MessageComponents/MessageActions';
import { MessageResolversContext } from '../MessageComponents/resolvers';
import { MediaContext } from '../media/MediaContext';
import { UserProfileActionsContext } from './UserProfileActions';
import { UserProfileI18nContext } from './userProfileI18n';
import { UserProfileModal, type UserProfileModalProps } from './UserProfileModal';

export type OpenUserProfileModalOptions = Omit<UserProfileModalProps, 'transitionState' | 'onClose'> & {
  onClose?: () => void;
};

/** Opens the full profile on the modal stack; returns its key. `wrap` provides the contexts it renders with. */
export const openUserProfileModal = (
  options: OpenUserProfileModalOptions,
  wrap: (children: ReactNode) => ReactNode = (children) => children,
) =>
  openModal(
    ({ transitionState, onClose }) =>
      wrap(
        <UserProfileModal
          {...options}
          transitionState={transitionState}
          onClose={() => {
            options.onClose?.();
            void onClose();
          }}
        />,
      ),
    { stackNextByDefault: true },
  );

/**
 * `openUserProfileModal` with the caller's resolvers, actions, markdown renderer and strings: the modal stack
 * renders outside the popout's providers.
 */
export const useOpenUserProfileModal = () => {
  const resolvers = useContext(MessageResolversContext);
  const messageActions = useContext(MessageActionsContext);
  const profileActions = useContext(UserProfileActionsContext);
  const renderMarkdown = useContext(MessageMarkdownRendererContext);
  const media = useContext(MediaContext);
  const messageI18n = useContext(MessageI18nContext);
  const profileI18n = useContext(UserProfileI18nContext);
  return (options: OpenUserProfileModalOptions) =>
    openUserProfileModal(options, (children) => (
      <MessageResolversContext.Provider value={resolvers}>
        <MessageActionsContext.Provider value={messageActions}>
          <UserProfileActionsContext.Provider value={profileActions}>
            <MessageMarkdownRendererContext.Provider value={renderMarkdown}>
              <MediaContext.Provider value={media}>
                <MessageI18nContext.Provider value={messageI18n}>
                  <UserProfileI18nContext.Provider value={profileI18n}>{children}</UserProfileI18nContext.Provider>
                </MessageI18nContext.Provider>
              </MediaContext.Provider>
            </MessageMarkdownRendererContext.Provider>
          </UserProfileActionsContext.Provider>
        </MessageActionsContext.Provider>
      </MessageResolversContext.Provider>
    ));
};
