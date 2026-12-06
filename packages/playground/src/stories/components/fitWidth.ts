import { createElement, useLayoutEffect, useState, type ReactNode } from 'react';

interface FitWidthProps {
  max: number;
  children: (width: number) => ReactNode;
}

// A .ts file because every .tsx file in this folder is loaded as a story group.
/** Hands its children the width they may use: `max`, or less when the story area is narrower (on phones). */
export const FitWidth = ({ max, children }: FitWidthProps) => {
  const [element, setElement] = useState<HTMLDivElement | null>(null);
  const [available, setAvailable] = useState<number | null>(null);
  useLayoutEffect(() => {
    if (element == null) return;
    const observer = new ResizeObserver(() => setAvailable(Math.floor(element.clientWidth)));
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return createElement(
    'div',
    { ref: setElement, style: { width: '100%' } },
    available != null && children(Math.min(max, available)),
  );
};

FitWidth.displayName = 'FitWidth';
