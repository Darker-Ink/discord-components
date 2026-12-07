import { useEffect, useRef, type ReactNode } from 'react';
import clsx from 'clsx';
import type { ButtonStickerIconProps } from '@discord-mana/components';
import { STICKER_FRAMES } from '@discord-mana/icons/artwork';
import type { APIStickerItem } from '../Message/types';
import styles from './Sticker.module.css';

/** Sticker formats: Lottie stickers draw on a canvas, APNG ones are images. */
export const StickerFormat = { PNG: 1, APNG: 2, LOTTIE: 3, GIF: 4 } as const;

export interface WelcomeStickerItem extends APIStickerItem {
  /** The first frame, drawn on the canvas (Lottie) or shown as the image, by canvas width. */
  frames: Record<number, string>;
}

// The stickers the client offers under joins and role subscription purchases ("Wave to say hi!"), with their first
// frames bundled: the client renders Lottie stickers with rlottie in a worker and requests APNG stickers' first
// frame from the media proxy, neither of which a page outside Discord can do.
export const WELCOME_STICKERS: WelcomeStickerItem[] = [
  {
    id: '749054660769218631',
    format_type: StickerFormat.LOTTIE,
    description: 'Wumpus waves hello',
    name: 'Wave',
    frames: STICKER_FRAMES['749054660769218631'],
  },
  {
    id: '751606379340365864',
    format_type: StickerFormat.LOTTIE,
    description: 'Nelly peeks around a wall and waves hello',
    name: 'Wave',
    frames: STICKER_FRAMES['751606379340365864'],
  },
  {
    id: '754108890559283200',
    format_type: StickerFormat.LOTTIE,
    description: 'Clyde cheerfully waving',
    name: 'Wave',
    frames: STICKER_FRAMES['754108890559283200'],
  },
  {
    id: '781291131828699156',
    format_type: StickerFormat.APNG,
    description: 'Choco waves in greeting',
    name: 'Wave',
    frames: STICKER_FRAMES['781291131828699156'],
  },
  {
    id: '816087792291282944',
    format_type: StickerFormat.LOTTIE,
    description: 'Doggo spins and greets you',
    name: 'Sup',
    frames: STICKER_FRAMES['816087792291282944'],
  },
  {
    id: '819128604311027752',
    format_type: StickerFormat.LOTTIE,
    description: 'Peach raising her arms in distress',
    name: 'Scream',
    frames: STICKER_FRAMES['819128604311027752'],
  },
];

const chocoSticker = (id: string, name: string, description: string): WelcomeStickerItem => ({
  id,
  format_type: StickerFormat.APNG,
  description,
  name,
  frames: STICKER_FRAMES[id],
});

/** The stickers the client offers under role subscription purchases ("Welcome them aboard!"). */
export const ROLE_SUBSCRIPTION_STICKERS: WelcomeStickerItem[] = [
  chocoSticker('781323471249604648', 'Surprise', 'Cheerful Choco jumps out of gift box'),
  chocoSticker('781324642736144424', 'Affection', 'Cheerful Choco preens against window'),
  chocoSticker('781323769960202280', 'OMG', 'Cheerful Choco sparkles'),
  chocoSticker('781324722394103808', 'Cheer', 'Cheerful Choco cheers'),
  chocoSticker('813951723822645278', 'Nice', 'Cheerful Choco gives thumbs up'),
];

const getLabel = (sticker: APIStickerItem) =>
  `Sticker, ${sticker.name}${sticker.description != null ? `, ${sticker.description}` : ''}`;

const LottieFrame = ({ sticker, size }: { sticker: WelcomeStickerItem; size: number }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ratio = Math.min(2, typeof window !== 'undefined' ? (window.devicePixelRatio ?? 1) : 1);
  const width = Math.round(size * ratio);
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (canvas == null || context == null) return;
    const image = new Image();
    let cancelled = false;
    image.onload = () => {
      if (cancelled) return;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
    };
    image.src = sticker.frames[width] ?? sticker.frames[48];
    return () => {
      cancelled = true;
    };
  }, [sticker, width]);
  return (
    <canvas
      ref={canvasRef}
      className={clsx(styles.lottieCanvas, styles.stickerAsset)}
      data-type="sticker"
      data-id={sticker.id}
      data-name={sticker.name}
      data-format-type={sticker.format_type}
      width={width}
      height={width}
    />
  );
};

LottieFrame.displayName = 'LottieFrame';

/** A welcome sticker as a button icon (the client's sticker renderer, shown at its first frame). */
export const WelcomeSticker = ({ sticker, size = 24 }: ButtonStickerIconProps<WelcomeStickerItem>) => {
  const wrapper = (child: ReactNode) => (
    <div className={styles.assetWrapper} style={{ height: size, width: size }}>
      {child}
    </div>
  );
  if (sticker.format_type === StickerFormat.LOTTIE)
    return (
      <div role="img" aria-label={getLabel(sticker)}>
        {wrapper(<LottieFrame sticker={sticker} size={size} />)}
      </div>
    );
  return (
    <div className="">
      {wrapper(
        <img
          className={clsx(styles.pngImage, styles.stickerAsset)}
          alt={getLabel(sticker)}
          draggable={false}
          data-type="sticker"
          data-id={sticker.id}
          data-name={sticker.name}
          data-format-type={sticker.format_type}
          src={sticker.frames[48]}
        />,
      )}
    </div>
  );
};

WelcomeSticker.displayName = 'WelcomeSticker';
