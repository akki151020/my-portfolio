import React, { useState, useEffect } from 'react';
import { BlogPost, BlogComment, Book, ReaderReview, AuthorProfile } from '../types';
import {
  Plus,
  Edit,
  Trash2,
  ArrowRight,
  X,
  Send,
  CheckCircle2,
  Star,
  BookOpen,
  ExternalLink,
  MessageSquarePlus,
  Link2,
} from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';
import { EditableText } from './EditableText';
import { getBookRatingSummary, DEFAULT_BOOK_COVER_URL } from '../utils/authorData';
import { optimizeImageDeliveryUrl, buildResponsiveImageSrcSet } from '../utils/imageUpload';
import {
  getBookPath,
  getBlogPostPath,
  resolveBlogConnectedBooks,
  resolveBlogBacklinks,
  selectRepresentativeReviews,
  normalizeProfileUrl,
} from '../utils/seoData';

interface BlogSectionProps {
  posts: BlogPost[];
  books?: Book[];
  reviews?: ReaderReview[];
  author?: AuthorProfile;
  selectedPost?: BlogPost | null;
  onSelectPost?: (post: BlogPost) => void;
  onClosePost?: () => void;
  onSelectBook?: (book: Book, initialTab?: 'synopsis' | 'excerpt' | 'reviews') => void;
  onOpenReviewModal?: (bookId?: string) => void;
  isEditMode: boolean;
  onAddPost: () => void;
  onEditPost: (post: BlogPost) => void;
  onSavePost?: (post: BlogPost) => void;
  onDeletePost: (postId: string) => void;
  onAddComment: (postId: string, comment: { author: string; content: string }) => void;
  onDeleteComment?: (postId: string, commentId: string) => void;
  pageCopy?: Record<string, string>;
  onUpdatePageCopy?: (key: string, value: string) => void;
  isStandalonePage?: boolean;
}

export const BlogSection: React.FC<BlogSectionProps> = ({
  posts,
  books = [],
  reviews = [],
  author,
  selectedPost,
  onSelectPost,
  onClosePost,
  onSelectBook,
  onOpenReviewModal,
  isEditMode,
  onAddPost,
  onEditPost,
  onSavePost,
  onDeletePost,
  onAddComment,
  onDeleteComment,
  pageCopy = {},
  onUpdatePageCopy,
  isStandalonePage = false,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [internalActivePost, setInternalActivePost] = useState<BlogPost | null>(null);
  const [deletingPost, setDeletingPost] = useState<BlogPost | null>(null);

  const [commentAuthor, setCommentAuthor] = useState('');
  const [commentContent, setCommentContent] = useState('');
  const [commentSuccess, setCommentSuccess] = useState(false);

  const isControlledModal = onSelectPost !== undefined || selectedPost !== undefined;
  const activeReadingPost = isControlledModal
    ? selectedPost
      ? posts.find((p) => p.id === selectedPost.id) || selectedPost
      : null
    : internalActivePost;

  useEffect(() => {
    if (!activeReadingPost) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (onClosePost) onClosePost();
        else setInternalActivePost(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeReadingPost, onClosePost]);

  const openPost = (post: BlogPost) => {
    if (onSelectPost) {
      onSelectPost(post);
    } else {
      setInternalActivePost(post);
    }
  };

  const closePost = () => {
    if (onClosePost) {
      onClosePost();
    } else {
      setInternalActivePost(null);
    }
  };

  const categories = ['all', ...Array.from(new Set(posts.map((p) => p.category)))];

  const filteredPosts =
    selectedCategory === 'all' ? posts : posts.filter((p) => p.category === selectedCategory);

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReadingPost || !commentContent.trim()) return;

    onAddComment(activeReadingPost.id, {
      author: commentAuthor.trim() || 'Romance Reader',
      content: commentContent.trim(),
    });

    if (!isControlledModal) {
      const newComment: BlogComment = {
        id: 'comment-' + Date.now(),
        author: commentAuthor.trim() || 'Romance Reader',
        date: 'Just now',
        content: commentContent.trim(),
      };
      setInternalActivePost({
        ...activeReadingPost,
        comments: [newComment, ...activeReadingPost.comments],
      });
    }

    setCommentAuthor('');
    setCommentContent('');
    setCommentSuccess(true);
    setTimeout(() => setCommentSuccess(false), 3000);
  };

  const activeConnectedBooks = activeReadingPost
    ? resolveBlogConnectedBooks(activeReadingPost, books, 3)
    : [];
  const activeBacklinks =
    activeReadingPost && author
      ? resolveBlogBacklinks(activeReadingPost, activeConnectedBooks, author)
      : [];

  const showcaseThreeBooks =
    posts.length > 0 && books.length > 0
      ? resolveBlogConnectedBooks(posts[0], books, 3)
      : books.slice(0, 3);

  const isStandaloneArticleView = isStandalonePage && Boolean(activeReadingPost);
  const otherArticles = activeReadingPost
    ? posts.filter((p) => p.id !== activeReadingPost.id)
    : [];

  return (
    <section
      id="news"
      className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto"
    >
      {!isStandaloneArticleView && (
      <div className="space-y-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200/80 pb-6">
          <div>
            <EditableText
              value={pageCopy.blogsKicker || 'Journal & Blogs'}
              onSave={(next) => onUpdatePageCopy?.('blogsKicker', next)}
              isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
              as="span"
              className="text-xs uppercase tracking-[0.2em] font-medium text-stone-600 inline-block"
              ariaLabel="Blogs kicker"
            />
            <EditableText
              value={pageCopy.blogsHeading || 'From the Writing Desk'}
              onSave={(next) => onUpdatePageCopy?.('blogsHeading', next)}
              isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
              as={isStandalonePage ? 'h1' : 'h2'}
              className="font-editorial text-3xl sm:text-4xl text-stone-900 font-normal mt-1"
              ariaLabel="Blogs heading"
            />
          </div>

          {isEditMode && (
            <button
              type="button"
              onClick={onAddPost}
              className="self-start sm:self-auto px-4 py-2 bg-stone-900 text-white hover:bg-stone-800 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Blog Post</span>
            </button>
          )}
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-6 text-xs uppercase tracking-wider font-medium text-stone-600">
          {categories.map((cat) =>
            cat === 'all' && isEditMode && onUpdatePageCopy ? (
              <div
                key={cat}
                className={`py-2 px-1 transition-colors border-b inline-flex items-center gap-1.5 ${
                  selectedCategory === cat
                    ? 'border-stone-900 text-stone-900 font-semibold'
                    : 'border-transparent'
                }`}
              >
                <EditableText
                  value={pageCopy.blogsAllTabLabel || 'All Entries'}
                  onSave={(next) => onUpdatePageCopy('blogsAllTabLabel', next)}
                  isEditMode={true}
                  as="span"
                  ariaLabel="All blog entries tab label"
                />
                <button
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  aria-label="Filter all blog entries"
                  className="text-[10px] text-stone-600 hover:text-stone-900 cursor-pointer"
                >
                  ({posts.length})
                </button>
              </div>
            ) : (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`py-2 px-1 transition-colors cursor-pointer border-b ${
                  selectedCategory === cat
                    ? 'border-stone-900 text-stone-900 font-semibold'
                    : 'border-transparent hover:text-stone-900'
                }`}
              >
                {cat === 'all' ? pageCopy.blogsAllTabLabel || 'All Entries' : cat}
              </button>
            )
          )}
        </div>

        {/* Articles List with Connected Books, Ratings & Crawlable Backlinks */}
        <div className="divide-y divide-stone-200/70">
          {filteredPosts.map((post, postIndex) => {
            const connectedBooks = resolveBlogConnectedBooks(post, books, 3);
            const postHref = getBlogPostPath(post);

            return (
              <article
                key={post.id}
                className="py-8 group relative flex flex-col gap-5"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-2 max-w-3xl">
                    <div className="text-[11px] uppercase tracking-wider text-stone-600 font-medium flex flex-wrap items-center gap-1.5">
                      <EditableText
                        value={post.date}
                        onSave={(next) => onSavePost?.({ ...post, date: next })}
                        isEditMode={isEditMode && Boolean(onSavePost)}
                        as="span"
                        ariaLabel="Blog post date"
                      />
                      <span className="text-stone-300" aria-hidden="true">·</span>
                      <EditableText
                        value={post.category}
                        onSave={(next) => onSavePost?.({ ...post, category: next })}
                        isEditMode={isEditMode && Boolean(onSavePost)}
                        as="span"
                        ariaLabel="Blog post category"
                      />
                      <span className="text-stone-300" aria-hidden="true">·</span>
                      <EditableText
                        value={post.readTime}
                        onSave={(next) => onSavePost?.({ ...post, readTime: next })}
                        isEditMode={isEditMode && Boolean(onSavePost)}
                        as="span"
                        ariaLabel="Blog post read time"
                      />
                    </div>

                    {isEditMode && onSavePost ? (
                      <EditableText
                        value={post.title}
                        onSave={(next) => onSavePost({ ...post, title: next })}
                        isEditMode={isEditMode}
                        as={isStandalonePage ? 'h2' : 'h3'}
                        className="font-editorial text-xl sm:text-2xl text-stone-900 leading-snug"
                        ariaLabel="Blog post title"
                      />
                    ) : isStandalonePage ? (
                      <h2 className="font-editorial text-xl sm:text-2xl text-stone-900 leading-snug">
                        <a
                          href={postHref}
                          onClick={(e) => {
                            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                            e.preventDefault();
                            openPost(post);
                          }}
                          className="text-left group-hover:text-stone-600 transition-colors cursor-pointer"
                        >
                          {post.title}
                        </a>
                      </h2>
                    ) : (
                      <h3 className="font-editorial text-xl sm:text-2xl text-stone-900 leading-snug">
                        <a
                          href={postHref}
                          onClick={(e) => {
                            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                            e.preventDefault();
                            openPost(post);
                          }}
                          className="text-left group-hover:text-stone-600 transition-colors cursor-pointer"
                        >
                          {post.title}
                        </a>
                      </h3>
                    )}

                    <EditableText
                      value={post.excerpt}
                      onSave={(next) => onSavePost?.({ ...post, excerpt: next })}
                      isEditMode={isEditMode && Boolean(onSavePost)}
                      multiline
                      as="p"
                      className="text-xs sm:text-sm text-stone-600 leading-relaxed pt-1"
                      ariaLabel="Blog post excerpt"
                    />

                    <div className="pt-2 flex flex-wrap items-center gap-4 text-xs">
                      {isEditMode && onUpdatePageCopy ? (
                        <div className="text-stone-900 font-medium inline-flex items-center gap-1.5">
                          <EditableText
                            value={pageCopy.blogsReadMoreLabel || 'Read entry'}
                            onSave={(next) => onUpdatePageCopy('blogsReadMoreLabel', next)}
                            isEditMode={true}
                            as="span"
                            ariaLabel="Read blog entry label"
                          />
                          <a
                            href={postHref}
                            onClick={(e) => {
                              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                              e.preventDefault();
                              openPost(post);
                            }}
                            aria-label={`Open ${post.title}`}
                            className="p-0.5 text-stone-600 hover:text-stone-950 cursor-pointer"
                          >
                            <ArrowRight className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      ) : (
                        <a
                          href={postHref}
                          onClick={(e) => {
                            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                            e.preventDefault();
                            openPost(post);
                          }}
                          aria-label={`${pageCopy.blogsReadMoreLabel || (connectedBooks.length === 1 ? 'Read entry & book details' : `Read entry & ${connectedBooks.length} connected books`)} — ${post.title.trim()}`}
                          className="py-1.5 text-stone-900 hover:text-stone-600 font-medium underline underline-offset-4 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>
                            {pageCopy.blogsReadMoreLabel ||
                              (connectedBooks.length === 1
                                ? 'Read entry & book details'
                                : `Read entry & ${connectedBooks.length} connected books`)}
                          </span>
                          <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                        </a>
                      )}
                      <span className="text-stone-600 text-[11px]">
                        {post.comments?.length || 0}{' '}
                        {(post.comments?.length || 0) === 1 ? 'comment' : 'comments'}
                      </span>
                    </div>
                  </div>

                  {isEditMode && (
                    <div className="flex items-center gap-2 self-start pt-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditPost(post)}
                        className="p-1.5 text-stone-500 hover:text-stone-900 border border-stone-200 text-xs cursor-pointer"
                        title="Edit entry & connected books"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingPost(post)}
                        className="p-1.5 text-stone-500 hover:text-red-600 border border-stone-200 text-xs cursor-pointer"
                        title="Delete entry"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Connected Book Strip on Blog Card (Crawlable Internal & Retailer Backlinks + Ratings) */}
                {connectedBooks.length > 0 && (
                  <div
                    className={
                      connectedBooks.length === 1
                        ? 'grid grid-cols-1 max-w-md gap-3 pt-1'
                        : connectedBooks.length === 2
                        ? 'grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1'
                        : 'grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1'
                    }
                  >
                    {connectedBooks.map((book) => {
                      const summary = getBookRatingSummary(book, reviews);
                      const primaryBuy =
                        book.buyLinks.find((l) => l.isPrimary) || book.buyLinks[0];
                      const primaryUrl = primaryBuy
                        ? normalizeProfileUrl(primaryBuy.url) || primaryBuy.url
                        : '';
                      const bookHref = getBookPath(book);

                      return (
                        <div
                          key={book.id}
                          className="flex items-center gap-3 p-3 bg-white border border-stone-200/80 hover:border-stone-400 transition-colors"
                        >
                          <a
                            href={bookHref}
                            onClick={(e) => {
                              if (!onSelectBook || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                              e.preventDefault();
                              onSelectBook(book, 'reviews');
                            }}
                            aria-label={`${book.title.trim()} cover & reviews`}
                            className="w-10 h-14 bg-stone-100 border border-stone-200 shrink-0 overflow-hidden block"
                          >
                            <img
                              src={optimizeImageDeliveryUrl(book.coverImage || DEFAULT_BOOK_COVER_URL, 160)}
                              alt={`${book.title.trim()} cover`}
                              width={160}
                              height={240}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </a>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <a
                              href={bookHref}
                              onClick={(e) => {
                                if (!onSelectBook || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                                e.preventDefault();
                                onSelectBook(book, 'synopsis');
                              }}
                              className="py-0.5 font-editorial text-sm text-stone-900 hover:underline block truncate"
                            >
                              {book.title.trim()}
                            </a>
                            <div className="flex items-center gap-1.5 text-[11px] text-stone-600">
                              {summary.count > 0 && (
                                <a
                                  href={bookHref}
                                  onClick={(e) => {
                                    if (!onSelectBook || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                                    e.preventDefault();
                                    onSelectBook(book, 'reviews');
                                  }}
                                  aria-label={`${book.title.trim()} reviews (${summary.average.toFixed(1)} stars, ${summary.count})`}
                                  className="py-1 inline-flex items-center gap-1 text-stone-700 hover:text-stone-950 font-medium"
                                >
                                  <Star className="w-3 h-3 fill-amber-500 text-amber-500" aria-hidden="true" />
                                  <span>{summary.average.toFixed(1)}</span>
                                  <span className="text-stone-600">({summary.count})</span>
                                </a>
                              )}
                              {primaryBuy && primaryUrl && (
                                <>
                                  <span className="text-stone-300" aria-hidden="true">·</span>
                                  <a
                                    href={primaryUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={`${primaryBuy.retailer.trim()} — ${book.title.trim()}`}
                                    className="py-1 px-1 inline-flex items-center text-stone-600 hover:text-stone-950 underline underline-offset-2 truncate"
                                  >
                                    {primaryBuy.retailer.trim()}
                                  </a>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {/* Dedicated 3-Book Discovery, Reviews & Backlink Hub on /blogs */}
        {showcaseThreeBooks.length > 0 && (
          <div className="pt-10 border-t border-stone-200/80 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <span className="text-xs uppercase tracking-[0.2em] font-medium text-stone-600 block">
                  Featured Trilogy & Reader Verification
                </span>
                <h2 className="font-editorial text-2xl sm:text-3xl text-stone-900 font-normal mt-1">
                  Books Featured in the Blog: Reviews &amp; Official Links
                </h2>
              </div>
              {onOpenReviewModal && (
                <button
                  type="button"
                  onClick={() => onOpenReviewModal(showcaseThreeBooks[0]?.id)}
                  className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 border border-stone-300 bg-white hover:border-stone-900 text-xs font-medium text-stone-800 cursor-pointer"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  <span>Write a Reader Review</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {showcaseThreeBooks.map((book) => {
                const summary = getBookRatingSummary(book, reviews);
                const bookReviews = selectRepresentativeReviews(
                  reviews.filter((r) => r.bookId === book.id),
                  2
                );
                const bookHref = getBookPath(book);
                const isbn = (book.isbn || book.publisherInfo?.isbn13 || '').trim();
                const pubUrl = normalizeProfileUrl(book.publisherInfo?.url);

                return (
                  <div
                    key={book.id}
                    className="bg-white border border-stone-200/90 p-5 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start gap-3.5">
                        <a
                          href={bookHref}
                          onClick={(e) => {
                            if (!onSelectBook || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                            e.preventDefault();
                            onSelectBook(book, 'synopsis');
                          }}
                          aria-label={`${book.title.trim()} cover details`}
                          className="w-16 h-24 bg-stone-100 border border-stone-200 shrink-0 overflow-hidden block"
                        >
                          <img
                            src={optimizeImageDeliveryUrl(book.coverImage || DEFAULT_BOOK_COVER_URL, 240)}
                            srcSet={buildResponsiveImageSrcSet(book.coverImage || DEFAULT_BOOK_COVER_URL, [160, 240, 320])}
                            sizes="64px"
                            alt={`${book.title.trim()} book cover`}
                            width={240}
                            height={360}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </a>
                        <div className="min-w-0 flex-1 space-y-1">
                          <a
                            href={bookHref}
                            onClick={(e) => {
                              if (!onSelectBook || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                              e.preventDefault();
                              onSelectBook(book, 'synopsis');
                            }}
                            className="py-0.5 font-editorial text-lg text-stone-900 leading-snug hover:underline block"
                          >
                            {book.title.trim()}
                          </a>
                          <p className="text-[11px] font-mono text-stone-600">
                            {book.genre} · {book.releaseDate}
                          </p>
                          {summary.count > 0 && (
                            <div className="flex items-center gap-1 text-xs text-stone-800 font-medium pt-0.5">
                              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" aria-hidden="true" />
                              <span>{summary.average.toFixed(1)}</span>
                              <span className="text-stone-600 font-normal">
                                ({summary.count} reviews)
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="text-[11px] text-stone-600 space-y-0.5 font-mono border-t border-stone-100 pt-2.5">
                        {book.publisherInfo?.name && (
                          <p>
                            Publisher:{' '}
                            {pubUrl ? (
                              <a
                                href={pubUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`${book.publisherInfo.name.trim()} — ${book.title.trim()}`}
                                className="py-1 inline-flex items-center text-stone-900 underline underline-offset-2"
                              >
                                {book.publisherInfo.name.trim()}
                              </a>
                            ) : (
                              book.publisherInfo.name.trim()
                            )}
                          </p>
                        )}
                        {isbn && <p>ISBN-13: <span>{isbn}</span></p>}
                      </div>

                      {bookReviews.length > 0 && (
                        <div className="space-y-2 pt-1">
                          {bookReviews.map((rev) => (
                            <div
                              key={rev.id}
                              className="p-2.5 bg-stone-50 border border-stone-200/70 text-xs space-y-1"
                            >
                              <div className="flex items-center justify-between text-[10px] font-mono text-stone-600">
                                <span className="font-semibold text-stone-800">
                                  {rev.authorName}
                                </span>
                                <span>{rev.rating}/5 ★</span>
                              </div>
                              {rev.reviewTitle && (
                                <p className="font-medium text-stone-900">
                                  {rev.reviewTitle}
                                </p>
                              )}
                              <p className="text-stone-600 line-clamp-2 leading-relaxed">
                                &ldquo;{rev.content}&rdquo;
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-stone-100 space-y-2">
                      <div className="flex flex-wrap gap-1.5">
                        {(book.buyLinks || []).map((link, idx) => {
                          const cleanUrl = normalizeProfileUrl(link.url) || link.url;
                          return (
                            <a
                              key={idx}
                              href={cleanUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`${link.retailer.trim()} — ${book.title.trim()}`}
                              className="inline-flex items-center gap-1 px-3 py-1.5 bg-stone-100 hover:bg-stone-900 hover:text-white text-stone-800 text-[11px] font-mono transition-colors"
                            >
                              <span>{link.retailer.trim()}</span>
                              <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                            </a>
                          );
                        })}
                      </div>
                      <a
                        href={bookHref}
                        onClick={(e) => {
                          if (!onSelectBook || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                          e.preventDefault();
                          onSelectBook(book, 'reviews');
                        }}
                        aria-label={`Full Book Details & All ${summary.count} Reviews — ${book.title.trim()}`}
                        className="py-1.5 inline-flex items-center gap-1 text-xs font-medium text-stone-900 underline underline-offset-4 hover:text-stone-600"
                      >
                        <span>Full Book Details &amp; All {summary.count} Reviews</span>
                        <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
      )}

      {/* Rich Dedicated Article View (inline when on /blogs/<slug>, modal overlay when opened from Home) */}
      {activeReadingPost && (
        <div
          className={
            isStandaloneArticleView
              ? 'w-full'
              : 'fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4'
          }
          onClick={isStandaloneArticleView ? undefined : closePost}
          role={isStandaloneArticleView ? undefined : 'dialog'}
          aria-modal={isStandaloneArticleView ? undefined : true}
          aria-labelledby="blog-modal-title"
        >
          <article
            className={
              isStandaloneArticleView
                ? 'bg-white w-full max-w-4xl mx-auto p-6 sm:p-10 border border-stone-200 space-y-6'
                : 'bg-white w-full max-w-3xl shadow-2xl p-6 sm:p-8 border border-stone-200 max-h-[90vh] overflow-y-auto space-y-6'
            }
            onClick={isStandaloneArticleView ? undefined : (e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-stone-100 pb-4">
              <div className="space-y-1.5 flex-1 pr-4">
                {isStandaloneArticleView && (
                  <div className="pb-1">
                    <a
                      href="/blogs"
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                        e.preventDefault();
                        closePost();
                      }}
                      className="py-1.5 inline-flex items-center text-xs font-mono uppercase tracking-wider text-stone-700 hover:text-stone-950 underline underline-offset-4"
                    >
                      ← Back to All Blogs
                    </a>
                  </div>
                )}
                <div className="text-[11px] uppercase tracking-wider text-stone-600 font-medium flex flex-wrap items-center gap-1.5">
                  <EditableText
                    value={activeReadingPost.date}
                    onSave={(next) => onSavePost?.({ ...activeReadingPost, date: next })}
                    isEditMode={isEditMode && Boolean(onSavePost)}
                    as="span"
                    ariaLabel="Article modal date"
                  />
                  <span className="text-stone-300" aria-hidden="true">·</span>
                  <EditableText
                    value={activeReadingPost.category}
                    onSave={(next) => onSavePost?.({ ...activeReadingPost, category: next })}
                    isEditMode={isEditMode && Boolean(onSavePost)}
                    as="span"
                    ariaLabel="Article modal category"
                  />
                  <span className="text-stone-300" aria-hidden="true">·</span>
                  <EditableText
                    value={activeReadingPost.readTime}
                    onSave={(next) => onSavePost?.({ ...activeReadingPost, readTime: next })}
                    isEditMode={isEditMode && Boolean(onSavePost)}
                    as="span"
                    ariaLabel="Article modal read time"
                  />
                </div>
                <EditableText
                  id="blog-modal-title"
                  value={activeReadingPost.title}
                  onSave={(next) => onSavePost?.({ ...activeReadingPost, title: next })}
                  isEditMode={isEditMode && Boolean(onSavePost)}
                  as={isStandaloneArticleView ? 'h1' : 'h2'}
                  className="font-editorial text-2xl sm:text-3xl text-stone-900 leading-tight"
                  ariaLabel="Blog article title"
                />
                <div className="text-xs text-stone-600 flex flex-wrap items-center gap-2">
                  <span className="flex items-center gap-1">
                    <span>By</span>
                    <EditableText
                      value={activeReadingPost.authorByline}
                      onSave={(next) =>
                        onSavePost?.({ ...activeReadingPost, authorByline: next })
                      }
                      isEditMode={isEditMode && Boolean(onSavePost)}
                      as="span"
                      ariaLabel="Article modal author"
                    />
                  </span>
                  <span className="text-stone-300" aria-hidden="true">·</span>
                  <span className="font-mono text-[11px] text-stone-600">
                    {getBlogPostPath(activeReadingPost)}
                  </span>
                </div>
              </div>

              {!isStandaloneArticleView && (
                <button
                  type="button"
                  onClick={closePost}
                  aria-label="Close blog article"
                  className="p-2 text-stone-600 hover:text-stone-900 cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            <div className="text-sm text-stone-700 leading-relaxed space-y-4 font-normal">
              {activeReadingPost.content.map((paragraph, idx) => (
                <div key={idx} className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <EditableText
                      value={paragraph}
                      onSave={(next) => {
                        const nextContent = [...activeReadingPost.content];
                        nextContent[idx] = next;
                        onSavePost?.({ ...activeReadingPost, content: nextContent });
                      }}
                      isEditMode={isEditMode && Boolean(onSavePost)}
                      multiline
                      as="p"
                      ariaLabel={`Article paragraph ${idx + 1}`}
                    />
                  </div>
                  {isEditMode && onSavePost && activeReadingPost.content.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        onSavePost({
                          ...activeReadingPost,
                          content: activeReadingPost.content.filter((_, i) => i !== idx),
                        });
                      }}
                      aria-label={`Remove article paragraph ${idx + 1}`}
                      className="p-1 text-stone-400 hover:text-red-600 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
              {isEditMode && onSavePost && (
                <button
                  type="button"
                  onClick={() => {
                    onSavePost({
                      ...activeReadingPost,
                      content: [
                        ...activeReadingPost.content,
                        'Write an additional paragraph for this journal entry.',
                      ],
                    });
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-medium cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Paragraph</span>
                </button>
              )}
            </div>

            {/* Connected Books, Live Reader Reviews & Official Bookstore Backlinks */}
            {activeConnectedBooks.length > 0 && (
              <div className="pt-6 border-t border-stone-200 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs uppercase tracking-wider text-stone-600 font-semibold flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Featured Books, Reader Reviews &amp; Official Links ({activeConnectedBooks.length})</span>
                  </h3>
                  {onOpenReviewModal && (
                    <button
                      type="button"
                      onClick={() => onOpenReviewModal(activeConnectedBooks[0]?.id)}
                      className="py-1.5 text-[11px] font-mono text-stone-800 underline underline-offset-2 hover:text-stone-600 cursor-pointer"
                    >
                      + Add Review
                    </button>
                  )}
                </div>

                <div className="space-y-4">
                  {activeConnectedBooks.map((book) => {
                    const summary = getBookRatingSummary(book, reviews);
                    const topReviews = selectRepresentativeReviews(
                      reviews.filter((r) => r.bookId === book.id),
                      2
                    );
                    const bookHref = getBookPath(book);
                    const isbn = (book.isbn || book.publisherInfo?.isbn13 || '').trim();

                    return (
                      <div
                        key={book.id}
                        className="p-4 bg-stone-50 border border-stone-200/80 space-y-3"
                      >
                        <div className="flex items-start gap-3.5">
                          <a
                            href={bookHref}
                            onClick={(e) => {
                              if (!onSelectBook || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                              e.preventDefault();
                              onSelectBook(book, 'synopsis');
                            }}
                            aria-label={`${book.title.trim()} cover & synopsis`}
                            className="w-14 h-20 bg-white border border-stone-200 shrink-0 overflow-hidden block"
                          >
                            <img
                              src={optimizeImageDeliveryUrl(book.coverImage || DEFAULT_BOOK_COVER_URL, 160)}
                              alt={`${book.title.trim()} cover`}
                              width={160}
                              height={240}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </a>
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <a
                                href={bookHref}
                                onClick={(e) => {
                                  if (!onSelectBook || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                                  e.preventDefault();
                                  onSelectBook(book, 'synopsis');
                                }}
                                className="py-0.5 inline-block font-editorial text-lg text-stone-900 hover:underline"
                              >
                                {book.title.trim()}
                              </a>
                              {summary.count > 0 && (
                                <span className="inline-flex items-center gap-1 text-xs font-mono text-stone-800 bg-white px-2 py-0.5 border border-stone-200">
                                  <Star className="w-3 h-3 fill-amber-500 text-amber-500" aria-hidden="true" />
                                  <span>{summary.average.toFixed(1)}</span>
                                  <span className="text-stone-600">({summary.count})</span>
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] font-mono text-stone-600">
                              {book.genre}
                              {book.publisherInfo?.name ? ` · ${book.publisherInfo.name.trim()}` : ''}
                              {isbn ? ` · ISBN ${isbn}` : ''}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <a
                                href={bookHref}
                                onClick={(e) => {
                                  if (!onSelectBook || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                                  e.preventDefault();
                                  onSelectBook(book, 'reviews');
                                }}
                                aria-label={`Read Full Book & ${summary.count} Reviews — ${book.title.trim()}`}
                                className="py-1.5 inline-flex items-center text-[11px] font-medium text-stone-900 underline underline-offset-2 hover:text-stone-600"
                              >
                                Read Full Book &amp; {summary.count} Reviews
                              </a>
                              {(book.buyLinks || []).map((link, idx) => {
                                const cleanUrl = normalizeProfileUrl(link.url) || link.url;
                                return (
                                  <a
                                    key={idx}
                                    href={cleanUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={`${link.retailer.trim()} — ${book.title.trim()}`}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-stone-200 hover:border-stone-900 text-[11px] font-mono text-stone-700"
                                  >
                                    <span>{link.retailer.trim()}</span>
                                    <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                                  </a>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        {topReviews.length > 0 && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {topReviews.map((rev) => (
                              <div
                                key={rev.id}
                                className="p-2.5 bg-white border border-stone-200/80 text-xs space-y-1"
                              >
                                <div className="flex items-center justify-between text-[10px] font-mono text-stone-600">
                                  <span className="font-semibold text-stone-800">{rev.authorName}</span>
                                  <span>{rev.rating}/5 ★</span>
                                </div>
                                {rev.reviewTitle && (
                                  <p className="font-medium text-stone-900">{rev.reviewTitle}</p>
                                )}
                                <p className="text-stone-600 leading-relaxed line-clamp-2">
                                  &ldquo;{rev.content}&rdquo;
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Official Backlinks & Authority Citations */}
            {activeBacklinks.length > 0 && (
              <div className="pt-4 border-t border-stone-100 space-y-2.5">
                <h3 className="text-xs uppercase tracking-wider text-stone-600 font-semibold flex items-center gap-1.5">
                  <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Official Backlinks &amp; Authority References</span>
                </h3>
                <div className="flex flex-wrap gap-2">
                  {activeBacklinks.slice(0, 12).map((bl) => (
                    <a
                      key={bl.url}
                      href={bl.url}
                      target={bl.kind === 'internal' ? undefined : '_blank'}
                      rel={bl.kind === 'internal' ? undefined : 'noopener noreferrer'}
                      onClick={(e) => {
                        if (bl.kind === 'internal' && onSelectBook) {
                          const matched = books.find((b) => getBookPath(b) === bl.url);
                          if (matched && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                            e.preventDefault();
                            onSelectBook(matched, 'reviews');
                          }
                        }
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-stone-50 border border-stone-200 hover:border-stone-900 text-[11px] font-mono text-stone-700"
                    >
                      <span>{bl.label}</span>
                      {bl.kind !== 'internal' && <ExternalLink className="w-2.5 h-2.5 text-stone-600" aria-hidden="true" />}
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-6 border-t border-stone-100 space-y-4">
              <h3 className="text-xs uppercase tracking-wider text-stone-600 font-medium">
                Comments ({activeReadingPost.comments?.length || 0})
              </h3>

              <form onSubmit={handleCommentSubmit} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={commentAuthor}
                    onChange={(e) => setCommentAuthor(e.target.value)}
                    placeholder="Your Name"
                    aria-label="Your Name"
                    className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-200 text-stone-900 placeholder:text-stone-600 focus:outline-hidden focus:border-stone-900"
                  />
                </div>
                <textarea
                  rows={3}
                  value={commentContent}
                  onChange={(e) => setCommentContent(e.target.value)}
                  placeholder="Leave a friendly note or question..."
                  aria-label="Comment content"
                  className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-200 text-stone-900 placeholder:text-stone-600 focus:outline-hidden focus:border-stone-900"
                />
                <div className="flex items-center justify-between">
                  {commentSuccess && (
                    <span className="text-xs text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Comment posted</span>
                    </span>
                  )}
                  <button
                    type="submit"
                    className="ml-auto px-4 py-2 bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3 h-3" />
                    <span>Post Comment</span>
                  </button>
                </div>
              </form>

              <div className="space-y-3 pt-3">
                {(activeReadingPost.comments || []).map((cmt) => (
                  <div key={cmt.id} className="p-3 bg-stone-50 text-xs space-y-1 relative">
                    <div className="flex items-center justify-between text-stone-600 text-[10px]">
                      <span className="font-medium text-stone-800">{cmt.author}</span>
                      <div className="flex items-center gap-2">
                        <span>{cmt.date}</span>
                        {isEditMode && onDeleteComment && (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteComment(activeReadingPost.id, cmt.id);
                              if (!isControlledModal) {
                                setInternalActivePost({
                                  ...activeReadingPost,
                                  comments: (activeReadingPost.comments || []).filter(
                                    (c) => c.id !== cmt.id
                                  ),
                                });
                              }
                            }}
                            aria-label={`Delete comment by ${cmt.author}`}
                            className="p-0.5 text-stone-600 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-stone-600 leading-relaxed">{cmt.content}</p>
                  </div>
                ))}
              </div>
            </div>
            {isStandaloneArticleView && otherArticles.length > 0 && (
              <div className="pt-6 border-t border-stone-200 space-y-3">
                <h3 className="text-xs uppercase tracking-wider text-stone-600 font-semibold">
                  More Journal Articles
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {otherArticles.map((op) => (
                    <a
                      key={op.id}
                      href={getBlogPostPath(op)}
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                        e.preventDefault();
                        openPost(op);
                      }}
                      className="p-3 bg-stone-50 border border-stone-200 hover:border-stone-900 transition-colors block"
                    >
                      <p className="font-editorial text-base text-stone-900 line-clamp-1">
                        {op.title.trim()}
                      </p>
                      <p className="text-[11px] text-stone-600 line-clamp-2 mt-1">
                        {op.excerpt}
                      </p>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </article>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deletingPost)}
        title="Delete Blog Entry"
        message={`Are you sure you want to delete "${deletingPost?.title}"?`}
        confirmLabel="Delete Post"
        onConfirm={() => {
          if (deletingPost) onDeletePost(deletingPost.id);
        }}
        onCancel={() => setDeletingPost(null)}
      />
    </section>
  );
};
