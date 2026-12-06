import { useMemo } from 'react';
import chroma from 'chroma-js';
import { animated, type SpringValues } from '@react-spring/web';
import type { Theme } from '@discord-mana/tokens';
import { StatusBackdropColors, StatusBackdropOpacity, type StatusBackdropColor } from '../Avatar/avatarSizes';
import { MaskIDs } from '../Mask';
import { useManaContext } from '../ManaContext';
import { isThemeDark } from '../Theme';
import { tokens } from '../tokens';

export const StatusTypes = {
  ONLINE: 'online',
  OFFLINE: 'offline',
  IDLE: 'idle',
  DND: 'dnd',
  INVISIBLE: 'invisible',
  STREAMING: 'streaming',
  UNKNOWN: 'unknown',
} as const;

export type StatusType = (typeof StatusTypes)[keyof typeof StatusTypes];

export interface StatusOptions {
  isMobile?: boolean;
  isTyping?: boolean;
  isVR?: boolean;
}

// The client's English strings.
const STATUS_LABELS = {
  ONLINE_VR: 'Online via VR',
  ONLINE_MOBILE: 'Online via mobile',
  ONLINE: 'Online',
  OFFLINE: 'Offline',
  IDLE: 'Idle',
  DND: 'Do Not Disturb',
  INVISIBLE: 'Invisible',
  STREAMING: 'Streaming',
};

export const humanizeStatus = (status: StatusType, { isMobile = false, isVR = false }: StatusOptions = {}) => {
  switch (status) {
    case StatusTypes.ONLINE:
      if (isVR) return STATUS_LABELS.ONLINE_VR;
      if (isMobile) return STATUS_LABELS.ONLINE_MOBILE;
      return STATUS_LABELS.ONLINE;
    case StatusTypes.OFFLINE:
      return STATUS_LABELS.OFFLINE;
    case StatusTypes.IDLE:
      return STATUS_LABELS.IDLE;
    case StatusTypes.DND:
      return STATUS_LABELS.DND;
    case StatusTypes.INVISIBLE:
      return STATUS_LABELS.INVISIBLE;
    case StatusTypes.STREAMING:
      return STATUS_LABELS.STREAMING;
    default:
      return null;
  }
};

const getStatusRawColor = (status: StatusType | null | undefined) => {
  switch (status) {
    case StatusTypes.ONLINE:
      return tokens.unsafe_rawColors.GREEN_NEW_38;
    case StatusTypes.IDLE:
      return tokens.unsafe_rawColors.YELLOW_NEW_30;
    case StatusTypes.DND:
      return tokens.unsafe_rawColors.RED_NEW_46;
    case StatusTypes.STREAMING:
      return tokens.unsafe_rawColors.PLATFORM_TWITCH;
    default:
      return tokens.unsafe_rawColors.NEUTRAL_34;
  }
};

// Applies the user's saturation setting to a color (CSS variables and currentColor pass through).
export const useSaturatedColor = (color: string | null | undefined) => {
  const { saturation } = useManaContext();
  return useMemo(() => {
    if (color == null) return null;
    if (color === 'currentColor' || color.startsWith('var(')) return color;
    const parsed = chroma(color);
    return parsed.set('hsl.s', parsed.get('hsl.s') * saturation).hex();
  }, [color, saturation]);
};

/** The fill of a status dot: `color` when given, else the status's own color. */
export const useStatusColor = (status: StatusType | null | undefined, color?: string | null) => {
  const fallback = getStatusRawColor(status).resolve({ saturation: 1 }).hex();
  return useSaturatedColor(color ?? fallback) ?? undefined;
};

export const getStatusMask = (status: StatusType, { isMobile, isTyping, isVR }: StatusOptions) => {
  if (isTyping) return MaskIDs.STATUS_TYPING;
  switch (status) {
    case StatusTypes.IDLE:
      return MaskIDs.STATUS_IDLE;
    case StatusTypes.DND:
      return MaskIDs.STATUS_DND;
    case StatusTypes.STREAMING:
      return MaskIDs.STATUS_STREAMING;
    case StatusTypes.INVISIBLE:
    case StatusTypes.UNKNOWN:
    case StatusTypes.OFFLINE:
      return MaskIDs.STATUS_OFFLINE;
    default:
      if (isVR) return MaskIDs.STATUS_ONLINE_VR;
      if (isMobile) return MaskIDs.STATUS_ONLINE_MOBILE;
      return MaskIDs.STATUS_ONLINE;
  }
};

export const getStatusSize = (size: number, status: StatusType, { isMobile, isTyping, isVR }: StatusOptions) => {
  if (isTyping) return { width: 2.5 * size, height: size };
  if (status === StatusTypes.ONLINE && isVR) return { width: 1.5 * size, height: size };
  return status === StatusTypes.ONLINE && isMobile && !isVR
    ? { width: size, height: 1.5 * size }
    : { width: size, height: size };
};

export const getStatusBackdropOpacity = (status: StatusType, backdropColor: StatusBackdropColor | string) =>
  backdropColor === StatusBackdropColors.WHITE && status === StatusTypes.IDLE
    ? StatusBackdropOpacity.HIGH
    : StatusBackdropOpacity.LOW;

/** The backdrop that keeps a status readable on top of a busy background (e.g. a profile banner). */
export const getStatusBackdropColor = (theme: Theme | null | undefined): StatusBackdropColor =>
  isThemeDark(theme) ? StatusBackdropColors.BLACK : StatusBackdropColors.WHITE;

// The shape of every status as the parts of one mask, so a spring can morph between them. Sizes are relative
// to the status size; the offsets (in eighths of it) move the shape inside a larger canvas.
export interface StatusValues {
  bgRadius: number;
  bgY: number;
  bgX: number;
  bgHeight: number;
  bgWidth: number;
  cutoutX: number;
  cutoutY: number;
  cutoutWidth: number;
  cutoutHeight: number;
  cutoutRadius: number;
  polygonScale: string;
  polygonOrigin: string;
  dotY: number;
  dotX: number;
  dotRadius: number;
}

const getPolygonScale = (size: number, scale: number, top: number, left: number) =>
  `scale(${scale}) translate(${0.5625 * size + left} ${0.75 * size + top})`;

const getPolygonOrigin = (size: number, top: number, left: number) =>
  `${0.5625 * size + left}px ${0.75 * size + top}px`;

export const getStatusValues = ({
  size,
  status,
  isMobile,
  isTyping,
  topOffset = 0,
  leftOffset = 0,
}: {
  size: number;
  status: StatusType | null | undefined;
  isMobile?: boolean;
  isTyping?: boolean;
  topOffset?: number;
  leftOffset?: number;
}): StatusValues => {
  const top = (topOffset / 8) * size;
  const left = (leftOffset / 8) * size;
  const round = {
    bgRadius: 0.5 * size,
    bgY: 0.25 * size + top,
    bgX: left,
    bgHeight: size,
    bgWidth: size,
    polygonScale: getPolygonScale(size, 0, top, left),
    polygonOrigin: getPolygonOrigin(size, top, left),
    dotY: 0.75 * size + top,
    dotX: 0.5 * size + left,
    dotRadius: 0,
  };
  if (isTyping) {
    return {
      ...round,
      bgX: 0,
      bgWidth: 2.5 * size,
      cutoutX: 0.5 * size + left,
      cutoutY: 0.75 * size + top,
      cutoutWidth: 0,
      cutoutHeight: 0,
      cutoutRadius: 0,
    };
  }
  switch (status) {
    case StatusTypes.ONLINE:
      if (isMobile) {
        return {
          bgRadius: 1.5 * size * 0.125,
          bgY: 0,
          bgX: left,
          bgHeight: 1.5 * size,
          bgWidth: size,
          cutoutX: 0.125 * size + left,
          cutoutY: 0.25 * size,
          cutoutWidth: 0.75 * size,
          cutoutHeight: 0.75 * size,
          cutoutRadius: 0,
          polygonScale: getPolygonScale(size, 0, top, left),
          polygonOrigin: getPolygonOrigin(size, top, left),
          dotY: 1.25 * size,
          dotX: 0.5 * size + left,
          dotRadius: 0.125 * size,
        };
      }
      return {
        ...round,
        cutoutX: 0.5 * size + left,
        cutoutY: 0.75 * size + top,
        cutoutWidth: 0,
        cutoutHeight: 0,
        cutoutRadius: 0,
      };
    case StatusTypes.IDLE:
      return {
        ...round,
        cutoutX: -(0.125 * size) + left,
        cutoutY: 0.125 * size + top,
        cutoutWidth: 0.75 * size,
        cutoutHeight: 0.75 * size,
        cutoutRadius: 0.375 * size,
      };
    case StatusTypes.DND:
      return {
        ...round,
        cutoutX: 0.125 * size + left,
        cutoutY: 0.625 * size + top,
        cutoutWidth: 0.75 * size,
        cutoutHeight: 0.25 * size,
        cutoutRadius: 0.125 * size,
      };
    case StatusTypes.STREAMING:
      return {
        ...round,
        cutoutX: 0.5 * size + left,
        cutoutY: 0.75 * size + top,
        cutoutWidth: 0,
        cutoutHeight: 0,
        cutoutRadius: 0.25 * size,
        polygonScale: getPolygonScale(size, 1, top, left),
      };
    default:
      return {
        ...round,
        cutoutX: 0.25 * size + left,
        cutoutY: 0.5 * size + top,
        cutoutWidth: 0.5 * size,
        cutoutHeight: 0.5 * size,
        cutoutRadius: 0.25 * size,
      };
  }
};

/** The mask for animated status values: a background shape minus a cutout, the streaming triangle and a dot. */
export const renderStatusMask = (values: SpringValues<StatusValues>, size: number, id: string) => {
  const {
    bgRadius,
    bgY,
    bgX,
    bgHeight,
    bgWidth,
    cutoutX,
    cutoutY,
    cutoutWidth,
    cutoutHeight,
    cutoutRadius,
    polygonScale,
    polygonOrigin,
    dotY,
    dotX,
    dotRadius,
  } = values;
  return (
    <mask id={id}>
      <animated.rect x={bgX} y={bgY} width={bgWidth} height={bgHeight} rx={bgRadius} ry={bgRadius} fill="white" />
      <animated.rect
        x={cutoutX}
        y={cutoutY}
        width={cutoutWidth}
        height={cutoutHeight}
        rx={cutoutRadius}
        ry={cutoutRadius}
        fill="black"
      />
      <animated.polygon
        points={`-${0.216506 * size},-${0.25 * size} ${0.216506 * size},0 -${0.216506 * size},${0.25 * size}`}
        fill="black"
        transform={polygonScale}
        style={{ transformOrigin: polygonOrigin }}
      />
      <animated.circle fill="black" cx={dotX} cy={dotY} r={dotRadius} />
    </mask>
  );
};
