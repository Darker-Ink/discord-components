import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const CheckpointNumbersCenterAlignedRive = createRiveAnimation('CheckpointNumbersCenterAlignedRive', {
  src: RIVE_ANIMATION_URLS.CheckpointNumbersCenterAlignedRive,
  defaultArtboard: 'Artboard',
  artboardProperties: {
    Artboard: { reducedMotion: 'boolean', TextColor: 'color', 'Fire CountUp': 'trigger', DisplayValue: 'number' },
  },
  artboardViewModelInstances: { Artboard: ['Instance'] },
  artboardStateMachines: { Artboard: ['State Machine 1'] },
});
