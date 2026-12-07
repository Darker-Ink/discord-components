import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const BoostGemLevelTwoRive = createRiveAnimation('BoostGemLevelTwoRive', {
  src: RIVE_ANIMATION_URLS.BoostGemLevelTwoRive,
  defaultArtboard: 'Gem L2',
  artboardProperties: {
    'Gem L2': { reducedMotion: 'boolean' },
    Sparkle: { reducedMotion: 'boolean' },
    Sparkle_Tiny: { reducedMotion: 'boolean' },
  },
  artboardViewModelInstances: { 'Gem L2': ['Instance'], Sparkle: ['Instance'], Sparkle_Tiny: ['Instance'] },
  artboardStateMachines: { 'Gem L2': ['SM_Hover'], Sparkle: ['SparkleSM'], Sparkle_Tiny: ['SparkleSM'] },
});
