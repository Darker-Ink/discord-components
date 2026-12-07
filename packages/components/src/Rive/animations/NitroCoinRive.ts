import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const NitroCoinRive = createRiveAnimation('NitroCoinRive', {
  src: RIVE_ANIMATION_URLS.NitroCoinRive,
  defaultArtboard: 'STACKED COINS',
  artboardProperties: { 'STACKED COINS': {}, 'SINGLE COIN': {} },
  artboardViewModelInstances: { 'STACKED COINS': [], 'SINGLE COIN': [] },
  artboardStateMachines: { 'STACKED COINS': ['State Machine 1'], 'SINGLE COIN': ['State Machine 1'] },
});
