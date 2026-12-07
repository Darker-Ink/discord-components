import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const BadgeUnlockPulseRive = createRiveAnimation('BadgeUnlockPulseRive', {
  src: RIVE_ANIMATION_URLS.BadgeUnlockPulseRive,
  defaultArtboard: 'Web',
  artboardProperties: { Web: { fill: 'color' }, Mobile: { fill: 'color' } },
  artboardViewModelInstances: { Web: ['Instance'], Mobile: ['Instance'] },
  artboardStateMachines: { Web: ['State Machine 1'], Mobile: ['State Machine 1'] },
});
