import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const StickerRive = createRiveAnimation('StickerRive', {
  src: RIVE_ANIMATION_URLS.StickerRive,
  defaultArtboard: 'Icon Sticker',
  artboardProperties: {
    'Icon Sticker': { reducedMotion: 'boolean', fill: 'color' },
    Lottie_HoverOn_Sticker_nested_comp_0: {},
  },
  artboardViewModelInstances: { 'Icon Sticker': ['Instance'], Lottie_HoverOn_Sticker_nested_comp_0: [] },
  artboardStateMachines: { 'Icon Sticker': ['State Machine 1'], Lottie_HoverOn_Sticker_nested_comp_0: [] },
});
