import { memo, useId, useLayoutEffect, useMemo, useRef, useState, type SVGProps } from 'react';
import clsx from 'clsx';
import { animated } from '@react-spring/web';
import { useSpring } from '../hooks';
import { LoadingDots } from '../LoadingDots';
import {
  getStatusBackdropOpacity,
  getStatusValues,
  humanizeStatus,
  renderStatusMask,
  StatusTypes,
  useStatusColor,
  type StatusType,
} from '../Status/statusUtils';
import { Tooltip } from '../Tooltip';
import { Avatar, AvatarImg, AvatarWrapper, getStatusBackdropRect, type AvatarProps } from './Avatar';
import { getAvatarSize, getAvatarSpecs, type AvatarSize, type AvatarSpecs } from './avatarSizes';
import styles from './Avatar.module.css';

const STATUS_SPRING = { tension: 1200, friction: 70 };
const PULSE_SPRING = { tension: 450, friction: 20, clamp: true };

// Animations only run while the window has focus; otherwise the avatar jumps to the new status.
const getMotion = () => (document.hasFocus() ? 'animate-always' : 'animate-never');

interface StatusHitAreaProps extends SVGProps<SVGRectElement> {
  size: AvatarSize;
  isMobile?: boolean;
  isTyping?: boolean;
}

// The status's box for the pointer (and its tooltip); the animated shape itself is drawn through a mask.
const StatusHitArea = ({ size, isMobile, isTyping, ...props }: StatusHitAreaProps) => {
  const specs = getAvatarSpecs(size);
  const height = specs.status * (isMobile && !isTyping ? 1.5 : 1);
  const width = specs.status * (isTyping ? 2.5 : 1);
  const typingOffset = isTyping ? (2.5 * specs.status - specs.status) / 2 : 0;
  return (
    <rect
      x={specs.size - specs.status - typingOffset - specs.offset}
      y={specs.size - height - specs.offset}
      width={width}
      height={height}
      fill="transparent"
      aria-hidden
      {...props}
    />
  );
};

StatusHitArea.displayName = 'StatusHitArea';

// The hole the status cuts out of the avatar, sized like the status plus its stroke.
const getAvatarCutout = (specs: AvatarSpecs, isTyping: boolean, isMobile: boolean) => {
  const { size, status, stroke, offset } = specs;
  const width = isTyping ? 2.5 * status : status;
  const height = isMobile ? 1.5 * status : status;
  return {
    avatarCutoutX: size - width + (width - status) / 2 - stroke - offset,
    avatarCutoutY: size - height - stroke - offset,
    avatarCutoutWidth: width + 2 * stroke,
    avatarCutoutHeight: height + 2 * stroke,
    avatarCutoutRadius: isMobile ? (height + 2 * stroke) * 0.2 : (status + 2 * stroke) / 2,
  };
};

// Unlike the client, which draws the backdrop in its final place right away, ours is one rect that springs along
// with the status so it stays behind it while it morphs (see getStatusBackdropRect for the typing pill).
const getAnimatedBackdrop = (specs: AvatarSpecs, status: StatusType, isMobile: boolean, isTyping: boolean) => {
  const { x, y, width, height, radius } = getStatusBackdropRect(specs, status, { isMobile, isTyping, isVR: false });
  return { backdropX: x, backdropY: y, backdropWidth: width, backdropHeight: height, backdropRadius: radius };
};

const getAnimatedValues = (size: AvatarSize, status: StatusType, isMobile: boolean, isTyping: boolean) => {
  const mobile = isMobile && !isTyping && status === StatusTypes.ONLINE;
  const specs = getAvatarSpecs(size);
  return {
    ...getAnimatedBackdrop(specs, status, isMobile, isTyping),
    ...getAvatarCutout(specs, isTyping, mobile),
    ...getStatusValues({ status, size: specs.status, isMobile: mobile, isTyping, topOffset: 2, leftOffset: 6 }),
  };
};

const getTooltipSpacing = (status: number, stroke: number, isMobile: boolean, isTyping = false) =>
  5 - (isMobile && !isTyping ? 0 : 0.5 * status) + 1.5 * stroke;

export interface AnimatedAvatarProps extends AvatarProps {
  /** Shrinks and bounces the status once (again whenever the status changes while it's set). */
  pulseStatusIcon?: boolean;
}

interface AnimatedStatusAvatarProps extends AnimatedAvatarProps {
  status: StatusType;
  fromStatus: StatusType;
  fromIsMobile?: boolean;
  fromColor?: string;
}

// The avatar while its status morphs: the cutout and the status shape are springs instead of fixed masks.
const AnimatedStatusAvatar = ({
  fromIsMobile = true,
  fromStatus,
  fromColor,
  isMobile = false,
  isTyping = false,
  typingIndicatorRef,
  voiceStatus,
  voiceDb,
  speakingStylesConfig,
  size,
  src,
  status,
  statusColor,
  statusTooltip = false,
  statusTooltipDelay,
  statusBackdropColor,
  'aria-hidden': ariaHidden = false,
  'aria-label': ariaLabel,
  imageClassName,
  pulseStatusIcon,
  avatarContentRef: _avatarContentRef,
  ref: _ref,
  ...wrapperProps
}: AnimatedStatusAvatarProps) => {
  const fill = useStatusColor(status, statusColor);
  const avatarMaskId = useId();
  const statusMaskId = useId();
  const [from] = useState(() => ({
    fill: fromColor,
    ...getAnimatedValues(size, fromStatus, fromIsMobile, false),
  }));
  const to = useMemo(
    () => ({ fill, ...getAnimatedValues(size, status, isMobile, isTyping) }),
    [fill, size, status, isMobile, isTyping],
  );
  const {
    avatarCutoutX,
    avatarCutoutY,
    avatarCutoutWidth,
    avatarCutoutHeight,
    avatarCutoutRadius,
    backdropX,
    backdropY,
    backdropWidth,
    backdropHeight,
    backdropRadius,
    fill: animatedFill,
    ...statusValues
  } = useSpring({ config: STATUS_SPRING, from, to }, getMotion());
  const avatarSize = getAvatarSize(size);
  const specs = getAvatarSpecs(size);
  const statusWidth = 2.5 * specs.status;
  const statusHeight = 1.5 * specs.status;
  const typingOffset = (2.5 * specs.status - specs.status) / 2;
  const svgSize = specs.size + Math.ceil(typingOffset);
  const [{ scale }] = useSpring(
    {
      config: PULSE_SPRING,
      from: { scale: 1 },
      to: pulseStatusIcon ? [{ scale: 0.8 }, { scale: 1.1 }, { scale: 1 }] : [],
    },
    getMotion(),
    [pulseStatusIcon, status],
  );
  return (
    <AvatarWrapper
      {...wrapperProps}
      size={size}
      status={status}
      isMobile={isMobile}
      isTyping={isTyping}
      ariaLabel={ariaLabel}
      ariaHidden={ariaHidden}
      typingOffset={typingOffset}
      specs={specs}
    >
      <svg
        width={svgSize}
        height={svgSize}
        viewBox={`0 0 ${svgSize} ${svgSize}`}
        className={clsx(styles.mask, styles.svg)}
        aria-hidden
      >
        <mask id={avatarMaskId} width={avatarSize} height={avatarSize}>
          <circle cx={avatarSize / 2} cy={avatarSize / 2} r={avatarSize / 2} fill="white" />
          <animated.rect
            color="black"
            x={avatarCutoutX}
            y={avatarCutoutY}
            width={avatarCutoutWidth}
            height={avatarCutoutHeight}
            rx={avatarCutoutRadius}
            ry={avatarCutoutRadius}
          />
        </mask>
        <foreignObject x={0} y={0} width={avatarSize} height={avatarSize} mask={`url(#${avatarMaskId})`}>
          <AvatarImg
            src={src}
            voiceStatus={voiceStatus}
            voiceDb={voiceDb}
            className={imageClassName}
            speakingStylesConfig={speakingStylesConfig}
          />
        </foreignObject>
        {statusBackdropColor != null && (
          <animated.rect
            fill={statusBackdropColor}
            style={{ opacity: getStatusBackdropOpacity(status, statusBackdropColor) }}
            x={backdropX}
            y={backdropY}
            width={backdropWidth}
            height={backdropHeight}
            rx={backdropRadius}
          />
        )}
        <Tooltip
          text={statusTooltip ? humanizeStatus(status) : null}
          ariaHidden
          position="top"
          spacing={getTooltipSpacing(specs.status, specs.stroke, isMobile, isTyping)}
          delay={statusTooltipDelay}
        >
          <animated.g
            transform={scale.to((value) => {
              const scaled = specs.status * value;
              const center = (specs.status - scaled) / 2;
              const x = specs.size - scaled - (2.5 * scaled - scaled) / 2 - specs.offset - center;
              const y = specs.size - 1.5 * scaled - specs.offset - center;
              return `scale(${value}) translate(${Math.round((x / value) * 100) / 100}, ${Math.round((y / value) * 100) / 100})`;
            })}
          >
            <svg
              width={statusWidth}
              height={statusHeight}
              viewBox={`0 0 ${statusWidth} ${statusHeight}`}
              className={statusTooltip ? styles.cursorDefault : undefined}
            >
              {renderStatusMask(statusValues, specs.status, statusMaskId)}
              <animated.rect
                fill={animatedFill}
                width={statusWidth}
                height={statusHeight}
                mask={`url(#${statusMaskId})`}
              />
              <LoadingDots
                ref={typingIndicatorRef}
                dotRadius={specs.status / 4}
                x={0.15 * statusWidth}
                y={0.5 * statusHeight}
                hide={!isTyping}
              />
            </svg>
            <StatusHitArea size={size} isMobile={isMobile} isTyping={isTyping} className={styles.pointerEvents} />
          </animated.g>
        </Tooltip>
      </svg>
    </AvatarWrapper>
  );
};

AnimatedStatusAvatar.displayName = 'AnimatedStatusAvatar';

/**
 * An avatar that animates its status: changes morph from one shape and color to the next, typing grows the
 * status into the typing indicator, and `pulseStatusIcon` bounces it. Until the status first changes it
 * renders a plain `Avatar`; VR statuses never animate.
 */
export const AnimatedAvatar = memo(({ statusColor, status, ...props }: AnimatedAvatarProps) => {
  const { isMobile = false, isTyping = false, isVR = false } = props;
  const previousStatus = useRef(status);
  const previousIsMobile = useRef(isMobile);
  const color = useStatusColor(status, statusColor);
  const previousColor = useRef(color);
  const hasAnimated = useRef(false);
  /* eslint-disable react-hooks/refs -- like the client, the previous status is read while rendering */
  const animate =
    hasAnimated.current ||
    (previousStatus.current != null &&
      status != null &&
      (isTyping ||
        status !== previousStatus.current ||
        (status === StatusTypes.ONLINE && isMobile !== previousIsMobile.current)));
  useLayoutEffect(() => {
    hasAnimated.current = animate;
    previousStatus.current = status;
    previousIsMobile.current = isMobile;
    previousColor.current = color;
  }, [status, isMobile, color, animate]);
  return !isVR && status != null && previousStatus.current != null && animate ? (
    <AnimatedStatusAvatar
      {...props}
      status={status}
      statusColor={color}
      fromStatus={previousStatus.current}
      fromIsMobile={previousIsMobile.current}
      fromColor={previousColor.current}
    />
  ) : (
    <Avatar {...props} status={status} statusColor={color} />
  );
  /* eslint-enable react-hooks/refs */
});

AnimatedAvatar.displayName = 'AnimatedAvatar';
