import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const SoundboardRive = createRiveAnimation('SoundboardRive', {
  src: RIVE_ANIMATION_URLS.SoundboardRive,
  defaultArtboard: 'Icon Soundboard',
  artboardProperties: {
    'Icon Soundboard': { reducedMotion: 'boolean', fill: 'color' },
    Lottie_HoverOn_Soundboard_nested_comp_0: {},
  },
  artboardViewModelInstances: { 'Icon Soundboard': ['Instance'], Lottie_HoverOn_Soundboard_nested_comp_0: [] },
  artboardStateMachines: { 'Icon Soundboard': ['State Machine 1'], Lottie_HoverOn_Soundboard_nested_comp_0: [] },
});
