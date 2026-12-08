import siteContentJson from './siteContent.json' with { type: 'json' };
import type { ReaderReview } from '../types/index.ts';

export const BUNDLED_REVIEWS: ReaderReview[] = Array.isArray(
  (siteContentJson as { reviews?: ReaderReview[] }).reviews
)
  ? (siteContentJson as { reviews: ReaderReview[] }).reviews
  : [];
