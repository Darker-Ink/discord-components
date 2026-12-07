import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const NitroWishlistingWumpusRive = createRiveAnimation('NitroWishlistingWumpusRive', {
  src: RIVE_ANIMATION_URLS.NitroWishlistingWumpusRive,
  defaultArtboard: 'Nitro Wishlist',
  artboardProperties: { 'Nitro Wishlist': { reducedMotion: 'boolean' } },
  artboardViewModelInstances: { 'Nitro Wishlist': ['Instance'] },
  artboardStateMachines: { 'Nitro Wishlist': ['State Machine 1'] },
});
