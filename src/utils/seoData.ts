import type { SiteData, PageId, AuthorProfile, Book } from '../types/index.ts';
import { buildHeroImageAlt, buildGalleryImageAlt } from './imageAlt.ts';
import { getBookRatingSummary } from './authorData.ts';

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

export function parsePathnamePage(pathname: string, hash = ''): PageId {
  const cleanPath = (pathname || '/').split('?')[0].replace(/^\/+|\/+$/g, '').toLowerCase();
  if (cleanPath) {
    if (cleanPath === 'books' || cleanPath.startsWith('books/')) {
      return 'books';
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

const DEFAULT_PORTRAIT_FALLBACK = '/src/assets/images/author_portrait_1793976661045.jpg';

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

function truncateSeoText(text: string, maxLength: number): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  const slice = normalized.slice(0, maxLength - 1);
  const lastSpace = slice.lastIndexOf(' ');
  const cutoff = lastSpace > maxLength * 0.6 ? slice.slice(0, lastSpace) : slice;
  return `${cutoff.replace(/[,:;.\-–—\s]+$/, '')}…`;
}

function formatBookHeadingWithAuthor(bookTitle: string, authorName: string): string {
  const cleanTitle = bookTitle.trim();
  const cleanAuthor = authorName.trim();
  if (!cleanAuthor || cleanTitle.toLowerCase().includes(cleanAuthor.toLowerCase())) {
    return cleanTitle;
  }
  return `${cleanTitle} by ${cleanAuthor}`;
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
      if (q) parsed.searchParams.set('q', q.trim());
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

  const topics = Array.from(
    new Set([...customTopics, ...bookGenres, ...genreFact, 'Fiction', 'Creative Writing'])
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

export function buildAuthorKnowledgeFaqs(siteData: {
  author: AuthorProfile;
  books: SiteData['books'];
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
  if (father || mother || birthPlace) {
    const parts = [
      father ? `Father: ${father}` : '',
      mother ? `Mother: ${mother}` : '',
      birthPlace ? `Birthplace: ${birthPlace}` : '',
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
  focusedBookId?: string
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
  const meta = getSeoMetadata(siteData, activePage, baseUrl, focusedBook?.id);
  const pagePath = focusedBook ? getBookPath(focusedBook) : getPagePath(activePage);
  const canonicalUrl = `${baseUrl}${pagePath === '/' ? '/' : pagePath}`;

  const portraitUrl = normalizeUrl(author.photoUrl, baseUrl);
  const rawHeroImg = siteData.hero?.heroImage?.trim() || '';
  const hasUsableHeroImg =
    Boolean(rawHeroImg) && !rawHeroImg.startsWith('data:') && !rawHeroImg.startsWith('blob:');
  const heroUrl = hasUsableHeroImg ? normalizeUrl(rawHeroImg, baseUrl) : portraitUrl;

  const copyrightNotice = `© ${new Date().getFullYear()} ${author.name}`;

  const heroAltDesc = buildHeroImageAlt({
    authorName: author.name,
    heroImageCaption: siteData.hero?.heroImageCaption,
    authorPhotoCaption: author.photoCaption,
    heroImage: siteData.hero?.heroImage || author.photoUrl,
    heroImageFileName: siteData.hero?.heroImageFileName,
    subtitle: author.subtitle,
  });

  const portraitImageObject = {
    '@type': 'ImageObject',
    '@id': `${baseUrl}/#author-portrait`,
    url: portraitUrl,
    contentUrl: portraitUrl,
    name: `${author.name} Official Portrait`,
    caption: author.photoCaption || `Official photograph of ${author.name}`,
    description: heroAltDesc,
    creditText: author.name,
    copyrightNotice,
    representativeOfPage: true,
    creator: {
      '@id': `${baseUrl}/#author`,
    },
  };

  const heroImageObject =
    hasUsableHeroImg && heroUrl !== portraitUrl
      ? {
          '@type': 'ImageObject',
          '@id': `${baseUrl}/#author-hero`,
          url: heroUrl,
          contentUrl: heroUrl,
          name: `${author.name} Showcase Portrait`,
          caption: siteData.hero?.heroImageCaption || `Author showcase photograph of ${author.name}`,
          description: heroAltDesc,
          creditText: author.name,
          copyrightNotice,
          creator: {
            '@id': `${baseUrl}/#author`,
          },
        }
      : null;

  const galleryImageObjects = (siteData.gallery || [])
    .filter((g) => Boolean(g.imageUrl && g.imageUrl.trim() && !g.imageUrl.trim().startsWith('data:')))
    .map((g) => {
      const imgUrl = normalizeUrl(g.imageUrl, baseUrl);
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
        name: `${g.title} — ${author.name}`,
        caption: g.caption || `${g.title} (${author.name})`,
        description: galDesc,
        creditText: author.name,
        copyrightNotice,
        ...(isoDate ? { datePublished: isoDate } : {}),
        creator: {
          '@id': `${baseUrl}/#author`,
        },
        author: {
          '@id': `${baseUrl}/#author`,
        },
      };
    });

  const alumniOfNodes = (author.education || [])
    .filter((edu) => Boolean(edu.institution && edu.institution.trim()))
    .map((edu) => ({
      '@type': 'EducationalOrganization',
      name: edu.institution.trim(),
      ...(edu.location?.trim() ? { address: edu.location.trim() } : {}),
      ...(edu.degree || edu.field || edu.year
        ? {
            description: [edu.degree, edu.field, edu.year]
              .map((s) => s?.trim())
              .filter(Boolean)
              .join(' · '),
          }
        : {}),
    }));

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

  const authorPerson = {
    '@type': 'Person',
    '@id': `${baseUrl}/#author`,
    name: author.name,
    alternateName: [author.name, `${author.name} (Author)`],
    jobTitle: jobTitles,
    description: author.shortBio,
    image: [
      portraitImageObject,
      ...(heroImageObject ? [heroImageObject] : []),
      ...galleryImageObjects,
    ],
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
          },
        }
      : {}),
    ...(author.parents?.familyLocation?.trim()
      ? {
          homeLocation: {
            '@type': 'Place',
            name: author.parents.familyLocation.trim(),
          },
        }
      : {}),
    ...(author.nationality?.trim() ? { nationality: author.nationality.trim() } : {}),
    ...(author.awards?.trim() ? { award: author.awards.trim() } : {}),
    knowsLanguage: languages,
    ...(alumniOfNodes.length > 0 ? { alumniOf: alumniOfNodes } : {}),
    ...(parentNodes.length > 0 ? { parent: parentNodes } : {}),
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
    })),
  };

  const profilePage = {
    '@type': 'ProfilePage',
    '@id': `${baseUrl}/about#profile`,
    url: `${baseUrl}/about`,
    name: `About ${author.name} | Biography, Education & Parents`,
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
    publisher: {
      '@id': `${baseUrl}/#author`,
    },
    potentialAction: {
      '@type': 'SearchAction',
      target: `${baseUrl}/books?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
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
        '/src/assets/images/book_cover_hypothesis_1793976660929.jpg'
      )
    : '';

  const currentWebPage = {
    '@type': focusedBook
      ? 'WebPage'
      : activePage === 'about'
      ? 'AboutPage'
      : activePage === 'books'
      ? 'CollectionPage'
      : activePage === 'gallery'
      ? 'ImageGallery'
      : activePage === 'blogs'
      ? 'Blog'
      : 'WebPage',
    '@id': `${canonicalUrl}#webpage`,
    url: canonicalUrl,
    name: meta.title,
    description: meta.description,
    primaryImageOfPage: focusedBook
      ? {
          '@type': 'ImageObject',
          url: focusedBookCoverUrl,
          contentUrl: focusedBookCoverUrl,
          name: `${focusedBook.title.trim()} Book Cover`,
        }
      : activePage === 'gallery' && galleryImageObjects.length > 0
      ? { '@id': galleryImageObjects[0]['@id'] }
      : { '@id': portraitImageObject['@id'] },
    ...(focusedBook
      ? {
          mainEntity: { '@id': `${baseUrl}/#book-${focusedBook.id}` },
        }
      : activePage === 'blogs' && (blogPosts || []).length > 0
      ? {
          mainEntity: { '@id': `${baseUrl}/blogs#blog` },
        }
      : {}),
    isPartOf: {
      '@id': `${baseUrl}/#website`,
    },
    about: focusedBook
      ? { '@id': `${baseUrl}/#book-${focusedBook.id}` }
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

    const publisherObj = {
      '@type': 'Organization',
      name: book.publisherInfo?.name || 'Independent Press',
      ...(book.publisherInfo?.parentCompany
        ? { legalName: book.publisherInfo.parentCompany }
        : {}),
      ...(book.publisherInfo?.url ? { url: book.publisherInfo.url } : {}),
      ...(book.publisherInfo?.publicationCity
        ? {
            location: {
              '@type': 'Place',
              name: book.publisherInfo.publicationCity,
            },
          }
        : {}),
    };

    const schemaReviews = sampledReviews.map((r) => {
      const isoRevDate = toIsoDateString(r.date);
      return {
        '@type': 'Review',
        author: {
          '@type': 'Person',
          name: r.authorName,
        },
        ...(isoRevDate ? { datePublished: isoRevDate } : {}),
        name: r.reviewTitle || `${book.title} Reader Review`,
        reviewBody: r.content,
        itemReviewed: {
          '@id': `${baseUrl}/#book-${book.id}`,
        },
        reviewRating: {
          '@type': 'Rating',
          ratingValue: r.rating,
          bestRating: 5,
          worstRating: 1,
        },
      };
    });

    const retailerUrls = book.buyLinks.map((l) => l.url).filter((u) => /^https?:\/\//i.test(u));
    const bookIsoDate = toIsoDateString(book.releaseDate);
    const cleanTitle = book.title.trim();
    const isbnVal = (book.isbn || book.publisherInfo?.isbn13 || '').trim();

    const cleanHeadline = getCleanBookTagline(book);

    return {
      '@type': 'Book',
      '@id': `${baseUrl}/#book-${book.id}`,
      url: bookUrl,
      mainEntityOfPage: bookUrl,
      name: cleanTitle,
      ...(cleanHeadline ? { headline: cleanHeadline } : {}),
      genre: book.genre,
      ...(isbnVal ? { isbn: isbnVal } : {}),
      ...(book.publisherInfo?.imprint ? { bookEdition: book.publisherInfo.imprint } : {}),
      author: {
        '@id': `${baseUrl}/#author`,
      },
      image: normalizeUrl(book.coverImage, baseUrl, '/src/assets/images/book_cover_hypothesis_1793976660929.jpg'),
      description: getCleanBookDescription(book, author.name),
      ...(bookIsoDate ? { datePublished: bookIsoDate } : {}),
      bookFormat:
        book.format === 'audio'
          ? 'https://schema.org/AudiobookFormat'
          : 'https://schema.org/Hardcover',
      inLanguage: 'en-US',
      publisher: publisherObj,
      ...(retailerUrls.length > 0 ? { sameAs: retailerUrls } : {}),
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
      offers: book.buyLinks.map((link) => ({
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

  const postEntities = (blogPosts || []).slice(0, 8).map((post) => {
    const isoPostDate = toIsoDateString(post.date);
    return {
      '@type': 'BlogPosting',
      '@id': `${baseUrl}/#post-${post.id}`,
      url: `${baseUrl}/blogs`,
      headline: post.title,
      ...(isoPostDate ? { datePublished: isoPostDate } : {}),
      author: {
        '@id': `${baseUrl}/#author`,
      },
      publisher: {
        '@id': `${baseUrl}/#author`,
      },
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
          author: { '@id': `${baseUrl}/#author` },
          publisher: { '@id': `${baseUrl}/#author` },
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
          creator: {
            '@id': `${baseUrl}/#author`,
          },
          mainEntityOfPage: {
            '@id': `${baseUrl}/gallery#webpage`,
          },
          image: galleryImageObjects,
          associatedMedia: galleryImageObjects,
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
  focusedBookId?: string
) {
  const { author, books, gallery } = siteData;
  const focusedBookFromPath = parseBookSlugFromPath(activeSection, books);
  const page = focusedBookFromPath
    ? 'books'
    : parsePathnamePage(`/${activeSection.replace(/^\/+/, '')}`);
  const focusedBook =
    page === 'books'
      ? focusedBookFromPath ||
        (focusedBookId ? books.find((b) => b.id === focusedBookId) : undefined)
      : undefined;
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const path = focusedBook ? getBookPath(focusedBook) : getPagePath(page);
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
  let pageDesc = truncateSeoText(
    `${author.name} — ${author.shortBio} Explore books, biography, and gallery.`,
    160
  );
  let ogType = 'website';
  let ogImage = normalizeUrl(author.photoUrl, cleanBase);
  let ogImageAlt = heroAlt;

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
        '/src/assets/images/book_cover_hypothesis_1793976660929.jpg'
      );
    }
  } else if (page === 'books') {
    pageTitle = `Books & Novels | ${author.name} Official Catalog`;
    pageDesc = truncateSeoText(
      `Browse published novels, novellas, publisher editions, ISBN-13 details, and reader ratings & reviews for ${author.name}.`,
      160
    );
  } else if (page === 'about') {
    const eduSummary = (author.education || [])
      .map((e) => e.institution)
      .filter(Boolean)
      .slice(0, 2)
      .join(', ');
    pageTitle = `About ${author.name} | Biography, Education & Parents`;
    pageDesc = truncateSeoText(
      `Official biography, published books, genres, education${eduSummary ? ` (${eduSummary})` : ''}, and family background of ${author.name}.`,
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
    pageTitle = `Blog & Studio Journal | ${author.name}`;
    pageDesc = truncateSeoText(
      `Latest book announcements, cover reveals, studio journal articles, and writing updates directly from author ${author.name}.`,
      160
    );
    ogType = 'blog';
  } else if (page === 'privacy') {
    pageTitle = `Privacy Policy | ${author.name}`;
    pageDesc = truncateSeoText(
      siteData.contactSettings?.privacyText ||
        `Privacy policy and reader data handling notice for ${author.name}'s official website.`,
      160
    );
  } else if (page === 'terms') {
    pageTitle = `Terms of Use | ${author.name}`;
    pageDesc = truncateSeoText(
      siteData.contactSettings?.termsText ||
        `Terms of use, literary rights, and copyright notice for ${author.name}'s official website.`,
      160
    );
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

  return {
    title: pageTitle,
    description: pageDesc,
    canonicalUrl,
    ogType,
    ogImage,
    ogImageAlt,
    keywords: dynamicKeywords,
    author: author.name,
  };
}

/**
 * Generates standards-compliant robots.txt inviting Googlebot, Googlebot-Image, and AI search crawlers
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
    'User-agent: OAI-SearchBot',
    'Allow: /',
    '',
    'User-agent: GPTBot',
    'Allow: /',
    '',
    'User-agent: Google-Extended',
    'Allow: /',
    '',
    'User-agent: PerplexityBot',
    'Allow: /',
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
      const featuredGalleryXml = (siteData.gallery || [])
        .filter((g) => Boolean(g.imageUrl?.trim()))
        .slice(0, 4)
        .map(
          (g) =>
            `\n    <image:image>\n      <image:loc>${escapeXml(normalizeUrl(g.imageUrl, cleanBase))}</image:loc>\n      <image:title>${escapeXml(`${g.title} — ${authorName}`)}</image:title>\n      <image:caption>${escapeXml(g.caption || g.title)}</image:caption>\n    </image:image>`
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
            `\n    <image:image>\n      <image:loc>${escapeXml(normalizeUrl(g.imageUrl, cleanBase))}</image:loc>\n      <image:title>${escapeXml(`${g.title} — ${authorName}`)}</image:title>\n      <image:caption>${escapeXml(g.caption || `${g.title} (${g.date})`)}</image:caption>\n    </image:image>`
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
          '/src/assets/images/book_cover_hypothesis_1793976660929.jpg'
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

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...routeEntries,
    ...bookEntries,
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
  const educationLines = (author.education || []).map(
    (e) =>
      `- ${[e.degree, e.field].filter(Boolean).join(' in ')} — ${e.institution}${
        e.location ? `, ${e.location}` : ''
      }${e.year ? ` (${e.year})` : ''}`
  );
  const parentLines = [
    author.parents?.fatherName ? `- Father: ${author.parents.fatherName}` : null,
    author.parents?.motherName ? `- Mother: ${author.parents.motherName}` : null,
    author.birthPlace ? `- Birthplace: ${author.birthPlace}` : null,
    author.nationality ? `- Nationality: ${author.nationality}` : null,
    author.parents?.familyLocation ? `- Family Roots: ${author.parents.familyLocation}` : null,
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
    '## Latest Articles & News',
    ...(blogPosts || []).map(
      (p) => `- **${p.title}** (${p.date}): ${p.excerpt}`
    ),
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
  focusedBookId?: string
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
          .map(
            (e) =>
              `<li>${escapeHtml(e.institution)} — ${escapeHtml(
                [e.degree, e.field, e.location, e.year].filter(Boolean).join(', ')
              )}</li>`
          )
          .join('\n')}</ul>`
      : '';

  const parentFacts = [
    author.parents?.fatherName ? `Father: ${author.parents.fatherName}` : '',
    author.parents?.motherName ? `Mother: ${author.parents.motherName}` : '',
    author.birthPlace ? `Birthplace: ${author.birthPlace}` : '',
    author.nationality ? `Nationality: ${author.nationality}` : '',
    author.parents?.familyLocation ? `Family Roots: ${author.parents.familyLocation}` : '',
  ].filter(Boolean);

  const parentsHtml =
    parentFacts.length > 0 || author.parents?.familyNote
      ? `<h2>Parents &amp; Family</h2><ul>${parentFacts
          .map((item) => `<li>${escapeHtml(item)}</li>`)
          .join('\n')}</ul>${
          author.parents?.familyNote ? `<p>${escapeHtml(author.parents.familyNote)}</p>` : ''
        }`
      : '';

  const renderBookCrawlerItem = (b: Book, headingTag: 'h1' | 'h2' = 'h2') => {
    const ratingSummary = getBookRatingSummary(b, allReviews);
    const bookReviews = allReviews.filter((r) => r.bookId === b.id);
    const reviewSlice = selectRepresentativeReviews(bookReviews, headingTag === 'h1' ? 25 : 5);
    const ratingHtml =
      ratingSummary.count > 0 && ratingSummary.average > 0
        ? `<div itemprop="aggregateRating" itemscope itemtype="https://schema.org/AggregateRating"><span itemprop="ratingValue">${ratingSummary.average}</span> / <span itemprop="bestRating">5</span> (<span itemprop="ratingCount">${ratingSummary.count}</span> <span itemprop="reviewCount">${ratingSummary.count}</span> reviews)</div>`
        : '';
    const reviewsHtml =
      reviewSlice.length > 0
        ? `<ul>${reviewSlice
            .map(
              (r) =>
                `<li itemprop="review" itemscope itemtype="https://schema.org/Review"><strong itemprop="name">${escapeHtml(
                  r.reviewTitle || `${b.title} Review`
                )}</strong> — <span itemprop="reviewRating" itemscope itemtype="https://schema.org/Rating"><span itemprop="ratingValue">${r.rating}</span>/5</span> by <span itemprop="author" itemscope itemtype="https://schema.org/Person"><span itemprop="name">${escapeHtml(
                  r.authorName
                )}</span></span> (${escapeHtml(r.date)}): <span itemprop="reviewBody">${escapeHtml(
                  r.content
                )}</span></li>`
            )
            .join('\n')}</ul>`
        : '';

    const cleanTitle = b.title.trim();
    const coverAlt = `${formatBookHeadingWithAuthor(cleanTitle, author.name)} (${b.genre}) book cover`;
    const cleanBookSyn = getCleanBookDescription(b, author.name);
    const cleanTagline = getCleanBookTagline(b);
    const cleanIsbn = (b.isbn || b.publisherInfo?.isbn13 || '').trim();
    const cleanPubName = (b.publisherInfo?.name || '').trim();
    const cleanParentCo = (b.publisherInfo?.parentCompany || '').trim();
    return `<article itemscope itemtype="https://schema.org/Book">
      <${headingTag}><a href="${escapeHtml(getBookPath(b))}" itemprop="name">${escapeHtml(cleanTitle)}</a></${headingTag}>
      <img itemprop="image" src="${escapeHtml(normalizeUrl(b.coverImage, cleanBase, '/src/assets/images/book_cover_hypothesis_1793976660929.jpg'))}" alt="${escapeHtml(coverAlt)}" />
      <p itemprop="description">${cleanTagline ? `${escapeHtml(cleanTagline)} — ` : ''}Genre: <span itemprop="genre">${escapeHtml(b.genre)}</span> | Release: ${escapeHtml(b.releaseDate)}${cleanIsbn ? ` | ISBN: <span itemprop="isbn">${escapeHtml(cleanIsbn)}</span>` : ''}${cleanPubName ? ` | Publisher: ${escapeHtml(cleanPubName)}${cleanParentCo ? ` (${escapeHtml(cleanParentCo)})` : ''}` : ''}</p>
      <p>${escapeHtml(cleanBookSyn)}</p>
      ${ratingHtml}
      ${reviewsHtml}
    </article>`;
  };

  let bodyHtml = '';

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
    bodyHtml = `
      <h1>About ${escapeHtml(author.name)}</h1>
      <img src="${escapeHtml(portraitUrl)}" alt="${escapeHtml(portraitAlt)}" />
      <p>${escapeHtml(author.shortBio)}</p>
      ${author.bioParagraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('\n')}
      <h2>Notable Works, Genres &amp; Publishers</h2>
      <p>Genres &amp; Topics: ${escapeHtml(topics.join(', '))}${publisherSummary ? ` | Publishers: ${escapeHtml(publisherSummary)}` : ''} | Languages: ${escapeHtml(languages.join(', '))}</p>
      <ul>${books.map((b) => `<li><a href="${escapeHtml(getBookPath(b))}">${escapeHtml(b.title)}</a>${b.publisherInfo?.name ? ` (${escapeHtml(b.publisherInfo.name)})` : ''}${b.isbn ? ` — ISBN ${escapeHtml(b.isbn)}` : ''}</li>`).join('\n')}</ul>
      ${educationHtml}
      ${parentsHtml}
      ${faqs.length > 0 ? `<h2>Frequently Asked Questions</h2><dl>${faqs.map((f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`).join('\n')}</dl>` : ''}
    `;
  } else if (activePage === 'books') {
    const focusedBook = focusedBookId ? books.find((b) => b.id === focusedBookId) : undefined;
    if (focusedBook) {
      const otherBooks = books.filter((b) => b.id !== focusedBook.id);
      bodyHtml = `
        ${renderBookCrawlerItem(focusedBook, 'h1')}
        ${otherBooks.length > 0 ? `<h2>More Books by ${escapeHtml(author.name)}</h2><ul>${otherBooks.map((b) => `<li><a href="${escapeHtml(getBookPath(b))}">${escapeHtml(b.title)}</a></li>`).join('\n')}</ul>` : ''}
      `;
    } else {
      bodyHtml = `
        <h1>Books &amp; Novels by ${escapeHtml(author.name)}</h1>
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
    `;
  } else if (activePage === 'blogs') {
    bodyHtml = `
      <h1>Blog &amp; Studio Journal — ${escapeHtml(author.name)}</h1>
      <ul>
        ${blogPosts.map((p) => `<li><h2>${escapeHtml(p.title)}</h2><p>${escapeHtml(p.date)} · ${escapeHtml(p.authorByline)} — ${escapeHtml(p.excerpt)}</p></li>`).join('\n')}
      </ul>
    `;
  } else if (activePage === 'privacy') {
    bodyHtml = `
      <h1>Privacy Policy — ${escapeHtml(author.name)}</h1>
      <p>${escapeHtml(siteData.contactSettings?.privacyText || 'Reader privacy and data handling notice.')}</p>
      ${siteData.contactSettings?.email?.trim() ? `<p>Studio Contact: <a href="mailto:${escapeHtml(siteData.contactSettings.email.trim())}">${escapeHtml(siteData.contactSettings.email.trim())}</a></p>` : ''}
    `;
  } else if (activePage === 'terms') {
    bodyHtml = `
      <h1>Terms of Use — ${escapeHtml(author.name)}</h1>
      <p>${escapeHtml(siteData.contactSettings?.termsText || 'Copyright and terms of use notice.')}</p>
      ${siteData.contactSettings?.email?.trim() ? `<p>Rights &amp; Editorial Inquiries: <a href="mailto:${escapeHtml(siteData.contactSettings.email.trim())}">${escapeHtml(siteData.contactSettings.email.trim())}</a></p>` : ''}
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
      ${educationHtml}
      ${parentsHtml}
      <h2>Featured Books</h2>
      <ul>
        ${books.map((b) => `<li><a href="${escapeHtml(getBookPath(b))}">${escapeHtml(b.title.trim())}</a>${b.publisherInfo?.name ? ` (${escapeHtml(b.publisherInfo.name)}${b.isbn?.trim() ? `, ISBN ${escapeHtml(b.isbn.trim())}` : ''})` : ''}</li>`).join('\n')}
      </ul>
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

  const profileLinks = buildAuthorProfileLinks(author);
  const contactEmail = siteData.contactSettings?.email?.trim();
  const legalLinksHtml = LEGAL_ROUTES.map(
    (r) => `<a href="${escapeHtml(r.path)}">${escapeHtml(r.label)}</a>`
  ).join(' | ');
  const profileLinksNavHtml =
    profileLinks.length > 0
      ? `<nav aria-label="Official Profiles">${profileLinks
          .map(
            (l) =>
              `<a href="${escapeHtml(l.url)}" rel="me noopener noreferrer">${escapeHtml(l.label)}</a>`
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
  focusedBookId?: string
): string {
  return buildSemanticRouteInnerHtml(siteData, activePage, baseUrl, focusedBookId);
}

/**
 * Generates clean semantic <noscript> HTML tailored to the requested route so non-JS crawlers
 * extract every page heading, internal navigation link, Education, Parents, Gallery <img> elements, and book metadata.
 */
export function generateCrawlerNoscriptHtml(
  siteData: SiteData,
  activePage: PageId,
  baseUrl: string,
  focusedBookId?: string
): string {
  return [
    '<noscript id="crawler-fallback">',
    buildSemanticRouteInnerHtml(siteData, activePage, baseUrl, focusedBookId),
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
