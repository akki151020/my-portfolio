const GENERIC_TITLES = new Set([
  'untitled',
  'untitled photo',
  'new photo',
  'photo',
  'image',
  'gallery photo',
]);

const GENERIC_CAPTIONS = new Set([
  'official photograph',
  'new photo',
  'gallery photo',
]);

const RANDOM_UPLOAD_BASENAME_RE =
  /^(?:img|image|photo|pic|upload|file|screenshot|dsc|pxl|wp)[-_]?\d{6,}(?:[-_][a-z0-9]+)*$/i;

const HASH_ONLY_BASENAME_RE = /^(?:[a-f0-9]{12,}|[0-9]{1,6})$/i;

function truncateClean(text: string, maxLength = 180): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  const slice = normalized.slice(0, maxLength - 1);
  const lastSpace = slice.lastIndexOf(' ');
  const cutoff = lastSpace > maxLength * 0.6 ? slice.slice(0, lastSpace) : slice;
  return `${cutoff.replace(/[,:;.\-–—\s]+$/, '')}…`;
}

function toSentenceWords(raw: string): string {
  return raw
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[._-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function toTitleCase(text: string): string {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function includesNormalized(haystack: string, needle: string): boolean {
  const h = haystack.toLowerCase().trim();
  const n = needle.toLowerCase().trim();
  return Boolean(h && n && h.includes(n));
}

function isGenericTitle(title: string | undefined, authorName: string): boolean {
  const clean = (title || '').trim().toLowerCase();
  if (!clean) return true;
  if (GENERIC_TITLES.has(clean)) return true;
  const authorLower = authorName.trim().toLowerCase();
  if (authorLower && clean === `${authorLower} — new photo`) return true;
  if (authorLower && clean === `${authorLower} - new photo`) return true;
  return false;
}

function isGenericCaption(caption: string | undefined, authorName: string): boolean {
  const clean = (caption || '').trim().toLowerCase().replace(/\.$/, '');
  if (!clean) return true;
  if (GENERIC_CAPTIONS.has(clean)) return true;
  const authorLower = authorName.trim().toLowerCase();
  if (authorLower && clean === `official photograph of ${authorLower}`) return true;
  return false;
}

/**
 * Parses a descriptive human-readable label from an image filename or URL path,
 * ignoring random upload IDs, short numeric names, and trailing asset timestamps.
 */
export function extractFilenameLabel(fileNameOrUrl?: string): string {
  const raw = (fileNameOrUrl || '').trim();
  if (!raw || raw.startsWith('data:') || raw.startsWith('blob:')) {
    return '';
  }

  let pathname = raw;
  if (/^https?:\/\//i.test(raw)) {
    try {
      pathname = new URL(raw).pathname;
    } catch {
      pathname = raw.split('?')[0].split('#')[0];
    }
  } else {
    pathname = raw.split('?')[0].split('#')[0];
  }

  const segments = pathname.split('/').filter(Boolean);
  let base = segments[segments.length - 1] || '';
  if (!base) return '';

  try {
    base = decodeURIComponent(base);
  } catch {
    // keep raw basename if malformed percent encoding
  }

  base = base.replace(/\.(?:png|jpe?g|webp|gif|avif|svg|ico)$/i, '').trim();
  if (!base) return '';

  if (RANDOM_UPLOAD_BASENAME_RE.test(base) || HASH_ONLY_BASENAME_RE.test(base)) {
    return '';
  }

  // Strip trailing build/upload timestamps such as _1793976661045 or -1795781238514
  base = base.replace(/[-_]\d{10,}$/g, '').trim();
  if (!base || RANDOM_UPLOAD_BASENAME_RE.test(base) || HASH_ONLY_BASENAME_RE.test(base)) {
    return '';
  }

  const spaced = toSentenceWords(base);
  if (spaced.length < 3 || /^\d+$/.test(spaced)) {
    return '';
  }

  return toTitleCase(spaced);
}

export function formatFileDateLabel(lastModified?: number): string {
  if (typeof lastModified !== 'number' || !Number.isFinite(lastModified) || lastModified <= 0) {
    return '';
  }
  const date = new Date(lastModified);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function deriveMetadataFromUpload(
  file: { name?: string; lastModified?: number },
  authorName = 'Author'
): {
  fileLabel: string;
  suggestedTitle: string;
  suggestedCaption: string;
  suggestedDate: string;
} {
  const fileLabel = extractFilenameLabel(file.name);
  const suggestedDate = formatFileDateLabel(file.lastModified);
  const cleanAuthor = authorName.trim() || 'Author';

  const suggestedTitle = fileLabel || `${cleanAuthor} — Photograph`;
  const suggestedCaption = fileLabel
    ? includesNormalized(fileLabel, cleanAuthor)
      ? `${fileLabel}${suggestedDate ? ` (${suggestedDate})` : ''}.`
      : `${fileLabel} — ${cleanAuthor}${suggestedDate ? ` (${suggestedDate})` : ''}.`
    : `Official photograph of ${cleanAuthor}${suggestedDate ? ` (${suggestedDate})` : ''}.`;

  return {
    fileLabel,
    suggestedTitle,
    suggestedCaption,
    suggestedDate,
  };
}

export interface HeroImageAltInput {
  authorName: string;
  heroImageCaption?: string;
  authorPhotoCaption?: string;
  heroImage?: string;
  heroImageFileName?: string;
  subtitle?: string;
}

/**
 * Automatically builds accessible, crawler-indexable alt text for HeroShowcase portraits
 * from author-provided captions or file metadata.
 */
export function buildHeroImageAlt(input: HeroImageAltInput): string {
  const author = (input.authorName || 'Author').trim();
  const rawCaption = (input.heroImageCaption || input.authorPhotoCaption || '').trim();
  const fileLabel =
    extractFilenameLabel(input.heroImageFileName) || extractFilenameLabel(input.heroImage);

  if (rawCaption) {
    const cleanCaption = rawCaption.replace(/\s+/g, ' ').replace(/[.\s]+$/, '').trim();
    if (includesNormalized(cleanCaption, author)) {
      return truncateClean(cleanCaption);
    }
    return truncateClean(`${author} — ${cleanCaption}`);
  }

  if (fileLabel) {
    if (includesNormalized(fileLabel, author)) {
      return truncateClean(fileLabel);
    }
    return truncateClean(`${author} — ${fileLabel}`);
  }

  const subtitle = (input.subtitle || '').trim();
  if (subtitle) {
    return truncateClean(`${author}, ${subtitle} — Official Author Portrait`);
  }

  return truncateClean(`${author} Official Author Portrait`);
}

export interface GalleryImageAltInput {
  title?: string;
  caption?: string;
  authorName: string;
  category?: string;
  date?: string;
  imageUrl?: string;
  imageFileName?: string;
}

/**
 * Automatically builds descriptive, crawler-indexable alt text for GalleryPage images
 * using author-provided titles/captions first and parsed file metadata when needed,
 * while avoiding awkward duplicate repetition of the author name.
 */
export function buildGalleryImageAlt(input: GalleryImageAltInput): string {
  const author = (input.authorName || 'Author').trim();
  const rawTitle = (input.title || '').trim();
  const rawCaption = (input.caption || '').trim();
  const fileLabel =
    extractFilenameLabel(input.imageFileName) || extractFilenameLabel(input.imageUrl);

  const hasCustomTitle = !isGenericTitle(rawTitle, author);
  const hasCustomCaption = !isGenericCaption(rawCaption, author);

  const primarySubject = hasCustomTitle
    ? rawTitle
    : fileLabel || (input.category?.trim() ? `${input.category.trim()} Photograph` : 'Gallery Photograph');

  const withAuthor = includesNormalized(primarySubject, author)
    ? primarySubject
    : `${primarySubject} — ${author}`;

  if (hasCustomCaption && !includesNormalized(primarySubject, rawCaption)) {
    const cleanCaption = rawCaption.replace(/\s+/g, ' ').replace(/[.\s]+$/, '').trim();
    return truncateClean(`${withAuthor}: ${cleanCaption}`);
  }

  if (fileLabel && hasCustomTitle && !includesNormalized(primarySubject, fileLabel) && !hasCustomCaption) {
    return truncateClean(`${withAuthor} (${fileLabel})`);
  }

  const metaSuffix = [input.category?.trim(), input.date?.trim()].filter(Boolean).join(', ');
  if (metaSuffix && !includesNormalized(withAuthor, metaSuffix)) {
    return truncateClean(`${withAuthor} (${metaSuffix})`);
  }

  return truncateClean(withAuthor);
}
