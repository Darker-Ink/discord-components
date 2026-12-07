import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const AnimatedNitroOrbRewardsRive = createRiveAnimation('AnimatedNitroOrbRewardsRive', {
  src: RIVE_ANIMATION_URLS.AnimatedNitroOrbRewardsRive,
  defaultArtboard: 'Torbs_Main',
  artboardProperties: { Torbs_Main: {} },
  artboardViewModelInstances: { Torbs_Main: ['Instance'] },
  artboardStateMachines: { Torbs_Main: ['SM_Torbs'] },
});
