import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const BadgesCoachmarkRive = createRiveAnimation('BadgesCoachmarkRive', {
  src: RIVE_ANIMATION_URLS.BadgesCoachmarkRive,
  defaultArtboard: 'Badges Coachmark',
  artboardProperties: { 'Badges Coachmark': { on: 'boolean', reducedMotion: 'boolean' } },
  artboardViewModelInstances: { 'Badges Coachmark': ['Instance'] },
  artboardStateMachines: { 'Badges Coachmark': ['State Machine 1'] },
});
