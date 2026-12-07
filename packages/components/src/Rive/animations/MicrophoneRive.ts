import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const MicrophoneRive = createRiveAnimation('MicrophoneRive', {
  src: RIVE_ANIMATION_URLS.MicrophoneRive,
  defaultArtboard: 'Icon Microphone',
  artboardProperties: {
    'Icon Microphone': { reducedMotion: 'boolean', fill: 'color', on: 'boolean' },
    'Animation Main': { reducedMotion: 'boolean', fill: 'color', on: 'boolean' },
  },
  artboardViewModelInstances: { 'Icon Microphone': ['Off', 'On'], 'Animation Main': ['Off', 'On'] },
  artboardStateMachines: { 'Icon Microphone': ['State Machine 1'], 'Animation Main': [] },
});
