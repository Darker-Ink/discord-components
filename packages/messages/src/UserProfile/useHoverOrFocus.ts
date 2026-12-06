import { useContext, useState, type FocusEvent } from 'react';
import { AccessibilityPreferencesContext } from '@discord-mana/components';

/** Hover over an element, or focus within it in keyboard mode, where focus stands in for hovering. */
export const useHoverOrFocus = () => {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const { keyboardModeEnabled } = useContext(AccessibilityPreferencesContext);
  const focusing = keyboardModeEnabled && focused;
  return {
    isHoveringOrFocusing: hovered || focusing,
    isHovering: hovered,
    handlers: {
      onMouseEnter: () => setHovered(true),
      onMouseLeave: () => setHovered(false),
      onFocus: () => setFocused(true),
      onBlur: (event: FocusEvent<HTMLElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
      },
    },
  };
};
