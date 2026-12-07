import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const GiftRive = createRiveAnimation('GiftRive', {
  src: RIVE_ANIMATION_URLS.GiftRive,
  defaultArtboard: 'Icon Gift',
  artboardProperties: { 'Icon Gift': { reducedMotion: 'boolean', fill: 'color' } },
  artboardViewModelInstances: { 'Icon Gift': ['Instance'] },
  artboardStateMachines: { 'Icon Gift': ['State Machine 1'] },
});
