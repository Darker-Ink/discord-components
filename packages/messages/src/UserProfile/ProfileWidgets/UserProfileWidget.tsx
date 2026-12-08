import { useId, useRef, type ReactNode } from 'react';
import clsx from 'clsx';
import { Clickable, Heading, HeadingLevel, Menu, MenuGroup, MenuItem, Popout, Text } from '@discord-mana/components';
import { FlagIcon, MoreHorizontalIcon } from '@discord-mana/icons';
import type { APIProfileUser, APIProfileWidget } from '../types';
import { useUserProfileActions } from '../UserProfileActions';
import { useUserProfileI18n } from '../userProfileI18n';
import headerStyles from './UserProfileWidgetHeader.module.css';
import menuButtonStyles from './UserProfileWidgetMenuButton.module.css';
import styles from './UserProfileWidget.module.css';

/** Widget Actions: Report Widget, when `onReportWidget` is among the profile actions. */
const WidgetMenuButton = ({
  widget,
  user,
  className,
}: {
  widget: APIProfileWidget;
  user: APIProfileUser;
  className?: string;
}) => {
  const i18n = useUserProfileI18n();
  const { onReportWidget } = useUserProfileActions();
  const buttonRef = useRef<HTMLElement>(null);
  if (onReportWidget == null) return null;
  return (
    <Popout
      targetElementRef={buttonRef}
      align="top"
      position="right"
      renderPopout={({ closePopout }) => (
        <Menu
          navId="user-profile-widget-context-menu"
          onClose={closePopout}
          onSelect={() => {}}
          aria-label={i18n.WIDGET_ACTIONS}
        >
          <MenuGroup>
            <MenuItem
              id="flag-widget"
              label={i18n.REPORT_WIDGET}
              action={() => onReportWidget(widget, user)}
              color="danger"
              icon={FlagIcon}
              leadingAccessory={{ type: 'icon', icon: FlagIcon }}
            />
          </MenuGroup>
        </Menu>
      )}
    >
      {(props) => (
        <Clickable
          {...props}
          innerRef={buttonRef}
          aria-label={i18n.WIDGET_ACTIONS}
          className={clsx(menuButtonStyles.button, className)}
        >
          <MoreHorizontalIcon size="sm" color="currentColor" />
        </Clickable>
      )}
    </Popout>
  );
};

WidgetMenuButton.displayName = 'UserProfileWidgetMenuButton';

export interface UserProfileWidgetProps {
  widget: APIProfileWidget;
  /** The widget's owner. */
  user: APIProfileUser;
  /** The viewer: their own widgets have no menu. */
  isCurrentUser?: boolean;
  headerTitle?: ReactNode;
  headerSubtitle?: ReactNode;
  className?: string;
  headerClassName?: string;
  /** Leaves out the menu (previews). */
  disableInteraction?: boolean;
  children?: ReactNode;
}

/** A widget's card: its heading, the widget menu, and its content. */
export const UserProfileWidget = ({
  widget,
  user,
  isCurrentUser = false,
  headerTitle,
  headerSubtitle,
  className,
  headerClassName,
  disableInteraction = false,
  children,
}: UserProfileWidgetProps) => {
  const headingId = useId();
  const { onReportWidget } = useUserProfileActions();
  const showMenu = !disableInteraction && !isCurrentUser && onReportWidget != null;
  return (
    <section aria-labelledby={headingId}>
      <div className={clsx(styles.container, className)}>
        <div className={clsx(headerStyles.headerRow, headerClassName)}>
          <div className={headerStyles.title}>
            <Heading variant="heading-xs/medium" color="text-default" id={headingId}>
              {headerTitle}
            </Heading>
            {headerSubtitle != null && (
              <Text variant="body-xs/normal" color="text-subtle">
                {headerSubtitle}
              </Text>
            )}
          </div>
          {showMenu && (
            <div className={headerStyles.actions}>
              <WidgetMenuButton widget={widget} user={user} className={headerStyles.menuButton} />
            </div>
          )}
        </div>
        <HeadingLevel>{children}</HeadingLevel>
      </div>
    </section>
  );
};

UserProfileWidget.displayName = 'UserProfileWidget';
