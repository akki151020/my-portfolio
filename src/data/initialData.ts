import siteContentJson from './siteContent.json' with { type: 'json' };
import type { SiteData } from '../types/index.ts';

export const INITIAL_SITE_DATA: SiteData = siteContentJson as unknown as SiteData;
