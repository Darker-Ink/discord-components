import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const PulseGradientRive = createRiveAnimation('PulseGradientRive', {
  src: RIVE_ANIMATION_URLS.PulseGradientRive,
  defaultArtboard: 'Artboard',
  artboardProperties: { Artboard: {} },
  artboardViewModelInstances: { Artboard: [] },
  artboardStateMachines: { Artboard: ['stateMachine'] },
});
