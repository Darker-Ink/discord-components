import { useCallback, useRef, type KeyboardEvent } from 'react';
import clsx from 'clsx';
import { CheckmarkLargeIcon, SlashIcon, XSmallIcon } from '@discord-mana/icons';
import { Clickable } from '../Clickable';
import { Field, type FieldOwnProps } from '../Field';
import { createFocusableElementFinder } from '../ListNavigator/utils';
import type { PermissionOverwriteValue } from './types';
import styles from './PermissionOverwriteToggle.module.css';

const Types = { DENY: 'deny', PASSTHROUGH: 'passthrough', ALLOW: 'allow' } as const;

const ORDER: PermissionOverwriteValue[] = [Types.DENY, Types.PASSTHROUGH, Types.ALLOW];

const ITEMS = {
  deny: { label: 'Deny', Icon: XSmallIcon, className: styles.deny },
  passthrough: { label: 'Passthrough', Icon: SlashIcon, className: styles.passthrough },
  allow: { label: 'Allow', Icon: CheckmarkLargeIcon, className: styles.allow },
};

// The client's horizontal radio group: arrow keys move focus between the options and wrap around.
const useRadioGroup = ({ isDisabled = false, labelledBy }: { isDisabled?: boolean; labelledBy?: string }) => {
  const ref = useRef<HTMLDivElement>(null);
  const onKeyDown = useCallback(async (event: KeyboardEvent<HTMLDivElement>) => {
    const group = ref.current;
    if (group == null) return;
    const finder = createFocusableElementFinder({
      getFocusableElements: () => Array.from(group.querySelectorAll<HTMLElement>('[role="radio"]')),
      getActiveElement: () => group.ownerDocument.activeElement,
    });
    if (event.key === 'ArrowRight') {
      event.stopPropagation();
      event.preventDefault();
      (await finder.getNextFocusableElement({ wrap: true }))?.focus();
    } else if (event.key === 'ArrowLeft') {
      event.stopPropagation();
      event.preventDefault();
      (await finder.getPreviousFocusableElement({ wrap: true }))?.focus();
    }
  }, []);
  return {
    role: 'radiogroup',
    onKeyDown,
    ref,
    'aria-labelledby': labelledBy,
    'aria-orientation': 'horizontal' as const,
    'aria-disabled': isDisabled,
  };
};

interface PermissionOverwriteToggleItemProps {
  type: PermissionOverwriteValue;
  isSelected: boolean;
  permissionName?: string;
  onSelect: (type: PermissionOverwriteValue) => void;
}

const PermissionOverwriteToggleItem = ({
  type,
  isSelected,
  permissionName,
  onSelect,
}: PermissionOverwriteToggleItemProps) => {
  const { label, Icon, className } = ITEMS[type];
  return (
    <Clickable
      className={clsx(styles.item, className, { [styles.selected]: isSelected })}
      onClick={() => onSelect(type)}
      role="radio"
      tabIndex={isSelected ? 0 : -1}
      aria-label={permissionName != null ? `${permissionName}, ${label}` : label}
      aria-checked={isSelected}
    >
      <Icon color="currentColor" size="xs" />
    </Clickable>
  );
};

PermissionOverwriteToggleItem.displayName = 'PermissionOverwriteToggleItem';

export interface PermissionOverwriteToggleProps {
  value?: PermissionOverwriteValue;
  onChange?: (value: PermissionOverwriteValue) => void;
  labelledBy?: string;
  disabled?: boolean;
  id?: string;
  /** Prefixes each option's label, e.g. "Send Messages, Allow". */
  permissionName?: string;
}

/** The deny / passthrough / allow control of a channel permission overwrite. */
export const PermissionOverwriteToggle = ({
  value = 'passthrough',
  onChange,
  labelledBy,
  disabled = false,
  id,
  permissionName,
}: PermissionOverwriteToggleProps) => {
  const { ref, ...groupProps } = useRadioGroup({ isDisabled: disabled, labelledBy });
  return (
    <div className={clsx(styles.group, { [styles.disabled]: disabled })} ref={ref} id={id} {...groupProps}>
      {ORDER.map((type) => (
        <PermissionOverwriteToggleItem
          key={type}
          type={type}
          isSelected={value === type}
          permissionName={permissionName}
          onSelect={(next) => {
            if (value !== next && !disabled) onChange?.(next);
          }}
        />
      ))}
    </div>
  );
};

PermissionOverwriteToggle.displayName = 'PermissionOverwriteToggle';
PermissionOverwriteToggle.Types = Types;

export interface PermissionOverwriteFieldProps
  extends Omit<FieldOwnProps, 'layout' | 'disabled'>, Omit<PermissionOverwriteToggleProps, 'id' | 'labelledBy'> {}

/** A horizontal field with a label and description on the left and the overwrite toggle on the right. */
export const PermissionOverwriteField = ({
  value,
  onChange,
  disabled,
  permissionName,
  ...fieldProps
}: PermissionOverwriteFieldProps) => (
  <Field {...fieldProps} disabled={disabled} layout="horizontal">
    {(field) => (
      <PermissionOverwriteToggle
        value={value}
        onChange={onChange}
        disabled={disabled}
        id={field.controlId}
        labelledBy={field.labelId}
        permissionName={permissionName}
      />
    )}
  </Field>
);

PermissionOverwriteField.displayName = 'PermissionOverwriteField';
PermissionOverwriteField.Types = Types;
