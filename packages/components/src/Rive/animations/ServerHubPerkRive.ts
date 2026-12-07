import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const ServerHubPerkRive = createRiveAnimation('ServerHubPerkRive', {
  src: RIVE_ANIMATION_URLS.ServerHubPerkRive,
  defaultArtboard: 'Server Hub Perk',
  artboardProperties: { 'Server Hub Perk': { on: 'boolean', reducedMotion: 'boolean' }, _Asset_Pencil: {} },
  artboardViewModelInstances: { 'Server Hub Perk': ['Instance'], _Asset_Pencil: [] },
  artboardStateMachines: { 'Server Hub Perk': ['State Machine 1'], _Asset_Pencil: ['State Machine 1'] },
});
