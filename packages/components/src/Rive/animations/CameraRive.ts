import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const CameraRive = createRiveAnimation('CameraRive', {
  src: RIVE_ANIMATION_URLS.CameraRive,
  defaultArtboard: 'Icon Camera',
  artboardProperties: {
    'Icon Camera': { reducedMotion: 'boolean', fill: 'color', on: 'boolean' },
    'Animation Main': {},
  },
  artboardViewModelInstances: { 'Icon Camera': ['CamOff', 'CamOn'], 'Animation Main': [] },
  artboardStateMachines: { 'Icon Camera': ['State Machine 1'], 'Animation Main': [] },
});
