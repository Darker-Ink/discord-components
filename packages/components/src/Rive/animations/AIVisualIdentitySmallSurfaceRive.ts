import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const AIVisualIdentitySmallSurfaceRive = createRiveAnimation('AIVisualIdentitySmallSurfaceRive', {
  src: RIVE_ANIMATION_URLS.AIVisualIdentitySmallSurfaceRive,
  defaultArtboard: 'Artboard 2',
  artboardProperties: {
    'Artboard 2': {
      reducedMotion: 'boolean',
      debugMode: 'boolean',
      edgeBand: 'number',
      decayDuration: 'number',
      falloffPower: 'number',
      color: 'color',
      glyphSize: 'number',
      fpsLimit: 'number',
      centerWidth: 'number',
      radiusY: 'number',
      radiusX: 'number',
      insetRight: 'number',
      insetLeft: 'number',
      insetTop: 'number',
      insetBottom: 'number',
    },
  },
  artboardViewModelInstances: { 'Artboard 2': ['Instance'] },
  artboardStateMachines: { 'Artboard 2': ['State Machine 1'] },
});
