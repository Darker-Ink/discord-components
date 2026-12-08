import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import clsx from 'clsx';
import { ThemeProvider, useManaContext } from '@discord-mana/components';
import { useProfileAssets } from './resolvers';
import type { APIProfileFrame, APIProfileFrameLayer } from './types';
import './profileFrame.css';
import styles from './ProfileFrame.module.css';

/**
 * The variables and class a surface wearing a frame gets: the frame's size and overflow, which the popout and the
 * modal turn into margins so the frame has room around them.
 */
export const getProfileFrameStyle = (frame: APIProfileFrame | null | undefined) =>
  frame == null
    ? { profileFrameStyle: undefined, profileFrameClassName: undefined }
    : {
        profileFrameStyle: {
          '--custom-profile-frame-container-width': frame.inner_width,
          '--custom-profile-frame-overflow-top': frame.overflow_top,
          '--custom-profile-frame-overflow-bottom': frame.overflow_bottom,
          '--custom-profile-frame-overflow-horizontal': frame.overflow_horizontal,
        } as CSSProperties,
        profileFrameClassName: 'custom-profile-frame',
      };

/** Decodes every layer before the frame shows, so its pieces appear together. */
const usePreloadedLayers = (skuId: string, layers: APIProfileFrameLayer[], getURL: (layerId: string) => string) => {
  const [images, setImages] = useState<Record<string, HTMLImageElement>>({});
  const [settledIds, setSettledIds] = useState<ReadonlySet<string>>(() => new Set());
  const [loadedSkuId, setLoadedSkuId] = useState(skuId);
  if (loadedSkuId !== skuId) {
    setLoadedSkuId(skuId);
    setImages({});
    setSettledIds(new Set());
  }
  const urls = layers.map((layer) => `${layer.id}\0${getURL(layer.id)}`).join('\n');
  useEffect(() => {
    if (urls === '') return;
    const controller = new AbortController();
    const settle = (id: string) =>
      setSettledIds((previous) => (previous.has(id) ? previous : new Set(previous).add(id)));
    for (const entry of urls.split('\n')) {
      const [id, src] = entry.split('\0') as [string, string];
      const image = new Image();
      image.src = src;
      image.decode().then(
        () => {
          if (controller.signal.aborted) return;
          setImages((previous) => ({ ...previous, [id]: image }));
          settle(id);
        },
        () => {
          if (!controller.signal.aborted) settle(id);
        },
      );
    }
    return () => controller.abort();
  }, [urls]);
  return { layerData: images, settled: layers.every((layer) => settledIds.has(layer.id)) };
};

/**
 * Whether a frame fades in: only when its layers weren't known yet as the profile showed its SKU (they arrive
 * later).
 */
export const useProfileFrameFadeIn = (skuId: string | null | undefined, frame: APIProfileFrame | null | undefined) => {
  const [state, setState] = useState(() => ({ skuId, fadeIn: skuId != null && frame == null }));
  if (state.skuId !== skuId) {
    const next = { skuId, fadeIn: skuId != null && frame == null };
    setState(next);
    return next.fadeIn;
  }
  return state.fadeIn;
};

const DEFAULT_BORDER_COUNT = 5;

/** A border layer repeats its image down the frame: enough copies to cover the height, plus one. */
const getBorderCount = (image: HTMLImageElement | undefined, width: number | null, height: number | null) => {
  if (image == null || image.naturalWidth === 0 || width == null || height == null) return DEFAULT_BORDER_COUNT;
  const imageHeight = width * (image.naturalHeight / image.naturalWidth);
  return imageHeight <= 0 ? DEFAULT_BORDER_COUNT : Math.ceil(height / imageHeight) + 1;
};

interface ProfileFrameLayerProps {
  layer: APIProfileFrameLayer;
  src: string;
  image: HTMLImageElement | undefined;
  fadeIn: boolean;
  containerWidth: number | null;
  containerHeight: number | null;
}

const ProfileFrameLayer = ({ layer, src, image, fadeIn, containerWidth, containerHeight }: ProfileFrameLayerProps) => {
  const url = image?.src ?? src;
  const className = clsx(styles.profileFrameLayer, {
    [styles.front!]: layer.order === 'front',
    [styles.back!]: layer.order === 'back',
    [styles.top!]: layer.anchor === 'top',
    [styles.bottom!]: layer.anchor === 'bottom',
    [styles.center!]: layer.anchor === 'center',
    [styles.responsive!]: layer.responsive === true,
    [styles.fadeIn!]: fadeIn,
  });
  switch (layer.type) {
    case 'staple':
      return (
        <>
          <div className={clsx(styles.profileFrameMask, className)} />
          <img src={url} alt="" aria-hidden className={clsx(className, styles.staple)} />
        </>
      );
    case 'rail':
      return <div role="img" style={{ backgroundImage: `url(${url})` }} className={clsx(className, styles.rail)} />;
    case 'border':
      return (
        <div role="img" aria-hidden className={clsx(className, styles.border)}>
          {Array.from({ length: getBorderCount(image, containerWidth, containerHeight) }, (_, index) => (
            <img key={index} src={url} alt="" aria-hidden />
          ))}
        </div>
      );
    default:
      return null;
  }
};

ProfileFrameLayer.displayName = 'ProfileFrameLayer';

export interface ProfileFrameProps {
  /** The frame (`items[0]` of its collectibles product). */
  frame: APIProfileFrame;
  className?: string;
  /** Leaves out layers; the modal draws no bottom staples. */
  filterLayer?: (layer: APIProfileFrameLayer) => boolean;
  /** Fades the layers in (with full motion), for a frame that arrived after the profile opened. */
  fadeIn?: boolean;
  /** Shows the frame on short windows too, where profiles hide it. */
  isPreview?: boolean;
}

/**
 * A profile frame: images along the edges of a popout or the modal's profile column, in front of and behind it.
 * It shows once every layer has loaded. Layer images come from `getProfileFrameLayerURL` (the CDN by default).
 */
export const ProfileFrame = ({ frame, className, filterLayer, fadeIn = true, isPreview }: ProfileFrameProps) => {
  const { theme } = useManaContext();
  const assets = useProfileAssets();
  const { profileFrameStyle, profileFrameClassName } = getProfileFrameStyle(frame);
  const layers = filterLayer == null ? frame.layers : frame.layers.filter(filterLayer);
  const getURL = useCallback(
    (layerId: string) => assets.profileFrameLayerURL({ skuId: frame.sku_id, layerId }) ?? '',
    [assets, frame.sku_id],
  );
  const { layerData, settled } = usePreloadedLayers(frame.sku_id, layers, getURL);
  const frameRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number | null; height: number | null }>({ width: null, height: null });
  const hasBorder = layers.some((layer) => layer.type === 'border');
  useEffect(() => {
    const element = frameRef.current;
    if (!hasBorder || element == null || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry != null)
        setSize({ width: Math.round(entry.contentRect.width), height: Math.round(entry.contentRect.height) });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [hasBorder, settled]);
  if (layers.length === 0 || !settled) return null;
  return (
    <ThemeProvider theme={theme}>
      {(themeClass) => (
        <div
          className={clsx(styles.profileFrameContainer, themeClass, profileFrameClassName, className, {
            [styles.preview!]: isPreview,
          })}
          style={profileFrameStyle}
          aria-label={frame.label}
          role="img"
        >
          <div ref={frameRef} className={styles.profileFrame}>
            {layers.map((layer) => (
              <ProfileFrameLayer
                key={layer.id}
                layer={layer}
                src={getURL(layer.id)}
                image={layerData[layer.id]}
                fadeIn={fadeIn}
                containerWidth={size.width}
                containerHeight={size.height}
              />
            ))}
          </div>
        </div>
      )}
    </ThemeProvider>
  );
};

ProfileFrame.displayName = 'ProfileFrame';
