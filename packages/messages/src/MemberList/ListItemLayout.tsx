import { useRef, type HTMLAttributes, type MouseEventHandler, type ReactNode, type Ref } from 'react';
import clsx from 'clsx';
import { Clickable, FocusRing, textVariantClassNames, type FocusRingProps } from '@discord-mana/components';
import { Nameplate, NameplatePlacements } from '../Nameplate/Nameplate';
import type { APINameplateData } from '../UserProfile/types';
import styles from './ListItemLayout.module.css';

export interface ListItemLayoutProps extends Omit<HTMLAttributes<HTMLElement>, 'onClick' | 'children'> {
  ref?: Ref<HTMLElement>;
  avatar: ReactNode;
  name: ReactNode;
  /** A nameplate drawn behind the row; it makes room for itself on the right. */
  nameplate?: APINameplateData | null;
  children?: ReactNode;
  subText?: ReactNode;
  decorators?: ReactNode;
  onClick?: MouseEventHandler<HTMLElement>;
  hovered?: boolean;
  selected?: boolean;
  muted?: boolean;
  avatarClassName?: string;
  selectedClassName?: string;
  innerClassName?: string;
  wrapContent?: boolean;
  highlighted?: boolean;
  focusProps?: Omit<FocusRingProps, 'children'>;
}

// The row layout the member list (and DM list) shares: avatar, name with decorators, subtext and trailing content.
export const ListItemLayout = ({
  ref,
  avatar,
  name,
  nameplate,
  children,
  subText,
  decorators,
  onClick,
  selected,
  muted,
  avatarClassName,
  selectedClassName,
  innerClassName,
  wrapContent,
  highlighted,
  focusProps,
  className,
  hovered,
  ...rest
}: ListItemLayoutProps) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const props = {
    ...rest,
    className: clsx(className, styles.container, {
      [styles.selected!]: selected,
      [styles.highlighted!]: highlighted,
      ...(selectedClassName != null ? { [selectedClassName]: selected } : null),
      [styles.clickable!]: selected !== true && onClick != null,
    }),
    'aria-selected': rest['aria-selected'] ?? selected,
  };
  const content = (
    <div className={clsx(styles.childContainer, { [styles.nameplated!]: nameplate != null })}>
      <Nameplate
        nameplate={nameplate}
        hovered={hovered}
        selected={selected}
        content={contentRef}
        placement={NameplatePlacements.MEMBER_LIST}
      />
      <div
        ref={contentRef}
        className={clsx(innerClassName, styles.layout, {
          [styles.muted!]: selected !== true && muted,
          [styles.wrappedLayout!]: wrapContent,
        })}
      >
        <div className={clsx(styles.avatar, avatarClassName)}>{avatar}</div>
        <div className={styles.content}>
          <div className={styles.nameAndDecorators}>
            <div
              className={clsx(styles.name, textVariantClassNames['body-md/medium'], {
                [styles.wrappedName!]: wrapContent,
              })}
            >
              {name}
            </div>
            {decorators}
          </div>
          {subText != null ? <div className={styles.subText}>{subText}</div> : null}
        </div>
        {children != null ? <div className={styles.children}>{children}</div> : null}
      </div>
    </div>
  );
  if (onClick != null)
    return (
      <Clickable onClick={onClick} focusProps={focusProps} {...props} role="listitem" innerRef={ref}>
        {content}
      </Clickable>
    );
  return (
    <FocusRing {...focusProps}>
      <div {...props} role="listitem" ref={ref as Ref<HTMLDivElement>}>
        {content}
      </div>
    </FocusRing>
  );
};

ListItemLayout.displayName = 'ListItemLayout';
