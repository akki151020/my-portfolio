import type { SiteData, PageId, AuthorProfile, Book, BlogPost } from '../types/index.ts';
import { buildHeroImageAlt, buildGalleryImageAlt } from './imageAlt.ts';
import { optimizeImageDeliveryUrl } from './imageUpload.ts';
import {
  getBookRatingSummary,
  DEFAULT_AUTHOR_PORTRAIT_URL,
  DEFAULT_BOOK_COVER_URL,
} from './authorData.ts';

export interface SiteRouteConfig {
  id: PageId;
  path: string;
  label: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
}

export const DEFAULT_SITE_URL = 'https://www.abhishekmorkhade.in';

export const ALL_SITE_ROUTES: SiteRouteConfig[] = [
  { id: 'home', path: '/', label: 'Home', changefreq: 'weekly', priority: '1.0' },
  {
    id: 'about',
    path: '/about',
    label: 'About, Education & Parents',
    changefreq: 'monthly',
    priority: '0.95',
  },
  { id: 'books', path: '/books', label: 'Books & Novels', changefreq: 'weekly', priority: '0.95' },
  { id: 'gallery', path: '/gallery', label: 'Photo Gallery', changefreq: 'weekly', priority: '0.9' },
  { id: 'blogs', path: '/blogs', label: 'Blogs & Journal', changefreq: 'weekly', priority: '0.85' },
];

export const LEGAL_ROUTES: SiteRouteConfig[] = [
  { id: 'privacy', path: '/privacy', label: 'Privacy Policy', changefreq: 'monthly', priority: '0.4' },
  { id: 'terms', path: '/terms', label: 'Terms of Use', changefreq: 'monthly', priority: '0.4' },
];

const VALID_PAGE_IDS = new Set<string>([
  ...ALL_SITE_ROUTES.map((r) => r.id),
  ...LEGAL_ROUTES.map((r) => r.id),
]);

const ROUTE_ALIASES: Record<string, PageId> = {
  novellas: 'books',
  news: 'blogs',
  reviews: 'books',
  testimonials: 'books',
  extras: 'books',
  faq: 'about',
  education: 'about',
  parents: 'about',
  principles: 'about',
  contact: 'about',
  photos: 'gallery',
  activities: 'gallery',
  campaigns: 'home',
};

export function getPagePath(page: PageId): string {
  return page === 'home' ? '/' : `/${page}`;
}

export function getBookSlug(book: Pick<Book, 'id' | 'title'>): string {
  const slug = (book.title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || book.id;
}

export function getBookPath(book: Pick<Book, 'id' | 'title'>): string {
  return `/books/${getBookSlug(book)}`;
}

export function parseBookSlugFromPath(pathname: string, books: Book[]): Book | undefined {
  const cleanPath = (pathname || '/').split('?')[0].replace(/^\/+|\/+$/g, '').toLowerCase();
  if (!cleanPath.startsWith('books/')) return undefined;
  const slug = cleanPath.slice('books/'.length).trim();
  if (!slug) return undefined;
  return books.find((b) => getBookSlug(b) === slug || b.id.toLowerCase() === slug);
}

export function getBlogPostSlug(post: Pick<BlogPost, 'id' | 'title' | 'slug'>): string {
  if (post.slug && post.slug.trim()) {
    const cleanExplicit = post.slug
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (cleanExplicit) return cleanExplicit;
  }
  const slug = (post.title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || post.id;
}

export function getBlogPostPath(post: Pick<BlogPost, 'id' | 'title'>): string {
  return `/blogs/${getBlogPostSlug(post)}`;
}

export function parseBlogPostSlugFromPath(
  pathname: string,
  posts: BlogPost[] = []
): BlogPost | undefined {
  const cleanPath = (pathname || '/').split('?')[0].replace(/^\/+|\/+$/g, '').toLowerCase();
  if (!cleanPath.startsWith('blogs/')) return undefined;
  const slug = cleanPath.slice('blogs/'.length).trim();
  if (!slug) return undefined;
  return posts.find((p) => getBlogPostSlug(p) === slug || p.id.toLowerCase() === slug);
}

export function parsePathnamePage(pathname: string, hash = ''): PageId {
  const cleanPath = (pathname || '/').split('?')[0].replace(/^\/+|\/+$/g, '').toLowerCase();
  if (cleanPath) {
    if (cleanPath === 'books' || cleanPath.startsWith('books/')) {
      return 'books';
    }
    if (cleanPath === 'blogs' || cleanPath.startsWith('blogs/')) {
      return 'blogs';
    }
    if (VALID_PAGE_IDS.has(cleanPath)) {
      return cleanPath as PageId;
    }
    if (ROUTE_ALIASES[cleanPath]) {
      return ROUTE_ALIASES[cleanPath];
    }
  }
  const cleanHash = (hash || '').replace(/^#\/?/, '').replace(/\/+$/g, '').toLowerCase();
  if (cleanHash) {
    if (cleanHash === 'books' || cleanHash.startsWith('books/')) {
      return 'books';
    }
    if (cleanHash === 'blogs' || cleanHash.startsWith('blogs/')) {
      return 'blogs';
    }
    if (VALID_PAGE_IDS.has(cleanHash)) {
      return cleanHash as PageId;
    }
    if (ROUTE_ALIASES[cleanHash]) {
      return ROUTE_ALIASES[cleanHash];
    }
  }
  return 'home';
}

export function toIsoDateString(rawDate?: string): string | undefined {
  const trimmed = (rawDate || '').trim();
  if (!trimmed || /coming\s+soon|tbd|upcoming/i.test(trimmed)) return undefined;
  const isoMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoMatch) return isoMatch[1];
  if (/^\d{4}$/.test(trimmed)) return trimmed;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return undefined;
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const DEFAULT_PORTRAIT_FALLBACK = DEFAULT_AUTHOR_PORTRAIT_URL;

function normalizeUrl(
  url: string | undefined,
  baseUrl: string,
  fallbackPath = DEFAULT_PORTRAIT_FALLBACK
): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const trimmed = (url || '').trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
    return fallbackPath.startsWith('http')
      ? fallbackPath
      : `${cleanBase}${fallbackPath.startsWith('/') ? fallbackPath : `/${fallbackPath}`}`;
  }
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
  return `${cleanBase}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function truncateSeoText(
  text: string,
  maxLength: number,
  mode: 'sentence' | 'phrase' = 'sentence'
): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;

  if (mode === 'sentence') {
    const window = normalized.slice(0, maxLength);
    const sentenceMatches = [...window.matchAll(/[.!?](?=\s|$)/g)];
    const bestSentence = sentenceMatches[sentenceMatches.length - 1];
    if (bestSentence && bestSentence.index !== undefined && bestSentence.index >= maxLength * 0.45) {
      return window.slice(0, bestSentence.index + 1).trim();
    }
  }

  const slice = normalized.slice(0, maxLength);
  const lastSpace = slice.lastIndexOf(' ');
  let cutoff = (lastSpace > maxLength * 0.45 ? slice.slice(0, lastSpace) : slice)
    .replace(/[,:;.\-–—&\s]+$/, '')
    .trim();
  // Avoid ending on a dangling article, conjunction, or preposition
  cutoff = cutoff
    .replace(/\s+(?:and|or|of|to|in|for|the|a|an|with|by|at|on|from|into|is|as)$/i, '')
    .replace(/[,:;.\-–—&\s]+$/, '')
    .trim();
  if (mode === 'sentence' && cutoff && !/[.!?]$/.test(cutoff)) {
    return cutoff.length + 1 <= maxLength ? `${cutoff}.` : cutoff;
  }
  return cutoff;
}

function formatBookHeadingWithAuthor(bookTitle: string, authorName: string): string {
  const cleanTitle = bookTitle.trim();
  const cleanAuthor = authorName.trim();
  if (!cleanAuthor || cleanTitle.toLowerCase().includes(cleanAuthor.toLowerCase())) {
    return cleanTitle;
  }
  return `${cleanTitle} by ${cleanAuthor}`;
}

function formatAuthorImageTitle(title: string, authorName: string): string {
  const cleanTitle = title.trim();
  const cleanAuthor = authorName.trim();
  if (!cleanAuthor || cleanTitle.toLowerCase().includes(cleanAuthor.toLowerCase())) {
    return cleanTitle;
  }
  return `${cleanTitle} — ${cleanAuthor}`;
}

function normalizeAssetIdentity(assetUrl: string): string {
  return assetUrl
    .replace(/\/(?:[wsh]\d+[^/]*|p-k-no-nu)\/([^/?#]+)$/i, '/$1')
    .replace(/=[wsh]\d+[^/?#]*$/i, '');
}

export function getCleanBookTagline(book: Pick<Book, 'tagline'>): string {
  const raw = (book.tagline || '').trim();
  if (!raw || /^no\s+synopsis\s+provided\.?$/i.test(raw)) return '';
  return raw;
}

export function getCleanBookDescription(book: Book, authorName: string): string {
  const cleanTitle = book.title.trim();
  const meaningfulParagraphs = (book.synopsis || [])
    .map((p) => (p || '').trim())
    .filter((p) => p.length > 0 && !/^no\s+synopsis\s+provided\.?$/i.test(p));
  if (meaningfulParagraphs.length > 0) {
    return meaningfulParagraphs.join(' ');
  }
  const pubName = book.publisherInfo?.name?.trim() || 'Official Publisher';
  const cleanTaglineText = getCleanBookTagline(book);
  const cleanTagline = cleanTaglineText ? ` ${cleanTaglineText}` : '';
  const release = book.releaseDate?.trim() ? ` (${book.releaseDate.trim()})` : '';
  return `${cleanTitle} is a ${book.genre || 'fiction'} book by ${authorName.trim()}, published by ${pubName}${release}.${cleanTagline}`.trim();
}

export interface AuthorProfileLinkItem {
  id: string;
  label: string;
  url: string;
  kind: 'social' | 'authority';
}

const TRACKING_QUERY_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'fbclid',
  'gclid',
  'igshid',
  'ref',
  'ref_',
  'shoppingportalenabled',
  'dib',
  'dib_tag',
  'qid',
  'sr',
  'lv',
  'bestformat',
  'social_share',
  'channelid',
  'plpredirect',
  'lid',
  'marketplace',
  'otracker',
  'fm',
  'iid',
  'ppt',
  'ppn',
  'ssid',
  'qh',
  'ov_redirect',
  'srno',
  'store',
  'client',
  'hs',
  'sa',
  'sca_esv',
  'sxsrf',
  'ved',
  'biw',
  'bih',
  'dpr',
]);

export function normalizeProfileUrl(raw?: string): string {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  if (!trimmed) return '';
  if (/^(?:javascript|vbscript|data):/i.test(trimmed)) return '';
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed.replace(/^\/+/, '')}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    const hostname = parsed.hostname.toLowerCase();
    if (hostname.includes('google.') && parsed.pathname === '/search') {
      const q = parsed.searchParams.get('q');
      const udm = parsed.searchParams.get('udm');
      parsed.search = '';
      if (udm) parsed.searchParams.set('udm', udm);
      if (q) {
        const cleanedQuery = q.replace(/\s+"/g, '"').replace(/\s+/g, ' ').trim();
        parsed.searchParams.set('q', cleanedQuery);
      }
    } else {
      for (const key of Array.from(parsed.searchParams.keys())) {
        if (TRACKING_QUERY_PARAMS.has(key.toLowerCase())) {
          parsed.searchParams.delete(key);
        }
      }
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

export function buildAuthorProfileLinks(author: AuthorProfile): AuthorProfileLinkItem[] {
  const socialEntries: Array<{ id: string; label: string; raw?: string }> = [
    { id: 'social-instagram', label: 'Instagram', raw: author.socials.instagram },
    { id: 'social-tiktok', label: 'TikTok', raw: author.socials.tiktok },
    { id: 'social-goodreads', label: 'Goodreads', raw: author.socials.goodreads },
    { id: 'social-facebook', label: 'Facebook', raw: author.socials.facebook },
    { id: 'social-linkedin', label: 'LinkedIn', raw: author.socials.linkedin },
    { id: 'social-imdb', label: 'IMDb', raw: author.socials.imdb },
    { id: 'social-spotify', label: 'Spotify', raw: author.socials.spotify },
  ];

  const items: AuthorProfileLinkItem[] = [];
  const seenUrls = new Set<string>();

  for (const entry of socialEntries) {
    const url = normalizeProfileUrl(entry.raw);
    if (url && !seenUrls.has(url)) {
      seenUrls.add(url);
      items.push({ id: entry.id, label: entry.label, url, kind: 'social' });
    }
  }

  for (const auth of author.authorityLinks || []) {
    const label = (auth.label || '').trim();
    const url = normalizeProfileUrl(auth.url);
    if (label && url && !seenUrls.has(url)) {
      seenUrls.add(url);
      items.push({ id: auth.id, label, url, kind: 'authority' });
    }
  }

  return items;
}

function buildAuthorSameAsLinks(siteData: SiteData): string[] {
  const { author } = siteData;
  return Array.from(new Set(buildAuthorProfileLinks(author).map((item) => item.url)));
}

const VERIFIED_LOCAL_IMAGE_META: Record<
  string,
  { width: number; height: number; encodingFormat: string }
> = {
  '/images/abhishek-morkhade-official-portrait.jpg': {
    width: 928,
    height: 1152,
    encodingFormat: 'image/jpeg',
  },
  '/images/abhishek-morkhade-side-profile.jpg': {
    width: 928,
    height: 1152,
    encodingFormat: 'image/jpeg',
  },
  '/images/abhishek-morkhade-studio-portrait.jpg': {
    width: 928,
    height: 1152,
    encodingFormat: 'image/jpeg',
  },
};

function getVerifiedImageMeta(
  url: string
): { width: number; height: number; encodingFormat: string } | undefined {
  if (!url) return undefined;
  try {
    const pathname = url.startsWith('http') ? new URL(url).pathname : url.split('?')[0];
    return VERIFIED_LOCAL_IMAGE_META[pathname];
  } catch {
    return VERIFIED_LOCAL_IMAGE_META[url.split('?')[0]];
  }
}

export interface AuthorEntityIdentifier {
  '@type': 'PropertyValue';
  propertyID: string;
  value: string;
}

export function buildAuthorEntityIdentifiers(author: AuthorProfile): AuthorEntityIdentifier[] {
  const identifiers: AuthorEntityIdentifier[] = [];
  const seen = new Set<string>();
  const addId = (propertyID: string, value: string | undefined) => {
    const clean = (value || '').trim();
    if (!clean) return;
    const key = `${propertyID.toLowerCase()}:${clean.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    identifiers.push({ '@type': 'PropertyValue', propertyID, value: clean });
  };

  for (const link of buildAuthorProfileLinks(author)) {
    const url = link.url;
    const imdbMatch = url.match(/imdb\.com\/name\/(nm\d+)/i);
    if (imdbMatch) addId('IMDb', imdbMatch[1]);
    const olMatch = url.match(/openlibrary\.org\/authors\/(OL[A-Z0-9]+)/i);
    if (olMatch) addId('Open Library', olMatch[1]);
    const grMatch = url.match(/goodreads\.com\/author\/show\/(\d+)/i);
    if (grMatch) addId('Goodreads', grMatch[1]);
    const amzMatch = url.match(/amazon\.[^/]+\/.*\/author\/([A-Z0-9]{10})/i);
    if (amzMatch) addId('Amazon Author', amzMatch[1]);
    const ltMatch = url.match(/librarything\.com\/a\/(\d+)/i);
    if (ltMatch) addId('LibraryThing', ltMatch[1]);
    const wdMatch = url.match(/wikidata\.org\/wiki\/(Q\d+)/i);
    if (wdMatch) addId('Wikidata', wdMatch[1]);
  }
  return identifiers;
}

const FLAGSHIP_BOOK_IDS = ['the-love-hypothesis', 'love-on-the-brain', 'book-1796020888455'];

export function resolveBlogConnectedBooks(
  post: BlogPost,
  books: Book[],
  limit = 3
): Book[] {
  if (!books || books.length === 0) return [];
  const bookMap = new Map(books.map((b) => [b.id, b]));
  const picked: Book[] = [];
  const seenIds = new Set<string>();

  const pushBook = (b: Book | undefined) => {
    if (b && !seenIds.has(b.id) && picked.length < limit) {
      seenIds.add(b.id);
      picked.push(b);
    }
  };

  // 1. Explicit relatedBookIds linked to the blog post (strictly honored when provided)
  for (const id of post.relatedBookIds || []) {
    pushBook(bookMap.get(id));
  }
  if ((post.relatedBookIds || []).length > 0 && picked.length > 0) {
    return picked;
  }

  // 2. Contextual title matches in headline, excerpt, or article paragraphs
  if (picked.length < limit) {
    const postCorpus = [post.title, post.excerpt, ...(post.content || [])].join(' ').toLowerCase();
    for (const book of books) {
      const cleanTitle = book.title.trim().toLowerCase();
      const shortMatch = cleanTitle.replace(/^penguin's\s*-\s*/i, '').replace(/\s+by\s+.+$/i, '').trim();
      if (
        (cleanTitle.length >= 4 && postCorpus.includes(cleanTitle)) ||
        (shortMatch.length >= 4 && postCorpus.includes(shortMatch))
      ) {
        pushBook(book);
      }
    }
  }

  // 3. Flagship 3-book showcase fallback when no explicit books were linked
  if (picked.length < limit) {
    for (const flagId of FLAGSHIP_BOOK_IDS) {
      pushBook(bookMap.get(flagId));
    }
  }

  if (picked.length < limit) {
    for (const book of books) {
      pushBook(book);
    }
  }

  return picked;
}

export function resolveBookConnectedPosts(
  book: Book,
  blogPosts: BlogPost[] = [],
  allBooks: Book[] = []
): BlogPost[] {
  return blogPosts.filter((post) =>
    resolveBlogConnectedBooks(post, allBooks.length > 0 ? allBooks : [book], 3).some(
      (b) => b.id === book.id
    )
  );
}

export interface ResolvedBacklinkItem {
  label: string;
  url: string;
  kind: 'internal' | 'retailer' | 'publisher' | 'authority';
}

export function resolveBlogBacklinks(
  post: BlogPost,
  connectedBooks: Book[],
  author: AuthorProfile,
  baseUrl = ''
): ResolvedBacklinkItem[] {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const items: ResolvedBacklinkItem[] = [];
  const seen = new Set<string>();

  const addLink = (
    label: string,
    rawUrl: string | undefined,
    kind: ResolvedBacklinkItem['kind']
  ) => {
    const cleanLabel = (label || '').trim();
    const trimmedUrl = (rawUrl || '').trim();
    if (!cleanLabel || !trimmedUrl) return;
    const isRelative = trimmedUrl.startsWith('/');
    const resolvedUrl = isRelative
      ? cleanBase
        ? `${cleanBase}${trimmedUrl}`
        : trimmedUrl
      : normalizeProfileUrl(trimmedUrl);
    if (!resolvedUrl || seen.has(resolvedUrl)) return;
    seen.add(resolvedUrl);
    items.push({ label: cleanLabel, url: resolvedUrl, kind });
  };

  // 1. Internal canonical book page backlinks
  for (const book of connectedBooks) {
    addLink(`${book.title.trim()} — Book & Reviews`, getBookPath(book), 'internal');
  }

  // 2. Explicit curated backlinks saved on the post
  for (const bl of post.backlinks || []) {
    addLink(bl.label, bl.url, bl.kind || 'authority');
  }

  // 3. Connected book retailer & publisher backlinks
  for (const book of connectedBooks) {
    const shortTitle = book.title
      .trim()
      .replace(/^penguin's\s*-\s*/i, '')
      .replace(/\s+by\s+.+$/i, '')
      .trim();
    for (const buy of book.buyLinks || []) {
      addLink(`${shortTitle} — ${buy.retailer.trim()}`, buy.url, 'retailer');
    }
    if (book.publisherInfo?.url && book.publisherInfo?.name) {
      addLink(`${book.publisherInfo.name.trim()} (${shortTitle})`, book.publisherInfo.url, 'publisher');
    }
  }

  // 4. Author official social & authority backlinks (Amazon Author, Goodreads, Google Books, IMDb)
  for (const profileLink of buildAuthorProfileLinks(author)) {
    addLink(`${author.name} — ${profileLink.label}`, profileLink.url, 'authority');
  }

  return items;
}

export interface AuthorKnowledgeSummary {
  topics: string[];
  publishers: string[];
  languages: string[];
}

export function buildAuthorTopicsAndPublishers(siteData: {
  author: AuthorProfile;
  books: SiteData['books'];
}): AuthorKnowledgeSummary {
  const { author, books } = siteData;
  const customTopics = (author.knownForTopics || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const genreFact = (author.fastFacts || [])
    .find((f) => /genre|topic|beat/i.test(f.label))
    ?.value.split(',')
    .map((s) => s.trim())
    .filter(Boolean) || [];
  const bookGenres = books.map((b) => b.genre?.trim()).filter(Boolean) as string[];

  const normalizeTopic = (raw: string) =>
    raw.replace(/\s*\/\s*/g, ' ').replace(/\s+/g, ' ').trim();
  const topics = Array.from(
    new Set(
      [...customTopics, ...bookGenres, ...genreFact, 'Fiction', 'Creative Writing']
        .map(normalizeTopic)
        .filter(Boolean)
    )
  );

  const publishers = Array.from(
    new Set(books.map((b) => b.publisherInfo?.name?.trim()).filter(Boolean) as string[])
  );

  const rawLangs = (author.languages || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const languages = rawLangs.length > 0 ? Array.from(new Set(rawLangs)) : ['English'];

  return { topics, publishers, languages };
}

export interface KnowledgeFaqEntry {
  id: string;
  question: string;
  answer: string;
}

export function selectRepresentativeReviews(
  list: SiteData['reviews'] | undefined,
  limit: number
): SiteData['reviews'] {
  if (!list || list.length <= limit) return list || [];
  const buckets: Record<number, SiteData['reviews']> = { 5: [], 4: [], 3: [], 2: [], 1: [] };
  for (const r of list) {
    const s = Math.min(5, Math.max(1, Math.round(r.rating)));
    buckets[s].push(r);
  }
  const picked: SiteData['reviews'] = [];
  const seen = new Set<string>();
  const tiers = [5, 4, 3, 2, 1];
  let idx = 0;
  while (picked.length < limit) {
    let addedInPass = false;
    for (const tier of tiers) {
      const candidate = buckets[tier][idx];
      if (candidate && !seen.has(candidate.id)) {
        seen.add(candidate.id);
        picked.push(candidate);
        addedInPass = true;
        if (picked.length >= limit) break;
      }
    }
    if (!addedInPass) break;
    idx += 1;
  }
  return picked;
}

export interface StructuredPostalAddress {
  '@type': 'PostalAddress';
  addressLocality?: string;
  addressRegion?: string;
  addressCountry?: string;
}

const KNOWN_INDIAN_REGIONS = new Set([
  'maharashtra',
  'delhi',
  'new delhi',
  'karnataka',
  'tamil nadu',
  'telangana',
  'kerala',
  'gujarat',
  'rajasthan',
  'uttar pradesh',
  'madhya pradesh',
  'west bengal',
  'punjab',
  'haryana',
  'bihar',
  'odisha',
  'assam',
  'goa',
  'uttarakhand',
  'himachal pradesh',
  'jharkhand',
  'chhattisgarh',
  'andhra pradesh',
  'mumbai',
  'pune',
  'wardha',
  'shegaon',
  'bengaluru',
  'bangalore',
  'hyderabad',
  'chennai',
  'kolkata',
]);

export function buildPostalAddressFromLocation(
  rawLocation?: string,
  defaultCountry?: string
): StructuredPostalAddress | undefined {
  const parts = (rawLocation || '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return undefined;

  const isIndiaName = (value: string) => /^(india|in)$/i.test(value);
  const inferCountry = (items: string[]): string | undefined => {
    if (items.some(isIndiaName)) return 'IN';
    if (items.some((p) => KNOWN_INDIAN_REGIONS.has(p.toLowerCase()))) return 'IN';
    if (defaultCountry) return defaultCountry;
    return undefined;
  };

  if (parts.length >= 3) {
    const last = parts[parts.length - 1];
    return {
      '@type': 'PostalAddress',
      addressLocality: parts[0],
      addressRegion: parts[1],
      addressCountry: isIndiaName(last) ? 'IN' : last,
    };
  }

  if (parts.length === 2) {
    if (isIndiaName(parts[1])) {
      return {
        '@type': 'PostalAddress',
        addressRegion: parts[0],
        addressCountry: 'IN',
      };
    }
    const inferred = inferCountry(parts);
    return {
      '@type': 'PostalAddress',
      addressLocality: parts[0],
      addressRegion: parts[1],
      ...(inferred ? { addressCountry: inferred } : {}),
    };
  }

  if (isIndiaName(parts[0])) {
    return {
      '@type': 'PostalAddress',
      addressCountry: 'IN',
    };
  }

  const inferred = inferCountry(parts);
  return {
    '@type': 'PostalAddress',
    addressLocality: parts[0],
    ...(inferred ? { addressCountry: inferred } : {}),
  };
}

function isSiblingFamilyLocation(author: AuthorProfile): boolean {
  const rawFamilyLoc = author.parents?.familyLocation?.trim() || '';
  const familyNote = author.parents?.familyNote || '';
  return (
    Boolean(rawFamilyLoc) &&
    /sibling/i.test(familyNote) &&
    familyNote.toLowerCase().includes(rawFamilyLoc.toLowerCase())
  );
}

export function resolveAuthorHomeLocation(siteData: {
  author: AuthorProfile;
  contactSettings?: { location?: string };
}): string {
  const { author, contactSettings } = siteData;
  const rawFamilyLoc = author.parents?.familyLocation?.trim() || '';
  const isSibling = isSiblingFamilyLocation(author);
  const contactLoc = contactSettings?.location?.trim() || '';
  return !isSibling && rawFamilyLoc ? rawFamilyLoc : contactLoc || author.birthPlace?.trim() || '';
}

export function buildAuthorKnowledgeFaqs(siteData: {
  author: AuthorProfile;
  books: SiteData['books'];
  contactSettings?: { location?: string };
}): KnowledgeFaqEntry[] {
  const { author, books } = siteData;
  const { topics, publishers, languages } = buildAuthorTopicsAndPublishers(siteData);
  const jobTitles = buildJobTitles(siteData);
  const faqs: KnowledgeFaqEntry[] = [];

  faqs.push({
    id: 'faq-auto-who',
    question: `Who is ${author.name}?`,
    answer: `${author.name} is ${author.nationality ? `an ${author.nationality} ` : 'an '}${jobTitles.join(', ')}${author.subtitle ? ` (${author.subtitle})` : ''}. ${author.shortBio}`.trim(),
  });

  if (books.length > 0) {
    const bookList = books
      .slice(0, 6)
      .map((b) => {
        const pub = b.publisherInfo?.name ? ` (${b.publisherInfo.name})` : '';
        return `${b.title}${pub}`;
      })
      .join(', ');
    faqs.push({
      id: 'faq-auto-books',
      question: `What books has ${author.name} written?`,
      answer: `${author.name}'s published works include ${bookList}, spanning ${topics.slice(0, 5).join(', ')}${publishers.length > 0 ? ` with publishers including ${publishers.join(', ')}` : ''} in ${languages.join(', ')}.`,
    });
  }

  const validEdu = (author.education || []).filter((e) => e.institution?.trim());
  if (validEdu.length > 0) {
    const eduText = validEdu
      .map((e) =>
        [
          [e.degree, e.field].filter(Boolean).join(' in '),
          e.institution,
          e.location,
          e.year ? `(${e.year})` : '',
        ]
          .filter(Boolean)
          .join(', ')
      )
      .join('; ');
    faqs.push({
      id: 'faq-auto-edu',
      question: `Where did ${author.name} study?`,
      answer: `${author.name}'s academic background includes ${eduText}.`,
    });
  }

  const father = author.parents?.fatherName?.trim();
  const mother = author.parents?.motherName?.trim();
  const birthPlace = author.birthPlace?.trim();
  const homeLocation = resolveAuthorHomeLocation(siteData);
  if (father || mother || birthPlace || homeLocation) {
    const parts = [
      father ? `Father: ${father}` : '',
      mother ? `Mother: ${mother}` : '',
      birthPlace ? `Birthplace: ${birthPlace}` : '',
      homeLocation && homeLocation.toLowerCase() !== (birthPlace || '').toLowerCase()
        ? `Based in: ${homeLocation}`
        : '',
      author.nationality?.trim() ? `Nationality: ${author.nationality.trim()}` : '',
    ].filter(Boolean);
    faqs.push({
      id: 'faq-auto-parents',
      question: `Who are ${author.name}'s parents and where is ${author.name} from?`,
      answer: `${parts.join('. ')}.`,
    });
  }

  const profiles = buildAuthorProfileLinks(author);
  if (profiles.length > 0) {
    faqs.push({
      id: 'faq-auto-profiles',
      question: `Where can readers find ${author.name}'s official profiles?`,
      answer: `Verified official profiles for ${author.name} include ${profiles.map((p) => p.label).join(', ')}.`,
    });
  }

  return faqs;
}

export function resolveAuthorFaqs(siteData: {
  author: AuthorProfile;
  books: SiteData['books'];
  contactSettings?: { location?: string };
}): KnowledgeFaqEntry[] {
  if (Array.isArray(siteData.author.knowledgeFaqs)) {
    return siteData.author.knowledgeFaqs.map((faq, idx) => ({
      id: faq.id || `faq-custom-${idx + 1}`,
      question: faq.question || '',
      answer: faq.answer || '',
    }));
  }
  return buildAuthorKnowledgeFaqs(siteData);
}

function buildJobTitles(siteData: { author: AuthorProfile }): string[] {
  const { author } = siteData;
  const occFact = (author.fastFacts || []).find(
    (f) => f.label.trim().toLowerCase() === 'occupation'
  );
  if (occFact && occFact.value.trim()) {
    const parts = occFact.value
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length > 0) return parts;
  }
  return ['Author', 'Novelist'];
}

/**
 * Generates comprehensive Schema.org JSON-LD structured data
 * optimized for Google Knowledge Graph, Author Knowledge Panels (with Education, Parents, & Photos),
 * Rich Book Snippets, and Clean-URL SERP Breadcrumbs.
 */
export function generateSchemaGraph(
  siteData: SiteData,
  appUrl = '',
  activePage: PageId = 'home',
  focusedBookId?: string,
  focusedPostId?: string
): object {
  const { author, books, blogPosts } = siteData;
  const rawBase =
    appUrl ||
    (typeof window !== 'undefined' ? window.location.origin : DEFAULT_SITE_URL);
  const baseUrl = rawBase.replace(/\/+$/, '');
  const homeUrl = `${baseUrl}/`;
  const focusedBook =
    activePage === 'books' && focusedBookId
      ? books.find((b) => b.id === focusedBookId)
      : undefined;
  const focusedPost =
    activePage === 'blogs' && focusedPostId
      ? (blogPosts || []).find((p) => p.id === focusedPostId)
      : undefined;
  const meta = getSeoMetadata(siteData, activePage, baseUrl, focusedBook?.id, focusedPost?.id);
  const pagePath = focusedBook
    ? getBookPath(focusedBook)
    : focusedPost
    ? getBlogPostPath(focusedPost)
    : getPagePath(activePage);
  const canonicalUrl = `${baseUrl}${pagePath === '/' ? '/' : pagePath}`;

  const portraitUrl = normalizeUrl(author.photoUrl, baseUrl);
  const rawHeroImg = siteData.hero?.heroImage?.trim() || '';
  const hasUsableHeroImg =
    Boolean(rawHeroImg) && !rawHeroImg.startsWith('data:') && !rawHeroImg.startsWith('blob:');
  const heroUrl = hasUsableHeroImg ? normalizeUrl(rawHeroImg, baseUrl) : portraitUrl;

  const copyrightNotice = `© ${new Date().getFullYear()} ${author.name}`;
  const imageLicenseUrl = `${baseUrl}/terms`;
  const acquireLicensePageUrl = `${baseUrl}/terms`;
  const creatorPersonRef = {
    '@type': 'Person',
    '@id': `${baseUrl}/#author`,
    name: author.name,
  };

  const heroAltDesc = buildHeroImageAlt({
    authorName: author.name,
    heroImageCaption: siteData.hero?.heroImageCaption,
    authorPhotoCaption: author.photoCaption,
    heroImage: siteData.hero?.heroImage || author.photoUrl,
    heroImageFileName: siteData.hero?.heroImageFileName,
    subtitle: author.subtitle,
  });

  const portraitThumbnailUrl = optimizeImageDeliveryUrl(portraitUrl, 640);
  const portraitMeta = getVerifiedImageMeta(portraitUrl);
  const portraitImageObject = {
    '@type': 'ImageObject',
    '@id': `${baseUrl}/#author-portrait`,
    url: portraitUrl,
    contentUrl: portraitUrl,
    ...(portraitMeta
      ? {
          width: portraitMeta.width,
          height: portraitMeta.height,
          encodingFormat: portraitMeta.encodingFormat,
        }
      : {}),
    ...(portraitThumbnailUrl && portraitThumbnailUrl !== portraitUrl
      ? { thumbnailUrl: portraitThumbnailUrl }
      : {}),
    name: `${author.name} Official Portrait`,
    caption: author.photoCaption || `Official photograph of ${author.name}`,
    description: heroAltDesc,
    creditText: author.name,
    copyrightNotice,
    license: imageLicenseUrl,
    acquireLicensePage: acquireLicensePageUrl,
    representativeOfPage: true,
    creator: creatorPersonRef,
    author: creatorPersonRef,
  };

  const heroThumbnailUrl = optimizeImageDeliveryUrl(heroUrl, 640);
  const heroMeta = getVerifiedImageMeta(heroUrl);
  const heroImageObject =
    hasUsableHeroImg && normalizeAssetIdentity(heroUrl) !== normalizeAssetIdentity(portraitUrl)
      ? {
          '@type': 'ImageObject',
          '@id': `${baseUrl}/#author-hero`,
          url: heroUrl,
          contentUrl: heroUrl,
          ...(heroMeta
            ? {
                width: heroMeta.width,
                height: heroMeta.height,
                encodingFormat: heroMeta.encodingFormat,
              }
            : {}),
          ...(heroThumbnailUrl && heroThumbnailUrl !== heroUrl
            ? { thumbnailUrl: heroThumbnailUrl }
            : {}),
          name: `${author.name} Showcase Portrait`,
          caption: siteData.hero?.heroImageCaption || `Author showcase photograph of ${author.name}`,
          description: heroAltDesc,
          creditText: author.name,
          copyrightNotice,
          license: imageLicenseUrl,
          acquireLicensePage: acquireLicensePageUrl,
          creator: creatorPersonRef,
          author: creatorPersonRef,
        }
      : null;

  const galleryImageObjects = (siteData.gallery || [])
    .filter((g) => Boolean(g.imageUrl && g.imageUrl.trim() && !g.imageUrl.trim().startsWith('data:')))
    .map((g) => {
      const imgUrl = normalizeUrl(g.imageUrl, baseUrl);
      const imgMeta = getVerifiedImageMeta(imgUrl);
      const thumbUrl = optimizeImageDeliveryUrl(imgUrl, 480);
      const galDesc = buildGalleryImageAlt({
        title: g.title,
        caption: g.caption,
        authorName: author.name,
        category: g.category,
        date: g.date,
        imageUrl: g.imageUrl,
        imageFileName: g.imageFileName,
      });
      const isoDate = toIsoDateString(g.date);
      return {
        '@type': 'ImageObject',
        '@id': `${baseUrl}/gallery#${g.id}`,
        url: imgUrl,
        contentUrl: imgUrl,
        ...(imgMeta
          ? {
              width: imgMeta.width,
              height: imgMeta.height,
              encodingFormat: imgMeta.encodingFormat,
            }
          : {}),
        ...(thumbUrl && thumbUrl !== imgUrl ? { thumbnailUrl: thumbUrl } : {}),
        name: formatAuthorImageTitle(g.title, author.name),
        caption: g.caption || `${g.title} (${author.name})`,
        description: galDesc,
        creditText: author.name,
        copyrightNotice,
        license: imageLicenseUrl,
        acquireLicensePage: acquireLicensePageUrl,
        ...(isoDate ? { datePublished: isoDate } : {}),
        creator: creatorPersonRef,
        author: creatorPersonRef,
      };
    });

  // Deduplicate Person.image by canonical asset URL and map duplicates to their primary @id
  const canonicalImageIdByAsset = new Map<string, string>();
  const personImageObjects = [
    portraitImageObject,
    ...(heroImageObject ? [heroImageObject] : []),
    ...galleryImageObjects,
  ].filter((img) => {
    const key = normalizeAssetIdentity(img.contentUrl || img.url);
    if (canonicalImageIdByAsset.has(key)) return false;
    canonicalImageIdByAsset.set(key, img['@id']);
    return true;
  });
  const resolveCanonicalGalleryId = (g: { '@id': string; contentUrl: string; url: string }) =>
    canonicalImageIdByAsset.get(normalizeAssetIdentity(g.contentUrl || g.url)) || g['@id'];

  const defaultCountry = /india|indian/i.test(author.nationality || '') ? 'IN' : undefined;

  const alumniOfNodes = (author.education || [])
    .filter((edu) => Boolean(edu.institution && edu.institution.trim()))
    .map((edu) => {
      const eduUrl = normalizeProfileUrl(edu.url);
      const eduAddress = buildPostalAddressFromLocation(edu.location, defaultCountry);
      return {
        '@type': 'EducationalOrganization',
        name: edu.institution.trim(),
        ...(eduUrl ? { url: eduUrl } : {}),
        ...(eduAddress ? { address: eduAddress } : {}),
        ...(edu.degree || edu.field || edu.year
          ? {
              description: [edu.degree, edu.field, edu.year]
                .map((s) => s?.trim())
                .filter(Boolean)
                .join(' · '),
            }
          : {}),
      };
    });

  const parentNodes = [author.parents?.fatherName, author.parents?.motherName]
    .map((n) => (typeof n === 'string' ? n.trim() : ''))
    .filter(Boolean)
    .map((name) => ({
      '@type': 'Person',
      name,
    }));

  const sameAsLinks = buildAuthorSameAsLinks(siteData);
  const jobTitles = buildJobTitles(siteData);
  const { topics, languages } = buildAuthorTopicsAndPublishers(siteData);
  const contactEmail = siteData.contactSettings?.email?.trim() || '';
  const authorRef = {
    '@type': 'Person',
    '@id': `${baseUrl}/#author`,
    name: author.name.trim(),
  };

  const rawFamilyLoc = author.parents?.familyLocation?.trim() || '';
  const isSiblingEntry = isSiblingFamilyLocation(author);
  const siblingNodes = isSiblingEntry
    ? [{ '@type': 'Person', name: rawFamilyLoc }]
    : [];
  const resolvedHomeLocation = resolveAuthorHomeLocation(siteData);
  const birthPlaceAddress = buildPostalAddressFromLocation(author.birthPlace, defaultCountry);
  const homeLocationAddress = buildPostalAddressFromLocation(resolvedHomeLocation, defaultCountry);

  const credentialNodes = (author.education || [])
    .filter((edu) => Boolean(edu.degree?.trim() && edu.institution?.trim()))
    .map((edu) => {
      const eduUrl = normalizeProfileUrl(edu.url);
      const eduAddress = buildPostalAddressFromLocation(edu.location, defaultCountry);
      const credName = [edu.degree?.trim(), edu.field?.trim() ? `in ${edu.field.trim()}` : '']
        .filter(Boolean)
        .join(' ');
      return {
        '@type': 'EducationalOccupationalCredential',
        name: credName,
        credentialCategory: 'degree',
        recognizedBy: {
          '@type': 'EducationalOrganization',
          name: edu.institution.trim(),
          ...(eduUrl ? { url: eduUrl } : {}),
          ...(eduAddress ? { address: eduAddress } : {}),
        },
      };
    });

  const entityIdentifiers = buildAuthorEntityIdentifiers(author);
  const modifiedIso =
    typeof siteData.updatedAt === 'number' && Number.isFinite(siteData.updatedAt) && siteData.updatedAt > 0
      ? new Date(siteData.updatedAt).toISOString().split('T')[0]
      : undefined;

  const authorPerson = {
    '@type': 'Person',
    '@id': `${baseUrl}/#author`,
    name: author.name,
    alternateName: [`${author.name} (Author)`],
    ...(entityIdentifiers.length > 0 ? { identifier: entityIdentifiers } : {}),
    jobTitle: jobTitles,
    description: author.shortBio,
    image: personImageObjects,
    url: homeUrl,
    ...(contactEmail
      ? {
          email: `mailto:${contactEmail}`,
          contactPoint: {
            '@type': 'ContactPoint',
            contactType: 'editorial and press inquiries',
            email: contactEmail,
            availableLanguage: languages,
          },
        }
      : {}),
    mainEntityOfPage: {
      '@id': `${baseUrl}/about#profile`,
    },
    ...(author.birthPlace?.trim()
      ? {
          birthPlace: {
            '@type': 'Place',
            name: author.birthPlace.trim(),
            ...(birthPlaceAddress ? { address: birthPlaceAddress } : {}),
          },
        }
      : {}),
    ...(resolvedHomeLocation
      ? {
          homeLocation: {
            '@type': 'Place',
            name: resolvedHomeLocation,
            ...(homeLocationAddress ? { address: homeLocationAddress } : {}),
          },
        }
      : {}),
    ...(author.nationality?.trim() ? { nationality: author.nationality.trim() } : {}),
    ...(author.awards?.trim() ? { award: author.awards.trim() } : {}),
    knowsLanguage: languages,
    ...(alumniOfNodes.length > 0 ? { alumniOf: alumniOfNodes } : {}),
    ...(credentialNodes.length > 0 ? { hasCredential: credentialNodes } : {}),
    ...(parentNodes.length > 0 ? { parent: parentNodes } : {}),
    ...(siblingNodes.length > 0 ? { sibling: siblingNodes } : {}),
    ...(sameAsLinks.length > 0 ? { sameAs: sameAsLinks } : {}),
    knowsAbout: topics,
    hasOccupation: {
      '@type': 'Occupation',
      name: jobTitles.join(', '),
      occupationalCategory: '27-3043.00',
    },
    workExample: books.map((b) => ({
      '@type': 'Book',
      '@id': `${baseUrl}/#book-${b.id}`,
      name: b.title.trim(),
      url: `${baseUrl}${getBookPath(b)}`,
      author: authorRef,
    })),
  };

  const profilePage = {
    '@type': 'ProfilePage',
    '@id': `${baseUrl}/about#profile`,
    url: `${baseUrl}/about`,
    name: `About ${author.name} | Biography, Education & Parents`,
    ...(modifiedIso ? { dateModified: modifiedIso } : {}),
    mainEntity: {
      '@id': `${baseUrl}/#author`,
    },
    isPartOf: {
      '@id': `${baseUrl}/#website`,
    },
    inLanguage: 'en-US',
  };

  const webSite = {
    '@type': 'WebSite',
    '@id': `${baseUrl}/#website`,
    url: homeUrl,
    name: `${author.name} | Official Author Website`,
    description: `${author.subtitle ? `${author.subtitle} — ` : ''}${author.name}. Official author website featuring books, biography, education, family background, photo gallery, and blogs.`,
    publisher: authorRef,
    mainEntity: {
      '@id': `${baseUrl}/#author`,
    },
    ...(books.length > 0
      ? {
          about: books.map((b) => ({
            '@id': `${baseUrl}/#book-${b.id}`,
          })),
        }
      : {}),
    inLanguage: 'en-US',
  };

  const breadcrumbItems = ALL_SITE_ROUTES.map((route, idx) => ({
    '@type': 'ListItem',
    position: idx + 1,
    name: route.label,
    item: `${baseUrl}${route.path === '/' ? '/' : route.path}`,
  }));
  if (focusedBook) {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: breadcrumbItems.length + 1,
      name: focusedBook.title.trim(),
      item: `${baseUrl}${getBookPath(focusedBook)}`,
    });
  } else if (focusedPost) {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: breadcrumbItems.length + 1,
      name: focusedPost.title.trim(),
      item: `${baseUrl}${getBlogPostPath(focusedPost)}`,
    });
  }

  const breadcrumbList = {
    '@type': 'BreadcrumbList',
    '@id': `${baseUrl}/#breadcrumbs`,
    itemListElement: breadcrumbItems,
  };

  const focusedBookCoverUrl = focusedBook
    ? normalizeUrl(
        focusedBook.coverImage,
        baseUrl,
        DEFAULT_BOOK_COVER_URL
      )
    : '';
  const focusedPostConnectedBooks = focusedPost
    ? resolveBlogConnectedBooks(focusedPost, books, 3)
    : [];
  const focusedPostImageUrl = focusedPost
    ? normalizeUrl(
        focusedPost.coverImage || focusedPostConnectedBooks[0]?.coverImage || author.photoUrl,
        baseUrl,
        DEFAULT_BOOK_COVER_URL
      )
    : '';

  const currentWebPage = {
    '@type': focusedBook
      ? 'WebPage'
      : focusedPost
      ? 'WebPage'
      : activePage === 'about'
      ? 'AboutPage'
      : activePage === 'books'
      ? 'CollectionPage'
      : activePage === 'gallery'
      ? 'ImageGallery'
      : activePage === 'blogs'
      ? 'Blog'
      : activePage === 'home'
      ? ['WebPage', 'ProfilePage']
      : 'WebPage',
    '@id': `${canonicalUrl}#webpage`,
    url: canonicalUrl,
    name: meta.title,
    description: meta.description,
    ...(modifiedIso ? { dateModified: modifiedIso } : {}),
    primaryImageOfPage: focusedBook
      ? {
          '@type': 'ImageObject',
          url: focusedBookCoverUrl,
          contentUrl: focusedBookCoverUrl,
          name: `${focusedBook.title.trim()} Book Cover`,
          creditText:
            [focusedBook.publisherInfo?.name?.trim(), author.name].filter(Boolean).join(' / ') ||
            author.name,
          copyrightNotice,
          license: imageLicenseUrl,
          acquireLicensePage: acquireLicensePageUrl,
          creator: creatorPersonRef,
          author: creatorPersonRef,
        }
      : focusedPost
      ? {
          '@type': 'ImageObject',
          url: focusedPostImageUrl,
          contentUrl: focusedPostImageUrl,
          name: focusedPost.title.trim(),
          creditText: author.name,
          copyrightNotice,
          license: imageLicenseUrl,
          acquireLicensePage: acquireLicensePageUrl,
          creator: creatorPersonRef,
          author: creatorPersonRef,
        }
      : activePage === 'gallery' && galleryImageObjects.length > 0
      ? { '@id': galleryImageObjects[0]['@id'] }
      : { '@id': portraitImageObject['@id'] },
    ...(focusedBook
      ? {
          mainEntity: { '@id': `${baseUrl}/#book-${focusedBook.id}` },
        }
      : focusedPost
      ? {
          mainEntity: { '@id': `${baseUrl}/#post-${focusedPost.id}` },
        }
      : activePage === 'blogs' && (blogPosts || []).length > 0
      ? {
          mainEntity: { '@id': `${baseUrl}/blogs#blog` },
        }
      : activePage === 'home'
      ? {
          mainEntity: { '@id': `${baseUrl}/#author` },
        }
      : {}),
    isPartOf: {
      '@id': `${baseUrl}/#website`,
    },
    about: focusedBook
      ? { '@id': `${baseUrl}/#book-${focusedBook.id}` }
      : focusedPost && focusedPostConnectedBooks.length > 0
      ? [
          { '@id': `${baseUrl}/#author` },
          ...focusedPostConnectedBooks.map((b) => ({ '@id': `${baseUrl}/#book-${b.id}` })),
        ]
      : { '@id': `${baseUrl}/#author` },
    breadcrumb: {
      '@id': `${baseUrl}/#breadcrumbs`,
    },
    inLanguage: 'en-US',
  };

  const allReviews = siteData.reviews || [];
  const bookEntities = books.map((book) => {
    const bookReviews = allReviews.filter((r) => r.bookId === book.id);
    const ratingSummary = getBookRatingSummary(book, allReviews);
    const bookUrl = `${baseUrl}${getBookPath(book)}`;
    const schemaReviewLimit = focusedBook?.id === book.id ? 25 : 5;
    const sampledReviews = selectRepresentativeReviews(bookReviews, schemaReviewLimit);

    const cleanPubName = book.publisherInfo?.name?.trim() || 'Independent Press';
    const cleanParentCompany = book.publisherInfo?.parentCompany?.trim() || '';
    const cleanPubUrl = normalizeProfileUrl(book.publisherInfo?.url);
    const cleanPubCity = book.publisherInfo?.publicationCity?.trim() || '';
    const cleanImprint = book.publisherInfo?.imprint?.trim() || '';

    const cleanPubAddress = buildPostalAddressFromLocation(cleanPubCity, defaultCountry);
    const publisherObj = {
      '@type': 'Organization',
      name: cleanPubName,
      ...(cleanParentCompany ? { legalName: cleanParentCompany } : {}),
      ...(cleanPubUrl ? { url: cleanPubUrl } : {}),
      ...(cleanPubCity
        ? {
            location: {
              '@type': 'Place',
              name: cleanPubCity,
              ...(cleanPubAddress ? { address: cleanPubAddress } : {}),
            },
          }
        : {}),
    };

    const cleanTitle = book.title.trim();

    const schemaReviews = sampledReviews.map((r) => {
      const isoRevDate = toIsoDateString(r.date);
      const reviewerName = (r.authorName || '').trim() || 'Verified Reader';
      const reviewHeadline = (r.reviewTitle || '').trim() || `${cleanTitle} Reader Review`;
      const reviewText = (r.content || '').trim() || `Recommended reader review for ${cleanTitle}.`;
      return {
        '@type': 'Review',
        author: {
          '@type': 'Person',
          name: reviewerName,
        },
        ...(isoRevDate ? { datePublished: isoRevDate } : {}),
        name: reviewHeadline,
        reviewBody: reviewText,
        reviewRating: {
          '@type': 'Rating',
          ratingValue: r.rating,
          bestRating: 5,
          worstRating: 1,
        },
      };
    });

    const normalizedBuyLinks = book.buyLinks
      .map((link) => ({
        retailer: link.retailer.trim(),
        url: normalizeProfileUrl(link.url) || link.url.trim(),
      }))
      .filter((link) => Boolean(link.url));
    const retailerUrls = normalizedBuyLinks
      .map((l) => l.url)
      .filter((u) => /^https?:\/\//i.test(u));
    const bookIsoDate = toIsoDateString(book.releaseDate);
    const isbnVal = (book.isbn || book.publisherInfo?.isbn13 || '').trim();

    const cleanHeadline = getCleanBookTagline(book);

    const connectedBlogPosts = resolveBookConnectedPosts(book, blogPosts || [], books);

    return {
      '@type': 'Book',
      '@id': `${baseUrl}/#book-${book.id}`,
      url: bookUrl,
      mainEntityOfPage: bookUrl,
      name: cleanTitle,
      ...(cleanHeadline ? { headline: cleanHeadline } : {}),
      genre: book.genre.trim(),
      ...(isbnVal ? { isbn: isbnVal } : {}),
      ...(cleanImprint ? { bookEdition: cleanImprint } : {}),
      author: authorRef,
      image: normalizeUrl(book.coverImage, baseUrl, DEFAULT_BOOK_COVER_URL),
      description: getCleanBookDescription(book, author.name),
      ...(bookIsoDate ? { datePublished: bookIsoDate } : {}),
      bookFormat:
        book.format === 'audio'
          ? 'https://schema.org/AudiobookFormat'
          : 'https://schema.org/Hardcover',
      inLanguage: 'en-US',
      publisher: publisherObj,
      ...(retailerUrls.length > 0 ? { sameAs: retailerUrls } : {}),
      ...(connectedBlogPosts.length > 0
        ? {
            subjectOf: connectedBlogPosts.map((p) => ({
              '@type': 'BlogPosting',
              '@id': `${baseUrl}/#post-${p.id}`,
              url: `${baseUrl}${getBlogPostPath(p)}`,
              headline: p.title.trim(),
            })),
          }
        : {}),
      ...((activePage === 'books' && (!focusedBook || focusedBook.id === book.id)) ||
      (activePage === 'blogs' &&
        (!focusedPost || focusedPostConnectedBooks.some((cb) => cb.id === book.id)))
        ? {
            ...(ratingSummary.count > 0 && ratingSummary.average > 0
              ? {
                  aggregateRating: {
                    '@type': 'AggregateRating',
                    ratingValue: ratingSummary.average,
                    ratingCount: ratingSummary.count,
                    reviewCount: ratingSummary.count,
                    bestRating: 5,
                    worstRating: 1,
                  },
                }
              : {}),
            ...(schemaReviews.length > 0 ? { review: schemaReviews } : {}),
          }
        : {}),
      offers: normalizedBuyLinks.map((link) => ({
        '@type': 'Offer',
        availability: 'https://schema.org/InStock',
        url: link.url,
        seller: {
          '@type': 'Organization',
          name: link.retailer,
        },
      })),
    };
  });

  const postEntities = (blogPosts || []).slice(0, 20).map((post) => {
    const isoPostDate = toIsoDateString(post.date);
    const postUrl = `${baseUrl}${getBlogPostPath(post)}`;
    const connectedBooks = resolveBlogConnectedBooks(post, books, 3);
    const postBacklinks = resolveBlogBacklinks(post, connectedBooks, author, baseUrl);
    const relatedUrls = postBacklinks.map((b) => b.url);
    const externalBacklinks = postBacklinks
      .filter((b) => b.kind !== 'internal')
      .map((b) => b.url);
    const postImageUrl = normalizeUrl(
      post.coverImage || connectedBooks[0]?.coverImage || author.photoUrl,
      baseUrl,
      DEFAULT_BOOK_COVER_URL
    );
    return {
      '@type': 'BlogPosting',
      '@id': `${baseUrl}/#post-${post.id}`,
      url: postUrl,
      mainEntityOfPage: postUrl,
      headline: post.title.trim(),
      ...(isoPostDate ? { datePublished: isoPostDate } : {}),
      author: authorRef,
      publisher: authorRef,
      image: postImageUrl,
      keywords: [post.category, ...connectedBooks.map((b) => b.title.trim()), author.name],
      ...(connectedBooks.length > 0
        ? {
            about: connectedBooks.map((b) => ({ '@id': `${baseUrl}/#book-${b.id}` })),
            mentions: connectedBooks.map((b) => ({ '@id': `${baseUrl}/#book-${b.id}` })),
          }
        : {}),
      ...(relatedUrls.length > 0 ? { relatedLink: relatedUrls } : {}),
      ...(externalBacklinks.length > 0 ? { citation: externalBacklinks.slice(0, 20) } : {}),
      description: post.excerpt,
      articleBody: post.content.join(' '),
      commentCount: post.comments.length,
    };
  });

  const blogEntity =
    postEntities.length > 0
      ? {
          '@type': 'Blog',
          '@id': `${baseUrl}/blogs#blog`,
          url: `${baseUrl}/blogs`,
          name: `${author.name} — Blog & Studio Journal`,
          description: `Announcements, writing reflections, and book release updates by ${author.name}.`,
          author: authorRef,
          publisher: authorRef,
          blogPost: postEntities.map((p) => ({ '@id': p['@id'] })),
          inLanguage: 'en-US',
        }
      : null;

  const galleryEntity =
    galleryImageObjects.length > 0
      ? {
          '@type': 'ImageGallery',
          '@id': `${baseUrl}/gallery#gallery`,
          url: `${baseUrl}/gallery`,
          name: `${author.name} — Official Photo Gallery`,
          description: `Official photographs of author ${author.name} including book tours, portraits, and writing studio moments.`,
          about: {
            '@id': `${baseUrl}/#author`,
          },
          creator: authorRef,
          mainEntityOfPage:
            activePage === 'gallery'
              ? { '@id': `${baseUrl}/gallery#webpage` }
              : `${baseUrl}/gallery`,
          image: galleryImageObjects.map((g) => ({ '@id': resolveCanonicalGalleryId(g) })),
          associatedMedia: galleryImageObjects.map((g) => ({ '@id': resolveCanonicalGalleryId(g) })),
        }
      : null;

  const aboutFaqs =
    activePage === 'about'
      ? resolveAuthorFaqs(siteData).filter((f) => f.question.trim() && f.answer.trim())
      : [];
  const faqEntity =
    aboutFaqs.length > 0
      ? {
          '@type': 'FAQPage',
          '@id': `${baseUrl}/about#faq`,
          url: `${baseUrl}/about`,
          about: { '@id': `${baseUrl}/#author` },
          mainEntity: aboutFaqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: faq.answer,
            },
          })),
        }
      : null;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      authorPerson,
      profilePage,
      webSite,
      currentWebPage,
      breadcrumbList,
      ...bookEntities,
      ...postEntities,
      ...(blogEntity ? [blogEntity] : []),
      ...(galleryEntity ? [galleryEntity] : []),
      ...(faqEntity ? [faqEntity] : []),
    ],
  };
}

/**
 * Returns optimized page title, meta description, canonical URL, OG image, and OG type per route
 */
export function getSeoMetadata(
  siteData: SiteData,
  activeSection: string,
  baseUrl = '',
  focusedBookId?: string,
  focusedPostId?: string
) {
  const { author, books, gallery, blogPosts = [] } = siteData;
  const focusedBookFromPath = parseBookSlugFromPath(activeSection, books);
  const focusedPostFromPath = parseBlogPostSlugFromPath(activeSection, blogPosts);
  const page = focusedBookFromPath
    ? 'books'
    : focusedPostFromPath
    ? 'blogs'
    : parsePathnamePage(`/${activeSection.replace(/^\/+/, '')}`);
  const focusedBook =
    page === 'books'
      ? focusedBookFromPath ||
        (focusedBookId ? books.find((b) => b.id === focusedBookId) : undefined)
      : undefined;
  const focusedPost =
    page === 'blogs'
      ? focusedPostFromPath ||
        (focusedPostId ? blogPosts.find((p) => p.id === focusedPostId) : undefined)
      : undefined;
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const path = focusedBook
    ? getBookPath(focusedBook)
    : focusedPost
    ? getBlogPostPath(focusedPost)
    : getPagePath(page);
  const canonicalUrl = cleanBase ? `${cleanBase}${path === '/' ? '/' : path}` : path;

  const heroAlt = buildHeroImageAlt({
    authorName: author.name,
    heroImageCaption: siteData.hero?.heroImageCaption,
    authorPhotoCaption: author.photoCaption,
    heroImage: siteData.hero?.heroImage || author.photoUrl,
    heroImageFileName: siteData.hero?.heroImageFileName,
    subtitle: author.subtitle,
  });

  let pageTitle = `${author.name} | Official Author Website, Books & Bio`;
  const cleanHomeLocation = resolveAuthorHomeLocation(siteData);
  const homeLocationPhrase = cleanHomeLocation ? ` based in ${cleanHomeLocation}` : '';
  const flagshipHomeDesc = `Official site of ${author.name}, Indian bestselling author${homeLocationPhrase}. Explore No More Lies, What Are We Now, Murder Muse, bio & photos.`;
  let pageDesc =
    flagshipHomeDesc.length <= 160 && /abhishek morkhade/i.test(author.name)
      ? flagshipHomeDesc
      : truncateSeoText(
          `${author.name} — ${author.shortBio} Explore books, biography, and gallery.`,
          160
        );
  let ogType = 'website';
  let ogImage = normalizeUrl(author.photoUrl, cleanBase);
  let ogImageAlt = heroAlt;

  const focusedPostConnectedBooks = focusedPost
    ? resolveBlogConnectedBooks(focusedPost, books, 3)
    : [];

  if (focusedBook) {
    const cleanBookTitle = focusedBook.title.trim();
    const bookHeading = formatBookHeadingWithAuthor(cleanBookTitle, author.name);
    const summary = getBookRatingSummary(focusedBook, siteData.reviews);
    const ratingSnippet =
      summary.count > 0 && summary.average > 0
        ? ` (${summary.average}★ · ${summary.count} ${summary.count === 1 ? 'review' : 'reviews'})`
        : '';
    const candidateWithSuffix = `${bookHeading}${ratingSnippet} | Reviews & Details`;
    pageTitle =
      candidateWithSuffix.length <= 68
        ? candidateWithSuffix
        : `${bookHeading}${ratingSnippet}`;

    const ratingLead =
      summary.count > 0
        ? `Rated ${summary.average}/5 across ${summary.count} reader ${summary.count === 1 ? 'review' : 'reviews'}. `
        : '';
    const cleanSyn = getCleanBookDescription(focusedBook, author.name);
    pageDesc = truncateSeoText(`${ratingLead}${cleanSyn}`, 160);
    ogType = 'book';
    ogImageAlt = `${formatBookHeadingWithAuthor(cleanBookTitle, author.name)} — ${focusedBook.genre} book cover`;
    if (focusedBook.coverImage) {
      ogImage = normalizeUrl(
        focusedBook.coverImage,
        cleanBase,
        DEFAULT_BOOK_COVER_URL
      );
    }
  } else if (focusedPost) {
    const cleanPostTitle = focusedPost.title.trim();
    const shortLead = cleanPostTitle.split(/[:—–]/)[0].trim();
    const hasAuthorInTitle = cleanPostTitle.toLowerCase().includes(author.name.toLowerCase());
    if (cleanPostTitle.length <= 50 && !hasAuthorInTitle) {
      pageTitle = `${cleanPostTitle} | ${author.name}`;
    } else if (shortLead.length >= 10 && shortLead.length <= 46) {
      pageTitle = shortLead.toLowerCase().includes(author.name.toLowerCase())
        ? `${shortLead} | Reviews & Links`
        : `${shortLead} | ${author.name}`;
    } else {
      pageTitle = hasAuthorInTitle
        ? `${truncateSeoText(cleanPostTitle, 52, 'phrase')} | Reviews`
        : `${truncateSeoText(cleanPostTitle, 46, 'phrase')} | ${author.name}`;
    }
    const connectedSummary = focusedPostConnectedBooks
      .map((b) => {
        const s = getBookRatingSummary(b, siteData.reviews);
        return s.count > 0 ? `${b.title.trim()} (${s.average}★)` : b.title.trim();
      })
      .join(', ');
    const baseExcerpt = focusedPost.excerpt.trim();
    pageDesc =
      baseExcerpt.length >= 90 && baseExcerpt.length <= 160
        ? baseExcerpt
        : truncateSeoText(
            `${baseExcerpt}${connectedSummary ? ` Featured books: ${connectedSummary}.` : ''}`,
            160,
            'sentence'
          );
    ogType = 'article';
    const postCover =
      focusedPost.coverImage || focusedPostConnectedBooks[0]?.coverImage || author.photoUrl;
    if (postCover) {
      ogImage = normalizeUrl(postCover, cleanBase, DEFAULT_BOOK_COVER_URL);
    }
    ogImageAlt = `${cleanPostTitle} — ${author.name}`;
  } else if (page === 'books') {
    pageTitle = `Books & Novels | ${author.name} Official Catalog`;
    pageDesc = truncateSeoText(
      `Browse published novels, novellas, publisher editions, ISBN-13 details, and reader ratings & reviews for ${author.name}.`,
      160
    );
  } else if (page === 'about') {
    pageTitle = `About ${author.name} | Biography, Education & Parents`;
    const cleanEduDesc = `Official biography of ${author.name}: published books, genres, MBA & B.Pharm education, family background, and verified official profiles.`;
    pageDesc =
      cleanEduDesc.length <= 160
        ? cleanEduDesc
        : truncateSeoText(
            `Official biography, published books, genres, education, and family background of ${author.name}.`,
            160
          );
    ogType = 'profile';
  } else if (page === 'gallery') {
    pageTitle = `${author.name} Photos & Gallery | Official Pictures`;
    pageDesc = truncateSeoText(
      `Official photo gallery of ${author.name} featuring author portraits, book fairs, school visits, signings, and studio moments.`,
      160
    );
    if (gallery.length > 0 && gallery[0].imageUrl) {
      ogImage = normalizeUrl(gallery[0].imageUrl, cleanBase);
      ogImageAlt = buildGalleryImageAlt({
        title: gallery[0].title,
        caption: gallery[0].caption,
        authorName: author.name,
        category: gallery[0].category,
        date: gallery[0].date,
        imageUrl: gallery[0].imageUrl,
        imageFileName: gallery[0].imageFileName,
      });
    }
  } else if (page === 'blogs') {
    pageTitle = `Blog, Book Guides & Reader Reviews | ${author.name}`;
    pageDesc = truncateSeoText(
      `Book guides, verified reader reviews, and official Amazon & Goodreads links for No More Lies, What Are We Now, and Murder Muse by ${author.name}.`,
      160
    );
    ogType = 'blog';
  } else if (page === 'privacy') {
    pageTitle = `Privacy Policy | ${author.name}`;
    pageDesc = `Privacy policy and reader data handling notice for ${author.name}'s official website, including newsletter sign-ups and reader reviews.`;
  } else if (page === 'terms') {
    pageTitle = `Terms of Use | ${author.name}`;
    pageDesc = `Terms of use, literary rights, licensing, and copyright notice for ${author.name}'s official author website, books, and photography.`;
  }

  const dynamicKeywords = Array.from(
    new Set([
      author.name,
      `${author.name} author`,
      `${author.name} books`,
      `${author.name} photos`,
      `${author.name} education`,
      `${author.name} parents`,
      ...(focusedBook
        ? [
            `${focusedBook.title.trim()} reviews`,
            `${focusedBook.title.trim()} rating`,
            focusedBook.isbn || '',
          ]
        : []),
      ...(focusedPost
        ? [
            focusedPost.title.trim(),
            focusedPost.category,
            ...focusedPostConnectedBooks.map((b) => `${b.title.trim()} reviews`),
          ]
        : []),
      ...books.map((b) => b.title.trim()),
      ...books.map((b) => b.genre),
      ...books.map((b) => b.publisherInfo?.name || ''),
      ...(author.education || []).map((e) => e.institution),
      author.birthPlace || '',
    ])
  )
    .map((k) => k?.trim())
    .filter(Boolean)
    .join(', ');

  const ogImgMeta = getVerifiedImageMeta(ogImage);
  const nameParts = author.name.trim().split(/\s+/).filter(Boolean);
  const profileFirstName = ogType === 'profile' ? nameParts[0] : undefined;
  const profileLastName =
    ogType === 'profile' && nameParts.length > 1 ? nameParts.slice(1).join(' ') : undefined;

  return {
    title: pageTitle,
    description: pageDesc,
    canonicalUrl,
    ogType,
    ogImage,
    ogImageAlt,
    ...(ogImgMeta
      ? {
          ogImageWidth: ogImgMeta.width,
          ogImageHeight: ogImgMeta.height,
          ogImageType: ogImgMeta.encodingFormat,
        }
      : {}),
    ...(profileFirstName ? { profileFirstName } : {}),
    ...(profileLastName ? { profileLastName } : {}),
    keywords: dynamicKeywords,
    author: author.name,
  };
}

/**
 * Generates standards-compliant robots.txt inviting search and AI citation crawlers
 * while enforcing Content-Signal: search=yes, ai-input=yes, ai-train=no
 */
export function generateRobotsTxt(baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  return [
    'User-agent: *',
    'Content-Signal: search=yes, ai-input=yes, ai-train=no',
    'Allow: /',
    'Disallow: /api/',
    '',
    'User-agent: Googlebot',
    'Allow: /',
    '',
    'User-agent: Googlebot-Image',
    'Allow: /',
    '',
    'User-agent: Bingbot',
    'Allow: /',
    '',
    'User-agent: Applebot',
    'Allow: /',
    '',
    'User-agent: OAI-SearchBot',
    'Allow: /',
    '',
    'User-agent: ChatGPT-User',
    'Allow: /',
    '',
    'User-agent: PerplexityBot',
    'Allow: /',
    '',
    'User-agent: GPTBot',
    'Disallow: /',
    '',
    'User-agent: Google-Extended',
    'Disallow: /',
    '',
    'User-agent: CCBot',
    'Disallow: /',
    '',
    'User-agent: ClaudeBot',
    'Disallow: /',
    '',
    `Sitemap: ${cleanBase}/sitemap.xml`,
    '',
  ].join('\n');
}

/**
 * Generates XML sitemap covering all clean routes and full author/book/gallery image metadata
 */
export function generateSitemapXml(siteData: SiteData, baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const lastmod = new Date().toISOString().split('T')[0];
  const authorName = siteData.author.name;

  const routeEntries = [...ALL_SITE_ROUTES, ...LEGAL_ROUTES].map((route) => {
    const loc = `${cleanBase}${route.path === '/' ? '/' : route.path}`;
    let imagesXml = '';

    if (route.id === 'home') {
      const portraitLoc = normalizeUrl(siteData.author.photoUrl, cleanBase);
      const seenHomeAssets = new Set<string>([normalizeAssetIdentity(portraitLoc)]);
      const featuredGalleryXml = (siteData.gallery || [])
        .filter((g) => Boolean(g.imageUrl?.trim()))
        .filter((g) => {
          const id = normalizeAssetIdentity(normalizeUrl(g.imageUrl, cleanBase));
          if (seenHomeAssets.has(id)) return false;
          seenHomeAssets.add(id);
          return true;
        })
        .slice(0, 8)
        .map(
          (g) =>
            `\n    <image:image>\n      <image:loc>${escapeXml(normalizeUrl(g.imageUrl, cleanBase))}</image:loc>\n      <image:title>${escapeXml(formatAuthorImageTitle(g.title, authorName))}</image:title>\n      <image:caption>${escapeXml(g.caption || g.title)}</image:caption>\n    </image:image>`
        )
        .join('');
      imagesXml = `\n    <image:image>\n      <image:loc>${escapeXml(portraitLoc)}</image:loc>\n      <image:title>${escapeXml(`${authorName} Official Portrait`)}</image:title>\n      <image:caption>${escapeXml(siteData.author.photoCaption || authorName)}</image:caption>\n    </image:image>${featuredGalleryXml}`;
    } else if (route.id === 'about') {
      const imgLoc = normalizeUrl(siteData.author.photoUrl, cleanBase);
      imagesXml = `\n    <image:image>\n      <image:loc>${escapeXml(imgLoc)}</image:loc>\n      <image:title>${escapeXml(`${authorName} Biography Portrait`)}</image:title>\n      <image:caption>${escapeXml(siteData.author.photoCaption || authorName)}</image:caption>\n    </image:image>`;
    } else if (route.id === 'books') {
      imagesXml = siteData.books
        .filter((b) => Boolean(b.coverImage?.trim()))
        .map(
          (b) =>
            `\n    <image:image>\n      <image:loc>${escapeXml(normalizeUrl(b.coverImage, cleanBase))}</image:loc>\n      <image:title>${escapeXml(formatBookHeadingWithAuthor(b.title, authorName))}</image:title>\n      <image:caption>${escapeXml(getCleanBookTagline(b) || b.title.trim())}</image:caption>\n    </image:image>`
        )
        .join('');
    } else if (route.id === 'gallery') {
      imagesXml = (siteData.gallery || [])
        .filter((g) => Boolean(g.imageUrl?.trim()))
        .map(
          (g) =>
            `\n    <image:image>\n      <image:loc>${escapeXml(normalizeUrl(g.imageUrl, cleanBase))}</image:loc>\n      <image:title>${escapeXml(formatAuthorImageTitle(g.title, authorName))}</image:title>\n      <image:caption>${escapeXml(g.caption || `${g.title} (${g.date})`)}</image:caption>\n    </image:image>`
        )
        .join('');
    }

    return [
      '  <url>',
      `    <loc>${escapeXml(loc)}</loc>`,
      `    <lastmod>${lastmod}</lastmod>`,
      `    <changefreq>${route.changefreq}</changefreq>`,
      `    <priority>${route.priority}</priority>${imagesXml}`,
      '  </url>',
    ].join('\n');
  });

  const bookEntries = siteData.books.map((b) => {
    const loc = `${cleanBase}${getBookPath(b)}`;
    const coverLoc = b.coverImage?.trim()
      ? normalizeUrl(
          b.coverImage,
          cleanBase,
          DEFAULT_BOOK_COVER_URL
        )
      : '';
    const imageXml = coverLoc
      ? `\n    <image:image>\n      <image:loc>${escapeXml(coverLoc)}</image:loc>\n      <image:title>${escapeXml(formatBookHeadingWithAuthor(b.title, authorName))}</image:title>\n      <image:caption>${escapeXml(getCleanBookTagline(b) || b.title.trim())}</image:caption>\n    </image:image>`
      : '';
    return [
      '  <url>',
      `    <loc>${escapeXml(loc)}</loc>`,
      `    <lastmod>${lastmod}</lastmod>`,
      '    <changefreq>weekly</changefreq>',
      `    <priority>0.9</priority>${imageXml}`,
      '  </url>',
    ].join('\n');
  });

  const blogEntries = (siteData.blogPosts || []).map((post) => {
    const loc = `${cleanBase}${getBlogPostPath(post)}`;
    const connectedBooks = resolveBlogConnectedBooks(post, siteData.books, 3);
    const imagesXml = connectedBooks
      .filter((b) => Boolean(b.coverImage?.trim()))
      .map((b) => {
        const coverLoc = normalizeUrl(b.coverImage, cleanBase, DEFAULT_BOOK_COVER_URL);
        return `\n    <image:image>\n      <image:loc>${escapeXml(coverLoc)}</image:loc>\n      <image:title>${escapeXml(formatBookHeadingWithAuthor(b.title, authorName))}</image:title>\n      <image:caption>${escapeXml(`${post.title.trim()} — Featured book: ${b.title.trim()}`)}</image:caption>\n    </image:image>`;
      })
      .join('');
    return [
      '  <url>',
      `    <loc>${escapeXml(loc)}</loc>`,
      `    <lastmod>${toIsoDateString(post.date) || lastmod}</lastmod>`,
      '    <changefreq>weekly</changefreq>',
      `    <priority>0.85</priority>${imagesXml}`,
      '  </url>',
    ].join('\n');
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...routeEntries,
    ...bookEntries,
    ...blogEntries,
    '</urlset>',
    '',
  ].join('\n');
}

/**
 * Generates plain-text structured knowledge file (/llms.txt) for AI/GEO search crawlers
 */
export function generateLlmsTxt(siteData: SiteData, baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const { author, books, gallery, blogPosts } = siteData;
  const educationLines = (author.education || []).map((e) => {
    const eduUrl = normalizeProfileUrl(e.url);
    return `- ${[e.degree, e.field].filter(Boolean).join(' in ')} — ${e.institution}${
      e.location ? `, ${e.location}` : ''
    }${e.year ? ` (${e.year})` : ''}${eduUrl ? ` | Website: ${eduUrl}` : ''}`;
  });
  const rawFamLoc = author.parents?.familyLocation?.trim() || '';
  const isSibling = isSiblingFamilyLocation(author);
  const resolvedHomeLoc = resolveAuthorHomeLocation(siteData);
  const parentLines = [
    author.parents?.fatherName ? `- Father: ${author.parents.fatherName}` : null,
    author.parents?.motherName ? `- Mother: ${author.parents.motherName}` : null,
    isSibling ? `- Sibling: ${rawFamLoc}` : rawFamLoc ? `- Family Roots: ${rawFamLoc}` : null,
    author.birthPlace ? `- Birthplace: ${author.birthPlace}` : null,
    resolvedHomeLoc && resolvedHomeLoc.toLowerCase() !== (author.birthPlace || '').trim().toLowerCase()
      ? `- Based In: ${resolvedHomeLoc}`
      : null,
    author.nationality ? `- Nationality: ${author.nationality}` : null,
    author.parents?.familyNote ? `- Family Background: ${author.parents.familyNote}` : null,
  ].filter(Boolean) as string[];

  const profileLinks = buildAuthorProfileLinks(author);
  const profileLines = profileLinks.map((link) => `- ${link.label}: ${link.url}`);
  const { topics, publishers, languages } = buildAuthorTopicsAndPublishers(siteData);
  const faqs = resolveAuthorFaqs(siteData).filter((f) => f.question.trim() && f.answer.trim());
  const contactEmail = siteData.contactSettings?.email?.trim();

  const lines: string[] = [
    `# ${author.name} — Official Author Knowledge Profile`,
    '',
    `> ${author.shortBio}`,
    '',
    '## Canonical Pages',
    ...[...ALL_SITE_ROUTES, ...LEGAL_ROUTES].map(
      (r) => `- [${r.label}](${cleanBase}${r.path === '/' ? '/' : r.path})`
    ),
    '',
    '## Author Identity, Genres & Publishers',
    `- Name: ${author.name}`,
    `- Title: ${author.subtitle}`,
    `- Genres & Topics: ${topics.join(', ')}`,
    ...((author.publishersNote?.trim() || publishers.length > 0)
      ? [`- Publishers: ${author.publishersNote?.trim() || publishers.join(', ')}`]
      : []),
    `- Languages: ${languages.join(', ')}`,
    ...(author.awards?.trim() ? [`- Honors & Milestones: ${author.awards.trim()}`] : []),
    `- Official Portrait: ${normalizeUrl(author.photoUrl, cleanBase)}`,
    `- Website: ${cleanBase}/`,
    ...(contactEmail ? [`- Studio Email: mailto:${contactEmail}`] : []),
    '',
    ...(profileLines.length > 0 ? ['## Official Social & Authority Profiles (sameAs)', ...profileLines, ''] : []),
    ...(educationLines.length > 0 ? ['## Education', ...educationLines, ''] : []),
    ...(parentLines.length > 0 ? ['## Parents & Family Background', ...parentLines, ''] : []),
    '## Published Books & Publisher Editions',
    ...books.map((b) => {
      const pub = b.publisherInfo
        ? [b.publisherInfo.name, b.publisherInfo.parentCompany].filter(Boolean).join(' / ')
        : 'Official Publisher';
      const summary = getBookRatingSummary(b, siteData.reviews);
      const ratingNote =
        summary.count > 0 && summary.average > 0
          ? ` | Rating: ${summary.average}/5 (${summary.count} ${summary.count === 1 ? 'review' : 'reviews'})`
          : '';
      const bookSummaryText = getCleanBookTagline(b) || getCleanBookDescription(b, author.name);
      return `- **${b.title.trim()}** (${b.releaseDate}, ${b.genre}) — URL: ${cleanBase}${getBookPath(b)} | Publisher: ${pub} | ISBN-13: ${b.isbn?.trim() || b.publisherInfo?.isbn13?.trim() || 'N/A'}${ratingNote} | ${bookSummaryText}`;
    }),
    '',
    ...((siteData.reviews || []).length > 0
      ? [
          '## Reader Reviews',
          ...books.flatMap((b) =>
            selectRepresentativeReviews(
              (siteData.reviews || []).filter((r) => r.bookId === b.id),
              6
            ).map(
              (r) =>
                `- **${r.bookTitle}** — ${r.rating}/5 ★ by ${r.authorName} (${r.date}): ${
                  r.reviewTitle ? `${r.reviewTitle} — ` : ''
                }${r.content}`
            )
          ),
          '',
        ]
      : []),
    ...(faqs.length > 0
      ? [
          '## Frequently Asked Questions',
          ...faqs.map((f) => `- **${f.question}** ${f.answer}`),
          '',
        ]
      : []),
    '## Official Photo Gallery',
    ...gallery.map(
      (g) =>
        `- **${g.title} — ${author.name}** (${g.date}): ${g.caption} | Image: ${normalizeUrl(g.imageUrl, cleanBase)}`
    ),
    '',
    '## Latest Articles, Book Guides & Backlinks',
    ...(blogPosts || []).map((p) => {
      const connectedBooks = resolveBlogConnectedBooks(p, books, 3);
      const bookNotes = connectedBooks
        .map((b) => `${b.title.trim()} (${cleanBase}${getBookPath(b)})`)
        .join(', ');
      const backlinks = resolveBlogBacklinks(p, connectedBooks, author, cleanBase)
        .filter((l) => l.kind !== 'internal')
        .slice(0, 6)
        .map((l) => `${l.label}: ${l.url}`)
        .join(' | ');
      return `- **${p.title.trim()}** (${p.date}) — URL: ${cleanBase}${getBlogPostPath(p)} | Connected Books: ${bookNotes} | Excerpt: ${p.excerpt}${backlinks ? ` | Backlinks: ${backlinks}` : ''}`;
    }),
    '',
  ];

  return lines.join('\n');
}

/**
 * Generates shared semantic HTML shell (header + main + footer with internal & official links)
 * used both in <div id="root"> pre-rendered static HTML and <noscript> crawler fallback.
 */
function buildSemanticRouteInnerHtml(
  siteData: SiteData,
  activePage: PageId,
  baseUrl: string,
  focusedBookId?: string,
  focusedPostId?: string
): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const { author, books, blogPosts, gallery } = siteData;
  const allReviews = siteData.reviews || [];

  const navLinksHtml = ALL_SITE_ROUTES.map(
    (r) => `<a href="${escapeHtml(r.path)}">${escapeHtml(r.label)}</a>`
  ).join(' | ');

  const educationHtml =
    (author.education || []).length > 0
      ? `<h2>Education</h2><ul>${(author.education || [])
          .map((e) => {
            const eduUrl = normalizeProfileUrl(e.url);
            const nameHtml = eduUrl
              ? `<a href="${escapeHtml(eduUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(e.institution)}</a>`
              : escapeHtml(e.institution);
            return `<li>${nameHtml} — ${escapeHtml(
              [e.degree, e.field, e.location, e.year].filter(Boolean).join(', ')
            )}</li>`;
          })
          .join('\n')}</ul>`
      : '';

  const rawHtmlFamLoc = author.parents?.familyLocation?.trim() || '';
  const isHtmlSibling = isSiblingFamilyLocation(author);
  const htmlHomeLoc = resolveAuthorHomeLocation(siteData);

  const parentFacts = [
    author.parents?.fatherName ? `Father: ${author.parents.fatherName}` : '',
    author.parents?.motherName ? `Mother: ${author.parents.motherName}` : '',
    isHtmlSibling
      ? `Sibling: ${rawHtmlFamLoc}`
      : rawHtmlFamLoc
      ? `Family Roots: ${rawHtmlFamLoc}`
      : '',
    author.birthPlace ? `Birthplace: ${author.birthPlace}` : '',
    htmlHomeLoc && htmlHomeLoc.toLowerCase() !== (author.birthPlace || '').trim().toLowerCase()
      ? `Based In: ${htmlHomeLoc}`
      : '',
    author.nationality ? `Nationality: ${author.nationality}` : '',
  ].filter(Boolean);

  const parentsHtml =
    parentFacts.length > 0 || author.parents?.familyNote
      ? `<h2>Parents &amp; Family</h2><ul>${parentFacts
          .map((item) => `<li>${escapeHtml(item)}</li>`)
          .join('\n')}</ul>${
          author.parents?.familyNote ? `<p>${escapeHtml(author.parents.familyNote)}</p>` : ''
        }`
      : '';

  const renderBookCrawlerItem = (b: Book, headingTag: 'h1' | 'h2' | 'h3' = 'h2') => {
    const cleanTitle = b.title.trim();
    const isFocusedBookPage = headingTag === 'h1';
    const isBlogConnectedSummary = headingTag === 'h3';
    const ratingSummary = getBookRatingSummary(b, allReviews);
    const bookReviews = allReviews.filter((r) => r.bookId === b.id);
    const reviewSlice = isFocusedBookPage
      ? selectRepresentativeReviews(bookReviews, 25)
      : isBlogConnectedSummary
      ? selectRepresentativeReviews(bookReviews, 3)
      : [];
    const ratingHtml =
      ratingSummary.count > 0 && ratingSummary.average > 0
        ? `<div itemprop="aggregateRating" itemscope itemtype="https://schema.org/AggregateRating"><meta itemprop="worstRating" content="1" /><span itemprop="ratingValue">${ratingSummary.average}</span> / <span itemprop="bestRating">5</span> (<span itemprop="ratingCount">${ratingSummary.count}</span> <span itemprop="reviewCount">${ratingSummary.count}</span> reviews)</div>`
        : '';
    const reviewsHtml =
      reviewSlice.length > 0
        ? `<ul>${reviewSlice
            .map((r) => {
              const isoRevDate = toIsoDateString(r.date);
              const reviewerName = (r.authorName || '').trim() || 'Verified Reader';
              const headline = (r.reviewTitle || '').trim() || `${cleanTitle} Review`;
              const body = (r.content || '').trim() || `Reader review for ${cleanTitle}.`;
              return `<li itemprop="review" itemscope itemtype="https://schema.org/Review">${
                isoRevDate ? `<meta itemprop="datePublished" content="${escapeHtml(isoRevDate)}" />` : ''
              }<strong itemprop="name">${escapeHtml(
                headline
              )}</strong> — <span itemprop="reviewRating" itemscope itemtype="https://schema.org/Rating"><meta itemprop="bestRating" content="5" /><meta itemprop="worstRating" content="1" /><span itemprop="ratingValue">${r.rating}</span>/5</span> by <span itemprop="author" itemscope itemtype="https://schema.org/Person"><span itemprop="name">${escapeHtml(
                reviewerName
              )}</span></span> (${escapeHtml(r.date)}): <span itemprop="reviewBody">${escapeHtml(
                body
              )}</span></li>`;
            })
            .join('\n')}</ul>`
        : '';

    const coverAlt = `${formatBookHeadingWithAuthor(cleanTitle, author.name)} (${b.genre}) book cover`;
    const cleanBookSyn = getCleanBookDescription(b, author.name);
    const shortLead = truncateSeoText(cleanBookSyn, 185);
    const cleanTagline = getCleanBookTagline(b);
    const cleanIsbn = (b.isbn || b.publisherInfo?.isbn13 || '').trim();
    const cleanPubName = (b.publisherInfo?.name || '').trim();
    const cleanParentCo = (b.publisherInfo?.parentCompany || '').trim();
    const cleanImprint = (b.publisherInfo?.imprint || '').trim();
    const cleanCity = (b.publisherInfo?.publicationCity || '').trim();
    const buyLinksHtml = (b.buyLinks || [])
      .map((l) => {
        const cleanUrl = normalizeProfileUrl(l.url) || l.url.trim();
        return cleanUrl
          ? `<a href="${escapeHtml(cleanUrl)}" rel="noopener noreferrer">${escapeHtml(l.retailer.trim())}</a>`
          : '';
      })
      .filter(Boolean)
      .join(' | ');
    const pubUrl = normalizeProfileUrl(b.publisherInfo?.url);
    const bookUrl = `${cleanBase}${getBookPath(b)}`;
    const bookIsoDate = toIsoDateString(b.releaseDate);
    const synopsisParagraphs = isFocusedBookPage
      ? (b.synopsis || [])
          .map((p) => (p || '').trim())
          .filter((p) => p.length > 0 && !/^no\s+synopsis\s+provided\.?$/i.test(p))
      : [];
    const editionDetailsHtml = isFocusedBookPage
      ? `<h2>Edition &amp; Publication Details</h2><ul><li>Title: ${escapeHtml(cleanTitle)}</li>${
          b.series?.trim() ? `<li>Series: ${escapeHtml(b.series.trim())}</li>` : ''
        }<li>Author: <a href="/about">${escapeHtml(author.name)}</a></li><li>Genre: ${escapeHtml(
          b.genre.trim()
        )}</li><li>Release Date: ${escapeHtml(b.releaseDate.trim())}</li>${
          cleanIsbn ? `<li>ISBN-13: ${escapeHtml(cleanIsbn)}</li>` : ''
        }${
          cleanPubName
            ? `<li>Publisher: ${escapeHtml(cleanPubName)}${
                cleanParentCo ? ` (${escapeHtml(cleanParentCo)})` : ''
              }</li>`
            : ''
        }${cleanImprint ? `<li>Imprint: ${escapeHtml(cleanImprint)}</li>` : ''}${
          cleanCity ? `<li>Publication City: ${escapeHtml(cleanCity)}</li>` : ''
        }</ul>`
      : '';
    const praiseHtml =
      isFocusedBookPage && b.praise && b.praise.length > 0
        ? `<h2>Praise &amp; Editorial Endorsements</h2><ul>${b.praise
            .map(
              (p) =>
                `<li>&ldquo;${escapeHtml(p.quote.trim())}&rdquo; — ${escapeHtml(
                  p.source.trim()
                )}</li>`
            )
            .join('\n')}</ul>`
        : '';
    const excerptHtml =
      isFocusedBookPage && b.excerpt?.content?.trim()
        ? `<h2>${escapeHtml(b.excerpt.title?.trim() || 'Sample Chapter')}</h2><p>${escapeHtml(
            b.excerpt.content.trim()
          )}</p>`
        : '';

    return `<article itemscope itemtype="https://schema.org/Book">
      <meta itemprop="url" content="${escapeHtml(bookUrl)}" />
      <${headingTag}><a href="${escapeHtml(getBookPath(b))}"><span itemprop="name">${escapeHtml(cleanTitle)}</span></a></${headingTag}>
      <span itemprop="author" itemscope itemtype="https://schema.org/Person"><meta itemprop="name" content="${escapeHtml(author.name)}" /></span>
      ${bookIsoDate ? `<meta itemprop="datePublished" content="${escapeHtml(bookIsoDate)}" />` : ''}
      <span itemprop="publisher" itemscope itemtype="https://schema.org/Organization"><meta itemprop="name" content="${escapeHtml(cleanPubName || 'Independent Press')}" />${pubUrl ? `<meta itemprop="url" content="${escapeHtml(pubUrl)}" />` : ''}</span>
      <img itemprop="image" src="${escapeHtml(normalizeUrl(b.coverImage, cleanBase, DEFAULT_BOOK_COVER_URL))}" alt="${escapeHtml(coverAlt)}" />
      <p itemprop="description">${cleanTagline ? `${escapeHtml(cleanTagline)} — ` : ''}Genre: <span itemprop="genre">${escapeHtml(b.genre)}</span> | Release: ${escapeHtml(b.releaseDate.trim())}${cleanIsbn ? ` | ISBN: <span itemprop="isbn">${escapeHtml(cleanIsbn)}</span>` : ''}${cleanPubName ? ` | Publisher: ${pubUrl ? `<a href="${escapeHtml(pubUrl)}" rel="noopener noreferrer">${escapeHtml(cleanPubName)}</a>` : escapeHtml(cleanPubName)}${cleanParentCo ? ` (${escapeHtml(cleanParentCo)})` : ''}` : ''}</p>
      ${
        isFocusedBookPage
          ? `<h2>Book Synopsis</h2>${
              synopsisParagraphs.length > 0
                ? synopsisParagraphs.map((para) => `<p>${escapeHtml(para)}</p>`).join('\n')
                : `<p>${escapeHtml(cleanBookSyn)}</p>`
            }`
          : `<p>${escapeHtml(shortLead)} <a href="${escapeHtml(
              getBookPath(b)
            )}">Read full synopsis &amp; ${ratingSummary.count || ''} reader reviews</a></p>`
      }
      ${editionDetailsHtml}
      ${praiseHtml}
      ${excerptHtml}
      ${buyLinksHtml ? `<p>Official Buy Links: ${buyLinksHtml}</p>` : ''}
      ${ratingHtml}
      ${isFocusedBookPage && reviewsHtml ? `<h2>Verified Reader Reviews (${ratingSummary.count})</h2>` : ''}
      ${reviewsHtml}
    </article>`;
  };

  let bodyHtml = '';
  const profileLinks = buildAuthorProfileLinks(author);

  if (activePage === 'about') {
    const portraitUrl = normalizeUrl(author.photoUrl, cleanBase);
    const portraitAlt = buildHeroImageAlt({
      authorName: author.name,
      heroImageCaption: siteData.hero?.heroImageCaption,
      authorPhotoCaption: author.photoCaption,
      heroImage: author.photoUrl,
      heroImageFileName: siteData.hero?.heroImageFileName,
      subtitle: author.subtitle,
    });
    const { topics, publishers, languages } = buildAuthorTopicsAndPublishers(siteData);
    const faqs = resolveAuthorFaqs(siteData).filter((f) => f.question.trim() && f.answer.trim());
    const publisherSummary = author.publishersNote?.trim() || publishers.join(', ');
    const aboutProfilesHtml =
      profileLinks.length > 0
        ? `<h2>Official Author Profiles</h2><ul itemscope itemtype="https://schema.org/Person"><meta itemprop="name" content="${escapeHtml(
            author.name
          )}" />${profileLinks
            .map(
              (l) =>
                `<li><a href="${escapeHtml(l.url)}" rel="me noopener noreferrer" itemprop="sameAs">${escapeHtml(
                  l.label
                )}</a></li>`
            )
            .join('\n')}</ul>`
        : '';
    bodyHtml = `
      <h1>About ${escapeHtml(author.name)}</h1>
      <img src="${escapeHtml(portraitUrl)}" alt="${escapeHtml(portraitAlt)}" />
      <p>${escapeHtml(author.shortBio)}</p>
      ${author.bioParagraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('\n')}
      <h2>Notable Works, Genres &amp; Publishers</h2>
      <p>Genres &amp; Topics: ${escapeHtml(topics.join(', '))}${publisherSummary ? ` | Publishers: ${escapeHtml(publisherSummary)}` : ''} | Languages: ${escapeHtml(languages.join(', '))}</p>
      <ul>${books.map((b) => `<li><a href="${escapeHtml(getBookPath(b))}">${escapeHtml(b.title.trim())}</a>${b.publisherInfo?.name ? ` (${escapeHtml(b.publisherInfo.name.trim())})` : ''}${b.isbn?.trim() ? ` — ISBN ${escapeHtml(b.isbn.trim())}` : ''}</li>`).join('\n')}</ul>
      ${educationHtml}
      ${parentsHtml}
      ${aboutProfilesHtml}
      <section id="press-kit">
        <h2>Press &amp; Media Kit</h2>
        <p>Approved biography, bibliography, and high-resolution press photography for journalists, book reviewers, podcasts, and event organizers covering ${escapeHtml(author.name)}. Photo credit: ${escapeHtml(author.name)}.</p>
        <ul>
          <li><a href="${escapeHtml(portraitUrl)}">Official Author Portrait (High Resolution)</a></li>
          <li><a href="/gallery">Full Press &amp; Event Photo Archive</a></li>
          <li><a href="/books">Complete Books, Editions &amp; ISBN Catalog</a></li>
          ${siteData.contactSettings?.publicityEmail?.trim() || siteData.contactSettings?.email?.trim() ? `<li>Press Contact: <a href="mailto:${escapeHtml((siteData.contactSettings.publicityEmail || siteData.contactSettings.email).trim())}">${escapeHtml((siteData.contactSettings.publicityEmail || siteData.contactSettings.email).trim())}</a></li>` : ''}
        </ul>
      </section>
      ${faqs.length > 0 ? `<h2>Frequently Asked Questions</h2><dl>${faqs.map((f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`).join('\n')}</dl>` : ''}
    `;
  } else if (activePage === 'books') {
    const focusedBook = focusedBookId ? books.find((b) => b.id === focusedBookId) : undefined;
    if (focusedBook) {
      const otherBooks = books.filter((b) => b.id !== focusedBook.id);
      const relatedPosts = resolveBookConnectedPosts(focusedBook, blogPosts || [], books);
      bodyHtml = `
        ${renderBookCrawlerItem(focusedBook, 'h1')}
        ${relatedPosts.length > 0 ? `<h2>Featured in Blog &amp; Studio Journal</h2><ul>${relatedPosts.map((p) => `<li><a href="${escapeHtml(getBlogPostPath(p))}">${escapeHtml(p.title.trim())}</a> — ${escapeHtml(p.excerpt)}</li>`).join('\n')}</ul>` : ''}
        ${otherBooks.length > 0 ? `<h2>More Books by ${escapeHtml(author.name)}</h2><ul>${otherBooks.map((b) => `<li><a href="${escapeHtml(getBookPath(b))}">${escapeHtml(b.title)}</a></li>`).join('\n')}</ul>` : ''}
      `;
    } else {
      bodyHtml = `
        <h1>Books &amp; Novels by ${escapeHtml(author.name)}</h1>
        <p>Explore more: <a href="/blogs">Read Book Guides &amp; Reviews</a> | <a href="/about">Author Biography &amp; Publishers</a> | <a href="/gallery">Photo Gallery</a></p>
        ${books.map((b) => renderBookCrawlerItem(b, 'h2')).join('\n')}
      `;
    }
  } else if (activePage === 'gallery') {
    bodyHtml = `
      <h1>${escapeHtml(author.name)} Photo Gallery &amp; Official Pictures</h1>
      <div>
        ${gallery
          .map((g) => {
            const altText = buildGalleryImageAlt({
              title: g.title,
              caption: g.caption,
              authorName: author.name,
              category: g.category,
              date: g.date,
              imageUrl: g.imageUrl,
              imageFileName: g.imageFileName,
            });
            return `<figure>
              <img src="${escapeHtml(normalizeUrl(g.imageUrl, cleanBase))}" alt="${escapeHtml(altText)}" />
              <figcaption><h2>${escapeHtml(g.title)}</h2><p>${escapeHtml(g.caption)} (${escapeHtml(g.date)})</p></figcaption>
            </figure>`;
          })
          .join('\n')}
      </div>
      <p>Explore more: <a href="/books">Published Books &amp; Reviews</a> | <a href="/blogs">Blogs &amp; Book Guides</a> | <a href="/about">Author Biography &amp; Credentials</a></p>
    `;
  } else if (activePage === 'blogs') {
    const focusedPost = focusedPostId
      ? (blogPosts || []).find((p) => p.id === focusedPostId)
      : undefined;
    if (focusedPost) {
      const connectedBooks = resolveBlogConnectedBooks(focusedPost, books, 3);
      const backlinks = resolveBlogBacklinks(focusedPost, connectedBooks, author, cleanBase);
      const otherPosts = (blogPosts || []).filter((p) => p.id !== focusedPost.id);
      const isoFocusedPostDate = toIsoDateString(focusedPost.date);
      const focusedPostUrl = `${cleanBase}${getBlogPostPath(focusedPost)}`;
      const focusedPostImgUrl = normalizeUrl(
        focusedPost.coverImage || connectedBooks[0]?.coverImage || author.photoUrl,
        cleanBase,
        DEFAULT_BOOK_COVER_URL
      );
      const postAuthorName = focusedPost.authorByline?.trim() || author.name;
      bodyHtml = `
        <article itemscope itemtype="https://schema.org/BlogPosting">
          <meta itemprop="url" content="${escapeHtml(focusedPostUrl)}" />
          ${isoFocusedPostDate ? `<meta itemprop="datePublished" content="${escapeHtml(isoFocusedPostDate)}" />` : ''}
          <meta itemprop="image" content="${escapeHtml(focusedPostImgUrl)}" />
          <span itemprop="author" itemscope itemtype="https://schema.org/Person"><meta itemprop="name" content="${escapeHtml(postAuthorName)}" /></span>
          <span itemprop="publisher" itemscope itemtype="https://schema.org/Person"><meta itemprop="name" content="${escapeHtml(author.name)}" /></span>
          <h1 itemprop="headline">${escapeHtml(focusedPost.title.trim())}</h1>
          <p>${escapeHtml(focusedPost.date)} · ${escapeHtml(focusedPost.category)} · By ${escapeHtml(postAuthorName)}</p>
          <p itemprop="description">${escapeHtml(focusedPost.excerpt)}</p>
          <div itemprop="articleBody">${focusedPost.content.map((para) => `<p>${escapeHtml(para)}</p>`).join('\n')}</div>
        </article>
        <h2>Featured Books &amp; Verified Reader Reviews (${connectedBooks.length})</h2>
        ${connectedBooks.map((b) => renderBookCrawlerItem(b, 'h3')).join('\n')}
        <h2>Official Backlinks &amp; External References</h2>
        <ul>
          ${backlinks.map((bl) => `<li><a href="${escapeHtml(bl.url)}"${bl.kind === 'internal' ? '' : ' rel="noopener noreferrer"'}>${escapeHtml(bl.label)}</a></li>`).join('\n')}
        </ul>
        ${otherPosts.length > 0 ? `<h2>More Journal Articles</h2><ul>${otherPosts.map((p) => `<li><a href="${escapeHtml(getBlogPostPath(p))}">${escapeHtml(p.title.trim())}</a> — ${escapeHtml(p.excerpt)}</li>`).join('\n')}</ul>` : ''}
      `;
    } else {
      const flagshipBooks =
        blogPosts.length > 0
          ? resolveBlogConnectedBooks(blogPosts[0], books, 3)
          : books.slice(0, 3);
      bodyHtml = `
        <h1>Blog &amp; Studio Journal — ${escapeHtml(author.name)}</h1>
        <ul>
          ${blogPosts.map((p) => {
            const postBooks = resolveBlogConnectedBooks(p, books, 3);
            return `<li><h2><a href="${escapeHtml(getBlogPostPath(p))}">${escapeHtml(p.title.trim())}</a></h2><p>${escapeHtml(p.date)} · ${escapeHtml(p.authorByline)} — ${escapeHtml(p.excerpt)}</p><p>Featured Books: ${postBooks.map((b) => `<a href="${escapeHtml(getBookPath(b))}">${escapeHtml(b.title.trim())}</a>`).join(' | ')}</p></li>`;
          }).join('\n')}
        </ul>
        <h2>Featured Books, Verified Reader Reviews &amp; Official Backlinks</h2>
        ${flagshipBooks.map((b) => renderBookCrawlerItem(b, 'h3')).join('\n')}
      `;
    }
  } else if (activePage === 'privacy') {
    bodyHtml = `
      <h1>Privacy Policy — ${escapeHtml(author.name)}</h1>
      <p>${escapeHtml(siteData.contactSettings?.privacyText || 'Reader privacy and data handling notice.')}</p>
      ${siteData.contactSettings?.email?.trim() ? `<p>Studio Contact: <a href="mailto:${escapeHtml(siteData.contactSettings.email.trim())}">${escapeHtml(siteData.contactSettings.email.trim())}</a></p>` : ''}
      <p>Related Pages: <a href="/terms">Terms of Use</a> | <a href="/about">About ${escapeHtml(author.name)}</a> | <a href="/books">Books &amp; Catalog</a> | <a href="/blogs">Blogs &amp; Journal</a> | <a href="/gallery">Photo Gallery</a></p>
    `;
  } else if (activePage === 'terms') {
    const rightsEmail = siteData.contactSettings?.email?.trim();
    const publicityEmail = siteData.contactSettings?.publicityEmail?.trim();
    bodyHtml = `
      <h1>Terms of Use &amp; Image Licensing — ${escapeHtml(author.name)}</h1>
      <p>${escapeHtml(siteData.contactSettings?.termsText || 'Copyright and terms of use notice.')}</p>
      <h2>Official Photograph, Cover Art &amp; Press Image License</h2>
      <p>All official portraits, event photographs, book cover artwork, and editorial imagery published on this website remain the intellectual property of ${escapeHtml(author.name)} and the respective book publishers. Media outlets, literary reviewers, bookstores, and educational publications may request high-resolution press permissions or acquire editorial usage licenses directly via ${rightsEmail ? `<a href="mailto:${escapeHtml(rightsEmail)}">${escapeHtml(rightsEmail)}</a>` : 'editorial contact'}${publicityEmail ? ` or <a href="mailto:${escapeHtml(publicityEmail)}">${escapeHtml(publicityEmail)}</a>` : ''}.</p>
      ${rightsEmail ? `<p>Rights &amp; Editorial Inquiries: <a href="mailto:${escapeHtml(rightsEmail)}">${escapeHtml(rightsEmail)}</a></p>` : ''}
      <p>Related Pages: <a href="/privacy">Privacy Policy</a> | <a href="/about">About ${escapeHtml(author.name)}</a> | <a href="/books">Books &amp; Catalog</a> | <a href="/blogs">Blogs &amp; Journal</a> | <a href="/gallery">Photo Gallery</a></p>
    `;
  } else {
    const heroUrl = normalizeUrl(siteData.hero?.heroImage || author.photoUrl, cleanBase);
    const heroAlt = buildHeroImageAlt({
      authorName: author.name,
      heroImageCaption: siteData.hero?.heroImageCaption,
      authorPhotoCaption: author.photoCaption,
      heroImage: siteData.hero?.heroImage || author.photoUrl,
      heroImageFileName: siteData.hero?.heroImageFileName,
      subtitle: author.subtitle,
    });
    bodyHtml = `
      <h1>${escapeHtml(siteData.hero.headline)}</h1>
      <img src="${escapeHtml(heroUrl)}" alt="${escapeHtml(heroAlt)}" />
      <p>${escapeHtml(siteData.hero.subheadline)}</p>
      <p>${escapeHtml(author.shortBio)}</p>
      <p><a href="/about">Full Biography, Education &amp; Family</a> | <a href="/books">Explore All Books &amp; Reviews</a> | <a href="/blogs">Read Book Guides &amp; Blog</a> | <a href="/gallery">View Photo Gallery</a></p>
      ${educationHtml}
      ${parentsHtml}
      <h2>Featured Books</h2>
      <ul>
        ${books.map((b) => `<li><a href="${escapeHtml(getBookPath(b))}">${escapeHtml(b.title.trim())}</a>${b.publisherInfo?.name ? ` (${escapeHtml(b.publisherInfo.name)}${b.isbn?.trim() ? `, ISBN ${escapeHtml(b.isbn.trim())}` : ''})` : ''}</li>`).join('\n')}
      </ul>
      ${(blogPosts || []).length > 0 ? `<h2>Latest Journal &amp; Book Guides</h2><ul>${(blogPosts || []).map((p) => `<li><a href="${escapeHtml(getBlogPostPath(p))}">${escapeHtml(p.title.trim())}</a> — ${escapeHtml(p.excerpt)}</li>`).join('\n')}</ul>` : ''}
      <h2>Photo Gallery Preview</h2>
      <div>
        ${gallery
          .slice(0, 6)
          .map((g) => {
            const altText = buildGalleryImageAlt({
              title: g.title,
              caption: g.caption,
              authorName: author.name,
              category: g.category,
              date: g.date,
              imageUrl: g.imageUrl,
              imageFileName: g.imageFileName,
            });
            return `<figure>
              <img src="${escapeHtml(normalizeUrl(g.imageUrl, cleanBase))}" alt="${escapeHtml(altText)}" />
              <figcaption>${escapeHtml(g.title)}</figcaption>
            </figure>`;
          })
          .join('\n')}
      </div>
    `;
  }

  const contactEmail = siteData.contactSettings?.email?.trim();
  const legalLinksHtml = LEGAL_ROUTES.map(
    (r) => `<a href="${escapeHtml(r.path)}">${escapeHtml(r.label)}</a>`
  ).join(' | ');
  const profileLinksNavHtml =
    profileLinks.length > 0
      ? `<nav aria-label="Official Profiles" itemscope itemtype="https://schema.org/Person"><meta itemprop="name" content="${escapeHtml(
          author.name
        )}" />${profileLinks
          .map(
            (l) =>
              `<a href="${escapeHtml(l.url)}" rel="me noopener noreferrer" itemprop="sameAs">${escapeHtml(l.label)}</a>`
          )
          .join(' | ')}</nav>`
      : '';
  const footerHtml = `<footer>
    ${profileLinksNavHtml}
    <p>${legalLinksHtml}${contactEmail ? ` | <a href="mailto:${escapeHtml(contactEmail)}">${escapeHtml(contactEmail)}</a>` : ''}</p>
  </footer>`;

  return [
    `  <header><p><a href="${escapeHtml(`${cleanBase}/`)}">${escapeHtml(author.name)}</a></p><nav aria-label="Primary Navigation">${navLinksHtml}</nav></header>`,
    `  <main>${bodyHtml}</main>`,
    `  ${footerHtml}`,
  ].join('\n');
}

/**
 * Generates clean semantic HTML rendered directly inside <div id="root">...</div> so non-JS
 * crawlers and HTML fetchers extract full headings, internal links, footer links, bio, books, and ratings.
 * React's createRoot() seamlessly mounts over this fallback HTML in the browser.
 */
export function generateStaticFallbackHtml(
  siteData: SiteData,
  activePage: PageId,
  baseUrl: string,
  focusedBookId?: string,
  focusedPostId?: string
): string {
  return buildSemanticRouteInnerHtml(
    siteData,
    activePage,
    baseUrl,
    focusedBookId,
    focusedPostId
  );
}

/**
 * Generates clean semantic <noscript> HTML tailored to the requested route so non-JS crawlers
 * extract every page heading, internal navigation link, Education, Parents, Gallery <img> elements, and book metadata.
 */
export function generateCrawlerNoscriptHtml(
  siteData: SiteData,
  activePage: PageId,
  baseUrl: string,
  focusedBookId?: string,
  focusedPostId?: string
): string {
  return [
    '<noscript id="crawler-fallback">',
    buildSemanticRouteInnerHtml(siteData, activePage, baseUrl, focusedBookId, focusedPostId),
    '</noscript>',
  ].join('\n');
}

/**
 * Analyzes SEO, Crawler Readiness, and Google Knowledge Panel completeness
 */
export function analyzeSeoHealth(siteData: SiteData) {
  const totalReviews = (siteData.reviews || []).length;
  const booksWithRatings = siteData.books.filter(
    (b) => getBookRatingSummary(b, siteData.reviews).count > 0
  ).length;
  const hasPublisherData = siteData.books.every((b) => Boolean(b.publisherInfo?.name && b.isbn));
  const hasEducation = (siteData.author.education || []).some((e) =>
    Boolean(e.institution && e.institution.trim())
  );
  const hasParents = Boolean(
    siteData.author.parents?.fatherName?.trim() || siteData.author.parents?.motherName?.trim()
  );
  const hasGalleryPhotos =
    (siteData.gallery || []).length > 0 &&
    siteData.gallery.every((g) => Boolean(g.imageUrl?.trim() && g.caption?.trim()));
  const sameAsCount = buildAuthorSameAsLinks(siteData).length;

  const checks = [
    {
      name: 'Dedicated Crawler-Friendly Navigation Tabs',
      passed: ALL_SITE_ROUTES.length === 5,
      impact:
        'Top-level links for Home, About, Books, Gallery, and Blogs without hidden dropdown clutter',
    },
    {
      name: 'XML Image Sitemap (/sitemap.xml) & Robots Policy (/robots.txt)',
      passed: true,
      impact:
        'Guides Googlebot & Googlebot-Image directly to all pages, headshot, book covers, and gallery photos',
    },
    {
      name: 'Author Identity, Portrait & ProfilePage Schema',
      passed: Boolean(
        siteData.author.name && siteData.author.shortBio && siteData.author.photoUrl
      ),
      impact: 'Core entity record required for Google Knowledge Panel creation',
    },
    {
      name: 'Education Credentials (alumniOf Schema)',
      passed: hasEducation,
      impact: hasEducation
        ? 'University/school degrees linked as EducationalOrganization in JSON-LD and microdata'
        : 'Add your university or college on the About page to populate Knowledge Panel Education',
    },
    {
      name: 'Parents & Family Details (parent & birthPlace Schema)',
      passed: hasParents,
      impact: hasParents
        ? 'Parents and birthplace emitted on /about and in Person JSON-LD'
        : 'Add Father/Mother names on the About page so Google Knowledge Graph indexes Parents',
    },
    {
      name: 'Gallery Photos Connected to Person Entity',
      passed: hasGalleryPhotos,
      impact:
        'Every gallery photo links to Person.image + ImageGallery + XML Image Sitemap for Knowledge Panel Photos',
    },
    {
      name: 'Publisher Entity & ISBN-13 Extraction',
      passed: hasPublisherData,
      impact: 'Connects books, publisher, imprint, and ISBN-13 to Google Books & Knowledge Graph',
    },
    {
      name: 'Public Reader Reviews (AggregateRating)',
      passed: totalReviews > 0 || booksWithRatings > 0,
      impact: 'Enables star rating rich snippets in search results',
    },
    {
      name: `Verified Authority & Social Links (${sameAsCount} sameAs URLs)`,
      passed: sameAsCount >= 2,
      impact:
        'Cross-links your site with LinkedIn, IMDb, Wikidata, Google Books, Amazon Author, Goodreads, and Instagram',
    },
    {
      name: 'Notable Works, Genres & FAQ Knowledge Graph Markup',
      passed:
        siteData.books.length > 0 &&
        resolveAuthorFaqs(siteData).filter((f) => f.question.trim() && f.answer.trim()).length >= 2,
      impact:
        'Links books (workExample), topics (knowsAbout), languages, and People-Also-Ask FAQPage schema directly on /about',
    },
  ];

  const score = Math.round((checks.filter((c) => c.passed).length / checks.length) * 100);

  return {
    score,
    checks,
    totalBooks: siteData.books.length,
    totalPosts: (siteData.blogPosts || []).length,
    totalReviews,
    totalGallery: (siteData.gallery || []).length,
    totalRoutes: ALL_SITE_ROUTES.length,
    activeTheme: siteData.author.themePreset || 'editorial',
  };
}
