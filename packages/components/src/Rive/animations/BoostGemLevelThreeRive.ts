import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const BoostGemLevelThreeRive = createRiveAnimation('BoostGemLevelThreeRive', {
  src: RIVE_ANIMATION_URLS.BoostGemLevelThreeRive,
  defaultArtboard: 'Gem L3',
  artboardProperties: {
    'Gem L3': { reducedMotion: 'boolean' },
    Sparkle: { reducedMotion: 'boolean' },
    Sparkle_Tiny: { reducedMotion: 'boolean' },
  },
  artboardViewModelInstances: { 'Gem L3': ['Instance'], Sparkle: ['Instance'], Sparkle_Tiny: ['Instance'] },
  artboardStateMachines: { 'Gem L3': ['SM_Hover'], Sparkle: ['SparkleSM'], Sparkle_Tiny: ['SparkleSM'] },
});
