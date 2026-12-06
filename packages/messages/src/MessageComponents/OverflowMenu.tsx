import { useContext, useEffect, useMemo, useRef, type ReactElement } from 'react';
import {
  AccessibilityPreferencesContext,
  IconButton,
  Menu,
  MenuGroup,
  MenuItem,
  Popout,
  type MenuLeadingAccessory,
} from '@discord-mana/components';
import { LinkExternalSmallIcon, MoreHorizontalIcon } from '@discord-mana/icons';
import { Emoji } from '../Emoji/Emoji';
import { useMessageI18n } from '../Message/messageI18n';
import { createResolver, useMessageResolvers } from './resolvers';
import { useMessageActions } from './MessageActions';
import {
  ComponentVisualState,
  useComponentContext,
  useExecuteInteraction,
  useGetActionComponentState,
} from './ComponentState';
import { getComponentChildren, isActionComponent } from './createComponents';
import {
  ComponentType,
  MenuActionItemStyle,
  type ComponentEmoji,
  type MenuActionItemComponent,
  type MessageComponent,
  type OverflowMenuComponent,
} from './types';

const flatten = (components: readonly MessageComponent[]): MessageComponent[] =>
  components.flatMap((component) => [component, ...flatten(getComponentChildren(component))]);

// Custom emojis show their image; unicode emojis their artwork when the resolvers have it, else their text.
const useEmojiAccessory = () => {
  const resolver = createResolver(useMessageResolvers(), null);
  const { reducedMotion } = useContext(AccessibilityPreferencesContext);
  return (emoji: ComponentEmoji): { leadingAccessory?: MenuLeadingAccessory; iconLeft?: ReactElement } => {
    const src =
      emoji.id != null
        ? resolver.emojiURL({
            id: emoji.id,
            name: emoji.name,
            animated: emoji.animated === true && !reducedMotion.enabled,
            size: 18,
          })
        : emoji.name != null
          ? resolver.emojiURL({ name: emoji.name, size: 18 })
          : null;
    if (src != null) return { leadingAccessory: { type: 'emoji', src, animated: emoji.animated } };
    // Discord always has artwork; without it the emoji's text stands in, spaced like the image would be.
    return {
      iconLeft: (
        <Emoji
          emojiId={emoji.id}
          emojiName={emoji.name}
          animated={emoji.animated}
          style={{ flex: '0 0 auto', marginInlineEnd: 8 }}
        />
      ),
    };
  };
};

interface OverflowMenuPopoutProps {
  component: OverflowMenuComponent;
  closePopout: () => void;
}

const OverflowMenuPopout = ({ component, closePopout }: OverflowMenuPopoutProps) => {
  const { id, componentId, groups } = component;
  const i18n = useMessageI18n();
  const actions = useMessageActions();
  const getState = useGetActionComponentState();
  const execute = useExecuteInteraction();
  const emojiAccessory = useEmojiAccessory();
  const actionComponents = useMemo(() => flatten([component]).filter(isActionComponent), [component]);
  const loading = actionComponents.some((item) => getState(item) === ComponentVisualState.LOADING);
  // Items keep the menu open while their interaction runs; it closes once the app has answered.
  const previous = useRef<boolean | null>(null);
  useEffect(() => {
    if (previous.current != null && previous.current !== loading && !loading) closePopout();
    previous.current = loading;
  }, [loading, closePopout]);

  const onAction = (item: MenuActionItemComponent) => {
    if (item.style === MenuActionItemStyle.Link) {
      if (item.url != null) actions.openLink(item.url);
      return;
    }
    if (!loading) execute(item);
  };

  return (
    <Menu
      navId={`message-overflow-menu-${componentId ?? id}`}
      aria-label={i18n.ADDITIONAL_ACTIONS}
      onClose={closePopout}
      onSelect={undefined}
    >
      {groups.map((group, index) => (
        <MenuGroup key={index} label={group.label}>
          {group.components.map((item) => {
            if (item.type !== ComponentType.MenuActionItem) return null;
            const state = getState(item);
            const isLink = item.style === MenuActionItemStyle.Link;
            return (
              <MenuItem
                key={item.id}
                id={String(item.componentId ?? item.id)}
                label={item.label}
                subtext={item.description}
                disabled={item.disabled || state === ComponentVisualState.DISABLED}
                loading={state === ComponentVisualState.LOADING}
                dontCloseOnAction={!isLink}
                color={item.style === MenuActionItemStyle.Danger ? 'danger' : undefined}
                {...(item.emoji != null ? emojiAccessory(item.emoji) : {})}
                trailingIndicator={isLink ? { type: 'icon', icon: LinkExternalSmallIcon } : undefined}
                action={() => onAction(item)}
              />
            );
          })}
        </MenuGroup>
      ))}
    </Menu>
  );
};

OverflowMenuPopout.displayName = 'OverflowMenuPopout';

/** An Overflow Menu: a "more" button that opens a menu of the app's actions. */
export const OverflowMenu = (component: OverflowMenuComponent) => {
  const i18n = useMessageI18n();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const context = useComponentContext();
  if (context == null) return null;
  return (
    <Popout
      targetElementRef={buttonRef}
      position="bottom"
      align="left"
      animation={Popout.Animation.FADE}
      renderPopout={({ closePopout }) => <OverflowMenuPopout component={component} closePopout={closePopout} />}
    >
      {(props) => (
        <IconButton
          {...props}
          buttonRef={buttonRef}
          icon={MoreHorizontalIcon}
          size="sm"
          variant="secondary"
          aria-label={i18n.ADDITIONAL_ACTIONS}
          aria-haspopup="menu"
        />
      )}
    </Popout>
  );
};

OverflowMenu.displayName = 'OverflowMenu';
