import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const BoostThisServerRive = createRiveAnimation('BoostThisServerRive', {
  src: RIVE_ANIMATION_URLS.BoostThisServerRive,
  defaultArtboard: 'Boost Server',
  artboardProperties: {
    'Boost Server': { reducedMotion: 'boolean' },
    'Boost Crystal': { reducedMotion: 'boolean' },
    'Crystal Side B': {},
    'Crystal Side A': {},
    'Boost Saved': { reducedMotion: 'boolean' },
  },
  artboardViewModelInstances: {
    'Boost Server': ['Instance'],
    'Boost Crystal': ['Instance'],
    'Crystal Side B': [],
    'Crystal Side A': [],
    'Boost Saved': ['Instance'],
  },
  artboardStateMachines: {
    'Boost Server': ['State Machine 1'],
    'Boost Crystal': ['State Machine 1'],
    'Crystal Side B': ['State Machine 1'],
    'Crystal Side A': ['State Machine 1'],
    'Boost Saved': ['State Machine 1'],
  },
});
