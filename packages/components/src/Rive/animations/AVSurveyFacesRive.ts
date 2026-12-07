import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const AVSurveyFacesRive = createRiveAnimation('AVSurveyFacesRive', {
  src: RIVE_ANIMATION_URLS.AVSurveyFacesRive,
  defaultArtboard: 'Emoji Neg',
  artboardProperties: { 'Emoji Neg': {}, 'Emoji Mid': {}, 'Emoji Happy': {} },
  artboardViewModelInstances: { 'Emoji Neg': [], 'Emoji Mid': [], 'Emoji Happy': [] },
  artboardStateMachines: {
    'Emoji Neg': ['State Machine'],
    'Emoji Mid': ['State Machine'],
    'Emoji Happy': ['State Machine'],
  },
});
