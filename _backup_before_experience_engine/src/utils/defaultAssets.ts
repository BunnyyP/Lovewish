import heroLoveWishImg from '../assets/images/hero_lovewish_platform_1797354752097.jpg';
import memoryCafeImg from '../assets/images/memory_cafe_date_1797354751238.jpg';
import memoryStargazingImg from '../assets/images/memory_stargazing_night_1797354752502.jpg';
import memoryRoadtripImg from '../assets/images/memory_roadtrip_sunset_1797354752512.jpg';
import surpriseRosesImg from '../assets/images/surprise_roses_gift_1797354752313.jpg';
import { SurpriseConfig } from '../types';

export const DEFAULT_MEDIA_ASSETS = {
  heroLoveWishImg,
  memoryCafeImg,
  memoryStargazingImg,
  memoryRoadtripImg,
  surpriseRosesImg,
};

const ASSET_TOKEN_MAP: Record<string, string> = {
  'default:hero': heroLoveWishImg,
  'default:cafe': memoryCafeImg,
  'default:stargazing': memoryStargazingImg,
  'default:roadtrip': memoryRoadtripImg,
  'default:roses': surpriseRosesImg,
};

/**
 * Resolves internal default:* asset tokens (or empty defaults) to bundled local image URLs.
 * Passes through /api/media/, data:, blob:, and valid http/https URLs unchanged.
 */
export function resolveAssetUrl(url?: string, fallback: string = memoryCafeImg): string {
  if (!url) return fallback;
  if (ASSET_TOKEN_MAP[url]) return ASSET_TOKEN_MAP[url];
  return url;
}

/**
 * Hydrates a SurpriseConfig loaded from the server/DB so all default asset tokens resolve
 * cleanly to bundled static assets without external stock URLs.
 */
export function hydrateSurpriseConfig(cfg: SurpriseConfig): SurpriseConfig {
  return {
    ...cfg,
    polaroids: (cfg.polaroids || []).map((p, idx) => {
      const fallbacks = [memoryCafeImg, memoryStargazingImg, memoryRoadtripImg, surpriseRosesImg];
      return {
        ...p,
        url: resolveAssetUrl(p.url, fallbacks[idx % fallbacks.length]),
      };
    }),
    surpriseBoxMediaUrl:
      cfg.surpriseBoxMediaType === 'image'
        ? resolveAssetUrl(cfg.surpriseBoxMediaUrl, surpriseRosesImg)
        : cfg.surpriseBoxMediaUrl,
  };
}
