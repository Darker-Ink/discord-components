import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const BoostGemLevelOneRive = createRiveAnimation('BoostGemLevelOneRive', {
  src: RIVE_ANIMATION_URLS.BoostGemLevelOneRive,
  defaultArtboard: 'Gem L1',
  artboardProperties: {
    'Gem L1': { reducedMotion: 'boolean' },
    Sparkle_Tiny: { reducedMotion: 'boolean' },
    Sparkle: { reducedMotion: 'boolean' },
  },
  artboardViewModelInstances: { 'Gem L1': ['Instance'], Sparkle_Tiny: ['Instance'], Sparkle: ['Instance'] },
  artboardStateMachines: { 'Gem L1': ['SM_Hover'], Sparkle_Tiny: ['SparkleSM'], Sparkle: ['SparkleSM'] },
});
