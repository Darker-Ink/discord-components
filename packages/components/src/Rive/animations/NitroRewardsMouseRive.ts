import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const NitroRewardsMouseRive = createRiveAnimation('NitroRewardsMouseRive', {
  src: RIVE_ANIMATION_URLS.NitroRewardsMouseRive,
  defaultArtboard: 'Nitro 3P Rewards Anim Illo',
  artboardProperties: { 'Nitro 3P Rewards Anim Illo': { reducedMotion: 'boolean' } },
  artboardViewModelInstances: { 'Nitro 3P Rewards Anim Illo': ['Instance'] },
  artboardStateMachines: { 'Nitro 3P Rewards Anim Illo': ['State Machine 1'] },
});
