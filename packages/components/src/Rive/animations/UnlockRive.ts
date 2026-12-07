import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const UnlockRive = createRiveAnimation('UnlockRive', {
  src: RIVE_ANIMATION_URLS.UnlockRive,
  defaultArtboard: 'Icon Unlock',
  artboardProperties: { 'Icon Unlock': { reducedMotion: 'boolean', locked: 'boolean', fill: 'color' } },
  artboardViewModelInstances: { 'Icon Unlock': ['locked', 'unlock'] },
  artboardStateMachines: { 'Icon Unlock': ['State Machine 1'] },
});
