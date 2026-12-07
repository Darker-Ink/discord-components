import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const WaveformRive = createRiveAnimation('WaveformRive', {
  src: RIVE_ANIMATION_URLS.WaveformRive,
  defaultArtboard: 'Icon Waveform',
  artboardProperties: {
    'Icon Waveform': { reducedMotion: 'boolean', fill: 'color', on: 'boolean' },
    Lottie_HoverOnOff_NoiseSuppression_nested_comp_2: {},
  },
  artboardViewModelInstances: { 'Icon Waveform': ['Off', 'On'], Lottie_HoverOnOff_NoiseSuppression_nested_comp_2: [] },
  artboardStateMachines: { 'Icon Waveform': ['State Machine 1'], Lottie_HoverOnOff_NoiseSuppression_nested_comp_2: [] },
});
