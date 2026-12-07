import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const VibingWumpusBackgroundRive = createRiveAnimation('VibingWumpusBackgroundRive', {
  src: RIVE_ANIMATION_URLS.VibingWumpusBackgroundRive,
  defaultArtboard: 'Wumpus',
  artboardProperties: { Wumpus: {}, Background: {} },
  artboardViewModelInstances: { Wumpus: [], Background: [] },
  artboardStateMachines: {
    Wumpus: ['Auto Generated State Machine'],
    Background: ['State Machine_ALT', 'State Machine 1'],
  },
});
