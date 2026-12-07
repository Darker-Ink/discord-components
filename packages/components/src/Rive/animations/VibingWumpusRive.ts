import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const VibingWumpusRive = createRiveAnimation('VibingWumpusRive', {
  src: RIVE_ANIMATION_URLS.VibingWumpusRive,
  defaultArtboard: 'Wumpus',
  artboardProperties: { Wumpus: {}, Background: {} },
  artboardViewModelInstances: { Wumpus: [], Background: [] },
  artboardStateMachines: { Wumpus: ['SM_Vibing_Wumpus'], Background: ['State Machine_ALT', 'State Machine 1'] },
});
