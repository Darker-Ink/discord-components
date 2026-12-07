import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const SettingsRive = createRiveAnimation('SettingsRive', {
  src: RIVE_ANIMATION_URLS.SettingsRive,
  defaultArtboard: 'Icon Settings',
  artboardProperties: { 'Icon Settings': { reducedMotion: 'boolean', fill: 'color' } },
  artboardViewModelInstances: { 'Icon Settings': ['Instance'] },
  artboardStateMachines: { 'Icon Settings': ['State Machine 1'] },
});
