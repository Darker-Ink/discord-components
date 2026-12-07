import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const TabHoverGradientRive = createRiveAnimation('TabHoverGradientRive', {
  src: RIVE_ANIMATION_URLS.TabHoverGradientRive,
  defaultArtboard: 'Tab Gradient Dawn',
  artboardProperties: {
    'Tab Gradient Dawn': {
      Color_GradientCenter: 'color',
      Color_InnerRing: 'color',
      Color_OuterRing: 'color',
      DimmerWidth: 'number',
      NitroVFX: 'boolean',
      posX: 'number',
    },
    'Nitro VFX': {},
  },
  artboardViewModelInstances: {
    'Tab Gradient Dawn': [
      '3rdParty 1 DarkTheme',
      '3rdParty 1 LightTheme',
      'Nitro DarkTheme',
      'Nitro LightTheme',
      'Standard DarkTheme',
      'Standard LightTheme',
    ],
    'Nitro VFX': [],
  },
  artboardStateMachines: { 'Tab Gradient Dawn': ['State Machine 1'], 'Nitro VFX': ['State Machine 1'] },
});
