import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const GifRive = createRiveAnimation('GifRive', {
  src: RIVE_ANIMATION_URLS.GifRive,
  defaultArtboard: 'Icon GIF',
  artboardProperties: { 'Icon GIF': { reducedMotion: 'boolean', fill: 'color' }, Lottie_HoverOn_GIF_nested_comp_0: {} },
  artboardViewModelInstances: { 'Icon GIF': ['Instance'], Lottie_HoverOn_GIF_nested_comp_0: [] },
  artboardStateMachines: { 'Icon GIF': ['State Machine 1'], Lottie_HoverOn_GIF_nested_comp_0: [] },
});
