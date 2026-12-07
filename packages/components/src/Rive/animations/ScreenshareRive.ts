import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const ScreenshareRive = createRiveAnimation('ScreenshareRive', {
  src: RIVE_ANIMATION_URLS.ScreenshareRive,
  defaultArtboard: 'Icon Screenshare',
  artboardProperties: { 'Icon Screenshare': { reducedMotion: 'boolean', fill: 'color', on: 'boolean' } },
  artboardViewModelInstances: { 'Icon Screenshare': ['Off', 'On'] },
  artboardStateMachines: { 'Icon Screenshare': ['State Machine 1'] },
});
