import type {
  SiteData,
  Book,
  Category,
  AuthorProfile,
  HeroConfig,
  ContactSettings,
  BlogPost,
  BlogComment,
  ReaderReview,
  PublisherInfo,
} from '../types/index.ts';
import { INITIAL_SITE_DATA } from '../data/initialData.ts';

export const STORAGE_KEY = 'author_site_custom_data_v1';

export const DEFAULT_AUTHOR_PORTRAIT_URL =
  INITIAL_SITE_DATA.author.photoUrl ||
  'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgvc-moz1owyon1iHCDWjopSvMGTaO51ZNPOculTr92KbmBfEZ5P46VSCwdRuYPhCtgVm3zTVd82p05pE_57CdoCMGcdwSXtmpB14zr1Zt0-FaxLYI5_i0X3S79EACoredUwZ9cVKrWG1iIYNB4tm3yAYIsyREMKYrBqeHpH75QQ_PQmBCA7tykNsz_DvE8/s1152/44.png';

export const DEFAULT_BOOK_COVER_URL =
  INITIAL_SITE_DATA.books[0]?.coverImage ||
  'https://m.media-amazon.com/images/W/BW_MEDIAX_AVIF_MEASUREMENT_1306696-T4/images/I/711AZlgMywL._SL1500_.jpg';

const LEGACY_IMAGE_FIXES: Record<string, string> = {
  '/src/assets/images/book_cover_brain_1793976661339.jpg': '/src/assets/images/book_cover_brain_1793976662195.jpg',
  '/src/assets/images/book_cover_belowzero_1793976661912.jpg': '/src/assets/images/book_cover_novella_1793976662222.jpg',
  '/src/assets/images/author_portrait_1793976661045.jpg': DEFAULT_AUTHOR_PORTRAIT_URL,
};

export function repairImagePath(url: string | undefined, fallback: string): string {
  if (!url) return fallback;
  return LEGACY_IMAGE_FIXES[url] || url;
}

function isLegacyTemplateCache(data: SiteData | null | undefined): boolean {
  if (!data) return false;
  const authorName = (data.author?.name || '').trim().toLowerCase();
  const photo = (data.author?.photoUrl || '').trim();
  return (
    authorName === 'ali hazelwood' ||
    photo.includes('author_portrait_1793976661045.jpg')
  );
}

export function normalizeAuthorKnowledgeFields(
  parsedAuthor: Partial<AuthorProfile> | undefined
): AuthorProfile {
  const isDefaultAuthor =
    !parsedAuthor?.name || parsedAuthor.name.trim() === INITIAL_SITE_DATA.author.name;

  const eduFact = (parsedAuthor?.fastFacts || []).find(
    (f) => f.label.trim().toLowerCase() === 'education'
  );

  const fallbackEducation = isDefaultAuthor
    ? INITIAL_SITE_DATA.author.education
    : eduFact?.value?.trim()
    ? [
        {
          id: 'edu-1',
          degree: eduFact.value.trim(),
          field: '',
          institution: 'University / College Name',
          location: '',
          year: '',
        },
      ]
    : [];

  const fallbackParents = isDefaultAuthor
    ? INITIAL_SITE_DATA.author.parents || {}
    : { fatherName: '', motherName: '', familyLocation: '', familyNote: '' };

  return {
    ...INITIAL_SITE_DATA.author,
    ...parsedAuthor,
    shortBio: parsedAuthor?.shortBio || INITIAL_SITE_DATA.author.shortBio,
    fastFacts:
      Array.isArray(parsedAuthor?.fastFacts) && parsedAuthor.fastFacts.length > 0
        ? parsedAuthor.fastFacts
        : INITIAL_SITE_DATA.author.fastFacts,
    education:
      Array.isArray(parsedAuthor?.education) && parsedAuthor.education.length > 0
        ? parsedAuthor.education
        : fallbackEducation,
    parents: {
      ...fallbackParents,
      ...(parsedAuthor?.parents && typeof parsedAuthor.parents === 'object'
        ? parsedAuthor.parents
        : {}),
    },
    birthPlace:
      typeof parsedAuthor?.birthPlace === 'string'
        ? parsedAuthor.birthPlace
        : isDefaultAuthor
        ? INITIAL_SITE_DATA.author.birthPlace || ''
        : '',
    nationality:
      typeof parsedAuthor?.nationality === 'string'
        ? parsedAuthor.nationality
        : isDefaultAuthor
        ? INITIAL_SITE_DATA.author.nationality || ''
        : '',
    authorityLinks: Array.isArray(parsedAuthor?.authorityLinks)
      ? parsedAuthor.authorityLinks
      : INITIAL_SITE_DATA.author.authorityLinks || [],
    publishersNote:
      typeof parsedAuthor?.publishersNote === 'string'
        ? parsedAuthor.publishersNote
        : undefined,
    knowledgeFaqs: Array.isArray(parsedAuthor?.knowledgeFaqs)
      ? parsedAuthor.knowledgeFaqs.map((faq, idx) => ({
          id: typeof faq?.id === 'string' && faq.id.trim() ? faq.id : `faq-custom-${idx + 1}`,
          question: typeof faq?.question === 'string' ? faq.question : '',
          answer: typeof faq?.answer === 'string' ? faq.answer : '',
        }))
      : undefined,
  };
}

export function mergeSiteDataFields(parsed: Partial<SiteData>): SiteData {
  const initialBookMap = new Map(INITIAL_SITE_DATA.books.map((b) => [b.id, b]));
  return {
    ...INITIAL_SITE_DATA,
    ...parsed,
    author: {
      ...normalizeAuthorKnowledgeFields(parsed.author),
      photoUrl: repairImagePath(parsed.author?.photoUrl, DEFAULT_AUTHOR_PORTRAIT_URL),
    },
    hero:
      parsed.hero && typeof parsed.hero === 'object'
        ? {
            ...INITIAL_SITE_DATA.hero,
            ...parsed.hero,
            heroImage: repairImagePath(parsed.hero.heroImage, DEFAULT_AUTHOR_PORTRAIT_URL),
            stats:
              Array.isArray(parsed.hero.stats) && parsed.hero.stats.length > 0
                ? parsed.hero.stats
                : INITIAL_SITE_DATA.hero.stats,
          }
        : INITIAL_SITE_DATA.hero,
    books: Array.isArray(parsed.books)
      ? parsed.books.map((b: Book) => {
          const initB = initialBookMap.get(b.id);
          return {
            ...b,
            coverImage: repairImagePath(
              b.coverImage,
              initB?.coverImage || DEFAULT_BOOK_COVER_URL
            ),
            genre: b.genre || initB?.genre || 'Contemporary Romance',
            isbn: b.isbn ?? initB?.isbn ?? '',
            customRating:
              typeof b.customRating === 'number' && Number.isFinite(b.customRating) && b.customRating > 0
                ? Number(Math.min(5, Math.max(1, b.customRating)).toFixed(1))
                : undefined,
            customReviewCount:
              typeof b.customReviewCount === 'number' &&
              Number.isFinite(b.customReviewCount) &&
              b.customReviewCount >= 0
                ? Math.round(b.customReviewCount)
                : undefined,
            publisherInfo: b.publisherInfo || initB?.publisherInfo || {
              name: 'Berkley',
              parentCompany: 'Penguin Random House LLC',
              url: 'https://www.penguinrandomhouse.com',
              imprint: 'Berkley Romance',
              isbn13: b.isbn || '978-0593336823',
              publicationCity: 'New York',
            },
          };
        })
      : INITIAL_SITE_DATA.books,
    blogPosts: Array.isArray(parsed.blogPosts)
      ? parsed.blogPosts.map((p: BlogPost) => ({
          ...p,
          comments: Array.isArray(p.comments) ? p.comments : [],
          relatedBookIds: Array.isArray(p.relatedBookIds)
            ? p.relatedBookIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
            : undefined,
          backlinks: Array.isArray(p.backlinks)
            ? p.backlinks.filter(
                (bl) =>
                  Boolean(bl && typeof bl.label === 'string' && bl.label.trim() && typeof bl.url === 'string' && bl.url.trim())
              )
            : undefined,
        }))
      : INITIAL_SITE_DATA.blogPosts,
    reviews: Array.isArray(parsed.reviews) ? parsed.reviews : INITIAL_SITE_DATA.reviews,
    faqs: Array.isArray(parsed.faqs) ? parsed.faqs : INITIAL_SITE_DATA.faqs,
    extras: Array.isArray(parsed.extras) ? parsed.extras : INITIAL_SITE_DATA.extras,
    campaigns: Array.isArray(parsed.campaigns) ? parsed.campaigns : INITIAL_SITE_DATA.campaigns,
    activities: Array.isArray(parsed.activities) ? parsed.activities : INITIAL_SITE_DATA.activities,
    gallery: Array.isArray(parsed.gallery) ? parsed.gallery : INITIAL_SITE_DATA.gallery,
    principles: Array.isArray(parsed.principles) ? parsed.principles : INITIAL_SITE_DATA.principles,
    inspirations: Array.isArray(parsed.inspirations)
      ? parsed.inspirations
      : INITIAL_SITE_DATA.inspirations,
    testimonials: Array.isArray(parsed.testimonials)
      ? parsed.testimonials
      : INITIAL_SITE_DATA.testimonials,
    contactSettings:
      parsed.contactSettings && typeof parsed.contactSettings === 'object'
        ? { ...INITIAL_SITE_DATA.contactSettings, ...parsed.contactSettings }
        : INITIAL_SITE_DATA.contactSettings,
    pageCopy: {
      ...(INITIAL_SITE_DATA.pageCopy || {}),
      ...(parsed.pageCopy && typeof parsed.pageCopy === 'object' ? parsed.pageCopy : {}),
    },
    updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : undefined,
  };
}

export function mergeServerAndLocalData(
  serverData: SiteData | null | undefined,
  localData: SiteData | null | undefined,
  canEditHere: boolean
): SiteData {
  const validServer = serverData && validateSiteData(serverData) ? mergeSiteDataFields(serverData) : null;
  const rawValidLocal = localData && validateSiteData(localData) ? mergeSiteDataFields(localData) : null;
  const validLocal =
    rawValidLocal &&
    !(isLegacyTemplateCache(rawValidLocal) && !isLegacyTemplateCache(INITIAL_SITE_DATA))
      ? rawValidLocal
      : null;

  if (!canEditHere) {
    // Public/shared preview visitors always see the studio-saved server or bundled production data
    return validServer || INITIAL_SITE_DATA;
  }

  if (validServer && validLocal) {
    const serverTs = validServer.updatedAt ?? 0;
    const localTs = validLocal.updatedAt ?? 0;
    return localTs > serverTs ? validLocal : validServer;
  }

  return validLocal || validServer || INITIAL_SITE_DATA;
}

export function loadSiteData(canEditHere = false): SiteData {
  if (typeof window === 'undefined') {
    return INITIAL_SITE_DATA;
  }

  let embeddedServer = (window as { __SITE_DATA__?: unknown }).__SITE_DATA__;
  if (!embeddedServer && typeof document !== 'undefined') {
    const jsonEl = document.getElementById('studio-site-data');
    if (jsonEl?.textContent) {
      try {
        embeddedServer = JSON.parse(jsonEl.textContent);
      } catch {
        embeddedServer = undefined;
      }
    }
  }
  const validEmbedded = validateSiteData(embeddedServer) ? embeddedServer : null;

  let validLocal: SiteData | null = null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (validateSiteData(parsed)) {
        validLocal = parsed;
      }
    }
  } catch {
    validLocal = null;
  }

  return mergeServerAndLocalData(validEmbedded, validLocal, canEditHere);
}

export function saveSiteData(data: SiteData): boolean {
  if (typeof window === 'undefined') return false;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function resetSiteData(): SiteData {
  const fresh: SiteData = {
    ...INITIAL_SITE_DATA,
    updatedAt: Date.now(),
  };
  if (typeof window !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY);
  }
  return fresh;
}

export function validateSiteData(data: unknown): data is SiteData {
  if (!data || typeof data !== 'object') return false;
  const d = data as Partial<SiteData>;
  if (!d.author || typeof d.author.name !== 'string') return false;
  if (!Array.isArray(d.categories) || d.categories.length === 0) return false;
  if (!Array.isArray(d.books)) return false;
  return true;
}

export function filterBooks(
  books: Book[],
  options: {
    query?: string;
    categoryId?: string;
    format?: string;
  }
): Book[] {
  const { query, categoryId, format } = options;
  const cleanQuery = query?.trim().toLowerCase();

  return books.filter((book) => {
    if (categoryId && categoryId !== 'all' && book.categoryId !== categoryId) {
      return false;
    }
    if (format && format !== 'all' && book.format !== format) {
      return false;
    }
    if (cleanQuery) {
      const matchTitle = book.title.toLowerCase().includes(cleanQuery);
      const matchTagline = book.tagline.toLowerCase().includes(cleanQuery);
      const matchGenre = book.genre?.toLowerCase().includes(cleanQuery);
      const matchSeries = book.series?.toLowerCase().includes(cleanQuery);
      const matchSynopsis = book.synopsis.some((p) => p.toLowerCase().includes(cleanQuery));
      if (!matchTitle && !matchTagline && !matchGenre && !matchSeries && !matchSynopsis) {
        return false;
      }
    }
    return true;
  });
}

export function groupBooksByCategory(
  categories: Category[],
  books: Book[]
): Array<{ category: Category; books: Book[] }> {
  return categories
    .map((category) => {
      const matchedBooks = books.filter((b) => b.categoryId === category.id);
      return {
        category,
        books: matchedBooks,
      };
    })
    .filter((group) => group.books.length > 0);
}

export function createNewBook(categoryId: string): Book {
  const id = 'book-' + Date.now();
  return {
    id,
    categoryId,
    title: 'New Book Title',
    series: 'Series Name #1',
    genre: 'Contemporary Romance',
    coverImage: DEFAULT_BOOK_COVER_URL,
    tagline: 'An unforgettable story of heart, secrets, and unexpected turns.',
    synopsis: [
      'Add your book synopsis here to help readers and search engines discover this title.'
    ],
    releaseDate: 'Coming Soon',
    format: 'novel',
    isbn: '',
    publisherInfo: {
      name: 'HarperCollins India',
      imprint: 'HarperFiction India',
      parentCompany: 'HarperCollins Publishers',
      url: 'https://harpercollins.co.in',
      isbn13: '',
      publicationCity: 'New Delhi',
    },
    contentWarnings: ['Mild language'],
    praise: [
      { quote: 'Unputdownable!', source: 'Book Review' }
    ],
    buyLinks: [
      { retailer: 'Amazon', url: 'https://amazon.com', isPrimary: true },
      { retailer: 'Barnes & Noble', url: 'https://barnesandnoble.com' },
      { retailer: 'Kobo', url: 'https://kobo.com' },
      { retailer: 'Bookshop.org', url: 'https://bookshop.org' }
    ],
    excerpt: {
      title: 'Chapter 1',
      content: 'The morning sun filtered through the library windows, casting long shadows across the worn wooden study desks...'
    }
  };
}

export function syncBookEditionFields(
  book: Book,
  updates: Partial<Book>,
  publisherUpdates?: Partial<PublisherInfo>
): Book {
  const existingPub: PublisherInfo = book.publisherInfo || {
    name: 'Berkley',
    parentCompany: 'Penguin Random House LLC',
    url: 'https://www.penguinrandomhouse.com',
    imprint: 'Berkley Romance',
    isbn13: book.isbn || '',
    publicationCity: 'New York',
  };

  const mergedPub: PublisherInfo = {
    ...existingPub,
    ...(updates.publisherInfo || {}),
    ...(publisherUpdates || {}),
  };

  const nextIsbn =
    updates.isbn !== undefined
      ? updates.isbn
      : publisherUpdates?.isbn13 !== undefined
      ? publisherUpdates.isbn13
      : book.isbn ?? mergedPub.isbn13 ?? '';

  mergedPub.isbn13 = nextIsbn;

  return {
    ...book,
    ...updates,
    isbn: nextIsbn,
    publisherInfo: mergedPub,
  };
}

export function updateBookInList(books: Book[], updated: Book): Book[] {
  const exists = books.some((b) => b.id === updated.id);
  if (!exists) {
    return [updated, ...books];
  }
  return books.map((b) => (b.id === updated.id ? updated : b));
}

export function deleteBookFromList(books: Book[], bookId: string): Book[] {
  return books.filter((b) => b.id !== bookId);
}

export function upsertItemInList<T extends { id: string }>(items: T[], item: T): T[] {
  const exists = items.some((existing) => existing.id === item.id);
  if (!exists) {
    return [item, ...items];
  }
  return items.map((existing) => (existing.id === item.id ? item : existing));
}

export function deleteItemFromList<T extends { id: string }>(items: T[], itemId: string): T[] {
  return items.filter((existing) => existing.id !== itemId);
}

export function createNewBlogPost(authorName: string): BlogPost {
  const id = 'post-' + Date.now();
  return {
    id,
    title: 'New Author Update & Announcement',
    category: 'News',
    date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
    authorByline: authorName,
    readTime: '3 min read',
    excerpt: 'A brief summary of what is new in the writing studio, upcoming releases, or tour updates.',
    content: [
      'Write your full article, announcement, or behind-the-scenes thoughts here.'
    ],
    comments: [],
    relatedBookIds: ['the-love-hypothesis', 'love-on-the-brain', 'book-1796020888455'],
    backlinks: []
  };
}

export function updateBlogPostInList(posts: BlogPost[], updated: BlogPost): BlogPost[] {
  return upsertItemInList(posts, updated);
}

export function deleteBlogPostFromList(posts: BlogPost[], postId: string): BlogPost[] {
  return deleteItemFromList(posts, postId);
}

export function addCommentToBlogPost(
  posts: BlogPost[],
  postId: string,
  comment: { author: string; content: string }
): BlogPost[] {
  return posts.map((p) => {
    if (p.id !== postId) return p;
    const newComment: BlogComment = {
      id: 'comment-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
      author: comment.author.trim() || 'Anonymous Reader',
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      content: comment.content.trim(),
    };
    return {
      ...p,
      comments: [newComment, ...p.comments],
    };
  });
}

export function deleteCommentFromBlogPost(
  posts: BlogPost[],
  postId: string,
  commentId: string
): BlogPost[] {
  return posts.map((p) => {
    if (p.id !== postId) return p;
    return {
      ...p,
      comments: (p.comments || []).filter((c) => c.id !== commentId),
    };
  });
}

export function updateAuthorProfile(current: SiteData, authorUpdates: Partial<AuthorProfile>): SiteData {
  return {
    ...current,
    author: {
      ...current.author,
      ...authorUpdates,
    },
  };
}

export function updateHeroConfig(current: SiteData, heroUpdates: Partial<HeroConfig>): SiteData {
  return {
    ...current,
    hero: {
      ...current.hero,
      ...heroUpdates,
    },
  };
}

export function updateContactSettings(
  current: SiteData,
  contactUpdates: Partial<ContactSettings>
): SiteData {
  return {
    ...current,
    contactSettings: {
      ...current.contactSettings,
      ...contactUpdates,
    },
  };
}

export function addReaderReview(
  siteData: SiteData,
  reviewInput: {
    bookId: string;
    bookTitle: string;
    authorName: string;
    rating: number;
    reviewTitle?: string;
    content: string;
  }
): SiteData {
  const newReview: ReaderReview = {
    id: 'rev-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
    bookId: reviewInput.bookId,
    bookTitle: reviewInput.bookTitle,
    authorName: reviewInput.authorName.trim() || 'Anonymous Reader',
    rating: Math.min(5, Math.max(1, Math.round(reviewInput.rating))),
    reviewTitle: reviewInput.reviewTitle?.trim() || undefined,
    content: reviewInput.content.trim(),
    date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
    verifiedReader: true,
  };

  const updatedReviews = [newReview, ...(siteData.reviews || [])];
  const updatedSiteData = {
    ...siteData,
    reviews: updatedReviews,
    updatedAt: Date.now(),
  };
  saveSiteData(updatedSiteData);
  return updatedSiteData;
}

export function deleteReaderReview(siteData: SiteData, reviewId: string): SiteData {
  const updatedReviews = (siteData.reviews || []).filter((r) => r.id !== reviewId);
  const updatedSiteData = {
    ...siteData,
    reviews: updatedReviews,
    updatedAt: Date.now(),
  };
  saveSiteData(updatedSiteData);
  return updatedSiteData;
}

export function updatePageCopy(current: SiteData, key: string, value: string): SiteData {
  return {
    ...current,
    pageCopy: {
      ...(current.pageCopy || {}),
      [key]: value,
    },
  };
}

export function createNewReaderReview(
  books: Book[],
  defaultBookId?: string
): ReaderReview {
  const targetBook =
    (defaultBookId ? books.find((b) => b.id === defaultBookId) : undefined) || books[0];
  return {
    id: 'rev-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
    bookId: targetBook?.id || '',
    bookTitle: targetBook?.title || 'Book Title',
    authorName: 'Reader Name',
    rating: 5,
    reviewTitle: 'Thoughtful Reader Review',
    content: 'Share reader feedback or editorial praise here.',
    date: new Date().toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }),
    verifiedReader: true,
  };
}

export function updateReaderReviewInList(
  reviews: ReaderReview[],
  reviewId: string,
  updates: Partial<ReaderReview>,
  books?: Book[]
): ReaderReview[] {
  const normalizedUpdates: Partial<ReaderReview> = { ...updates };
  if (typeof normalizedUpdates.rating === 'number' && !Number.isNaN(normalizedUpdates.rating)) {
    normalizedUpdates.rating = Math.min(5, Math.max(1, Math.round(normalizedUpdates.rating)));
  }
  if (normalizedUpdates.bookId && books) {
    const matched = books.find((b) => b.id === normalizedUpdates.bookId);
    if (matched) {
      normalizedUpdates.bookTitle = matched.title;
    }
  }
  const exists = reviews.some((r) => r.id === reviewId);
  if (!exists) {
    const created: ReaderReview = {
      id: reviewId,
      bookId: normalizedUpdates.bookId || books?.[0]?.id || '',
      bookTitle: normalizedUpdates.bookTitle || books?.[0]?.title || 'Book Title',
      authorName: normalizedUpdates.authorName || 'Reader',
      rating: typeof normalizedUpdates.rating === 'number' ? normalizedUpdates.rating : 5,
      reviewTitle: normalizedUpdates.reviewTitle,
      content: normalizedUpdates.content || '',
      date:
        normalizedUpdates.date ||
        new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
      verifiedReader: normalizedUpdates.verifiedReader ?? true,
    };
    return [created, ...reviews];
  }
  return reviews.map((r) => (r.id === reviewId ? { ...r, ...normalizedUpdates } : r));
}

export function renameCategoryInList(
  categories: Category[],
  categoryId: string,
  name: string
): Category[] {
  return categories.map((c) => (c.id === categoryId ? { ...c, name } : c));
}

export function calculateBookRating(
  reviews: ReaderReview[] | undefined,
  bookId: string
): { average: number; count: number } {
  if (!reviews || reviews.length === 0) {
    return { average: 5.0, count: 0 };
  }
  const bookReviews = reviews.filter((r) => r.bookId === bookId);
  if (bookReviews.length === 0) {
    return { average: 5.0, count: 0 };
  }
  const sum = bookReviews.reduce((acc, r) => acc + r.rating, 0);
  const average = Number((sum / bookReviews.length).toFixed(1));
  return { average, count: bookReviews.length };
}

export function getBookRatingSummary(
  book: Pick<Book, 'id' | 'customRating' | 'customReviewCount'>,
  reviews: ReaderReview[] | undefined
): {
  average: number;
  count: number;
  writtenCount: number;
  isOverridden: boolean;
} {
  const bookReviews = (reviews || []).filter((r) => r.bookId === book.id);
  const writtenCount = bookReviews.length;
  const calcAvg =
    writtenCount > 0
      ? Number((bookReviews.reduce((acc, r) => acc + r.rating, 0) / writtenCount).toFixed(1))
      : 0;

  const hasCustomCount =
    typeof book.customReviewCount === 'number' &&
    Number.isFinite(book.customReviewCount) &&
    book.customReviewCount >= 0;
  const hasCustomRating =
    typeof book.customRating === 'number' &&
    Number.isFinite(book.customRating) &&
    book.customRating > 0;

  const count = hasCustomCount ? Math.round(book.customReviewCount!) : writtenCount;
  const average = hasCustomRating
    ? Number(Math.min(5, Math.max(1, book.customRating!)).toFixed(1))
    : calcAvg > 0
    ? calcAvg
    : count > 0
    ? 5.0
    : 0;

  return {
    average,
    count,
    writtenCount,
    isOverridden: hasCustomCount || hasCustomRating,
  };
}
