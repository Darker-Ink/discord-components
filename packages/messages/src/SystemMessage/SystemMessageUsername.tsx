import type { MouseEvent, ReactNode } from 'react';
import clsx from 'clsx';
import { Anchor } from '@discord-mana/components';
import type { DisplayNameStyles } from '../DisplayNameStyles/displayNameStyles';
import { useDisplayNameStylesFont } from '../DisplayNameStyles/useDisplayNameStyles';
import type { APIUser } from '../Message/types';
import styles from './SystemMessageUsername.module.css';

export interface SystemMessageUsernameProps {
  /** The user the name belongs to; without one (a user the client can't find) the name isn't a link. */
  user: APIUser | null | undefined;
  /** The name as the client shows it (nickname, display name or username). */
  children: ReactNode;
  /** The name's role color. */
  colorString?: string | null;
  /** The member's or user's display name styles; system messages show their font. */
  displayNameStyles?: DisplayNameStyles | null;
  onClick?: (user: APIUser, event: MouseEvent<HTMLElement>) => void;
  displayInline?: boolean;
}

/** A clickable user name inside a system message's text (the client opens the user's profile popout). */
export const SystemMessageUsername = ({
  user,
  children,
  colorString,
  displayNameStyles,
  onClick,
  displayInline = false,
}: SystemMessageUsernameProps) => {
  const displayNameStylesFont = useDisplayNameStylesFont({ displayNameStyles });
  const name = (
    <span className={clsx(displayNameStylesFont, styles.container, { [styles.displayInline]: displayInline })}>
      <span
        className={clsx(styles.nameContainer, { [styles.displayInline]: displayInline })}
        style={{ color: colorString ?? undefined }}
      >
        <span className={clsx(styles.name, styles.username)}>{children}</span>
      </span>
    </span>
  );
  const style = colorString != null ? { color: colorString } : undefined;
  if (user == null) return <Anchor style={style}>{name}</Anchor>;
  return (
    <Anchor aria-expanded={false} onClick={(event) => onClick?.(user, event)} style={style}>
      {name}
    </Anchor>
  );
};

SystemMessageUsername.displayName = 'SystemMessageUsername';
