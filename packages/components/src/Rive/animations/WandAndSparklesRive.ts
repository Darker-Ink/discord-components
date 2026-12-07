import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const WandAndSparklesRive = createRiveAnimation('WandAndSparklesRive', {
  src: RIVE_ANIMATION_URLS.WandAndSparklesRive,
  defaultArtboard: 'Surprise Me',
  artboardProperties: { 'Surprise Me': { fill: 'color' } },
  artboardViewModelInstances: { 'Surprise Me': [''] },
  artboardStateMachines: { 'Surprise Me': ['State Machine 1'] },
});
