import { useRef } from 'react';
import {
  IconButton,
  Menu,
  MenuCheckboxItem,
  MenuControlItem,
  MenuGroup,
  MenuItem,
  MenuRadioItem,
  MenuSliderControl,
  Popout,
} from '@discord-mana/components';
import { SettingsIcon } from '@discord-mana/icons';
import { ThemeTypes } from '@discord-mana/tokens';
import { updateAppSettings, useAppSettings, type ThemeSetting } from './appSettings';
import { ControlsLayout, playgroundStore } from './playgroundStore';

const noop = () => {};

const THEME_OPTIONS: { label: string; value: ThemeSetting }[] = [
  { label: 'Light', value: ThemeTypes.LIGHT },
  { label: 'Ash', value: ThemeTypes.ASH },
  { label: 'Dark', value: ThemeTypes.DARK },
  { label: 'Onyx', value: ThemeTypes.ONYX },
  { label: 'Match system', value: 'system' },
];

const CONTROLS_LAYOUT_OPTIONS = [
  { label: 'Right', value: ControlsLayout.RIGHT },
  { label: 'Bottom', value: ControlsLayout.BOTTOM },
  { label: 'Hidden', value: ControlsLayout.HIDDEN },
] as const;

const DENSITY_OPTIONS = [
  { label: 'Compact', value: 'compact' },
  { label: 'Default', value: 'default' },
  { label: 'Spacious', value: 'cozy' },
] as const;

const MESSAGE_DISPLAY_OPTIONS = [
  { label: 'Cozy', value: false },
  { label: 'Compact', value: true },
] as const;

// The menu reads its items from its children, so these are hooks that return them, not components.
const useAppearanceItems = (showControlsLayout: boolean) => {
  const { theme, messageDisplayCompact } = useAppSettings();
  const controlsLayout = playgroundStore.useField('controlsLayout');
  return (
    <>
      <MenuGroup label="Theme">
        {THEME_OPTIONS.map((option) => (
          <MenuRadioItem
            key={option.value}
            id={`theme-${option.value}`}
            group="theme"
            label={option.label}
            checked={option.value === theme}
            action={() => updateAppSettings({ theme: option.value })}
          />
        ))}
      </MenuGroup>
      <MenuGroup label="Message display">
        {MESSAGE_DISPLAY_OPTIONS.map((option) => (
          <MenuRadioItem
            key={option.label}
            id={`message-display-${option.label.toLowerCase()}`}
            group="message-display"
            label={option.label}
            checked={option.value === messageDisplayCompact}
            action={() => updateAppSettings({ messageDisplayCompact: option.value })}
          />
        ))}
      </MenuGroup>
      {showControlsLayout && (
        <MenuGroup label="Controls">
          {CONTROLS_LAYOUT_OPTIONS.map((option) => (
            <MenuRadioItem
              key={option.value}
              id={`controls-${option.value}`}
              group="controls-layout"
              label={option.label}
              checked={option.value === controlsLayout}
              action={() => playgroundStore.setState({ controlsLayout: option.value })}
            />
          ))}
        </MenuGroup>
      )}
    </>
  );
};

const useAccessibilityItems = () => {
  const settings = useAppSettings();
  const reducedMotion =
    settings.reducedMotion === 'auto'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : settings.reducedMotion === 'reduce';
  return (
    <>
      <MenuGroup>
        <MenuCheckboxItem
          id="reduced-motion"
          label="Reduce motion"
          checked={reducedMotion}
          action={() => updateAppSettings({ reducedMotion: reducedMotion ? 'no-preference' : 'reduce' })}
        />
        <MenuCheckboxItem
          id="high-contrast"
          label="High contrast"
          checked={settings.highContrastMode}
          action={() => updateAppSettings({ highContrastMode: !settings.highContrastMode })}
        />
        <MenuCheckboxItem
          id="switch-icons"
          label="Show icons in switches"
          checked={settings.switchIconsEnabled}
          action={() => updateAppSettings({ switchIconsEnabled: !settings.switchIconsEnabled })}
        />
      </MenuGroup>
      <MenuGroup>
        <MenuControlItem
          id="saturation"
          label="Saturation"
          control={(props, ref) => (
            <MenuSliderControl
              {...props}
              ref={ref}
              value={100 * settings.saturation}
              onChange={(value) => updateAppSettings({ saturation: value / 100 })}
              aria-label="Saturation"
            />
          )}
        />
      </MenuGroup>
      <MenuGroup label="Density">
        {DENSITY_OPTIONS.map((option) => (
          <MenuRadioItem
            key={option.value}
            id={`density-${option.value}`}
            group="density"
            label={option.label}
            checked={option.value === settings.uiDensity}
            action={() => updateAppSettings({ uiDensity: option.value })}
          />
        ))}
      </MenuGroup>
    </>
  );
};

// Like Discord's playground settings menu: picking an item keeps the menu open. On a narrow screen a submenu
// has no room beside the menu, so the items are listed in one menu, and the controls position (the narrow
// layout has its own) is left out.
const SettingsMenu = ({ narrow }: { narrow: boolean }) => {
  const appearanceItems = useAppearanceItems(!narrow);
  const accessibilityItems = useAccessibilityItems();
  return (
    <Menu data-menu-migrated onSelect={noop} navId="playground-settings-menu" onClose={noop} aria-label="Settings">
      {narrow ? (
        [appearanceItems, accessibilityItems]
      ) : (
        <>
          <MenuItem id="appearance" label="Appearance">
            {appearanceItems}
          </MenuItem>
          <MenuItem id="accessibility" label="Accessibility">
            {accessibilityItems}
          </MenuItem>
        </>
      )}
    </Menu>
  );
};

SettingsMenu.displayName = 'SettingsMenu';

export const SettingsButton = ({ narrow }: { narrow: boolean }) => {
  const buttonRef = useRef<HTMLButtonElement>(null);
  return (
    <Popout
      targetElementRef={buttonRef}
      renderPopout={() => <SettingsMenu narrow={narrow} />}
      position="bottom"
      align="center"
      animation={Popout.Animation.SCALE}
      onRequestClose={noop}
    >
      {(triggerProps) => (
        <IconButton
          size={narrow ? 'md' : 'sm'}
          icon={SettingsIcon}
          aria-label="Settings"
          variant="icon-only"
          {...triggerProps}
          buttonRef={buttonRef}
        />
      )}
    </Popout>
  );
};

SettingsButton.displayName = 'SettingsButton';
