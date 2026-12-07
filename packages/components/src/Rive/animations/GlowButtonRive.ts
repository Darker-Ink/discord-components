import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const GlowButtonRive = createRiveAnimation('GlowButtonRive', {
  src: RIVE_ANIMATION_URLS.GlowButtonRive,
  defaultArtboard: 'HoverDarkmode',
  artboardProperties: {
    HoverDarkmode: { posy: 'number', posx: 'number' },
    ButtonFillDarkmode: {},
    BaseGlowRemapped: {},
    BaseGlow: {},
    HoverLightmode: { posy: 'number', posx: 'number' },
    ButtonFillLightmode: {},
  },
  artboardViewModelInstances: {
    HoverDarkmode: ['Instance'],
    ButtonFillDarkmode: [],
    BaseGlowRemapped: [],
    BaseGlow: [],
    HoverLightmode: ['Instance'],
    ButtonFillLightmode: [],
  },
  artboardStateMachines: {
    HoverDarkmode: ['Main State Machine'],
    ButtonFillDarkmode: ['Main State Machine'],
    BaseGlowRemapped: ['State Machine 1'],
    BaseGlow: ['Main State Machine'],
    HoverLightmode: ['Main State Machine'],
    ButtonFillLightmode: ['Main State Machine'],
  },
});
