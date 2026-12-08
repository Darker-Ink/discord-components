import { createContext, useContext } from 'react';

export interface DisplayNameStylesContextValue {
  /** Draws display name styles (the client's "Show display name styles" accessibility setting, on by default). */
  enabled: boolean;
}

/** Turns display name styles off for everything inside: `<DisplayNameStylesContext value={{ enabled: false }}>`. */
export const DisplayNameStylesContext = createContext<DisplayNameStylesContextValue>({ enabled: true });

DisplayNameStylesContext.displayName = 'DisplayNameStylesContext';

export const useDisplayNameStylesEnabled = () => useContext(DisplayNameStylesContext).enabled;
