import { RIVE_ANIMATION_URLS } from '@discord-mana/icons/artwork';
import { createRiveAnimation } from './createRiveAnimation';

export const NitroQuestOrbsMultiplierRive = createRiveAnimation('NitroQuestOrbsMultiplierRive', {
  src: RIVE_ANIMATION_URLS.NitroQuestOrbsMultiplierRive,
  defaultArtboard: 'Torbs_Multiply',
  artboardProperties: {
    Torbs_Multiply: { reducedMotion: 'boolean' },
    Shards_All_Nitro: { reducedMotion: 'boolean' },
    'Orb Mid Shine': { reducedMotion: 'boolean' },
    Torbs_Shine: { reducedMotion: 'boolean' },
  },
  artboardViewModelInstances: {
    Torbs_Multiply: ['Instance'],
    Shards_All_Nitro: ['Instance'],
    'Orb Mid Shine': ['Instance'],
    Torbs_Shine: ['Instance'],
  },
  artboardStateMachines: {
    Torbs_Multiply: ['SM_Torbs_Multiply'],
    Shards_All_Nitro: ['Shard_Burst'],
    'Orb Mid Shine': ['State Machine 1'],
    Torbs_Shine: ['SM_Torbs'],
  },
});
