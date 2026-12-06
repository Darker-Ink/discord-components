import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { AccessibilityPreferencesContext } from '@discord-mana/components';
import type { ProfileEffectConfig, ProfileEffectLayer } from './types';
import { useIsWindowFocused } from './UserProfileAvatar';
import styles from './ProfileEffects.module.css';

export const ProfileEffectAnimationTypes = {
  UNSPECIFIED: 0,
  /** Plays continuously; its static frame shows while it can't. */
  PERSISTENT: 1,
  /** Plays when the profile opens and on hover, while the window has focus. */
  INTERMITTENT: 2,
} as const;

export const ProfileEffectRestartMethods = {
  FromLoop: 'fromLoop',
  FromStart: 'fromStart',
} as const;

export type ProfileEffectRestartMethod = (typeof ProfileEffectRestartMethods)[keyof typeof ProfileEffectRestartMethods];

const FRAME_INTERVAL = 1000 / 24;
const TRANSPARENT_GIF = 'data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==';

/** Calls `onTick` with the elapsed milliseconds at most 24 times a second while ticking. */
const useClock = (onTick: (elapsed: number) => void) => {
  const frame = useRef(0);
  const lastTick = useRef<number | undefined>(undefined);
  const ticking = useRef(true);
  const loop = useRef<(time: number) => void>(() => {});
  useEffect(() => {
    loop.current = (time: number) => {
      if (!ticking.current) return;
      lastTick.current ??= time;
      const elapsed = time - lastTick.current;
      if (elapsed >= FRAME_INTERVAL - 3) {
        lastTick.current = time;
        onTick(elapsed);
      }
      frame.current = requestAnimationFrame(loop.current);
    };
  }, [onTick]);
  const stop = useCallback(() => {
    ticking.current = false;
    cancelAnimationFrame(frame.current);
  }, []);
  const reset = useCallback(() => {
    ticking.current = true;
    lastTick.current = undefined;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(loop.current);
  }, []);
  // Starting through `reset` also restarts the clock after StrictMode's unmount stopped it.
  useEffect(() => {
    reset();
    return stop;
  }, [reset, stop]);
  return { stop, reset, ticking };
};

/** Effects with randomized layers show one of their variants, the same one for every layer. */
const pickRandomizedSources = (profileEffect: ProfileEffectConfig, seed: number | null) => {
  const count = profileEffect.effects.reduce((min, layer) => {
    const variants = layer.randomizedSources?.length ?? 0;
    return variants > 0 ? (min === 0 ? variants : Math.min(min, variants)) : min;
  }, 0);
  const index = seed == null ? Math.floor(Math.random() * count) : Math.floor(seed * count);
  return {
    ...profileEffect,
    effects: profileEffect.effects.map((layer) =>
      layer.randomizedSources != null && layer.randomizedSources.length > 0
        ? { ...layer, src: layer.randomizedSources[index]!.src }
        : layer,
    ),
  };
};

/** Decodes every layer before the effect starts so the layers stay in step. */
const usePreloadedLayers = (layers: ProfileEffectLayer[] | undefined) => {
  const [images, setImages] = useState<Record<string, HTMLImageElement>>({});
  const [loadedLayers, setLoadedLayers] = useState(layers);
  if (loadedLayers !== layers) {
    setLoadedLayers(layers);
    setImages({});
  }
  useEffect(() => {
    if (layers == null || layers.length === 0) return;
    const controller = new AbortController();
    for (const layer of layers) {
      const image = new Image();
      image.src = layer.src;
      image.decode().then(
        () => {
          if (!controller.signal.aborted) setImages((previous) => ({ ...previous, [layer.src]: image }));
        },
        () => {},
      );
    }
    return () => controller.abort();
  }, [layers]);
  return { loaded: layers != null && layers.every((layer) => images[layer.src] != null), images };
};

interface EffectLayerProps {
  layer: ProfileEffectLayer;
  animationType: number | undefined;
  ticking: boolean;
  time: number;
  hasPlayedThrough: boolean;
  onPlayedThrough: () => void;
  maxLoops: number | undefined;
  loopEnd: number;
  bannerAdjustment: number;
  image: HTMLImageElement | undefined;
}

const EffectLayer = ({
  layer,
  animationType,
  ticking,
  time,
  hasPlayedThrough,
  onPlayedThrough,
  maxLoops,
  loopEnd,
  bannerAdjustment,
  image,
}: EffectLayerProps) => {
  let visible = ticking && time >= layer.start && (layer.loop || time <= layer.duration + layer.start);
  let playedThrough = animationType === ProfileEffectAnimationTypes.PERSISTENT && maxLoops != null && time >= loopEnd;
  if (layer.loop && layer.loopDelay != null && layer.loopDelay > 0) {
    const period = layer.duration + layer.loopDelay;
    const loops = Math.floor((time - layer.start) / period);
    if (time - layer.start - loops * period > layer.duration) {
      if (animationType === ProfileEffectAnimationTypes.INTERMITTENT && maxLoops != null && loops >= maxLoops)
        playedThrough = true;
      visible = false;
    }
  }
  useEffect(() => {
    if (playedThrough && !hasPlayedThrough) onPlayedThrough();
  }, [playedThrough, hasPlayedThrough, onPlayedThrough]);
  return visible ? (
    <img
      src={image?.src ?? layer.src}
      className={styles.effect}
      style={{ top: (layer.position?.y ?? 0) - bannerAdjustment, left: layer.position?.x ?? 0 }}
      alt=""
      aria-hidden
    />
  ) : (
    <img src={TRANSPARENT_GIF} alt="" aria-hidden />
  );
};

EffectLayer.displayName = 'ProfileEffectLayer';

interface ProfileEffectSharedProps {
  /** Pixels the effect moves up, for banners shorter than the effect expects. */
  bannerAdjustment?: number;
  /** Hovering fades the effect (`useOpacityOnHover`) and restarts it (`resetOnHover`). */
  isHovering?: boolean;
  useOpacityOnHover?: boolean;
}

interface AnimatedProfileEffectProps extends ProfileEffectSharedProps {
  profileEffect: ProfileEffectConfig;
  images: Record<string, HTMLImageElement>;
  maxLoops?: number;
  resetOnHover?: boolean;
  autoPlay?: boolean;
  restartMethod?: ProfileEffectRestartMethod;
  delayIntro?: boolean;
  restartKey?: unknown;
}

const AnimatedProfileEffect = ({
  profileEffect,
  images,
  bannerAdjustment = 0,
  maxLoops,
  resetOnHover = false,
  isHovering = false,
  useOpacityOnHover = true,
  autoPlay = true,
  restartMethod,
  delayIntro = true,
  restartKey,
}: AnimatedProfileEffectProps) => {
  const layers = useMemo(
    () => [...profileEffect.effects].sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0)),
    [profileEffect],
  );
  const { firstLoop, loopEnd } = useMemo(() => {
    let end = 0;
    let first = Infinity;
    for (const layer of layers) {
      end = Math.max(end, layer.start + layer.duration);
      if (layer.loop && layer.start < first) first = layer.start;
    }
    return { firstLoop: first, loopEnd: end };
  }, [layers]);
  const introDelay = delayIntro ? 500 : 0.1;
  const [time, setTime] = useState(-introDelay);
  const { stop, reset, ticking } = useClock(useCallback((elapsed: number) => setTime((t) => t + elapsed), []));
  const introDelayRef = useRef(introDelay);
  useEffect(() => {
    introDelayRef.current = introDelay;
  });
  useEffect(() => {
    setTime(-introDelayRef.current);
  }, [profileEffect]);
  const [hasPlayedThrough, setHasPlayedThrough] = useState(false);
  const onPlayedThrough = useCallback(() => setHasPlayedThrough(true), []);
  useEffect(() => {
    if (restartKey == null) return;
    setTime(-introDelayRef.current);
    setHasPlayedThrough(false);
    if (!ticking.current) reset();
  }, [restartKey, reset, ticking]);
  useEffect(() => {
    if (autoPlay !== true && !isHovering) {
      stop();
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTime(0);
    }
    if (!isHovering && hasPlayedThrough && ticking.current) {
      stop();
      setTime(0);
    }
    if (resetOnHover && isHovering && !ticking.current) {
      reset();
      setTime(
        profileEffect.animationType === ProfileEffectAnimationTypes.PERSISTENT
          ? restartMethod === ProfileEffectRestartMethods.FromStart
            ? 0
            : firstLoop
          : 0,
      );
    }
  }, [
    isHovering,
    hasPlayedThrough,
    firstLoop,
    resetOnHover,
    stop,
    reset,
    ticking,
    profileEffect.animationType,
    autoPlay,
    restartMethod,
  ]);
  return (
    <div
      className={clsx(styles.profileEffects, { [styles.hovered!]: isHovering && useOpacityOnHover })}
      aria-label={profileEffect.accessibilityLabel}
      role="img"
    >
      <div className={styles.inner}>
        {layers.map((layer, index) => {
          if (
            !ticking.current &&
            profileEffect.animationType === ProfileEffectAnimationTypes.PERSISTENT &&
            profileEffect.staticFrameSrc != null &&
            index === 0 &&
            autoPlay
          ) {
            return (
              <img
                key={layer.src + index}
                className={styles.effect}
                // The client's `y ?? 0 - adjustment` leaves the adjustment out whenever a position is set.
                style={{ top: layer.position?.y ?? 0 - bannerAdjustment, left: layer.position?.x ?? 0 }}
                src={profileEffect.staticFrameSrc}
                alt=""
                aria-hidden
              />
            );
          }
          return (
            <EffectLayer
              key={layer.src + index}
              layer={layer}
              animationType={profileEffect.animationType}
              ticking={ticking.current}
              time={time}
              hasPlayedThrough={hasPlayedThrough}
              onPlayedThrough={onPlayedThrough}
              maxLoops={maxLoops}
              loopEnd={loopEnd}
              bannerAdjustment={bannerAdjustment}
              image={images[layer.src]}
            />
          );
        })}
      </div>
    </div>
  );
};

AnimatedProfileEffect.displayName = 'AnimatedProfileEffect';

const StaticProfileEffect = ({
  profileEffect,
  useThumbnail,
  bannerAdjustment = 0,
  isHovering = false,
  useOpacityOnHover = true,
}: ProfileEffectSharedProps & { profileEffect: ProfileEffectConfig; useThumbnail?: boolean }) => (
  <div
    className={clsx(styles.profileEffects, { [styles.hovered!]: isHovering && useOpacityOnHover })}
    aria-label={profileEffect.accessibilityLabel}
    role="img"
  >
    <div className={styles.inner}>
      <img
        src={useThumbnail === true && !isHovering ? profileEffect.thumbnailPreviewSrc : profileEffect.reducedMotionSrc}
        className={styles.effect}
        style={{ top: 0 - bannerAdjustment }}
        alt=""
        aria-hidden
      />
    </div>
  </div>
);

StaticProfileEffect.displayName = 'StaticProfileEffect';

export interface ProfileEffectsProps extends ProfileEffectSharedProps {
  /** The effect's layers (GET /collectibles-products/{sku id}, item 0). */
  profileEffect: ProfileEffectConfig | null | undefined;
  /** Stops after this many loops once nobody hovers. */
  maxLoops?: number;
  resetOnHover?: boolean;
  /** Without it, the effect only plays on hover. */
  autoPlay?: boolean;
  restartMethod?: ProfileEffectRestartMethod;
  /** Waits half a second before the first frame. */
  delayIntro?: boolean;
  /** Changing it restarts the effect. */
  restartKey?: unknown;
  /** Shows the thumbnail instead of the reduced-motion image until hovered (when not animated). */
  useThumbnail?: boolean;
  /** Shop previews play intermittent effects without window focus. */
  shopPreview?: boolean;
  /** Picks the variant of randomized layers (0 to 1); random by default. */
  randomSeed?: number | null;
}

/**
 * A profile effect: layered images played on a 24 fps clock over the profile, or its reduced-motion image when
 * motion is reduced, the window lacks focus (persistent effects) or it only plays on hover.
 */
export const ProfileEffects = ({ profileEffect, shopPreview, randomSeed = null, ...props }: ProfileEffectsProps) => {
  const windowFocused = useIsWindowFocused();
  const { reducedMotion } = useContext(AccessibilityPreferencesContext);
  const randomized = useMemo(
    () => (profileEffect != null ? pickRandomizedSources(profileEffect, randomSeed) : null),
    [profileEffect, randomSeed],
  );
  const { autoPlay = true, isHovering } = props;
  const isStatic =
    (!windowFocused && shopPreview === true) ||
    (!windowFocused && profileEffect?.animationType === ProfileEffectAnimationTypes.PERSISTENT) ||
    reducedMotion.enabled ||
    (autoPlay === false && isHovering === false);
  const { loaded, images } = usePreloadedLayers(isStatic ? undefined : profileEffect?.effects);
  if (
    profileEffect == null ||
    randomized == null ||
    !(windowFocused || shopPreview === true || profileEffect.animationType !== ProfileEffectAnimationTypes.INTERMITTENT)
  )
    return null;
  if (isStatic)
    return (
      <StaticProfileEffect
        useThumbnail={props.useThumbnail}
        profileEffect={randomized}
        bannerAdjustment={props.bannerAdjustment}
        isHovering={isHovering}
        useOpacityOnHover={props.useOpacityOnHover}
      />
    );
  return loaded ? <AnimatedProfileEffect profileEffect={randomized} images={images} {...props} /> : null;
};

ProfileEffects.displayName = 'ProfileEffects';
