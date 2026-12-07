import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const DeafenRive = createRiveAnimation('DeafenRive', {
  src: RIVE_ANIMATION_URLS.DeafenRive,
  defaultArtboard: 'Icon Deafen',
  artboardProperties: {
    'Icon Deafen': { reducedMotion: 'boolean', fill: 'color', on: 'boolean' },
    'Animation Main': {},
  },
  artboardViewModelInstances: { 'Icon Deafen': ['Off', 'On'], 'Animation Main': [] },
  artboardStateMachines: { 'Icon Deafen': ['State Machine 1'], 'Animation Main': [] },
});
