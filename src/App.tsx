import React, { useState, useEffect, useMemo, useRef } from 'react';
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
import { BookDetailModal } from './components/BookDetailModal';
import { AboutSection } from './components/AboutSection';
import { ReviewsSection } from './components/ReviewsSection';
import { ReviewModal } from './components/ReviewModal';
import { BlogSection } from './components/BlogSection';
import { BlogPostEditorModal } from './components/BlogPostEditorModal';
import { NewsletterBanner } from './components/NewsletterBanner';
import { GalleryPage } from './components/GalleryPage';
import { Footer } from './components/Footer';
import { EditorDrawer } from './components/EditorDrawer';
import { BookEditorModal } from './components/BookEditorModal';
import { ReviewEditorModal } from './components/ReviewEditorModal';
import { SEOHead } from './components/SEOHead';
import { LegalPage } from './components/LegalPage';
import { getPagePath, getBookPath, parsePathnamePage, parseBookSlugFromPath } from './utils/seoData';
import { ArrowRight } from 'lucide-react';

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
    const initial = loadSiteData(isStudioEditingAllowed());
    return parseBookSlugFromPath(window.location.pathname, initial.books) || null;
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
      setBookModalInitialTab('synopsis');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (typeof fetch === 'undefined') return;
    let cancelled = false;
    fetch('/api/site-data')
      .then((res) => (res.ok ? res.json() : null))
      .then((serverData: SiteData | null) => {
        if (cancelled || !serverData || !validateSiteData(serverData)) return;
        setSiteData((prev) => {
          const merged = mergeServerAndLocalData(serverData, prev, canEditHere);
          const urlBook = parseBookSlugFromPath(window.location.pathname, merged.books);
          if (urlBook) {
            setSelectedBook(urlBook);
          }
          if (merged.updatedAt !== prev.updatedAt || !canEditHere) {
            saveSiteData(merged);
            return merged;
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

  const handleNavigate = (page: PageId) => {
    setActivePage(page);
    setSelectedBook(null);
    setBookModalInitialTab('synopsis');
    if (typeof window !== 'undefined') {
      const targetPath = getPagePath(page);
      if (window.location.pathname !== targetPath || window.location.hash) {
        window.history.pushState({}, '', targetPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectBook = (
    book: Book,
    initialTab: 'synopsis' | 'excerpt' | 'reviews' = 'synopsis'
  ) => {
    setBookModalInitialTab(initialTab);
    setSelectedBook(book);
    if (typeof window !== 'undefined' && activePage === 'books') {
      const bookPath = getBookPath(book);
      if (window.location.pathname !== bookPath) {
        window.history.pushState({}, '', bookPath);
      }
    }
  };

  const handleCloseBookModal = () => {
    setSelectedBook(null);
    setBookModalInitialTab('synopsis');
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/books/')) {
      window.history.pushState({}, '', getPagePath('books'));
    }
  };

  // Reviews
  const handleOpenReviewModal = (bookId?: string) => {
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

  // Reset & Import
  const handleResetData = () => {
    const defaults = resetSiteData();
    setSiteData(defaults);
    syncServerSiteData(defaults);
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
                    className="text-xs uppercase tracking-[0.2em] font-medium text-stone-400 inline-block"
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
                  className="self-start sm:self-auto text-xs font-medium text-stone-800 underline underline-offset-4 hover:text-stone-500 inline-flex items-center gap-1 cursor-pointer"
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
                      <span className="text-[11px] uppercase tracking-wider text-stone-400 font-medium block">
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

            {/* Full Featured Books Catalog */}
            <BookCatalog
              categories={siteData.categories}
              books={siteData.books}
              authorName={siteData.author.name}
              onSelectBook={handleSelectBook}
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
              pageCopy={pageCopy}
              onUpdatePageCopy={handleUpdatePageCopy}
            />

            <ReviewsSection
              reviews={siteData.reviews || []}
              books={siteData.books}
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
          </>
        )}

        {activePage === 'books' && (
          <>
            <BookCatalog
              categories={siteData.categories}
              books={siteData.books}
              authorName={siteData.author.name}
              onSelectBook={handleSelectBook}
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
            <ReviewsSection
              reviews={siteData.reviews || []}
              books={siteData.books}
              onOpenReviewModal={handleOpenReviewModal}
              onDeleteReview={effectiveEditMode ? handleDeleteReview : undefined}
              onUpdateReview={effectiveEditMode ? handleUpdateReview : undefined}
              onEditReview={effectiveEditMode ? handleEditReview : undefined}
              onAddStudioReview={effectiveEditMode ? handleAddStudioReview : undefined}
              isEditing={effectiveEditMode}
              pageCopy={pageCopy}
              onUpdatePageCopy={handleUpdatePageCopy}
            />
            <NewsletterBanner
              author={siteData.author}
              isEditMode={effectiveEditMode}
              onEditAuthor={() => setIsCustomizerOpen(true)}
              onUpdateAuthor={handleUpdateAuthor}
              pageCopy={pageCopy}
              onUpdatePageCopy={handleUpdatePageCopy}
            />
          </>
        )}

        {activePage === 'about' && (
          <AboutSection
            author={siteData.author}
            books={siteData.books}
            inspirations={siteData.inspirations}
            isEditMode={effectiveEditMode}
            onNavigate={handleNavigate}
            onUpdateAuthor={handleUpdateAuthor}
            onSaveBook={canEditHere ? handleSaveBook : undefined}
            onSaveInspiration={handleSaveInspiration}
            onDeleteInspiration={handleDeleteInspiration}
            pageCopy={pageCopy}
            onUpdatePageCopy={handleUpdatePageCopy}
          />
        )}

        {activePage === 'blogs' && (
          <BlogSection
            posts={siteData.blogPosts || []}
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
        )}

        {activePage === 'gallery' && (
          <GalleryPage
            gallery={siteData.gallery}
            authorName={siteData.author.name}
            isEditMode={effectiveEditMode}
            onSavePhoto={handleSaveGalleryPhoto}
            onDeletePhoto={handleDeleteGalleryPhoto}
            pageCopy={pageCopy}
            onUpdatePageCopy={handleUpdatePageCopy}
          />
        )}

        {(activePage === 'privacy' || activePage === 'terms') && (
          <LegalPage
            mode={activePage}
            authorName={siteData.author.name}
            contactSettings={siteData.contactSettings}
            isEditMode={effectiveEditMode}
            onNavigate={handleNavigate}
            onUpdateSettings={handleUpdateContactSettings}
          />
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
        pageCopy={pageCopy}
        onUpdatePageCopy={handleUpdatePageCopy}
      />

      {canEditHere && currentEditingBook && (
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
      )}

      {canEditHere && currentEditingPost && (
        <BlogPostEditorModal
          post={currentEditingPost}
          isOpen={isBlogPostEditorOpen}
          onClose={() => {
            setIsBlogPostEditorOpen(false);
            setCurrentEditingPost(null);
          }}
          onSave={handleSaveBlogPost}
        />
      )}

      {canEditHere && currentEditingReview && (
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
      )}

      {canEditHere && (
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
      )}

      <ReviewModal
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        books={siteData.books}
        defaultBookId={reviewTargetBookId}
        onSaveReview={handleSaveReview}
      />
    </div>
  );
}
