import { useMemo } from 'react';
import clsx from 'clsx';
import {
  DisplayNameFonts,
  getDisplayNameStyles,
  toDisplayNameStyles,
  type APIDisplayNameStyles,
  type DisplayNameStyles,
} from './displayNameStyles';
import { useDisplayNameStylesEnabled } from './DisplayNameStylesContext';
import './fontFaces.css';
import styles from './DisplayNameStylesFont.module.css';

const FONT_CLASS_NAMES: Partial<Record<number, string | undefined>> = {
  [DisplayNameFonts.DEFAULT]: '',
  [DisplayNameFonts.CHERRY_BOMB]: styles.cherryBomb,
  [DisplayNameFonts.CHICLE]: styles.chicle,
  [DisplayNameFonts.MUSEO_MODERNO]: styles.museoModerno,
  [DisplayNameFonts.NEO_CASTEL]: styles.neoCastel,
  [DisplayNameFonts.PIXELIFY]: styles.pixelify,
  [DisplayNameFonts.SINISTRE]: styles.sinistre,
  [DisplayNameFonts.ZILLA_SLAB]: styles.zillaSlab,
  [DisplayNameFonts.PLAYPEN_SANS]: styles.playpenSans,
  [DisplayNameFonts.ORBITRON]: styles.orbitron,
  [DisplayNameFonts.NEW_ROCKER]: styles.newRocker,
  [DisplayNameFonts.KALAM]: styles.kalam,
  [DisplayNameFonts.HEXAGON]: styles.pricedown,
};

const isSafari = () => {
  if (typeof navigator === 'undefined') return false;
  const agent = navigator.userAgent.toLowerCase();
  return agent.includes('safari') && !agent.includes('chrome') && agent.includes('version/');
};

/** Display name styles as given (the API shape or the client's record). */
export type DisplayNameStylesInput = APIDisplayNameStyles | DisplayNameStyles | null | undefined;

export const normalizeDisplayNameStyles = (input: DisplayNameStylesInput): DisplayNameStyles | null =>
  input == null ? null : 'font_id' in input ? toDisplayNameStyles(input) : input;

/**
 * The styles a user's name shows (the server member's override the user's), or `null` while display name styles
 * are turned off. An explicit `displayNameStyles` (not `undefined`) wins.
 */
export const useDisplayNameStyles = (
  user: { display_name_styles?: APIDisplayNameStyles | null } | null | undefined,
  member?: { display_name_styles?: APIDisplayNameStyles | null } | null,
  displayNameStyles?: DisplayNameStylesInput,
) => {
  const enabled = useDisplayNameStylesEnabled();
  return useMemo(
    () =>
      !enabled
        ? null
        : displayNameStyles !== undefined
          ? normalizeDisplayNameStyles(displayNameStyles)
          : getDisplayNameStyles(user, member),
    [enabled, displayNameStyles, user, member],
  );
};

/** The class that sets a name's font, or `''` without one. */
export const useDisplayNameStylesFont = ({
  displayNameStyles,
  compensateForSafari = true,
}: {
  displayNameStyles: DisplayNameStyles | null | undefined;
  compensateForSafari?: boolean;
}) => {
  const enabled = useDisplayNameStylesEnabled();
  if (!enabled || displayNameStyles == null) return '';
  const className = FONT_CLASS_NAMES[displayNameStyles.fontId] ?? '';
  if (className === '') return '';
  return clsx(styles.dnsFont, className, { [styles.safari!]: compensateForSafari && isSafari() });
};
