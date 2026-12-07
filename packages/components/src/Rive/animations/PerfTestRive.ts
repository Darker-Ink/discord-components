import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const PerfTestRive = createRiveAnimation('PerfTestRive', {
  src: RIVE_ANIMATION_URLS.PerfTestRive,
  defaultArtboard: 'box-wumpus',
  artboardProperties: {
    'box-wumpus': {},
    '+++1_BOX_nested_comp_0': {},
    '+++1_BOX_nested_comp_4': {},
    '+++1_BOX_nested_comp_1': {},
    '+++1_BOX_nested_comp_2': {},
    '+++1_BOX_nested_comp_3': {},
  },
  artboardViewModelInstances: {
    'box-wumpus': [],
    '+++1_BOX_nested_comp_0': [],
    '+++1_BOX_nested_comp_4': [],
    '+++1_BOX_nested_comp_1': [],
    '+++1_BOX_nested_comp_2': [],
    '+++1_BOX_nested_comp_3': [],
  },
  artboardStateMachines: {
    'box-wumpus': ['State Machine 1'],
    '+++1_BOX_nested_comp_0': [],
    '+++1_BOX_nested_comp_4': [],
    '+++1_BOX_nested_comp_1': [],
    '+++1_BOX_nested_comp_2': [],
    '+++1_BOX_nested_comp_3': [],
  },
});
