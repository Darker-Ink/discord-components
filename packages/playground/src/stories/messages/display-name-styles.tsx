import { Text, type TextVariant } from '@discord-mana/components';
import {
  DISPLAY_NAME_EFFECT_DEFAULT_COLORS,
  DisplayNameEffectDisplayTypes,
  DisplayNameEffects,
  DisplayNameFonts,
  DisplayNameStylesContext,
  UserNameWithEffects,
  type APIDisplayNameStyles,
  type DisplayNameEffectDisplayType,
  type UserNameWithEffectsProps,
} from '@discord-mana/messages';
import type { Controls, StoryGroup } from '../../types';

const toHex = (color: number) => `#${color.toString(16).padStart(6, '0')}`;

const FONT_OPTIONS = [
  { label: 'None', value: 0 },
  { label: 'gg sans', value: DisplayNameFonts.DEFAULT },
  { label: 'Sakura', value: DisplayNameFonts.CHERRY_BOMB },
  { label: 'Jellybean', value: DisplayNameFonts.CHICLE },
  { label: 'Modern', value: DisplayNameFonts.MUSEO_MODERNO },
  { label: 'Medieval', value: DisplayNameFonts.NEO_CASTEL },
  { label: '8Bit', value: DisplayNameFonts.PIXELIFY },
  { label: 'Vampyre', value: DisplayNameFonts.SINISTRE },
  { label: 'Tempo', value: DisplayNameFonts.ZILLA_SLAB },
  { label: 'Monkey Bars', value: DisplayNameFonts.PLAYPEN_SANS },
  { label: 'Mainframe', value: DisplayNameFonts.ORBITRON },
  { label: 'Headbang', value: DisplayNameFonts.NEW_ROCKER },
  { label: 'Journal', value: DisplayNameFonts.KALAM },
  { label: 'Pricedown', value: DisplayNameFonts.HEXAGON },
];

const EFFECT_OPTIONS = [
  { label: 'Solid', value: DisplayNameEffects.SOLID },
  { label: 'Gradient', value: DisplayNameEffects.GRADIENT },
  { label: 'Neon', value: DisplayNameEffects.NEON },
  { label: 'Toon', value: DisplayNameEffects.TOON },
  { label: 'Pop', value: DisplayNameEffects.POP },
  { label: 'Glow', value: DisplayNameEffects.GLOW },
  { label: 'Prism', value: DisplayNameEffects.PRISM },
  { label: 'Gummy', value: DisplayNameEffects.GUMMY },
];

const COLOR_COUNTS: Partial<Record<number, number>> = {
  [DisplayNameEffects.GRADIENT]: 2,
  [DisplayNameEffects.GLOW]: 2,
  [DisplayNameEffects.GUMMY]: 4,
  [DisplayNameEffects.PRISM]: 5,
};

const colorControl = (index: number) => ({
  label: `Color ${index + 1}`,
  type: 'color' as const,
  defaultValue: toHex(DISPLAY_NAME_EFFECT_DEFAULT_COLORS[DisplayNameEffects.GUMMY]![index] ?? 0x5865f2),
  isVisible: (props: Record<string, unknown>) =>
    props.displayNameFont !== 0 && index < (COLOR_COUNTS[props.displayNameEffect as number] ?? 1),
});

/** Font, effect and colors controls for stories that show names (`displayNameStylesFromProps` reads them). */
export const getDisplayNameStylesControls = (defaultFont = 0): Controls => ({
  displayNameFont: {
    label: 'Display Name Font',
    type: 'select',
    defaultValue: defaultFont,
    options: FONT_OPTIONS,
  },
  displayNameEffect: {
    label: 'Display Name Effect',
    type: 'select',
    defaultValue: DisplayNameEffects.GUMMY,
    options: EFFECT_OPTIONS,
    isVisible: (props) => props.displayNameFont !== 0,
  },
  displayNameColor1: colorControl(0),
  displayNameColor2: colorControl(1),
  displayNameColor3: colorControl(2),
  displayNameColor4: colorControl(3),
  displayNameColor5: colorControl(4),
  displayNameStylesEnabled: {
    label: 'Show Display Name Styles',
    type: 'boolean',
    defaultValue: true,
    isVisible: (props) => props.displayNameFont !== 0,
  },
});

/** The `display_name_styles` the controls describe; `undefined` with the font set to None. */
export const displayNameStylesFromProps = (props: Record<string, unknown>): APIDisplayNameStyles | undefined => {
  const fontId = props.displayNameFont as number | undefined;
  if (fontId == null || fontId === 0) return undefined;
  const effectId = (props.displayNameEffect as number | undefined) ?? DisplayNameEffects.SOLID;
  const colors = [1, 2, 3, 4, 5]
    .slice(0, COLOR_COUNTS[effectId] ?? 1)
    .map((index) => props[`displayNameColor${index}`])
    .filter((color): color is string => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color))
    .map((color) => parseInt(color.slice(1), 16));
  return { font_id: fontId, effect_id: effectId, colors };
};

/** Wraps a story in the context that turns display name styles off when the control says so. */
export const DisplayNameStylesStoryContext = ({
  enabled,
  children,
}: {
  enabled: unknown;
  children: React.ReactNode;
}) => <DisplayNameStylesContext value={{ enabled: enabled !== false }}>{children}</DisplayNameStylesContext>;

DisplayNameStylesStoryContext.displayName = 'DisplayNameStylesStoryContext';

const UserNameWithEffectsStory = ({
  name,
  variant,
  effectDisplayType,
  loop,
  shouldWrap,
  ...props
}: {
  name: string;
  variant: TextVariant;
  effectDisplayType: DisplayNameEffectDisplayType;
  loop: boolean;
  shouldWrap: boolean;
} & Record<string, unknown>) => (
  <DisplayNameStylesStoryContext enabled={props.displayNameStylesEnabled}>
    <div style={{ width: 280 }}>
      <Text variant={variant} color="text-strong">
        <UserNameWithEffects
          userName={name}
          displayNameStyles={displayNameStylesFromProps(props) ?? null}
          effectDisplayType={effectDisplayType}
          loop={loop}
          shouldWrap={shouldWrap}
          inProfile
        />
      </Text>
    </div>
  </DisplayNameStylesStoryContext>
);

UserNameWithEffectsStory.displayName = 'UserNameWithEffectsStory';

interface DisplayNameStylesFixtureData {
  name: string;
  display_name_styles: APIDisplayNameStyles;
  variant?: TextVariant;
  width?: number;
  props?: Partial<UserNameWithEffectsProps>;
}

const fixtureFiles = import.meta.glob<{ story: string; data: DisplayNameStylesFixtureData }>(
  '../../../../../scripts/fixtures/display-name-styles/*.json',
  { eager: true, import: 'default' },
);

const fixtures = Object.fromEntries(
  Object.entries(fixtureFiles)
    .map(([file, fixture]) => [
      `display-name-styles/${file
        .split('/')
        .pop()!
        .replace(/\.json$/, '')}`,
      fixture.data,
    ])
    .sort(([a], [b]) => String(a).localeCompare(String(b))),
) as Record<string, DisplayNameStylesFixtureData>;

const fixtureOptions = Object.keys(fixtures).map((name) => ({ label: name, value: name }));

const DisplayNameStylesFixture = ({ fixture }: { fixture: string }) => {
  const data = fixtures[fixture];
  if (data == null) return null;
  return (
    <div style={{ width: data.width ?? 280 }}>
      <Text variant={data.variant ?? 'heading-xl/semibold'} color="text-strong">
        <UserNameWithEffects
          userName={data.name}
          displayNameStyles={data.display_name_styles}
          effectDisplayType={DisplayNameEffectDisplayTypes.STATIC}
          {...data.props}
        />
      </Text>
    </div>
  );
};

DisplayNameStylesFixture.displayName = 'DisplayNameStylesFixture';

const displayNameStyles: StoryGroup = {
  title: 'Display Name Styles',
  stories: [
    {
      name: 'User Name With Effects',
      id: 'user-name-with-effects',
      component: UserNameWithEffectsStory,
      docs: 'A display name in the user’s display_name_styles: one of the fonts, an effect (Solid, Gradient, Neon, Toon, Pop, Glow, Prism or Gummy) and its colors. Static shows the effect, Animated plays its animation (looping with Loop) unless the viewer reduces motion, and Plain shows only the font. DisplayNameStylesContext with enabled: false turns styles off everywhere inside it.',
      controls: {
        name: { label: 'Name', type: 'text', defaultValue: 'Wumpus' },
        ...getDisplayNameStylesControls(DisplayNameFonts.CHICLE),
        effectDisplayType: {
          label: 'Display',
          type: 'select',
          defaultValue: DisplayNameEffectDisplayTypes.ANIMATED,
          options: [
            { label: 'Plain', value: DisplayNameEffectDisplayTypes.PLAIN },
            { label: 'Static', value: DisplayNameEffectDisplayTypes.STATIC },
            { label: 'Animated', value: DisplayNameEffectDisplayTypes.ANIMATED },
          ],
        },
        loop: { label: 'Loop', type: 'boolean', defaultValue: true },
        shouldWrap: { label: 'Wrap', type: 'boolean', defaultValue: true },
        variant: {
          label: 'Text Variant',
          type: 'select',
          defaultValue: 'heading-xl/semibold',
          options: ['heading-xl/semibold', 'heading-lg/semibold', 'text-md/semibold', 'text-sm/medium'].map(
            (value) => ({ label: value, value }),
          ),
        },
      },
    },
    {
      name: 'Fixtures',
      id: 'display-name-styles-fixture',
      component: DisplayNameStylesFixture,
      docs: 'The payloads scripts/compare-messages.mjs renders with Discord’s modules.',
      controls: {
        fixture: { label: 'Fixture', type: 'select', defaultValue: fixtureOptions[0]?.value, options: fixtureOptions },
      },
    },
  ],
};

export default displayNameStyles;
