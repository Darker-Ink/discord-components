import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const ThemeAwareNitroWishlistingWumpusRive = createRiveAnimation('ThemeAwareNitroWishlistingWumpusRive', {
  src: RIVE_ANIMATION_URLS.ThemeAwareNitroWishlistingWumpusRive,
  defaultArtboard: 'Nitro Wishlist',
  artboardProperties: { 'Nitro Wishlist': { reducedMotion: 'boolean', logoColor: 'color' } },
  artboardViewModelInstances: { 'Nitro Wishlist': ['Instance'] },
  artboardStateMachines: { 'Nitro Wishlist': ['State Machine 1'] },
});
