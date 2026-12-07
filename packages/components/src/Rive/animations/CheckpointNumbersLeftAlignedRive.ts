import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const CheckpointNumbersLeftAlignedRive = createRiveAnimation('CheckpointNumbersLeftAlignedRive', {
  src: RIVE_ANIMATION_URLS.CheckpointNumbersLeftAlignedRive,
  defaultArtboard: 'Artboard',
  artboardProperties: {
    Artboard: { reducedMotion: 'boolean', TextColor: 'color', 'Fire CountUp': 'trigger', DisplayValue: 'number' },
  },
  artboardViewModelInstances: { Artboard: ['Instance'] },
  artboardStateMachines: { Artboard: ['State Machine 1'] },
});
