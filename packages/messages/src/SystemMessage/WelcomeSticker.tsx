import { useEffect, useRef, type ReactNode } from 'react';
import clsx from 'clsx';
import type { ButtonStickerIconProps } from '@discord-mana/components';
import type { APIStickerItem } from '../Message/types';
import wumpusWave24 from './assets/stickers/749054660769218631@24.png';
import wumpusWave48 from './assets/stickers/749054660769218631@48.png';
import nellyWave24 from './assets/stickers/751606379340365864@24.png';
import nellyWave48 from './assets/stickers/751606379340365864@48.png';
import clydeWave24 from './assets/stickers/754108890559283200@24.png';
import clydeWave48 from './assets/stickers/754108890559283200@48.png';
import chocoWave from './assets/stickers/781291131828699156.png';
import doggoSup24 from './assets/stickers/816087792291282944@24.png';
import doggoSup48 from './assets/stickers/816087792291282944@48.png';
import peachScream24 from './assets/stickers/819128604311027752@24.png';
import peachScream48 from './assets/stickers/819128604311027752@48.png';
import chocoSurprise from './assets/stickers/781323471249604648.png';
import chocoAffection from './assets/stickers/781324642736144424.png';
import chocoOmg from './assets/stickers/781323769960202280.png';
import chocoCheer from './assets/stickers/781324722394103808.png';
import chocoNice from './assets/stickers/813951723822645278.png';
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
    frames: { 24: wumpusWave24, 48: wumpusWave48 },
  },
  {
    id: '751606379340365864',
    format_type: StickerFormat.LOTTIE,
    description: 'Nelly peeks around a wall and waves hello',
    name: 'Wave',
    frames: { 24: nellyWave24, 48: nellyWave48 },
  },
  {
    id: '754108890559283200',
    format_type: StickerFormat.LOTTIE,
    description: 'Clyde cheerfully waving',
    name: 'Wave',
    frames: { 24: clydeWave24, 48: clydeWave48 },
  },
  {
    id: '781291131828699156',
    format_type: StickerFormat.APNG,
    description: 'Choco waves in greeting',
    name: 'Wave',
    frames: { 24: chocoWave, 48: chocoWave },
  },
  {
    id: '816087792291282944',
    format_type: StickerFormat.LOTTIE,
    description: 'Doggo spins and greets you',
    name: 'Sup',
    frames: { 24: doggoSup24, 48: doggoSup48 },
  },
  {
    id: '819128604311027752',
    format_type: StickerFormat.LOTTIE,
    description: 'Peach raising her arms in distress',
    name: 'Scream',
    frames: { 24: peachScream24, 48: peachScream48 },
  },
];

const chocoSticker = (id: string, name: string, description: string, frame: string): WelcomeStickerItem => ({
  id,
  format_type: StickerFormat.APNG,
  description,
  name,
  frames: { 24: frame, 48: frame },
});

/** The stickers the client offers under role subscription purchases ("Welcome them aboard!"). */
export const ROLE_SUBSCRIPTION_STICKERS: WelcomeStickerItem[] = [
  chocoSticker('781323471249604648', 'Surprise', 'Cheerful Choco jumps out of gift box', chocoSurprise),
  chocoSticker('781324642736144424', 'Affection', 'Cheerful Choco preens against window', chocoAffection),
  chocoSticker('781323769960202280', 'OMG', 'Cheerful Choco sparkles', chocoOmg),
  chocoSticker('781324722394103808', 'Cheer', 'Cheerful Choco cheers', chocoCheer),
  chocoSticker('813951723822645278', 'Nice', 'Cheerful Choco gives thumbs up', chocoNice),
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
