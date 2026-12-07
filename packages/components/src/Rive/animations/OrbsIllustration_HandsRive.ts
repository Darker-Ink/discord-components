import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const OrbsIllustration_HandsRive = createRiveAnimation('OrbsIllustration_HandsRive', {
  src: RIVE_ANIMATION_URLS.OrbsIllustration_HandsRive,
  defaultArtboard: 'Bounties Illo Hands',
  artboardProperties: {
    'Bounties Illo Hands': { reducedMotion: 'boolean' },
    'Orb shine': { reducedMotion: 'boolean' },
  },
  artboardViewModelInstances: { 'Bounties Illo Hands': ['Instance'], 'Orb shine': ['Instance'] },
  artboardStateMachines: { 'Bounties Illo Hands': ['State Machine 1'], 'Orb shine': ['SM_Orb'] },
});
