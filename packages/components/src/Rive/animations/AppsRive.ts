import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const AppsRive = createRiveAnimation('AppsRive', {
  src: RIVE_ANIMATION_URLS.AppsRive,
  defaultArtboard: 'Icon Apps',
  artboardProperties: {
    'Icon Apps': { triggerHover: 'trigger', reducedMotion: 'boolean', fill: 'color' },
    'Shapes-ButtonDark 2_nested_comp_0': {},
  },
  artboardViewModelInstances: { 'Icon Apps': ['Instance'], 'Shapes-ButtonDark 2_nested_comp_0': [] },
  artboardStateMachines: { 'Icon Apps': ['State Machine 1'], 'Shapes-ButtonDark 2_nested_comp_0': [] },
});
