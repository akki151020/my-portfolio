export interface ImageUrlValidationResult {
  valid: boolean;
  url: string;
  error?: string;
}

const ALLOWED_IMAGE_MIMES: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

export function validateAndNormalizeImageUrl(rawInput: string): ImageUrlValidationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { valid: false, url: '', error: 'Please enter an image link or choose an image file.' };
  }

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:text/') ||
    lower.startsWith('data:image/svg+xml')
  ) {
    return { valid: false, url: '', error: 'Unsupported or unsafe image URL format.' };
  }

  if (lower.startsWith('data:image/')) {
    const match = /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,[A-Za-z0-9+/=]+$/i.test(trimmed);
    if (!match) {
      return { valid: false, url: '', error: 'Only PNG, JPG, WEBP, or GIF image data is supported.' };
    }
    return { valid: true, url: trimmed };
  }

  if (trimmed.startsWith('/')) {
    return { valid: true, url: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { valid: false, url: '', error: 'Image link must start with https://, http://, or /' };
    }
    return { valid: true, url: parsed.toString() };
  } catch {
    return { valid: false, url: '', error: 'Please enter a valid image URL starting with https:// or /' };
  }
}

export function parseRasterImageDataUrl(
  dataUrl: string,
  maxBytes = 5 * 1024 * 1024
): { mime: string; ext: string; buffer: Buffer } | null {
  if (typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) return null;

  const mime = match[1].toLowerCase();
  const ext = ALLOWED_IMAGE_MIMES[mime];
  if (!ext) return null;

  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > maxBytes) {
    return null;
  }

  return { mime, ext, buffer };
}

export function resolveImageSrc(
  primary?: string | null,
  fallback?: string | null
): string | undefined {
  const cleanPrimary = typeof primary === 'string' ? primary.trim() : '';
  if (cleanPrimary) return cleanPrimary;
  const cleanFallback = typeof fallback === 'string' ? fallback.trim() : '';
  return cleanFallback || undefined;
}

export interface ImageDeliveryOptions {
  quality?: number;
  cacheDays?: number;
}

const BLOGGER_DIRECTIVE_RE = /^(?:s|w|h)\d+(?:-[a-z0-9]+)*$/i;
const AMAZON_SIZE_RE = /\._(?:S[LXY]\d+|UX\d+|UY\d+|AC_[^\._]+)_\./i;

export function optimizeImageDeliveryUrl(
  rawUrl: string,
  targetWidth: number,
  options: ImageDeliveryOptions = {}
): string {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (
    !trimmed ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }

  const width = Math.min(1600, Math.max(80, Math.round(targetWidth || 640)));
  const quality = Math.min(95, Math.max(40, Math.round(options.quality ?? 80)));
  const cacheDays = Math.min(365, Math.max(1, Math.round(options.cacheDays ?? 30)));

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return trimmed;
  }

  const hostname = parsed.hostname.toLowerCase();

  // Google / Blogger CDN: /w<width>-l<quality>-e<cacheDays>-rj yields ~94% smaller JPEG + 30d Cache-Control
  if (
    hostname.endsWith('blogger.googleusercontent.com') ||
    hostname.endsWith('googleusercontent.com')
  ) {
    const directive = `w${width}-l${quality}-e${cacheDays}-rj`;
    const segments = parsed.pathname.split('/');
    if (segments.length >= 2) {
      const maybeDirectiveIdx = segments.length - 2;
      if (BLOGGER_DIRECTIVE_RE.test(segments[maybeDirectiveIdx])) {
        segments[maybeDirectiveIdx] = directive;
        parsed.pathname = segments.join('/');
        return parsed.toString();
      }
      const lastSeg = segments[segments.length - 1];
      const eqIdx = lastSeg.indexOf('=');
      if (eqIdx > 0 && BLOGGER_DIRECTIVE_RE.test(lastSeg.slice(eqIdx + 1))) {
        segments[segments.length - 1] = `${lastSeg.slice(0, eqIdx)}=${directive}`;
        parsed.pathname = segments.join('/');
        return parsed.toString();
      }
    }
    return parsed.toString();
  }

  // Amazon Media CDN: replace ._SL1500_. / ._SY522_. with width-constrained ._SX<width>_.
  if (hostname.endsWith('media-amazon.com') || hostname.endsWith('ssl-images-amazon.com')) {
    if (AMAZON_SIZE_RE.test(parsed.pathname)) {
      parsed.pathname = parsed.pathname.replace(AMAZON_SIZE_RE, `._SX${width}_.`);
      return parsed.toString();
    }
    return parsed.toString();
  }

  return trimmed;
}

export function buildResponsiveImageSrcSet(
  rawUrl: string,
  widths: number[],
  options: ImageDeliveryOptions = {}
): string | undefined {
  const cleanWidths = Array.from(
    new Set(
      widths
        .map((w) => Math.min(1600, Math.max(80, Math.round(w))))
        .filter((w) => Number.isFinite(w) && w > 0)
    )
  ).sort((a, b) => a - b);

  if (cleanWidths.length < 2) return undefined;

  const entries: Array<{ width: number; url: string }> = [];
  for (const w of cleanWidths) {
    const url = optimizeImageDeliveryUrl(rawUrl, w, options);
    if (!url) continue;
    entries.push({ width: w, url });
  }

  const distinctUrls = new Set(entries.map((e) => e.url));
  if (distinctUrls.size < 2) return undefined;

  return entries.map((e) => `${e.url} ${e.width}w`).join(', ');
}

