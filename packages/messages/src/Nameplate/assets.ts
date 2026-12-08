import { CDN_URL } from '../MessageComponents/resolvers';
import type { APINameplateData } from '../UserProfile/types';

/** The collectibles shop's formats: a still image, an animated image (APNG) and a video. */
export type NameplateAssetFormat = 'static' | 'animated' | 'video';

export interface NameplateURLOptions {
  nameplate: APINameplateData;
  format: NameplateAssetFormat;
}

/** The collectibles shop serves each nameplate's still image, animated image and video by SKU. */
export const getDefaultNameplateURL = ({ nameplate, format }: NameplateURLOptions) =>
  `${CDN_URL}/media/v1/collectibles-shop/${nameplate.sku_id}/${format}`;

export interface NameplateResolvers {
  /** A nameplate's image or video; defaults to the collectibles shop on the CDN (`getDefaultNameplateURL`). */
  getNameplateURL?: (options: NameplateURLOptions) => string | null | undefined;
}
