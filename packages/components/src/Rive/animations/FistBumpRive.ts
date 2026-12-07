import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const FistBumpRive = createRiveAnimation('FistBumpRive', {
  src: RIVE_ANIMATION_URLS.FistBumpRive,
  defaultArtboard: 'Nitro Referral Confirmation - Old Logo',
  artboardProperties: { 'Nitro Referral Confirmation - Old Logo': {} },
  artboardViewModelInstances: { 'Nitro Referral Confirmation - Old Logo': [] },
  artboardStateMachines: { 'Nitro Referral Confirmation - Old Logo': ['State Machine 1'] },
});
