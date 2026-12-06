import { useContext, useMemo, useState, type ComponentType, type CSSProperties } from 'react';
import {
  AccessibilityPreferencesContext,
  Button,
  RiveAnimations,
  Stack,
  Switch,
  Text,
  tokens,
} from '@discord-mana/components';
import type { StoryGroup } from '../../types';
import styles from './rive-animations.module.css';

// Animations that show nothing, or never move, without app data the client supplies (a badge unlock, a
// Checkpoint character or its count-up), or that wait for a trigger the playground can't fire.
const HIDDEN = new Set([
  'BadgeUnlockPulseRive',
  'CheckpointCharacterRive',
  'CheckpointNumbersCenterAlignedRive',
  'CheckpointNumbersLeftAlignedRive',
  'FistBumpRive',
]);

// Animations that stay blank until the pointer moves over them, as on the client's tabs and AI surfaces.
const SHOWN_ON_HOVER = new Set(['AIVisualIdentitySmallSurfaceRive', 'TabHoverGradientRive']);

// The artboard and view model values the client passes to the animations that show nothing without them.
const ANIMATION_PROPS: Record<string, Record<string, unknown>> = {
  AIVisualIdentitySmallSurfaceRive: {
    fit: 'layout',
    dataBinding: {
      color: tokens.colors.TEXT_DEFAULT,
      glyphSize: 16,
      radiusX: 5,
      radiusY: 5,
      edgeBand: 3,
      fpsLimit: 30,
      insetTop: 0,
      insetBottom: 0,
      insetLeft: 0,
      insetRight: 0,
    },
  },
  CheckpointCardRive: {
    dataBinding: {
      Icon: 'Bonsai Icon',
      Illustration: 'Bonsai',
      AnimationState: 1,
      PowerMeter: 70,
      LVL: '12',
      PersonaName: 'THE BONSAI',
      'id#': '01',
      Outof: '10',
    },
  },
  CheckpointFriendsRive: {
    dataBinding: {
      AnimationState: 1,
      twoFriends: false,
      'Avatar01/Username': 'WUMPUS',
      'Avatar02/Username': 'CLYDE',
      'Avatar03/Username': 'NELLY',
      'Avatar04/Username': 'WUMPUS',
      'Avatar01/img': 'https://cdn.discordapp.com/embed/avatars/0.png',
      'Avatar02/img': 'https://cdn.discordapp.com/embed/avatars/1.png',
      'Avatar03/img': 'https://cdn.discordapp.com/embed/avatars/2.png',
      'Avatar04/img': 'https://cdn.discordapp.com/embed/avatars/0.png',
      'Avatar05/img': 'https://cdn.discordapp.com/embed/avatars/3.png',
    },
  },
  GlowButtonRive: { artboard: 'BaseGlowRemapped' },
  TabHoverGradientRive: {
    dataBinding: {
      Color_GradientCenter: tokens.colors.STANDARD_TAB_GRADIENT_CENTER,
      Color_InnerRing: tokens.colors.STANDARD_TAB_GRADIENT_INNER_RING,
      Color_OuterRing: tokens.colors.STANDARD_TAB_GRADIENT_OUTER_RING,
      NitroVFX: false,
      DimmerWidth: 160,
    },
  },
  VibingWumpusBackgroundRive: { artboard: 'Background' },
};

const ANIMATIONS = Object.entries(RiveAnimations)
  .filter(([name, Component]) => typeof Component === 'function' && 'riveSrc' in Component && !HIDDEN.has(name))
  .map(([name, Component]) => ({ name, Component: Component as ComponentType<{ style?: CSSProperties }> }))
  .sort((a, b) => a.name.localeCompare(b.name));

const AllAnimationsStory = () => {
  const [forceReducedMotion, setForceReducedMotion] = useState(true);
  const preferences = useContext(AccessibilityPreferencesContext);
  const [resetKey, setResetKey] = useState(0);
  const value = useMemo(
    () => ({ ...preferences, reducedMotion: { ...preferences.reducedMotion, enabled: forceReducedMotion } }),
    [preferences, forceReducedMotion],
  );
  return (
    <AccessibilityPreferencesContext.Provider value={value}>
      <div className={styles.switchWrapper}>
        <Stack gap={8}>
          <Switch
            onChange={() => setForceReducedMotion((enabled) => !enabled)}
            label="Force reduced motion"
            checked={forceReducedMotion}
          />
          <Button onClick={() => setResetKey((key) => key + 1)} text="Reset animations" />
        </Stack>
      </div>
      <div key={resetKey} className={styles.grid}>
        {ANIMATIONS.map(({ name, Component }) => (
          <div key={name} className={styles.cell}>
            <div className={styles.animationWrapper}>
              <Component style={{ width: '100%', height: '100%' }} {...ANIMATION_PROPS[name]} />
            </div>
            <Text variant="body-xs/normal" color="text-subtle" className={styles.label}>
              {SHOWN_ON_HOVER.has(name) ? `${name} (hover it)` : name}
            </Text>
          </div>
        ))}
      </div>
    </AccessibilityPreferencesContext.Provider>
  );
};

AllAnimationsStory.displayName = 'AllAnimationsStory';

const riveAnimations: StoryGroup = {
  title: 'Rive Animations',
  stories: [{ name: 'All Animations', id: 'rive-all-animations', component: AllAnimationsStory }],
};

export default riveAnimations;
