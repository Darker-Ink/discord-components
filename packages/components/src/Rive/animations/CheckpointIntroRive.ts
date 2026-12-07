import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const CheckpointIntroRive = createRiveAnimation('CheckpointIntroRive', {
  src: RIVE_ANIMATION_URLS.CheckpointIntroRive,
  defaultArtboard: 'Checkpoint Intro Desktop',
  artboardProperties: {
    'Checkpoint Intro Desktop': {
      reducedMotion: 'boolean',
      Subtitle: 'string',
      'StartButton Pressed': 'boolean',
      StartButton: 'string',
    },
    Globe: { reducedMotion: 'boolean', Subtitle: 'string', 'StartButton Pressed': 'boolean', StartButton: 'string' },
    'Globe Single Line': {},
    'Looping Checkboard': {},
    CheckRow: {},
    Entry: { reducedMotion: 'boolean', Subtitle: 'string', 'StartButton Pressed': 'boolean', StartButton: 'string' },
    'Start Button': {
      reducedMotion: 'boolean',
      Subtitle: 'string',
      'StartButton Pressed': 'boolean',
      StartButton: 'string',
    },
  },
  artboardViewModelInstances: {
    'Checkpoint Intro Desktop': ['Instance'],
    Globe: ['Instance'],
    'Globe Single Line': [],
    'Looping Checkboard': [],
    CheckRow: [],
    Entry: ['Instance'],
    'Start Button': ['Instance'],
  },
  artboardStateMachines: {
    'Checkpoint Intro Desktop': ['State Machine 1'],
    Globe: ['State Machine 1'],
    'Globe Single Line': ['State Machine 1'],
    'Looping Checkboard': ['State Machine 1'],
    CheckRow: ['State Machine 1'],
    Entry: ['State Machine 1'],
    'Start Button': ['State Machine 1'],
  },
});
