import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const TeenScreenTimeRive = createRiveAnimation('TeenScreenTimeRive', {
  src: RIVE_ANIMATION_URLS.TeenScreenTimeRive,
  defaultArtboard: 'Teen Screen Time Illo',
  artboardProperties: {
    'Teen Screen Time Illo': {},
    'Gradient Vertical': {},
    'RAW ILLO (Do not deploy)': {},
    'Gradient Horizontal': {},
  },
  artboardViewModelInstances: {
    'Teen Screen Time Illo': [],
    'Gradient Vertical': [],
    'RAW ILLO (Do not deploy)': [],
    'Gradient Horizontal': [],
  },
  artboardStateMachines: {
    'Teen Screen Time Illo': ['State Machine 1'],
    'Gradient Vertical': ['State Machine 1'],
    'RAW ILLO (Do not deploy)': ['State Machine 1'],
    'Gradient Horizontal': ['State Machine 1'],
  },
});
