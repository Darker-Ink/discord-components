import { useState, type ImgHTMLAttributes } from 'react';
import clsx from 'clsx';
import { Spinner } from '@discord-mana/components';
import styles from './MediaPostThumbnail.module.css';

const LoadingImage = ({ alt, ...props }: ImgHTMLAttributes<HTMLImageElement>) => {
  const [loading, setLoading] = useState(true);
  return (
    <>
      {loading && <Spinner type={Spinner.Type.LOW_MOTION} className={styles.loader} />}
      <img {...props} alt={alt} onLoad={() => setLoading(false)} />
    </>
  );
};

LoadingImage.displayName = 'MediaPostThumbnailImage';

export interface MediaPostThumbnailProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt'> {
  src: string;
  /** The blurred image filling the frame behind it (a still frame for GIFs). */
  backgroundSrc: string;
  alt: string;
  aspectRatio: number;
  className?: string;
  imageChildClassName?: string;
}

/** A media post's thumbnail: the whole image at its own aspect ratio over a blurred copy that fills the frame. */
export const MediaPostThumbnail = ({
  src,
  backgroundSrc,
  alt,
  aspectRatio,
  className,
  imageChildClassName,
  ...props
}: MediaPostThumbnailProps) => (
  <div className={clsx(styles.container, className)}>
    <img src={backgroundSrc} alt={alt} className={styles.backgroundImage} />
    <div className={styles.backgroundImageFilter} />
    <div style={{ aspectRatio }} className={styles.imageContainer}>
      <LoadingImage src={src} alt={alt} className={clsx(styles.image, imageChildClassName)} {...props} />
    </div>
  </div>
);

MediaPostThumbnail.displayName = 'MediaPostThumbnail';
