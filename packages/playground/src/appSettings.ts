import { useSyncExternalStore } from 'react';
import type { ReducedMotionSetting, UIDensity } from '@discord-mana/components';
import { ThemeTypes, type Theme } from '@discord-mana/tokens';
import { readLocation } from './url';

export type ThemeSetting = Theme | 'system';

// The client settings the playground's settings menu changes, the ones that change how components render.
export interface AppSettings {
  theme: ThemeSetting;
  reducedMotion: ReducedMotionSetting;
  highContrastMode: boolean;
  saturation: number;
  uiDensity: UIDensity;
  switchIconsEnabled: boolean;
  messageDisplayCompact: boolean;
}

const location = readLocation();

let settings: AppSettings = {
  theme: location.theme ?? ThemeTypes.DARK,
  reducedMotion: 'auto',
  highContrastMode: false,
  saturation: 1,
  uiDensity: 'default',
  switchIconsEnabled: false,
  messageDisplayCompact: false,
};

const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const getAppSettings = () => settings;

export const updateAppSettings = (partial: Partial<AppSettings>) => {
  settings = { ...settings, ...partial };
  listeners.forEach((listener) => listener());
};

export const useAppSettings = () => useSyncExternalStore(subscribe, getAppSettings, getAppSettings);
