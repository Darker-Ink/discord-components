import {
  isValidElement,
  memo,
  useContext,
  useMemo,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import chroma from 'chroma-js';
import clsx from 'clsx';
import { AccessibilityPreferencesContext, Text, tokens, useToken, type TextVariant } from '@discord-mana/components';
import { createEmojiRegex, useGradientNameParts } from '../Roles/roleColors';
import {
  DISPLAY_NAME_EFFECT_DEFAULT_COLORS,
  DISPLAY_NAME_EFFECT_MIN_CONTRAST_RATIOS,
  DisplayNameEffectDisplayTypes,
  DisplayNameEffects,
  DisplayNameFonts,
  ensureContrast,
  getDisplayNameStyleColors,
  type DisplayNameEffectDisplayType,
} from './displayNameStyles';
import { useDisplayNameStylesEnabled } from './DisplayNameStylesContext';
import {
  normalizeDisplayNameStyles,
  useDisplayNameStylesFont,
  type DisplayNameStylesInput,
} from './useDisplayNameStyles';
import styles from './UserNameWithEffects.module.css';
import hiddenStyles from './VisuallyHidden.module.css';

const MAIN_COLOR = '--custom-display-name-styles-main-color';
// Fonts whose bold weight renders heavier; callers dim them with `boldFontOpacity`.
const BOLD_FONTS: number[] = [DisplayNameFonts.CHERRY_BOMB, DisplayNameFonts.CHICLE];
const TOON_CONTRAST_BACKGROUND = '#333';

/** The text of a name given as a node (strings, numbers, arrays and elements' children). */
const getNodeText = (node: ReactNode): string | undefined =>
  typeof node === 'string' || typeof node === 'number'
    ? node.toString()
    : Array.isArray(node)
      ? node.map(getNodeText).join('')
      : isValidElement<{ children?: ReactNode }>(node)
        ? getNodeText(node.props.children)
        : undefined;

let segmenter: Intl.Segmenter | null | undefined;
const splitGraphemes = (text: string) => {
  if (segmenter === undefined) segmenter = typeof Intl.Segmenter === 'undefined' ? null : new Intl.Segmenter();
  return segmenter == null ? Array.from(text) : Array.from(segmenter.segment(text), (part) => part.segment);
};

const EMOJI_REGEX = createEmojiRegex();
const isEmoji = (grapheme: string) => {
  EMOJI_REGEX.lastIndex = 0;
  return EMOJI_REGEX.test(grapheme);
};

/** Gummy's letters: each in its color, squishing one after another while animated. */
const GummyName = ({
  name,
  emojiClassName,
  letterClassName,
  wordClassName,
  colors,
}: {
  name: string;
  emojiClassName: string;
  letterClassName?: string;
  wordClassName?: string;
  colors: string[];
}) => {
  const parts = useMemo(() => {
    let colorIndex = 0;
    let letterIndex = 0;
    const result: ReactNode[] = [];
    let word: ReactNode[] = [];
    const endWord = () => {
      if (word.length === 0) return;
      const letters = word;
      word = [];
      if (wordClassName != null)
        result.push(
          <span key={`word-${result.length}`} className={wordClassName}>
            {letters}
          </span>,
        );
      else result.push(...letters);
    };
    splitGraphemes(name).forEach((grapheme, index) => {
      const emoji = isEmoji(grapheme);
      if (grapheme.trim().length === 0) {
        endWord();
        result.push(<span key={`space-${index}`}>{grapheme}</span>);
        return;
      }
      const color = colors.length > 0 && !emoji ? colors[colorIndex % colors.length] : undefined;
      let style: CSSProperties | undefined = color != null ? { color } : undefined;
      if (letterClassName != null && !emoji)
        style = { ...style, '--custom-letter-index': letterIndex } as CSSProperties;
      word.push(
        <span key={index} className={emoji ? emojiClassName : letterClassName} style={style}>
          {grapheme}
        </span>,
      );
      if (!emoji) {
        colorIndex++;
        letterIndex++;
      }
    });
    endWord();
    return result;
  }, [name, colors, emojiClassName, letterClassName, wordClassName]);
  return (
    <>
      <span className={hiddenStyles.visuallyHidden}>{name}</span>
      <span aria-hidden>{parts}</span>
    </>
  );
};

GummyName.displayName = 'GummyName';

const getEffectStyle = (
  effectId: number,
  colors: string[],
  { shouldWrap = false, fontOpacity = 1, nameLength = 0 } = {},
) => {
  let style: Record<string, string | number> = {};
  switch (effectId) {
    case DisplayNameEffects.GRADIENT:
    case DisplayNameEffects.GLOW:
      if (colors.length > 0)
        style = {
          '--custom-display-name-styles-gradient-stops':
            colors.length === 1
              ? `${colors[0]}, ${colors[0]}`
              : colors.map((color, index) => `${color} ${10 + (80 * index) / (colors.length - 1)}%`).join(', '),
          [MAIN_COLOR]: colors[0]!,
        };
      break;
    case DisplayNameEffects.PRISM:
      if (colors.length > 0)
        style = {
          '--custom-display-name-styles-prism-stops': Array.from(
            { length: colors.length + 1 },
            (_, index) => `${colors[index % colors.length]} ${((100 * index) / colors.length).toFixed(3)}%`,
          ).join(', '),
          '--custom-display-name-styles-prism-cycle': `max(${nameLength}ch, 38px)`,
          [MAIN_COLOR]: colors[0]!,
        };
      break;
    default:
      if (colors.length > 0) {
        const { main, light1, light2, dark1, dark2, toonStroke, neonStroke } = getDisplayNameStyleColors(colors[0]!);
        style = {
          [MAIN_COLOR]: main,
          '--custom-display-name-styles-light-1-color': light1,
          '--custom-display-name-styles-light-2-color': light2,
          '--custom-display-name-styles-dark-1-color': dark1,
          '--custom-display-name-styles-dark-2-color': dark2,
          '--custom-display-name-styles-toon-stroke-color': toonStroke,
          '--custom-display-name-styles-neon-stroke-color': neonStroke,
        };
      }
  }
  return {
    ...style,
    '--custom-display-name-styles-wrap': shouldWrap ? 'wrap' : 'nowrap',
    '--custom-display-name-styles-font-opacity': fontOpacity,
  } as CSSProperties;
};

const getEffectClassName = (effectId: number) => {
  switch (effectId) {
    case DisplayNameEffects.GRADIENT:
    case DisplayNameEffects.GLOW:
      return styles.gradient;
    case DisplayNameEffects.PRISM:
      return styles.prism;
    case DisplayNameEffects.NEON:
      return styles.neon;
    case DisplayNameEffects.TOON:
      return styles.toon;
    case DisplayNameEffects.POP:
      return styles.pop;
    case DisplayNameEffects.GUMMY:
      return styles.gummy;
    default:
      return styles.solid;
  }
};

const NameText = ({
  textVariant,
  ...props
}: Omit<HTMLAttributes<HTMLElement>, 'color'> & {
  textVariant?: TextVariant;
  'data-username-with-effects'?: string;
}) => (textVariant != null ? <Text color="none" variant={textVariant} {...props} /> : <span {...props} />);

NameText.displayName = 'UserNameWithEffectsText';

export interface UserNameWithEffectsProps {
  userName: ReactNode;
  /** The user's or member's styles (the API's `display_name_styles` or the client's record). */
  displayNameStyles: DisplayNameStylesInput;
  /** `PLAIN` draws only the font, `STATIC` the effect, `ANIMATED` its animation too (unless motion is reduced). */
  effectDisplayType?: DisplayNameEffectDisplayType;
  /** Profiles: the name takes the full width. */
  inProfile?: boolean;
  textClassName?: string;
  /** Repeats the animation while animated. */
  loop?: boolean;
  shouldWrap?: boolean;
  /** Opacity of the bold fonts (Sakura, Jellybean). */
  boldFontOpacity?: number;
  shouldUnderlineOnHover?: boolean;
  /** Content after the name on the same line (e.g. the app tag). */
  appendedInlineContent?: ReactNode;
  /** Draws the name as `Text` of this variant. */
  textVariant?: TextVariant;
}

/** A display name in its display name style: font, effect and colors. */
export const UserNameWithEffects = memo(
  ({
    userName,
    displayNameStyles: displayNameStylesProp,
    effectDisplayType = DisplayNameEffectDisplayTypes.STATIC,
    inProfile = false,
    textClassName,
    loop = false,
    shouldWrap = false,
    boldFontOpacity = 1,
    shouldUnderlineOnHover = false,
    appendedInlineContent,
    textVariant,
  }: UserNameWithEffectsProps) => {
    const displayNameStyles = useMemo(() => normalizeDisplayNameStyles(displayNameStylesProp), [displayNameStylesProp]);
    const fontClassName = useDisplayNameStylesFont({ displayNameStyles });
    const { reducedMotion } = useContext(AccessibilityPreferencesContext);
    const enabled = useDisplayNameStylesEnabled();
    const backgroundColor = useToken(tokens.colors.BACKGROUND_BASE_LOW).hex();
    const effectId = displayNameStyles?.effectId ?? DisplayNameEffects.SOLID;
    const name = getNodeText(userName);
    const nameParts = useGradientNameParts(name, effectId === DisplayNameEffects.TOON ? styles.emoji : undefined);
    const colorStyles = enabled ? displayNameStyles : null;
    const minContrastRatio = DISPLAY_NAME_EFFECT_MIN_CONTRAST_RATIOS[effectId] ?? 3;
    const colors = useMemo(
      () =>
        colorStyles == null
          ? []
          : // The client draws an empty list as no color, which hides Gradient, Glow and Prism names entirely.
            (colorStyles.colors.length > 0
              ? colorStyles.colors
              : (DISPLAY_NAME_EFFECT_DEFAULT_COLORS[effectId] ?? [])
            ).map((color) =>
              ensureContrast({
                foreground: chroma(color),
                background: chroma(effectId === DisplayNameEffects.TOON ? TOON_CONTRAST_BACKGROUND : backgroundColor),
                ratio: minContrastRatio,
              }).hex(),
            ),
      [colorStyles, effectId, minContrastRatio, backgroundColor],
    );
    if (!enabled || displayNameStyles == null)
      return (
        <>
          {userName} {appendedInlineContent}
        </>
      );
    const style = getEffectStyle(effectId, colors, {
      shouldWrap,
      fontOpacity: BOLD_FONTS.includes(displayNameStyles.fontId) ? boldFontOpacity : 1,
      nameLength: name?.length ?? 0,
    });
    const showEffect = effectDisplayType !== DisplayNameEffectDisplayTypes.PLAIN;
    const animated = effectDisplayType === DisplayNameEffectDisplayTypes.ANIMATED && !reducedMotion.enabled;
    const container = (
      <div
        className={clsx(styles.container, fontClassName, textClassName, {
          [styles.showEffect!]: showEffect,
          [styles.animated!]: animated,
          [styles.loop!]: loop,
          [styles.inProfile!]: inProfile,
          [styles.hasAppendedInlineContent!]: appendedInlineContent != null,
          [styles.shouldWrap!]: shouldWrap,
        })}
        style={style}
      >
        <NameText
          textVariant={textVariant}
          data-username-with-effects={name}
          className={clsx(styles.innerContainer, getEffectClassName(effectId), {
            [styles.underlineOnHover!]: shouldUnderlineOnHover,
          })}
        >
          {effectId === DisplayNameEffects.GUMMY && showEffect ? (
            <GummyName
              name={name ?? ''}
              emojiClassName={styles.emoji!}
              letterClassName={animated ? styles.gummyLetter : undefined}
              wordClassName={styles.gummyWord}
              colors={colors}
            />
          ) : (
            nameParts
          )}
        </NameText>
      </div>
    );
    return appendedInlineContent != null ? (
      <div className={styles.userNameAndAppendedInlineContentContainer}>
        {container}
        {appendedInlineContent}
      </div>
    ) : (
      container
    );
  },
);

UserNameWithEffects.displayName = 'UserNameWithEffects';
