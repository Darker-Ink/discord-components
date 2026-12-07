import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const EndCallRive = createRiveAnimation('EndCallRive', {
  src: RIVE_ANIMATION_URLS.EndCallRive,
  defaultArtboard: 'Icon EndCall',
  artboardProperties: { 'Icon EndCall': { reducedMotion: 'boolean', fill: 'color' } },
  artboardViewModelInstances: { 'Icon EndCall': ['Instance'] },
  artboardStateMachines: { 'Icon EndCall': ['State Machine 1'] },
});
