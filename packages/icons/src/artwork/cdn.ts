// Discord artwork the client loads from its CDN rather than bundling, which discord-mana loads from there too.

/** The illustration in place of an image that failed to load. */
export const IMAGE_ERROR_ILLUSTRATION_URL =
  'https://cdn.discordapp.com/assets/content/9704f78db46554d26701d9fdb7e758c796cea63014fb2633f39bec487a3322b6.svg';

/** The crown after the winner of a finished leaderboard competition, at 1x, 2x and 3x. */
export const LEADERBOARD_CROWN_URLS = {
  1: 'https://cdn.discordapp.com/assets/content/e3ff12ce9ff6af64661e245a86c558e608cffbcb918af93a1114fe79804d7861.png',
  2: 'https://cdn.discordapp.com/assets/content/8f5f221111fa3615d69d879043b508468a28555a8f79f1d8c2c72c02d341f6cd.png',
  3: 'https://cdn.discordapp.com/assets/content/7932e36c4b8669c5e63659892d67e50374cd334d7d34026d428db30055172f4a.png',
} as const;

/** The client's Rive animations (`.riv` files), by the name of the animation component that plays them. */
export const RIVE_ANIMATION_URLS = {
  AIVisualIdentitySmallSurfaceRive:
    'https://cdn.discordapp.com/assets/content/72e3c4b99b3c059f834115e197341d9ca7d5d5a133ba23b6b36e8be09b0a0a12.riv',
  AVSurveyFacesRive:
    'https://cdn.discordapp.com/assets/content/087fb34ba986c4c0e0ed4973e0a2e7cc730de3a715dfed275d9533742484f3b4.riv',
  AnimatedNitroOrbRewardsRive:
    'https://cdn.discordapp.com/assets/content/8a7ac8dc9047bab64168144f5a3b303136a96b175530939355c8612193350419.riv',
  AppsRive:
    'https://cdn.discordapp.com/assets/content/ed34d9609815cf4a74f2f10677bcf6f003fd636317fbf116f8ac432b341f39ec.riv',
  BadgeUnlockPulseRive:
    'https://cdn.discordapp.com/assets/content/f9902a37a9e65cbeee19648efc6501868d5394d331eb8e8fff9405e9b42adbad.riv',
  BadgesCoachmarkRive:
    'https://cdn.discordapp.com/assets/content/478c4e2368b95b01e5322800305a95640e4044e34f0da08b51845bc91b51526e.riv',
  BoostGemLevelOneRive:
    'https://cdn.discordapp.com/assets/content/43b5fa41a3e3cada2b5bb7dfdc456d22a834d01c2947ffc986b4996ee40c063b.riv',
  BoostGemLevelThreeRive:
    'https://cdn.discordapp.com/assets/content/3f8d8cb2278b39eb8975ff5c252ed36a67addd54ae228a2b0d34691ddffa9104.riv',
  BoostGemLevelTwoRive:
    'https://cdn.discordapp.com/assets/content/f6be7075b3756dfb89ce77617b82d7a9a863a31483e03dfedb07377038197910.riv',
  BoostThisServerRive:
    'https://cdn.discordapp.com/assets/content/4e02ee0451e556464805350795ce905d3f1fae8d476d249189c0d236fd312029.riv',
  CameraRive:
    'https://cdn.discordapp.com/assets/content/68db361d2b44a8fb84b26d6a1bb67b206a4c22839ea414a95fdb8090859ceb15.riv',
  CheckpointCardRive:
    'https://cdn.discordapp.com/assets/content/90100f5bba072ea8759cb5badbe01f05187ed7b573e7b6d6553775a3f78eef9d.riv',
  CheckpointCharacterRive:
    'https://cdn.discordapp.com/assets/content/ac944bbc27f5b24b0e933be35727383c207161789acfb0ae4788c49de7c1bb93.riv',
  CheckpointFriendsRive:
    'https://cdn.discordapp.com/assets/content/944cf05122af903e5091602b52fbd726c5c4956954d3628f659f21040a431c4e.riv',
  CheckpointIntroRive:
    'https://cdn.discordapp.com/assets/content/756c8e37a14fc267712502cc0892be86b2e98d9132fe075f9ba75fd9e9a0aa48.riv',
  CheckpointKnickKnacksRive:
    'https://cdn.discordapp.com/assets/content/b938a7ed497f825ee131572ca37f34e5c674b47edec8a88661d2a7d380966f1c.riv',
  CheckpointNumbersCenterAlignedRive:
    'https://cdn.discordapp.com/assets/content/ce09db302fba4b6308baf379d0cbd02ee57cbf2503a998192e31df9637cc161e.riv',
  CheckpointNumbersLeftAlignedRive:
    'https://cdn.discordapp.com/assets/content/b5a7e4dd53b173c7d1f38ddbd65142267a79529a228987d184c858c16c21ddf6.riv',
  DeafenRive:
    'https://cdn.discordapp.com/assets/content/970a59ccae327b43fa4f1a8326739e99af8bdba1d0bc39a5563025286c3d1da3.riv',
  DiceRive:
    'https://cdn.discordapp.com/assets/content/b02469d463aaa6b145fab2e70084146735951008acc87c49261038a2e5864994.riv',
  EndCallRive:
    'https://cdn.discordapp.com/assets/content/24517e002f370e7845f6f88a6ee9c756141fdd109882cf2c259d913cf1742362.riv',
  FistBumpRive:
    'https://cdn.discordapp.com/assets/content/0ee832fb7026bd6a854e96096076fc8a7f77a42de83e540b99bcdc33415e97c2.riv',
  GameServerHostingRive:
    'https://cdn.discordapp.com/assets/content/03622d5cf6122c0557116bfd66c48955caf9a146c3dc6dcbd53c94fe0fe58a3a.riv',
  GifRive:
    'https://cdn.discordapp.com/assets/content/6988785f4b5b859822d20cd77e178e13b793e34a814d7aa8393debeda68235ce.riv',
  GiftRive:
    'https://cdn.discordapp.com/assets/content/8e353d3c072ce1dabfe758985f12a0a7b2648fb0ea4d1451ce341be8ac045e8b.riv',
  GlowButtonRive:
    'https://cdn.discordapp.com/assets/content/bd712b6e0f8e5ee33f7f102f7bb02e40850fe06ccdf425523f3093c838ef6a28.riv',
  JetpackWumpusWithTrinketsRive:
    'https://cdn.discordapp.com/assets/content/3889308dc0ac18c0008d95e338fff015d0d1c4070c161205ad826896c82af71c.riv',
  MicrophoneRive:
    'https://cdn.discordapp.com/assets/content/b233c7200b1252c48d61fdecf9171fa0692336a9d7134111408bf02e5a07cbb0.riv',
  NitroCoinRive:
    'https://cdn.discordapp.com/assets/content/fac02dd925a746a61291e1f604a8affff663e9d8a22cd9b21749991ff745f1f2.riv',
  NitroQuestOrbsMultiplierRive:
    'https://cdn.discordapp.com/assets/content/a5e059af7c16750f382df02ee50c55be2ee90575e42ff1790aa2067c7c890a16.riv',
  NitroRewardsMouseRive:
    'https://cdn.discordapp.com/assets/content/38e9b5b82f80eb8908b757cf6987d77f6d7a67290610458d2119151a1052bd5b.riv',
  NitroWishlistingWumpusRive:
    'https://cdn.discordapp.com/assets/content/7d79185ce3c3038667277ee16ba8cb835b1b012f20b92ef5428b9166c5347c59.riv',
  OrbsIllustration_HandsRive:
    'https://cdn.discordapp.com/assets/content/1f36d546a4ac8054dbd6ab0384a6aa4bf3c574c8b435c58e0e4e8d922a0a4cce.riv',
  PerfTestRive:
    'https://cdn.discordapp.com/assets/content/a9d4129fe10ee310d96f95d04fbf382b9c26914a30780ebb307e908a826248f2.riv',
  PulseGradientRive:
    'https://cdn.discordapp.com/assets/content/5ff46e6a38cbffb1450e062ca9e8dcabf8452f6890907b70dc0489fb3ec489de.riv',
  ScreenshareRive:
    'https://cdn.discordapp.com/assets/content/81335b0dc82d36c4619b28807eff4e3a0970ec1254f30432306b1f0789ea720f.riv',
  ServerHubPerkRive:
    'https://cdn.discordapp.com/assets/content/67d52916de05ae5374f3644778bee66c05ae690f07026521e7d55ff97dd80850.riv',
  SettingsRive:
    'https://cdn.discordapp.com/assets/content/fc07c76f16c51e32dd37d78bbc9f751da250e2c2b2411fcd56d9d42aea3a0594.riv',
  SoundboardRive:
    'https://cdn.discordapp.com/assets/content/288f3e1773a2d5ecd66b085e33a1c3d56c16032e6f111012d891ac91c2080b7e.riv',
  StickerRive:
    'https://cdn.discordapp.com/assets/content/a216dbb295723b9f8ac54d1cd10511fac12a2fb99fa73c04a5e4f84c3adbe8ba.riv',
  TabHoverGradientRive:
    'https://cdn.discordapp.com/assets/content/068d7e953bf2dd5c6e2e63bb703245f76c75d991e7f3d14d3216f6e8175d7c79.riv',
  TeenScreenTimeRive:
    'https://cdn.discordapp.com/assets/content/0e8095ebdbf89e1289f83a859a892a5790e8a76949d9bf9bb02e4dfc16190d10.riv',
  ThemeAwareNitroWishlistingWumpusRive:
    'https://cdn.discordapp.com/assets/content/53eb00aa300595b54d999e60d501f621ad4399918c568561f74b536b6f37c0ab.riv',
  UnlockRive:
    'https://cdn.discordapp.com/assets/content/bee5073bff85cffaf0f4236456029b067925cd9de6742c5bb582f0ce39f1fa49.riv',
  VibingWumpusBackgroundRive:
    'https://cdn.discordapp.com/assets/content/905fd829443af468087dff86c879838d5fc2dba35ccdaa856f6481b1af1d5c74.riv',
  VibingWumpusRive:
    'https://cdn.discordapp.com/assets/content/354f49a6e211c21e698aad050121ad8b21a568e18f0e117346fded7089ebc51b.riv',
  WandAndSparklesRive:
    'https://cdn.discordapp.com/assets/content/026e9c119f280f5edf3ba486ba20c26e21c5dac14dfedd0a238373298bf289f0.riv',
  WaveformRive:
    'https://cdn.discordapp.com/assets/content/0f3523839791b44911dc38f385a0e19425660f7f8ab266f4a5f57078d7ded04b.riv',
} as const;
