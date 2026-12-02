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

