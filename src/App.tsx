import React, { Suspense, lazy, useState, useEffect, useMemo, useRef, useCallback } from 'react';
import type {
  SiteData,
  Book,
  Category,
  AuthorProfile,
  BlogPost,
  PageId,
  HeroConfig,
  GalleryItem,
  InspirationItem,
  BonusExtra,
  ContactSettings,
  ReaderReview,
} from './types';
import {
  loadSiteData,
  saveSiteData,
  resetSiteData,
  validateSiteData,
  createNewBook,
  updateBookInList,
  deleteBookFromList,
  createNewBlogPost,
  updateBlogPostInList,
  deleteBlogPostFromList,
  addCommentToBlogPost,
  deleteCommentFromBlogPost,
  updateAuthorProfile,
  updateHeroConfig,
  updateContactSettings,
  upsertItemInList,
  deleteItemFromList,
  addReaderReview,
  deleteReaderReview,
  createNewReaderReview,
  updateReaderReviewInList,
  updatePageCopy,
  renameCategoryInList,
  mergeServerAndLocalData,
} from './utils/authorData';
import { isStudioEditingAllowed } from './utils/editorAccess';
import { EditableText } from './components/EditableText';
import { Header } from './components/Header';
import { HeroShowcase } from './components/HeroShowcase';
import { BookCatalog } from './components/BookCatalog';
import { NewsletterBanner } from './components/NewsletterBanner';
import { Footer } from './components/Footer';
import { SEOHead } from './components/SEOHead';
import {
  getPagePath,
  getBookPath,
  getBlogPostPath,
  parsePathnamePage,
  parseBookSlugFromPath,
  parseBlogPostSlugFromPath,
} from './utils/seoData';
import {
  resolveImageSrc,
  optimizeImageDeliveryUrl,
  buildResponsiveImageSrcSet,
} from './utils/imageUpload';
import { buildGalleryImageAlt } from './utils/imageAlt';
import { ArrowRight } from 'lucide-react';

const ReviewsSection = lazy(() =>
  import('./components/ReviewsSection').then((m) => ({ default: m.ReviewsSection }))
);
const BlogSection = lazy(() =>
  import('./components/BlogSection').then((m) => ({ default: m.BlogSection }))
);
const BookDetailModal = lazy(() =>
  import('./components/BookDetailModal').then((m) => ({ default: m.BookDetailModal }))
);
const AboutSection = lazy(() =>
  import('./components/AboutSection').then((m) => ({ default: m.AboutSection }))
);
const ReviewModal = lazy(() =>
  import('./components/ReviewModal').then((m) => ({ default: m.ReviewModal }))
);
const BlogPostEditorModal = lazy(() =>
  import('./components/BlogPostEditorModal').then((m) => ({ default: m.BlogPostEditorModal }))
);
const GalleryPage = lazy(() =>
  import('./components/GalleryPage').then((m) => ({ default: m.GalleryPage }))
);
const EditorDrawer = lazy(() =>
  import('./components/EditorDrawer').then((m) => ({ default: m.EditorDrawer }))
);
const BookEditorModal = lazy(() =>
  import('./components/BookEditorModal').then((m) => ({ default: m.BookEditorModal }))
);
const ReviewEditorModal = lazy(() =>
  import('./components/ReviewEditorModal').then((m) => ({ default: m.ReviewEditorModal }))
);
const LegalPage = lazy(() =>
  import('./components/LegalPage').then((m) => ({ default: m.LegalPage }))
);
const ContactSection = lazy(() =>
  import('./components/ContactSection').then((m) => ({ default: m.ContactSection }))
);
const ExtrasSection = lazy(() =>
  import('./components/ExtrasSection').then((m) => ({ default: m.ExtrasSection }))
);

function parseCurrentRoute(): PageId {
  if (typeof window === 'undefined') return 'home';
  return parsePathnamePage(window.location.pathname, window.location.hash);
}

export default function App() {
  const canEditHere = useMemo(() => isStudioEditingAllowed(), []);
  const [siteData, setSiteData] = useState<SiteData>(() => loadSiteData(canEditHere));
  const [activePage, setActivePage] = useState<PageId>(() => parseCurrentRoute());
  const [selectedBook, setSelectedBook] = useState<Book | null>(() => {
    if (typeof window === 'undefined') return null;
    return parseBookSlugFromPath(window.location.pathname, siteData.books) || null;
  });
  const [selectedBlogPost, setSelectedBlogPost] = useState<BlogPost | null>(() => {
    if (typeof window === 'undefined') return null;
    return (
      parseBlogPostSlugFromPath(window.location.pathname, siteData.blogPosts || []) || null
    );
  });
  const [bookModalInitialTab, setBookModalInitialTab] = useState<
    'synopsis' | 'excerpt' | 'reviews'
  >('synopsis');
  const [isEditMode, setIsEditMode] = useState<boolean>(() => isStudioEditingAllowed());
  const [isCustomizerOpen, setIsCustomizerOpen] = useState<boolean>(false);
  const [customizerTab, setCustomizerTab] = useState<
    'pages' | 'branding' | 'books' | 'reviews' | 'blog' | 'seo' | 'backup'
  >('pages');
  const effectiveEditMode = canEditHere && isEditMode;
  const booksRef = useRef<Book[]>(siteData.books);
  booksRef.current = siteData.books;
  const blogPostsRef = useRef<BlogPost[]>(siteData.blogPosts || []);
  blogPostsRef.current = siteData.blogPosts || [];

  // Book Editor state
  const [isBookEditorOpen, setIsBookEditorOpen] = useState<boolean>(false);
  const [currentEditingBook, setCurrentEditingBook] = useState<Book | null>(null);

  // Blog Editor state
  const [isBlogPostEditorOpen, setIsBlogPostEditorOpen] = useState<boolean>(false);
  const [currentEditingPost, setCurrentEditingPost] = useState<BlogPost | null>(null);

  // Review Modal & Studio Review Editor state
  const [isReviewModalOpen, setIsReviewModalOpen] = useState<boolean>(false);
  const [reviewTargetBookId, setReviewTargetBookId] = useState<string | undefined>(undefined);
  const [isReviewEditorOpen, setIsReviewEditorOpen] = useState<boolean>(false);
  const [currentEditingReview, setCurrentEditingReview] = useState<ReaderReview | null>(null);

  useEffect(() => {
    // Normalize legacy #/... hash URLs into clean path URLs
    if (window.location.hash && window.location.hash.startsWith('#/')) {
      const targetPage = parsePathnamePage(window.location.pathname, window.location.hash);
      window.history.replaceState({}, '', getPagePath(targetPage));
      setActivePage(targetPage);
    }

    const onPopState = () => {
      const nextPage = parseCurrentRoute();
      setActivePage(nextPage);
      const bookFromUrl = parseBookSlugFromPath(window.location.pathname, booksRef.current);
      setSelectedBook(bookFromUrl || null);
      const postFromUrl = parseBlogPostSlugFromPath(
        window.location.pathname,
        blogPostsRef.current
      );
      setSelectedBlogPost(postFromUrl || null);
      setBookModalInitialTab('synopsis');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hash = window.location.hash;
    if (!hash || hash.startsWith('#/')) return;
    const targetId = hash.slice(1);
    const shouldTryScroll =
      (activePage === 'about' && targetId === 'contact') ||
      (activePage === 'books' && targetId === 'extras') ||
      targetId === 'reviews';
    if (!shouldTryScroll) return;

    let attempts = 0;
    const timer = window.setInterval(() => {
      attempts += 1;
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        window.clearInterval(timer);
      } else if (attempts >= 16) {
        window.clearInterval(timer);
      }
    }, 120);
    return () => window.clearInterval(timer);
  }, [activePage, selectedBook?.id]);

  const [reviewsReady, setReviewsReady] = useState<boolean>(
    () => (siteData.reviews?.length || 0) > 0
  );
  const reviewsLoadStartedRef = useRef<boolean>((siteData.reviews?.length || 0) > 0);
  const reviewsAnchorRef = useRef<HTMLDivElement | null>(null);

  const ensureReviewsLoaded = useCallback(() => {
    if (reviewsLoadStartedRef.current) return;
    reviewsLoadStartedRef.current = true;
    import('./data/reviewsChunk')
      .then(({ BUNDLED_REVIEWS }) => {
        setSiteData((prev) => {
          if (!Array.isArray(BUNDLED_REVIEWS) || BUNDLED_REVIEWS.length === 0) {
            return prev;
          }
          if (prev.reviews && prev.reviews.length > 0) {
            // Preserve visitor-submitted reviews created prior to chunk resolution without restoring deleted studio reviews
            const hasOnlyFreshVisitorReviews = prev.reviews.every((r) => r.id.startsWith('rev-'));
            if (!hasOnlyFreshVisitorReviews) {
              return prev;
            }
            const existingIds = new Set(prev.reviews.map((r) => r.id));
            return {
              ...prev,
              reviews: [
                ...prev.reviews,
                ...BUNDLED_REVIEWS.filter((r) => !existingIds.has(r.id)),
              ],
            };
          }
          return { ...prev, reviews: BUNDLED_REVIEWS };
        });
        setReviewsReady(true);
      })
      .catch(() => {
        reviewsLoadStartedRef.current = false;
      });
  }, []);

  useEffect(() => {
    if ((siteData.reviews?.length || 0) > 0) {
      reviewsLoadStartedRef.current = true;
      setReviewsReady(true);
    }
  }, [siteData.reviews?.length]);

  useEffect(() => {
    if (reviewsReady) return;
    if (
      canEditHere ||
      activePage === 'books' ||
      activePage === 'blogs' ||
      Boolean(selectedBook) ||
      Boolean(selectedBlogPost) ||
      isReviewModalOpen ||
      isCustomizerOpen ||
      (typeof window !== 'undefined' && window.location.hash === '#reviews')
    ) {
      ensureReviewsLoaded();
      return;
    }

    const onFirstIntent = () => ensureReviewsLoaded();
    window.addEventListener('scroll', onFirstIntent, { passive: true, once: true });
    window.addEventListener('pointerdown', onFirstIntent, { passive: true, once: true });
    window.addEventListener('keydown', onFirstIntent, { passive: true, once: true });
    window.addEventListener('touchstart', onFirstIntent, { passive: true, once: true });

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined' && reviewsAnchorRef.current) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            ensureReviewsLoaded();
            observer?.disconnect();
          }
        },
        { rootMargin: '500px 0px' }
      );
      observer.observe(reviewsAnchorRef.current);
    }

    return () => {
      window.removeEventListener('scroll', onFirstIntent);
      window.removeEventListener('pointerdown', onFirstIntent);
      window.removeEventListener('keydown', onFirstIntent);
      window.removeEventListener('touchstart', onFirstIntent);
      observer?.disconnect();
    };
  }, [
    reviewsReady,
    canEditHere,
    activePage,
    selectedBook,
    selectedBlogPost,
    isReviewModalOpen,
    isCustomizerOpen,
    ensureReviewsLoaded,
  ]);

  useEffect(() => {
    if (!canEditHere || typeof fetch === 'undefined') return;
    let cancelled = false;
    fetch('/api/site-data')
      .then((res) => {
        const ct = res.headers.get('content-type') || '';
        return res.ok && ct.includes('application/json') ? res.json() : null;
      })
      .then((serverData: SiteData | null) => {
        if (cancelled || !serverData || !validateSiteData(serverData)) return;
        setSiteData((prev) => {
          const merged = mergeServerAndLocalData(serverData, prev, canEditHere);
          const urlBook = parseBookSlugFromPath(window.location.pathname, merged.books);
          if (urlBook) {
            setSelectedBook(urlBook);
          }
          const urlPost = parseBlogPostSlugFromPath(
            window.location.pathname,
            merged.blogPosts || []
          );
          if (urlPost) {
            setSelectedBlogPost(urlPost);
          }
          if (merged.updatedAt !== prev.updatedAt || !canEditHere) {
            saveSiteData(merged);
            return merged;
          }
          if ((merged.updatedAt ?? 0) > (serverData.updatedAt ?? 0)) {
            syncServerSiteData(merged);
          }
          return prev;
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [canEditHere]);

  const syncServerSiteData = (data: SiteData) => {
    if (canEditHere && typeof fetch !== 'undefined') {
      fetch('/api/site-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }).catch(() => {});
    }
  };

  const handlePersist = (newData: SiteData) => {
    if (!canEditHere) return;
    const stamped: SiteData = { ...newData, updatedAt: Date.now() };
    setSiteData(stamped);
    saveSiteData(stamped);
    syncServerSiteData(stamped);
  };

  const handleUpdatePageCopy = (key: string, value: string) => {
    handlePersist(updatePageCopy(siteData, key, value));
  };

  const handleNavigate = (page: PageId, hash?: string) => {
    if (page === 'books' || page === 'blogs') {
      ensureReviewsLoaded();
    }
    setActivePage(page);
    setSelectedBook(null);
    setSelectedBlogPost(null);
    setBookModalInitialTab('synopsis');
    if (typeof window !== 'undefined') {
      const targetPath = getPagePath(page);
      const nextUrl = hash ? `${targetPath}#${hash.replace(/^#/, '')}` : targetPath;
      if (`${window.location.pathname}${window.location.hash}` !== nextUrl) {
        window.history.pushState({}, '', nextUrl);
      }
      if (!hash) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        const targetId = hash.replace(/^#/, '');
        let attempts = 0;
        const poll = window.setInterval(() => {
          attempts += 1;
          const el = document.getElementById(targetId);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            window.clearInterval(poll);
          } else if (attempts >= 16) {
            window.clearInterval(poll);
          }
        }, 100);
      }
    }
  };

  const handleSelectBook = (
    book: Book,
    initialTab: 'synopsis' | 'excerpt' | 'reviews' = 'synopsis'
  ) => {
    ensureReviewsLoaded();
    setSelectedBlogPost(null);
    setBookModalInitialTab(initialTab);
    setSelectedBook(book);
    if (typeof window !== 'undefined' && (activePage === 'books' || window.location.pathname.startsWith('/blogs/'))) {
      const bookPath = getBookPath(book);
      if (activePage !== 'books') {
        setActivePage('books');
      }
      if (window.location.pathname !== bookPath) {
        window.history.pushState({}, '', bookPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleCloseBookModal = () => {
    setSelectedBook(null);
    setBookModalInitialTab('synopsis');
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/books/')) {
      window.history.pushState({}, '', getPagePath('books'));
    }
  };

  const handleSelectBlogPost = (post: BlogPost) => {
    setSelectedBook(null);
    setSelectedBlogPost(post);
    if (typeof window !== 'undefined') {
      if (activePage === 'blogs' || window.location.pathname.startsWith('/books/')) {
        if (activePage !== 'blogs') setActivePage('blogs');
        const postPath = getBlogPostPath(post);
        if (window.location.pathname !== postPath) {
          window.history.pushState({}, '', postPath);
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  const handleCloseBlogPostModal = () => {
    setSelectedBlogPost(null);
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/blogs/')) {
      window.history.pushState({}, '', getPagePath('blogs'));
    }
  };

  // Reviews
  const handleOpenReviewModal = (bookId?: string) => {
    ensureReviewsLoaded();
    setReviewTargetBookId(bookId);
    setIsReviewModalOpen(true);
  };

  const handleSaveReview = (reviewInput: {
    bookId: string;
    bookTitle: string;
    authorName: string;
    rating: number;
    reviewTitle?: string;
    content: string;
  }) => {
    const updated = addReaderReview(siteData, reviewInput);
    setSiteData(updated);
    if (typeof fetch !== 'undefined') {
      fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reviewInput),
      }).catch(() => {});
    }
  };

  const handleUpdateReview = (reviewId: string, updates: Partial<ReaderReview>) => {
    if (!canEditHere) return;
    const updatedReviews = updateReaderReviewInList(
      siteData.reviews || [],
      reviewId,
      updates,
      siteData.books
    );
    handlePersist({ ...siteData, reviews: updatedReviews });
  };

  const handleEditReview = (review: ReaderReview) => {
    if (!canEditHere) return;
    setCurrentEditingReview(review);
    setIsReviewEditorOpen(true);
  };

  const handleAddStudioReview = (defaultBookId?: string) => {
    if (!canEditHere) return;
    setCurrentEditingReview(createNewReaderReview(siteData.books, defaultBookId));
    setIsReviewEditorOpen(true);
  };

  const handleSaveEditedReview = (savedReview: ReaderReview) => {
    if (!canEditHere) return;
    const updatedReviews = updateReaderReviewInList(
      siteData.reviews || [],
      savedReview.id,
      savedReview,
      siteData.books
    );
    handlePersist({ ...siteData, reviews: updatedReviews });
  };

  const handleDeleteReview = (reviewId: string) => {
    if (!canEditHere) return;
    const updated = deleteReaderReview(siteData, reviewId);
    setSiteData(updated);
    syncServerSiteData(updated);
  };

  // Author, Hero & Contact
  const handleUpdateAuthor = (updates: Partial<AuthorProfile>) => {
    handlePersist(updateAuthorProfile(siteData, updates));
  };

  const handleUpdateHero = (updates: Partial<HeroConfig>) => {
    handlePersist(updateHeroConfig(siteData, updates));
  };

  const handleUpdateContactSettings = (updates: Partial<ContactSettings>) => {
    handlePersist(updateContactSettings(siteData, updates));
  };

  // Books Management
  const handleAddBook = (categoryId: string) => {
    const freshBook = createNewBook(categoryId);
    setCurrentEditingBook(freshBook);
    setIsBookEditorOpen(true);
  };

  const handleEditBook = (book: Book) => {
    setCurrentEditingBook(book);
    setIsBookEditorOpen(true);
  };

  const handleSaveBook = (savedBook: Book) => {
    const updatedBooks = updateBookInList(siteData.books, savedBook);
    handlePersist({ ...siteData, books: updatedBooks });
    if (selectedBook && selectedBook.id === savedBook.id) {
      setSelectedBook(savedBook);
    }
  };

  const handleDeleteBook = (bookId: string) => {
    const updatedBooks = deleteBookFromList(siteData.books, bookId);
    handlePersist({ ...siteData, books: updatedBooks });
    if (selectedBook && selectedBook.id === bookId) {
      setSelectedBook(null);
    }
  };

  const handleAddCategory = (name: string, type: 'novel' | 'novella') => {
    const newCategory: Category = {
      id: name.toLowerCase().replace(/[^a-z0-9]/g, '-') + '-' + Date.now(),
      name: name.toUpperCase(),
      type,
    };
    handlePersist({
      ...siteData,
      categories: [...siteData.categories, newCategory],
    });
  };

  const handleRenameCategory = (categoryId: string, name: string) => {
    handlePersist({
      ...siteData,
      categories: renameCategoryInList(siteData.categories, categoryId, name),
    });
  };

  const handleDeleteCategory = (categoryId: string) => {
    const fallbackCategory =
      siteData.categories.find((c) => c.id !== categoryId) || siteData.categories[0];
    const updatedBooks = siteData.books.map((b) =>
      b.categoryId === categoryId ? { ...b, categoryId: fallbackCategory.id } : b
    );
    const updatedCategories = siteData.categories.filter((c) => c.id !== categoryId);
    handlePersist({
      ...siteData,
      categories: updatedCategories,
      books: updatedBooks,
    });
  };

  // Blog Management
  const handleAddBlogPost = () => {
    const freshPost = createNewBlogPost(siteData.author.name);
    setCurrentEditingPost(freshPost);
    setIsBlogPostEditorOpen(true);
  };

  const handleEditBlogPost = (post: BlogPost) => {
    setCurrentEditingPost(post);
    setIsBlogPostEditorOpen(true);
  };

  const handleSaveBlogPost = (savedPost: BlogPost) => {
    const updatedPosts = updateBlogPostInList(siteData.blogPosts || [], savedPost);
    handlePersist({ ...siteData, blogPosts: updatedPosts });
  };

  const handleDeleteBlogPost = (postId: string) => {
    const updatedPosts = deleteBlogPostFromList(siteData.blogPosts || [], postId);
    handlePersist({ ...siteData, blogPosts: updatedPosts });
  };

  const handleAddComment = (postId: string, comment: { author: string; content: string }) => {
    const updatedPosts = addCommentToBlogPost(siteData.blogPosts || [], postId, comment);
    handlePersist({ ...siteData, blogPosts: updatedPosts });
  };

  const handleDeleteComment = (postId: string, commentId: string) => {
    const updatedPosts = deleteCommentFromBlogPost(siteData.blogPosts || [], postId, commentId);
    handlePersist({ ...siteData, blogPosts: updatedPosts });
  };

  // Gallery & Inspirations
  const handleSaveGalleryPhoto = (item: GalleryItem) => {
    handlePersist({ ...siteData, gallery: upsertItemInList(siteData.gallery, item) });
  };
  const handleDeleteGalleryPhoto = (id: string) => {
    handlePersist({ ...siteData, gallery: deleteItemFromList(siteData.gallery, id) });
  };

  const handleSaveInspiration = (item: InspirationItem) => {
    handlePersist({ ...siteData, inspirations: upsertItemInList(siteData.inspirations, item) });
  };
  const handleDeleteInspiration = (id: string) => {
    handlePersist({ ...siteData, inspirations: deleteItemFromList(siteData.inspirations, id) });
  };

  const handleSaveExtra = (item: BonusExtra) => {
    handlePersist({ ...siteData, extras: upsertItemInList(siteData.extras || [], item) });
  };
  const handleDeleteExtra = (id: string) => {
    handlePersist({ ...siteData, extras: deleteItemFromList(siteData.extras || [], id) });
  };

  // Reset & Import
  const handleResetData = () => {
    const defaults = resetSiteData();
    import('./data/reviewsChunk')
      .then(({ BUNDLED_REVIEWS }) => {
        const hydrated = { ...defaults, reviews: BUNDLED_REVIEWS };
        setSiteData(hydrated);
        saveSiteData(hydrated);
        syncServerSiteData(hydrated);
        setReviewsReady(true);
      })
      .catch(() => {
        setSiteData(defaults);
        syncServerSiteData(defaults);
      });
  };

  const handleImportData = (incoming: SiteData) => {
    if (validateSiteData(incoming)) {
      handlePersist(incoming);
    }
  };

  const activeTheme = siteData.author.themePreset || 'editorial';
  const themeBgClass =
    {
      editorial: 'bg-[#FAF9F5] text-stone-900',
      contemporary: 'bg-white text-zinc-900',
      parchment: 'bg-[#FDFBF7] text-[#292524]',
    }[activeTheme] || 'bg-[#FAF9F5] text-stone-900';

  const pageCopy = siteData.pageCopy || {};
  const liveSelectedBook = useMemo(
    () =>
      selectedBook
        ? siteData.books.find((b) => b.id === selectedBook.id) || selectedBook
        : null,
    [selectedBook, siteData.books]
  );
  const liveSelectedBlogPost = useMemo(
    () =>
      selectedBlogPost
        ? (siteData.blogPosts || []).find((p) => p.id === selectedBlogPost.id) || selectedBlogPost
        : null,
    [selectedBlogPost, siteData.blogPosts]
  );

  const quickExploreCards: Array<{
    page: PageId;
    labelKey: string;
    subtitleKey: string;
    defaultLabel: string;
    defaultSubtitle: string;
    count: string;
  }> = [
    {
      page: 'about',
      labelKey: 'exploreAboutLabel',
      subtitleKey: 'exploreAboutSubtitle',
      defaultLabel: 'About, Education & Family',
      defaultSubtitle: 'Official biography, notable works, academic background & family.',
      count: `${siteData.author.education?.length || 1} Credentials`,
    },
    {
      page: 'books',
      labelKey: 'exploreBooksLabel',
      subtitleKey: 'exploreBooksSubtitle',
      defaultLabel: 'Books & Catalog',
      defaultSubtitle: 'Published novels, publisher editions, ISBNs & reader reviews.',
      count: `${siteData.books.length} Titles`,
    },
    {
      page: 'gallery',
      labelKey: 'exploreGalleryLabel',
      subtitleKey: 'exploreGallerySubtitle',
      defaultLabel: 'Gallery',
      defaultSubtitle: 'Moments from book tours, studio mornings & official portraits.',
      count: `${siteData.gallery.length} Photos`,
    },
    {
      page: 'blogs',
      labelKey: 'exploreBlogsLabel',
      subtitleKey: 'exploreBlogsSubtitle',
      defaultLabel: 'Blogs & Studio Journal',
      defaultSubtitle: 'Latest announcements, writing reflections & behind-the-scenes updates.',
      count: `${(siteData.blogPosts || []).length} Articles`,
    },
  ];

  return (
    <div
      className={`min-h-screen ${themeBgClass} selection:bg-stone-200 selection:text-stone-900 flex flex-col font-sans transition-colors duration-200`}
    >
      <SEOHead
        siteData={siteData}
        activeSection={activePage}
        selectedBookId={selectedBook?.id}
        selectedPostId={liveSelectedBlogPost?.id}
        reviewsReady={reviewsReady}
      />

      <Header
        author={siteData.author}
        activePage={activePage}
        onNavigate={handleNavigate}
        canEdit={canEditHere}
        isEditMode={effectiveEditMode}
        onToggleEditMode={() => {
          if (canEditHere) setIsEditMode(!isEditMode);
        }}
        onOpenQuickEdit={() => {
          if (canEditHere) {
            setCustomizerTab('pages');
            setIsCustomizerOpen(true);
          }
        }}
        onUpdateAuthor={handleUpdateAuthor}
        pageCopy={pageCopy}
      />

      <main className="flex-1">
        {activePage === 'home' && (
          <>
            <HeroShowcase
              hero={siteData.hero}
              author={siteData.author}
              isEditMode={effectiveEditMode}
              onNavigate={handleNavigate}
              onUpdateHero={handleUpdateHero}
            />

            {/* Explore All Website Sections */}
            <section className="py-14 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto border-b border-stone-200/70">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                  <EditableText
                    value={pageCopy.exploreKicker || 'Explore Pages'}
                    onSave={(next) => handleUpdatePageCopy('exploreKicker', next)}
                    isEditMode={effectiveEditMode}
                    as="span"
                    className="text-xs uppercase tracking-[0.2em] font-medium text-stone-600 inline-block"
                    ariaLabel="Explore pages kicker"
                  />
                  <EditableText
                    value={pageCopy.exploreHeading || 'Inside the Studio & Community'}
                    onSave={(next) => handleUpdatePageCopy('exploreHeading', next)}
                    isEditMode={effectiveEditMode}
                    as="h2"
                    className="font-editorial text-2xl sm:text-3xl text-stone-900 mt-1"
                    ariaLabel="Explore pages heading"
                  />
                </div>
                <a
                  href={getPagePath('gallery')}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                    e.preventDefault();
                    handleNavigate('gallery');
                  }}
                  className="self-start sm:self-auto py-2 text-xs font-medium text-stone-800 underline underline-offset-4 hover:text-stone-600 inline-flex items-center gap-1 cursor-pointer"
                >
                  <EditableText
                    value={pageCopy.exploreGalleryTopLink || 'Explore Photo Gallery'}
                    onSave={(next) => handleUpdatePageCopy('exploreGalleryTopLink', next)}
                    isEditMode={effectiveEditMode}
                    as="span"
                    ariaLabel="Explore gallery link text"
                  />
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {quickExploreCards.map((card) => (
                  <a
                    key={card.page}
                    href={getPagePath(card.page)}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                      e.preventDefault();
                      handleNavigate(card.page);
                    }}
                    className="group text-left p-6 bg-white border border-stone-200/80 hover:border-stone-900 transition-colors flex flex-col justify-between space-y-4 cursor-pointer"
                  >
                    <div className="space-y-2">
                      <span className="text-[11px] uppercase tracking-wider text-stone-600 font-medium block">
                        {card.count}
                      </span>
                      <EditableText
                        value={pageCopy[card.labelKey] || card.defaultLabel}
                        onSave={(next) => handleUpdatePageCopy(card.labelKey, next)}
                        isEditMode={effectiveEditMode}
                        as="h3"
                        className="font-editorial text-xl text-stone-900 group-hover:text-stone-600 transition-colors"
                        ariaLabel={`${card.defaultLabel} card title`}
                      />
                      <EditableText
                        value={pageCopy[card.subtitleKey] || card.defaultSubtitle}
                        onSave={(next) => handleUpdatePageCopy(card.subtitleKey, next)}
                        isEditMode={effectiveEditMode}
                        multiline
                        as="p"
                        className="text-xs text-stone-600 leading-relaxed"
                        ariaLabel={`${card.defaultLabel} card subtitle`}
                      />
                    </div>
                    <span className="text-xs font-medium text-stone-900 inline-flex items-center gap-1">
                      <EditableText
                        value={pageCopy.exploreCardCta || 'Open page'}
                        onSave={(next) => handleUpdatePageCopy('exploreCardCta', next)}
                        isEditMode={effectiveEditMode}
                        as="span"
                        ariaLabel="Explore card CTA label"
                      />
                      <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </a>
                ))}
              </div>
            </section>

            {/* Featured Photo Gallery Preview */}
            {siteData.gallery.length > 0 && (
              <section
                id="home-gallery-preview"
                className="py-12 sm:py-14 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto border-b border-stone-200/70"
              >
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                  <div>
                    <EditableText
                      value={pageCopy.galleryKicker || 'Visual Archive'}
                      onSave={(next) => handleUpdatePageCopy('galleryKicker', next)}
                      isEditMode={effectiveEditMode}
                      as="span"
                      className="text-xs uppercase tracking-[0.2em] font-medium text-stone-600 inline-block"
                      ariaLabel="Homepage gallery kicker"
                    />
                    <EditableText
                      value={pageCopy.homeGalleryHeading || 'Author Photos & Appearances'}
                      onSave={(next) => handleUpdatePageCopy('homeGalleryHeading', next)}
                      isEditMode={effectiveEditMode}
                      as="h2"
                      className="font-editorial text-2xl sm:text-3xl text-stone-900 mt-1"
                      ariaLabel="Homepage gallery heading"
                    />
                  </div>
                  <a
                    href={getPagePath('gallery')}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                      e.preventDefault();
                      handleNavigate('gallery');
                    }}
                    className="self-start sm:self-auto py-2 text-xs font-medium text-stone-800 underline underline-offset-4 hover:text-stone-600 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>View All {siteData.gallery.length} Photos</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </a>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {siteData.gallery.slice(0, 6).map((item, idx) => {
                    const rawImgSrc =
                      resolveImageSrc(
                        item.imageUrl,
                        '/src/assets/images/gallery_bookstore_signing_1795781238514.jpg'
                      ) || '/src/assets/images/gallery_bookstore_signing_1795781238514.jpg';
                    const imgSrc = optimizeImageDeliveryUrl(rawImgSrc, 480);
                    const imgSrcSet = buildResponsiveImageSrcSet(rawImgSrc, [360, 480, 640]);
                    const imgAlt = buildGalleryImageAlt({
                      title: item.title,
                      caption: item.caption,
                      authorName: siteData.author.name,
                      category: item.category,
                      date: item.date,
                      imageUrl: item.imageUrl,
                      imageFileName: item.imageFileName,
                    });
                    return (
                      <a
                        key={item.id}
                        href={getPagePath('gallery')}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                          e.preventDefault();
                          handleNavigate('gallery');
                        }}
                        className="group bg-white border border-stone-200/80 hover:border-stone-900 transition-colors overflow-hidden flex flex-col cursor-pointer"
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden bg-stone-100">
                          <img
                            src={imgSrc}
                            srcSet={imgSrcSet}
                            sizes={imgSrcSet ? '(max-width: 639px) 92vw, (max-width: 1023px) 45vw, 352px' : undefined}
                            width={480}
                            height={360}
                            alt={imgAlt}
                            loading={idx < 3 ? 'eager' : 'lazy'}
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-top group-hover:scale-[1.02] transition-transform duration-300"
                          />
                        </div>
                        <div className="p-4 space-y-1">
                          <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-stone-600 uppercase tracking-wider">
                            <span>{item.category}</span>
                            <span>{item.date}</span>
                          </div>
                          <h3 className="font-editorial text-lg text-stone-900 group-hover:text-stone-600 transition-colors line-clamp-1">
                            {item.title}
                          </h3>
                          {item.caption && (
                            <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed">
                              {item.caption}
                            </p>
                          )}
                        </div>
                      </a>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Full Featured Books Catalog */}
            <BookCatalog
              categories={siteData.categories}
              books={siteData.books}
              authorName={siteData.author.name}
              onSelectBook={handleSelectBook}
              onNavigate={handleNavigate}
              isEditMode={effectiveEditMode}
              onAddBook={handleAddBook}
              onEditBook={handleEditBook}
              onDeleteBook={handleDeleteBook}
              onSaveBook={handleSaveBook}
              onWriteReview={handleOpenReviewModal}
              onRenameCategory={handleRenameCategory}
              activeFilter="all"
              reviews={siteData.reviews || []}
              pageCopy={pageCopy}
              onUpdatePageCopy={handleUpdatePageCopy}
            />

            <NewsletterBanner
              author={siteData.author}
              isEditMode={effectiveEditMode}
              onEditAuthor={() => setIsCustomizerOpen(true)}
              onUpdateAuthor={handleUpdateAuthor}
              onNavigate={handleNavigate}
              pageCopy={pageCopy}
              onUpdatePageCopy={handleUpdatePageCopy}
            />

            <div ref={reviewsAnchorRef}>
              <Suspense fallback={<div className="min-h-[40vh]" aria-hidden="true" />}>
                <ReviewsSection
                  reviews={siteData.reviews || []}
                  books={siteData.books}
                  authorName={siteData.author.name}
                  onSelectBook={handleSelectBook}
                  onOpenReviewModal={handleOpenReviewModal}
                  onDeleteReview={effectiveEditMode ? handleDeleteReview : undefined}
                  onUpdateReview={effectiveEditMode ? handleUpdateReview : undefined}
                  onEditReview={effectiveEditMode ? handleEditReview : undefined}
                  onAddStudioReview={effectiveEditMode ? handleAddStudioReview : undefined}
                  isEditing={effectiveEditMode}
                  pageCopy={pageCopy}
                  onUpdatePageCopy={handleUpdatePageCopy}
                />

                <BlogSection
                  posts={siteData.blogPosts || []}
                  books={siteData.books}
                  reviews={siteData.reviews || []}
                  author={siteData.author}
                  selectedPost={liveSelectedBlogPost}
                  onSelectPost={handleSelectBlogPost}
                  onClosePost={handleCloseBlogPostModal}
                  onSelectBook={handleSelectBook}
                  onOpenReviewModal={handleOpenReviewModal}
                  isEditMode={effectiveEditMode}
                  onAddPost={handleAddBlogPost}
                  onEditPost={handleEditBlogPost}
                  onSavePost={handleSaveBlogPost}
                  onDeletePost={handleDeleteBlogPost}
                  onAddComment={handleAddComment}
                  onDeleteComment={handleDeleteComment}
                  pageCopy={pageCopy}
                  onUpdatePageCopy={handleUpdatePageCopy}
                />
              </Suspense>
            </div>
          </>
        )}

        {activePage === 'books' && liveSelectedBook ? (
          <>
            <Suspense fallback={<div className="min-h-[60vh]" aria-hidden="true" />}>
              <BookDetailModal
                variant="page"
                book={liveSelectedBook}
                authorName={siteData.author.name}
                initialTab={bookModalInitialTab}
                onClose={handleCloseBookModal}
                onEditBook={handleEditBook}
                onSaveBook={canEditHere ? handleSaveBook : undefined}
                isEditMode={effectiveEditMode}
                reviews={siteData.reviews || []}
                onWriteReview={(bookId) => handleOpenReviewModal(bookId)}
                onAddStudioReview={effectiveEditMode ? handleAddStudioReview : undefined}
                onUpdateReview={effectiveEditMode ? handleUpdateReview : undefined}
                onEditReview={effectiveEditMode ? handleEditReview : undefined}
                onDeleteReview={effectiveEditMode ? handleDeleteReview : undefined}
                blogPosts={siteData.blogPosts || []}
                allBooks={siteData.books}
                onSelectBlogPost={handleSelectBlogPost}
                onSelectOtherBook={(b) => handleSelectBook(b, 'synopsis')}
                pageCopy={pageCopy}
                onUpdatePageCopy={handleUpdatePageCopy}
                onOpenExtras={() => handleNavigate('books', 'extras')}
              />
            </Suspense>
            <NewsletterBanner
              author={siteData.author}
              isEditMode={effectiveEditMode}
              onEditAuthor={() => setIsCustomizerOpen(true)}
              onUpdateAuthor={handleUpdateAuthor}
              onNavigate={handleNavigate}
              pageCopy={pageCopy}
              onUpdatePageCopy={handleUpdatePageCopy}
            />
          </>
        ) : (
          activePage === 'books' && (
            <>
              <BookCatalog
                categories={siteData.categories}
                books={siteData.books}
                authorName={siteData.author.name}
                onSelectBook={handleSelectBook}
                onNavigate={handleNavigate}
                isEditMode={effectiveEditMode}
                onAddBook={handleAddBook}
                onEditBook={handleEditBook}
                onDeleteBook={handleDeleteBook}
                onSaveBook={handleSaveBook}
                onWriteReview={handleOpenReviewModal}
                onRenameCategory={handleRenameCategory}
                activeFilter="all"
                reviews={siteData.reviews || []}
                pageCopy={pageCopy}
                onUpdatePageCopy={handleUpdatePageCopy}
                isStandalonePage
              />
              <Suspense fallback={<div className="min-h-[40vh]" aria-hidden="true" />}>
                <ReviewsSection
                  reviews={siteData.reviews || []}
                  books={siteData.books}
                  authorName={siteData.author.name}
                  onSelectBook={handleSelectBook}
                  onOpenReviewModal={handleOpenReviewModal}
                  onDeleteReview={effectiveEditMode ? handleDeleteReview : undefined}
                  onUpdateReview={effectiveEditMode ? handleUpdateReview : undefined}
                  onEditReview={effectiveEditMode ? handleEditReview : undefined}
                  onAddStudioReview={effectiveEditMode ? handleAddStudioReview : undefined}
                  isEditing={effectiveEditMode}
                  pageCopy={pageCopy}
                  onUpdatePageCopy={handleUpdatePageCopy}
                />
                <ExtrasSection
                  extras={siteData.extras || []}
                  isEditMode={effectiveEditMode}
                  onSaveExtra={handleSaveExtra}
                  onDeleteExtra={handleDeleteExtra}
                  pageCopy={pageCopy}
                  onUpdatePageCopy={handleUpdatePageCopy}
                />
              </Suspense>
              <NewsletterBanner
                author={siteData.author}
                isEditMode={effectiveEditMode}
                onEditAuthor={() => setIsCustomizerOpen(true)}
                onUpdateAuthor={handleUpdateAuthor}
                onNavigate={handleNavigate}
                pageCopy={pageCopy}
                onUpdatePageCopy={handleUpdatePageCopy}
              />
            </>
          )
        )}

        {activePage === 'about' && (
          <Suspense fallback={<div className="min-h-[45vh]" aria-hidden="true" />}>
            <AboutSection
              author={siteData.author}
              books={siteData.books}
              inspirations={siteData.inspirations}
              gallery={siteData.gallery}
              pressEmail={siteData.contactSettings.publicityEmail || siteData.contactSettings.email}
              contactLocation={siteData.contactSettings.location}
              isEditMode={effectiveEditMode}
              onNavigate={handleNavigate}
              onSelectBook={handleSelectBook}
              onUpdateAuthor={handleUpdateAuthor}
              onSaveBook={canEditHere ? handleSaveBook : undefined}
              onSaveInspiration={handleSaveInspiration}
              onDeleteInspiration={handleDeleteInspiration}
              pageCopy={pageCopy}
              onUpdatePageCopy={handleUpdatePageCopy}
            />
            <ContactSection
              author={siteData.author}
              contactSettings={siteData.contactSettings}
              isEditMode={effectiveEditMode}
              onUpdateSettings={handleUpdateContactSettings}
              onUpdateAuthor={handleUpdateAuthor}
              pageCopy={pageCopy}
              onUpdatePageCopy={handleUpdatePageCopy}
            />
          </Suspense>
        )}

        {activePage === 'blogs' && (
          <Suspense fallback={<div className="min-h-[55vh]" aria-hidden="true" />}>
            <BlogSection
              posts={siteData.blogPosts || []}
              books={siteData.books}
              reviews={siteData.reviews || []}
              author={siteData.author}
              selectedPost={liveSelectedBlogPost}
              onSelectPost={handleSelectBlogPost}
              onClosePost={handleCloseBlogPostModal}
              onSelectBook={handleSelectBook}
              onOpenReviewModal={handleOpenReviewModal}
              isEditMode={effectiveEditMode}
              onAddPost={handleAddBlogPost}
              onEditPost={handleEditBlogPost}
              onSavePost={handleSaveBlogPost}
              onDeletePost={handleDeleteBlogPost}
              onAddComment={handleAddComment}
              onDeleteComment={handleDeleteComment}
              pageCopy={pageCopy}
              onUpdatePageCopy={handleUpdatePageCopy}
              isStandalonePage
            />
          </Suspense>
        )}

        {activePage === 'gallery' && (
          <Suspense fallback={<div className="min-h-[45vh]" aria-hidden="true" />}>
            <GalleryPage
              gallery={siteData.gallery}
              authorName={siteData.author.name}
              isEditMode={effectiveEditMode}
              onSavePhoto={handleSaveGalleryPhoto}
              onDeletePhoto={handleDeleteGalleryPhoto}
              onNavigate={handleNavigate}
              pageCopy={pageCopy}
              onUpdatePageCopy={handleUpdatePageCopy}
            />
          </Suspense>
        )}

        {(activePage === 'privacy' || activePage === 'terms') && (
          <Suspense fallback={<div className="min-h-[45vh]" aria-hidden="true" />}>
            <LegalPage
              mode={activePage}
              authorName={siteData.author.name}
              contactSettings={siteData.contactSettings}
              isEditMode={effectiveEditMode}
              onNavigate={handleNavigate}
              onUpdateSettings={handleUpdateContactSettings}
            />
          </Suspense>
        )}
      </main>

      <Footer
        author={siteData.author}
        contactSettings={siteData.contactSettings}
        isEditMode={effectiveEditMode}
        onNavigate={handleNavigate}
        onUpdateSettings={handleUpdateContactSettings}
        onUpdateAuthor={handleUpdateAuthor}
        pageCopy={pageCopy}
        onUpdatePageCopy={handleUpdatePageCopy}
        onOpenLinksEditor={() => {
          if (canEditHere) {
            setCustomizerTab('branding');
            setIsCustomizerOpen(true);
          }
        }}
      />

      {liveSelectedBook && activePage !== 'books' && (
        <Suspense fallback={null}>
          <BookDetailModal
            book={liveSelectedBook}
            authorName={siteData.author.name}
            initialTab={bookModalInitialTab}
            onClose={handleCloseBookModal}
            onEditBook={handleEditBook}
            onSaveBook={canEditHere ? handleSaveBook : undefined}
            isEditMode={effectiveEditMode}
            reviews={siteData.reviews || []}
            onWriteReview={(bookId) => handleOpenReviewModal(bookId)}
            onAddStudioReview={effectiveEditMode ? handleAddStudioReview : undefined}
            onUpdateReview={effectiveEditMode ? handleUpdateReview : undefined}
            onEditReview={effectiveEditMode ? handleEditReview : undefined}
            onDeleteReview={effectiveEditMode ? handleDeleteReview : undefined}
            blogPosts={siteData.blogPosts || []}
            allBooks={siteData.books}
            onSelectBlogPost={handleSelectBlogPost}
            pageCopy={pageCopy}
            onUpdatePageCopy={handleUpdatePageCopy}
            onOpenExtras={() => handleNavigate('books', 'extras')}
          />
        </Suspense>
      )}

      {canEditHere && currentEditingBook && (
        <Suspense fallback={null}>
          <BookEditorModal
            book={currentEditingBook}
            categories={siteData.categories}
            isOpen={isBookEditorOpen}
            onClose={() => {
              setIsBookEditorOpen(false);
              setCurrentEditingBook(null);
            }}
            onSave={handleSaveBook}
            reviews={siteData.reviews || []}
            onAddBookReview={handleSaveReview}
            onUpdateReview={handleUpdateReview}
            onDeleteReview={handleDeleteReview}
          />
        </Suspense>
      )}

      {canEditHere && currentEditingPost && (
        <Suspense fallback={null}>
          <BlogPostEditorModal
            post={currentEditingPost}
            books={siteData.books}
            isOpen={isBlogPostEditorOpen}
            onClose={() => {
              setIsBlogPostEditorOpen(false);
              setCurrentEditingPost(null);
            }}
            onSave={handleSaveBlogPost}
          />
        </Suspense>
      )}

      {canEditHere && currentEditingReview && (
        <Suspense fallback={null}>
          <ReviewEditorModal
            review={currentEditingReview}
            books={siteData.books}
            isOpen={isReviewEditorOpen}
            onClose={() => {
              setIsReviewEditorOpen(false);
              setCurrentEditingReview(null);
            }}
            onSave={handleSaveEditedReview}
          />
        </Suspense>
      )}

      {canEditHere && (
        <Suspense fallback={null}>
          <EditorDrawer
            isOpen={isCustomizerOpen}
            initialTab={customizerTab}
            onClose={() => setIsCustomizerOpen(false)}
            siteData={siteData}
            onUpdateAuthor={handleUpdateAuthor}
            onUpdateHero={handleUpdateHero}
            onUpdateContactSettings={handleUpdateContactSettings}
            onNavigate={handleNavigate}
            onAddBook={handleAddBook}
            onEditBook={handleEditBook}
            onDeleteBook={handleDeleteBook}
            onAddCategory={handleAddCategory}
            onDeleteCategory={handleDeleteCategory}
            onAddBlogPost={handleAddBlogPost}
            onEditBlogPost={handleEditBlogPost}
            onDeleteBlogPost={handleDeleteBlogPost}
            onAddStudioReview={() => handleAddStudioReview()}
            onEditReview={handleEditReview}
            onDeleteReview={handleDeleteReview}
            onResetData={handleResetData}
            onImportData={handleImportData}
            onUpdatePageCopy={handleUpdatePageCopy}
          />
        </Suspense>
      )}

      {isReviewModalOpen && (
        <Suspense fallback={null}>
          <ReviewModal
            isOpen={isReviewModalOpen}
            onClose={() => setIsReviewModalOpen(false)}
            books={siteData.books}
            defaultBookId={reviewTargetBookId}
            onSaveReview={handleSaveReview}
          />
        </Suspense>
      )}
    </div>
  );
}
