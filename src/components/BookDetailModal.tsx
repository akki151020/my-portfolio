import React, { useState, useEffect } from 'react';
import { Book, ReaderReview, BlogPost } from '../types';
import { syncBookEditionFields, getBookRatingSummary, DEFAULT_BOOK_COVER_URL } from '../utils/authorData';
import { getBookPath, getBlogPostPath, resolveBookConnectedPosts, normalizeProfileUrl } from '../utils/seoData';
import {
  X,
  ShoppingBag,
  AlertCircle,
  Quote,
  Star,
  Edit,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Building2,
  MessageSquarePlus,
  Plus,
  Trash2,
  Search,
  Share2,
  Check,
  Sparkles,
} from 'lucide-react';
import { EditableText } from './EditableText';
import { EditableImage } from './EditableImage';

interface BookDetailModalProps {
  book: Book | null;
  authorName?: string;
  initialTab?: 'synopsis' | 'excerpt' | 'reviews';
  onClose: () => void;
  onEditBook?: (book: Book) => void;
  onSaveBook?: (book: Book) => void;
  isEditMode?: boolean;
  reviews?: ReaderReview[];
  onWriteReview?: (bookId: string) => void;
  onAddStudioReview?: (bookId: string) => void;
  onUpdateReview?: (reviewId: string, updates: Partial<ReaderReview>) => void;
  onEditReview?: (review: ReaderReview) => void;
  onDeleteReview?: (reviewId: string) => void;
  blogPosts?: BlogPost[];
  allBooks?: Book[];
  onSelectBlogPost?: (post: BlogPost) => void;
  onSelectOtherBook?: (book: Book) => void;
  pageCopy?: Record<string, string>;
  onUpdatePageCopy?: (key: string, value: string) => void;
  variant?: 'modal' | 'page';
  onOpenExtras?: () => void;
}

export const BookDetailModal: React.FC<BookDetailModalProps> = ({
  book,
  authorName,
  initialTab = 'synopsis',
  onClose,
  onEditBook,
  onSaveBook,
  isEditMode,
  reviews = [],
  onWriteReview,
  onAddStudioReview,
  onUpdateReview,
  onEditReview,
  onDeleteReview,
  blogPosts = [],
  allBooks = [],
  onSelectBlogPost,
  onSelectOtherBook,
  pageCopy = {},
  onUpdatePageCopy,
  variant = 'modal',
  onOpenExtras,
}) => {
  const isPageMode = variant === 'page';
  const [showContentWarnings, setShowContentWarnings] = useState(false);
  const [activeTab, setActiveTab] = useState<'synopsis' | 'excerpt' | 'reviews'>(initialTab);
  const [reviewSearch, setReviewSearch] = useState('');
  const [visibleReviewsCount, setVisibleReviewsCount] = useState(12);
  const [copiedShare, setCopiedShare] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab || 'synopsis');
    setShowContentWarnings(false);
    setReviewSearch('');
    setVisibleReviewsCount(12);
    setCopiedShare(false);
  }, [book?.id, initialTab]);

  useEffect(() => {
    if (isPageMode) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, isPageMode]);

  if (!book) return null;

  const primaryBuyLink = book.buyLinks.find((l) => l.isPrimary) || book.buyLinks[0];
  const bookReviews = reviews.filter((r) => r.bookId === book.id);
  const ratingSummary = getBookRatingSummary(book, reviews);
  const reviewCount = ratingSummary.count;
  const avgRating = ratingSummary.average;
  const otherBooks = (allBooks || []).filter((b) => b.id !== book.id);

  const publisher = book.publisherInfo || {
    name: 'HarperCollins India',
    parentCompany: 'HarperCollins Publishers',
    url: 'https://harpercollins.co.in',
    imprint: 'HarperCollins India',
    isbn13: book.isbn || '',
    publicationCity: 'New Delhi',
  };

  const handleCopyShareLink = async () => {
    if (typeof window === 'undefined') return;
    const url = `${window.location.origin}${getBookPath(book)}`;
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied && typeof document !== 'undefined') {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.setAttribute('readonly', '');
      ta.className = 'sr-only';
      document.body.appendChild(ta);
      ta.select();
      try {
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      } finally {
        document.body.removeChild(ta);
      }
    }
    if (copied) {
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2500);
    }
  };

  const canInlineEdit = Boolean(isEditMode && onSaveBook);

  const contentCard = (
    <div
      className={
        isPageMode
          ? 'relative bg-white w-full border border-zinc-200 shadow-xs overflow-hidden'
          : 'relative bg-white w-full max-w-4xl shadow-2xl overflow-hidden my-6 border border-zinc-200'
      }
      onClick={isPageMode ? undefined : (e) => e.stopPropagation()}
    >
      {/* Top bar with quick actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-zinc-200 bg-zinc-50">
        <div className="flex flex-wrap items-center gap-3">
          {isPageMode && (
            <a
              href="/books"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                onClose();
              }}
              className="py-2 px-1 min-h-[36px] inline-flex items-center text-xs font-mono uppercase tracking-wider text-zinc-700 hover:text-zinc-950 underline underline-offset-4 mr-1"
            >
              ← All Books
            </a>
          )}
          {canInlineEdit ? (
            <select
              value={book.format}
              onChange={(e) =>
                onSaveBook?.({ ...book, format: e.target.value as Book['format'] })
              }
              aria-label="Book format"
              className="text-xs font-mono uppercase tracking-widest text-zinc-700 bg-white border border-zinc-300 px-2 py-1"
            >
              <option value="novel">Novel Details</option>
              <option value="novella">Novella Details</option>
              <option value="audio">Audio Details</option>
            </select>
          ) : (
            <span className="text-xs font-mono uppercase tracking-widest text-zinc-600">
              {book.format === 'novella'
                ? 'Novella Details'
                : book.format === 'audio'
                ? 'Audio Details'
                : 'Novel Details'}
            </span>
          )}
          {isEditMode && onEditBook && (
            <button
              type="button"
              onClick={() => onEditBook(book)}
              className="flex items-center gap-1 ml-2 px-2.5 py-1.5 bg-zinc-200 hover:bg-zinc-300 text-zinc-900 text-xs font-mono uppercase tracking-wider transition-colors cursor-pointer"
            >
              <Edit className="w-3 h-3" />
              <span>Edit Book</span>
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] bg-white border border-zinc-300 hover:border-zinc-900 text-zinc-800 text-xs font-mono uppercase tracking-wider transition-colors cursor-pointer"
            aria-label={`Share or copy link to ${book.title.trim()}`}
          >
            {copiedShare ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>Link Copied</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Share Book</span>
              </>
            )}
          </button>
          {!isPageMode && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center text-zinc-600 hover:text-zinc-900 transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      <div className={isPageMode ? 'p-6 sm:p-10' : 'p-6 sm:p-8 max-h-[82vh] overflow-y-auto'}>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            {/* Left Column: Book Cover & Buy Actions & Publisher Data */}
            <div className="md:col-span-5 flex flex-col items-center">
              <div className="w-full max-w-[260px] aspect-2/3 shadow-md overflow-hidden bg-zinc-100 border border-zinc-200 relative">
                <EditableImage
                  src={book.coverImage}
                  fallbackSrc={DEFAULT_BOOK_COVER_URL}
                  alt={`${book.title.trim()}${
                    authorName && !book.title.toLowerCase().includes(authorName.toLowerCase())
                      ? ` by ${authorName}`
                      : ''
                  }${book.genre ? ` — ${book.genre} book cover` : ' book cover'}`}
                  loading="eager"
                  targetWidth={450}
                  responsiveWidths={[320, 450, 600]}
                  sizes="260px"
                  width={450}
                  height={675}
                  isEditMode={canInlineEdit}
                  onSave={(nextUrl) => onSaveBook?.({ ...book, coverImage: nextUrl })}
                  label={`${book.title.trim()} Cover`}
                />
              </div>

              {/* Star Rating Badge */}
              {reviewCount > 0 && avgRating > 0 ? (
                <div className="mt-4 flex items-center gap-2">
                  <div className="flex items-center gap-0.5 text-amber-500" aria-hidden="true">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${
                          avgRating >= star
                            ? 'fill-amber-500 text-amber-500'
                            : avgRating >= star - 0.5
                            ? 'fill-amber-500/50 text-amber-500'
                            : 'text-zinc-200'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-mono text-zinc-700 font-semibold">
                    <span>{avgRating.toFixed(1)}</span>{' '}
                    (<span>{reviewCount}</span>{' '}
                    {reviewCount === 1 ? 'review' : 'reviews'})
                  </span>
                </div>
              ) : (
                <div className="mt-4 flex items-center gap-2 text-xs font-mono text-zinc-600">
                  <div className="flex items-center gap-0.5 text-zinc-300" aria-hidden="true">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star key={star} className="w-4 h-4 text-zinc-300" />
                    ))}
                  </div>
                  <span>No reviews yet</span>
                </div>
              )}

              {/* Publisher & Edition Details */}
              <div className="w-full mt-4 p-3 bg-zinc-50 border border-zinc-200 text-left space-y-1.5 text-xs font-mono">
                <div className="flex items-center gap-1.5 text-zinc-600 uppercase tracking-widest text-[10px] font-semibold border-b border-zinc-200 pb-1">
                  <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <EditableText
                    value={pageCopy.bookModalPublisherHeading || 'Publisher & Edition'}
                    onSave={(next) => onUpdatePageCopy?.('bookModalPublisherHeading', next)}
                    isEditMode={Boolean(isEditMode && onUpdatePageCopy)}
                    as="span"
                    ariaLabel="Publisher and edition heading"
                  />
                </div>
                <div className="flex flex-wrap items-baseline gap-1">
                  <span className="text-zinc-600">Publisher:</span>
                  {!canInlineEdit && normalizeProfileUrl(publisher.url) ? (
                    <a
                      href={normalizeProfileUrl(publisher.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-zinc-900 font-semibold underline underline-offset-2 hover:text-zinc-600"
                    >
                      <span>{publisher.name.trim()}</span>
                    </a>
                  ) : (
                    <span>
                      <EditableText
                        value={publisher.name}
                        onSave={(next) =>
                          onSaveBook?.(syncBookEditionFields(book, {}, { name: next }))
                        }
                        isEditMode={canInlineEdit}
                        as="span"
                        placeholder="Add publisher"
                        className="text-zinc-900 font-semibold"
                        ariaLabel="Publisher name"
                      />
                    </span>
                  )}
                </div>
                {(publisher.imprint || canInlineEdit) && (
                  <div className="flex flex-wrap items-baseline gap-1">
                    <span className="text-zinc-600">Imprint:</span>
                    <EditableText
                      value={publisher.imprint || ''}
                      onSave={(next) =>
                        onSaveBook?.(syncBookEditionFields(book, {}, { imprint: next }))
                      }
                      isEditMode={canInlineEdit}
                      as="span"
                      placeholder="Add imprint"
                      className="text-zinc-900"
                      ariaLabel="Publisher imprint"
                    />
                  </div>
                )}
                {(publisher.parentCompany || canInlineEdit) && (
                  <div className="flex flex-wrap items-baseline gap-1">
                    <span className="text-zinc-600">Parent:</span>
                    <EditableText
                      value={publisher.parentCompany || ''}
                      onSave={(next) =>
                        onSaveBook?.(syncBookEditionFields(book, {}, { parentCompany: next }))
                      }
                      isEditMode={canInlineEdit}
                      as="span"
                      placeholder="Add parent company"
                      className="text-zinc-900"
                      ariaLabel="Parent company"
                    />
                  </div>
                )}
                <div className="flex flex-wrap items-baseline gap-1">
                  <span className="text-zinc-600">ISBN-13:</span>
                  <EditableText
                    value={book.isbn || publisher.isbn13 || ''}
                    onSave={(next) => onSaveBook?.(syncBookEditionFields(book, { isbn: next }))}
                    isEditMode={canInlineEdit}
                    as="span"
                    placeholder="Add ISBN-13"
                    className="text-zinc-900 select-all"
                    ariaLabel="ISBN-13"
                  />
                </div>
                <div className="flex flex-wrap items-baseline gap-1">
                  <span className="text-zinc-600">Release:</span>
                  <EditableText
                    value={book.releaseDate}
                    onSave={(next) =>
                      onSaveBook?.(syncBookEditionFields(book, { releaseDate: next }))
                    }
                    isEditMode={canInlineEdit}
                    as="span"
                    placeholder="Add release date"
                    className="text-zinc-900"
                    ariaLabel="Release date"
                  />
                </div>
                {(publisher.publicationCity || canInlineEdit) && (
                  <div className="flex flex-wrap items-baseline gap-1">
                    <span className="text-zinc-600">City:</span>
                    <EditableText
                      value={publisher.publicationCity || ''}
                      onSave={(next) =>
                        onSaveBook?.(syncBookEditionFields(book, {}, { publicationCity: next }))
                      }
                      isEditMode={canInlineEdit}
                      as="span"
                      placeholder="Add publication city"
                      className="text-zinc-900"
                      ariaLabel="Publication city"
                    />
                  </div>
                )}
                {canInlineEdit && (
                  <div className="flex flex-wrap items-baseline gap-1">
                    <span className="text-zinc-600">URL:</span>
                    <EditableText
                      value={publisher.url || ''}
                      onSave={(next) =>
                        onSaveBook?.(syncBookEditionFields(book, {}, { url: next }))
                      }
                      isEditMode={canInlineEdit}
                      as="span"
                      placeholder="Add publisher URL"
                      className="text-zinc-700 break-all"
                      ariaLabel="Publisher website URL"
                    />
                  </div>
                )}
              </div>

              {/* Retailer Buy Links Bar */}
              <div className="w-full mt-5 space-y-2">
                {primaryBuyLink && (
                  <a
                    href={normalizeProfileUrl(primaryBuyLink.url) || primaryBuyLink.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 px-5 py-2.5 bg-zinc-900 text-white text-xs uppercase tracking-widest font-mono hover:bg-zinc-800 transition-colors shadow-xs"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Buy from {primaryBuyLink.retailer}</span>
                    <ExternalLink className="w-3.5 h-3.5 ml-0.5 opacity-80" />
                  </a>
                )}

                {book.buyLinks.length > 1 && (
                  <div className="pt-2">
                    <EditableText
                      value={pageCopy.bookModalAlsoAt || 'Also Available At'}
                      onSave={(next) => onUpdatePageCopy?.('bookModalAlsoAt', next)}
                      isEditMode={Boolean(isEditMode && onUpdatePageCopy)}
                      as="p"
                      className="text-[10px] font-mono uppercase tracking-widest text-zinc-600 text-center mb-1.5"
                      ariaLabel="Also available at heading"
                    />
                    <div className="grid grid-cols-2 gap-1.5">
                      {book.buyLinks
                        .filter((l) => l !== primaryBuyLink)
                        .map((link, idx) => (
                          <a
                            key={idx}
                            href={normalizeProfileUrl(link.url) || link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${link.retailer} — ${book.title.trim()}`}
                            className="px-2.5 py-2 text-center text-xs bg-white hover:bg-zinc-100 border border-zinc-200 text-zinc-700 font-mono transition-colors truncate"
                          >
                            {link.retailer}
                          </a>
                        ))}
                    </div>
                  </div>
                )}

                {/* Write Review Button */}
                {onWriteReview && (
                  <button
                    type="button"
                    onClick={() => onWriteReview(book.id)}
                    className="w-full min-h-[38px] flex items-center justify-center gap-1.5 mt-3 px-4 py-2 bg-white border border-zinc-300 text-zinc-800 text-xs font-mono uppercase tracking-wider hover:border-zinc-900 hover:text-zinc-900 transition-colors cursor-pointer"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5 text-zinc-600" aria-hidden="true" />
                    <span>Write a Review (No Login)</span>
                  </button>
                )}

                {onOpenExtras && (
                  <a
                    href="/books#extras"
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                      e.preventDefault();
                      onOpenExtras();
                    }}
                    className="w-full min-h-[36px] flex items-center justify-center gap-1.5 mt-2 px-3 py-2 text-xs font-mono uppercase tracking-wider text-zinc-700 hover:text-zinc-950 underline underline-offset-4 transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Bonus Chapters &amp; Book Club Kit</span>
                  </a>
                )}
              </div>
            </div>

            {/* Right Column: Title, Synopsis, Excerpt & Praise */}
            <div className="md:col-span-7 space-y-6">
              <div>
                <EditableText
                  id="modal-book-title"
                  value={book.title}
                  onSave={(next) => onSaveBook?.({ ...book, title: next })}
                  isEditMode={canInlineEdit}
                  as={isPageMode ? 'h1' : 'h2'}
                  className="text-2xl sm:text-3xl font-serif text-zinc-900 font-normal leading-tight"
                  ariaLabel="Modal book title"
                />
                {(book.series || isEditMode) && (
                  <EditableText
                    value={book.series || ''}
                    onSave={(next) => onSaveBook?.({ ...book, series: next })}
                    isEditMode={canInlineEdit}
                    as="p"
                    placeholder="Add series label"
                    className="text-xs font-mono text-zinc-600 uppercase tracking-widest mt-1"
                    ariaLabel="Modal book series"
                  />
                )}
                <div className="mt-3 pt-2 border-t border-zinc-100">
                  <EditableText
                    value={book.tagline}
                    onSave={(next) => onSaveBook?.({ ...book, tagline: next })}
                    isEditMode={canInlineEdit}
                    multiline
                    as="p"
                    className="text-sm italic font-serif text-zinc-700"
                    ariaLabel="Modal book tagline"
                  />
                </div>
              </div>

              {/* View Switcher (modal only — dedicated page shows Synopsis & Reviews directly) */}
              {!isPageMode && (
                <div className="flex border-b border-zinc-200 text-xs font-mono uppercase tracking-wider">
                  <button
                    type="button"
                    onClick={() => setActiveTab('synopsis')}
                    className={`pb-2.5 min-h-[36px] transition-colors mr-6 border-b-2 cursor-pointer ${
                      activeTab === 'synopsis'
                        ? 'border-zinc-900 text-zinc-900 font-semibold'
                        : 'border-transparent text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    Synopsis
                  </button>
                  {(book.excerpt || canInlineEdit) && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('excerpt')}
                      className={`pb-2.5 min-h-[36px] transition-colors mr-6 border-b-2 cursor-pointer ${
                        activeTab === 'excerpt'
                          ? 'border-zinc-900 text-zinc-900 font-semibold'
                          : 'border-transparent text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      Read Excerpt
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveTab('reviews')}
                    className={`pb-2.5 min-h-[36px] transition-colors border-b-2 cursor-pointer ${
                      activeTab === 'reviews'
                        ? 'border-zinc-900 text-zinc-900 font-semibold'
                        : 'border-transparent text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    Reviews ({reviewCount})
                  </button>
                </div>
              )}

              {/* Tab 1 / Page Section: Synopsis */}
              {(isPageMode || activeTab === 'synopsis') && (
                <div className="space-y-4 text-xs sm:text-sm text-zinc-700 leading-relaxed font-sans">
                  {isPageMode && (
                    <h2 className="text-xs font-mono uppercase tracking-wider text-zinc-600 border-b border-zinc-200 pb-2">
                      Book Synopsis
                    </h2>
                  )}
                  {book.synopsis.map((paragraph, index) => (
                    <div key={index} className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <EditableText
                          value={paragraph}
                          onSave={(next) => {
                            const nextSyn = [...book.synopsis];
                            nextSyn[index] = next;
                            onSaveBook?.({ ...book, synopsis: nextSyn });
                          }}
                          isEditMode={canInlineEdit}
                          multiline
                          as="p"
                          ariaLabel={`Synopsis paragraph ${index + 1}`}
                        />
                      </div>
                      {canInlineEdit && book.synopsis.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            onSaveBook?.({
                              ...book,
                              synopsis: book.synopsis.filter((_, i) => i !== index),
                            })
                          }
                          aria-label={`Remove synopsis paragraph ${index + 1}`}
                          className="p-1 text-zinc-400 hover:text-red-600 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                  {canInlineEdit && (
                    <button
                      type="button"
                      onClick={() =>
                        onSaveBook?.({
                          ...book,
                          synopsis: [
                            ...book.synopsis,
                            'Add another paragraph to this book synopsis.',
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-mono cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Paragraph</span>
                    </button>
                  )}
                </div>
              )}

              {/* Tab 2 / Page Section: Excerpt */}
              {((isPageMode && Boolean(book.excerpt?.content?.trim() || canInlineEdit)) ||
                (!isPageMode && activeTab === 'excerpt')) && (
                book.excerpt ? (
                  <div className="space-y-3 bg-zinc-50 p-5 border border-zinc-200 font-serif text-xs sm:text-sm text-zinc-800 leading-relaxed">
                    <EditableText
                      value={book.excerpt.title}
                      onSave={(next) =>
                        onSaveBook?.({
                          ...book,
                          excerpt: { ...book.excerpt!, title: next },
                        })
                      }
                      isEditMode={canInlineEdit}
                      as="h3"
                      className="font-mono uppercase tracking-wider text-xs text-zinc-900 font-semibold"
                      ariaLabel="Excerpt title"
                    />
                    <EditableText
                      value={book.excerpt.content}
                      onSave={(next) =>
                        onSaveBook?.({
                          ...book,
                          excerpt: { ...book.excerpt!, content: next },
                        })
                      }
                      isEditMode={canInlineEdit}
                      multiline
                      as="div"
                      className="whitespace-pre-line italic"
                      ariaLabel="Excerpt content"
                    />
                  </div>
                ) : (
                  <div className="p-6 text-center bg-zinc-50 border border-dashed border-zinc-200">
                    <p className="text-xs font-mono text-zinc-600 mb-3">No excerpt added yet.</p>
                    {canInlineEdit && (
                      <button
                        type="button"
                        onClick={() =>
                          onSaveBook?.({
                            ...book,
                            excerpt: {
                              title: 'Chapter One',
                              content: 'Write or paste a reading sample here.',
                            },
                          })
                        }
                        className="px-3 py-1.5 bg-zinc-900 text-white text-xs font-mono uppercase tracking-wider cursor-pointer"
                      >
                        Add Excerpt
                      </button>
                    )}
                  </div>
                )
              )}

              {/* Tab 3 / Page Section: Reader Reviews */}
              {(isPageMode || activeTab === 'reviews') && (
                <div className="space-y-4">
                  {isPageMode && (
                    <h2 className="text-xs font-mono uppercase tracking-wider text-zinc-600 pt-2">
                      Verified Reader Reviews ({reviewCount})
                    </h2>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-200">
                    <div className="text-xs font-mono text-zinc-600">
                      {reviewCount > 0 ? (
                        <span>
                          <strong className="text-zinc-900">{avgRating.toFixed(1)} ★</strong> ·{' '}
                          {reviewCount} total {reviewCount === 1 ? 'review' : 'reviews'}
                          {ratingSummary.isOverridden && (
                            <span className="ml-1.5 text-[10px] text-zinc-600">
                              ({ratingSummary.writtenCount} written below)
                            </span>
                          )}
                        </span>
                      ) : (
                        <span>No reader reviews yet</span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {onWriteReview && (
                        <button
                          type="button"
                          onClick={() => onWriteReview(book.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-zinc-900 text-white text-[11px] font-mono uppercase tracking-wider hover:bg-zinc-800 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add Review</span>
                        </button>
                      )}
                      {canInlineEdit && onAddStudioReview && (
                        <button
                          type="button"
                          onClick={() => onAddStudioReview(book.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-zinc-300 text-zinc-800 text-[11px] font-mono uppercase tracking-wider hover:border-zinc-900 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Studio Review</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {canInlineEdit && (
                    <div className="p-3 bg-zinc-50 border border-zinc-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] font-mono">
                      <div>
                        <label
                          htmlFor={`modal-custom-rating-${book.id}`}
                          className="block text-zinc-500 uppercase tracking-wider mb-1"
                        >
                          Google Star Rating Override (1–5)
                        </label>
                        <input
                          id={`modal-custom-rating-${book.id}`}
                          type="number"
                          step="0.1"
                          min="1"
                          max="5"
                          value={book.customRating ?? ''}
                          placeholder={
                            ratingSummary.writtenCount > 0
                              ? `Auto (${avgRating.toFixed(1)})`
                              : 'e.g. 4.8'
                          }
                          onChange={(e) => {
                            const raw = e.target.value.trim();
                            if (!raw) {
                              onSaveBook?.({ ...book, customRating: undefined });
                              return;
                            }
                            const val = Number(raw);
                            if (Number.isFinite(val)) {
                              onSaveBook?.({
                                ...book,
                                customRating: Number(Math.min(5, Math.max(1, val)).toFixed(1)),
                              });
                            }
                          }}
                          className="w-full px-2.5 py-1.5 bg-white border border-zinc-300 text-zinc-900"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`modal-custom-count-${book.id}`}
                          className="block text-zinc-500 uppercase tracking-wider mb-1"
                        >
                          Total Number of Reviews Override
                        </label>
                        <input
                          id={`modal-custom-count-${book.id}`}
                          type="number"
                          min="0"
                          step="1"
                          value={book.customReviewCount ?? ''}
                          placeholder={`Auto (${ratingSummary.writtenCount})`}
                          onChange={(e) => {
                            const raw = e.target.value.trim();
                            if (!raw) {
                              onSaveBook?.({ ...book, customReviewCount: undefined });
                              return;
                            }
                            const val = Number(raw);
                            if (Number.isFinite(val) && val >= 0) {
                              onSaveBook?.({
                                ...book,
                                customReviewCount: Math.round(val),
                              });
                            }
                          }}
                          className="w-full px-2.5 py-1.5 bg-white border border-zinc-300 text-zinc-900"
                        />
                      </div>
                    </div>
                  )}

                  {bookReviews.length === 0 ? (
                    <div className="p-6 text-center bg-zinc-50 border border-dashed border-zinc-200">
                      <p className="text-xs font-mono text-zinc-600">
                        {reviewCount > 0
                          ? `Showing ${reviewCount} aggregate reviews. Add a written reader review below for Google Search snippets.`
                          : 'No written reviews yet for this title. Be the first reader to rate it!'}
                      </p>
                      {onWriteReview && (
                        <button
                          type="button"
                          onClick={() => onWriteReview(book.id)}
                          className="mt-3 px-3 py-1.5 bg-zinc-900 text-white text-xs font-mono uppercase tracking-wider cursor-pointer"
                        >
                          Leave Review
                        </button>
                      )}
                    </div>
                  ) : (() => {
                    const q = reviewSearch.trim().toLowerCase();
                    const filteredModalReviews = q
                      ? bookReviews.filter(
                          (rev) =>
                            rev.authorName.toLowerCase().includes(q) ||
                            (rev.reviewTitle || '').toLowerCase().includes(q) ||
                            rev.content.toLowerCase().includes(q) ||
                            `${rev.rating}`.includes(q)
                        )
                      : bookReviews;
                    const visibleModalReviews = filteredModalReviews.slice(0, visibleReviewsCount);

                    return (
                      <div className="space-y-2.5">
                        {bookReviews.length > 6 && (
                          <div className="flex items-center justify-between gap-2">
                            <div className="relative flex-1">
                              <Search className="w-3.5 h-3.5 text-zinc-600 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                              <input
                                type="search"
                                value={reviewSearch}
                                onChange={(e) => {
                                  setReviewSearch(e.target.value);
                                  setVisibleReviewsCount(12);
                                }}
                                placeholder="Search reviews for this book..."
                                aria-label="Search modal book reviews"
                                className="w-full pl-8 pr-2.5 py-2 bg-zinc-50 border border-zinc-200 text-[11px] font-mono text-zinc-900 placeholder:text-zinc-600 focus:outline-hidden focus:border-zinc-900"
                              />
                            </div>
                            <span className="text-[11px] font-mono text-zinc-600 shrink-0">
                              {visibleModalReviews.length}/{filteredModalReviews.length}
                            </span>
                          </div>
                        )}
                        {filteredModalReviews.length === 0 ? (
                          <p className="p-4 text-center text-xs font-mono text-zinc-500 bg-zinc-50 border border-zinc-200">
                            No matching reviews found.
                          </p>
                        ) : (
                          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                            {visibleModalReviews.map((rev) => (
                              <div
                                key={rev.id}
                                className="p-3 bg-zinc-50 border border-zinc-200 text-xs"
                              >
                          <div className="flex items-center justify-between mb-1 gap-2">
                            <div className="flex items-center gap-0.5 text-amber-500">
                              {[1, 2, 3, 4, 5].map((s) =>
                                isEditMode && onUpdateReview ? (
                                  <button
                                    key={s}
                                    type="button"
                                    onClick={() => onUpdateReview(rev.id, { rating: s })}
                                    className="cursor-pointer p-0.5"
                                    aria-label={`Set ${s} star rating`}
                                    title={`Set rating to ${s} stars`}
                                  >
                                    <Star
                                      className={`w-3.5 h-3.5 ${
                                        rev.rating >= s ? 'fill-amber-500 text-amber-500' : 'text-zinc-300'
                                      }`}
                                    />
                                  </button>
                                ) : (
                                  <Star
                                    key={s}
                                    className={`w-3.5 h-3.5 ${
                                      rev.rating >= s ? 'fill-amber-500' : 'text-zinc-200'
                                    }`}
                                  />
                                )
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <EditableText
                                value={rev.date}
                                onSave={(next) => onUpdateReview?.(rev.id, { date: next })}
                                isEditMode={Boolean(isEditMode && onUpdateReview)}
                                as="span"
                                className="text-[11px] font-mono text-zinc-600"
                                ariaLabel="Modal review date"
                              />
                              {isEditMode && onEditReview && (
                                <button
                                  type="button"
                                  onClick={() => onEditReview(rev)}
                                  className="p-1 text-zinc-600 hover:text-zinc-900 cursor-pointer"
                                  title="Edit full review"
                                  aria-label={`Edit review by ${rev.authorName}`}
                                >
                                  <Edit className="w-3 h-3" />
                                </button>
                              )}
                              {isEditMode && onDeleteReview && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteReview(rev.id)}
                                  className="p-1 text-zinc-600 hover:text-rose-600 cursor-pointer"
                                  title="Delete review"
                                  aria-label={`Delete review by ${rev.authorName}`}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>

                          {(rev.reviewTitle || (isEditMode && onUpdateReview)) && (
                            <span className="block">
                              <EditableText
                                value={rev.reviewTitle || ''}
                                onSave={(next) => onUpdateReview?.(rev.id, { reviewTitle: next })}
                                isEditMode={Boolean(isEditMode && onUpdateReview)}
                                as="p"
                                placeholder="Add review headline"
                                className="font-serif font-semibold text-zinc-900 mb-1"
                                ariaLabel="Modal review headline"
                              />
                            </span>
                          )}

                          <span className="block">
                            <EditableText
                              value={rev.content}
                              onSave={(next) => onUpdateReview?.(rev.id, { content: next })}
                              isEditMode={Boolean(isEditMode && onUpdateReview)}
                              multiline
                              as="p"
                              className="text-zinc-600 mb-1.5"
                              ariaLabel="Modal review body"
                            />
                          </span>

                          <div className="text-[11px] font-mono text-zinc-600 flex items-center gap-1">
                            <span>By</span>
                            <span>
                              <span>
                                <EditableText
                                  value={rev.authorName}
                                  onSave={(next) => onUpdateReview?.(rev.id, { authorName: next })}
                                  isEditMode={Boolean(isEditMode && onUpdateReview)}
                                  as="span"
                                  className="text-zinc-800 font-medium"
                                  ariaLabel="Modal reviewer name"
                                />
                              </span>
                            </span>
                          </div>
                        </div>
                      ))}
                            {filteredModalReviews.length > visibleReviewsCount && (
                              <button
                                type="button"
                                onClick={() => setVisibleReviewsCount((prev) => prev + 12)}
                                className="w-full py-2 bg-white border border-zinc-300 text-zinc-800 text-[11px] font-mono uppercase tracking-wider hover:border-zinc-900 transition-colors cursor-pointer"
                              >
                                Show More Reviews ({filteredModalReviews.length - visibleReviewsCount} remaining)
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Praise Quotes */}
              {((book.praise && book.praise.length > 0) || canInlineEdit) && (
                <div className="pt-4 border-t border-zinc-200 space-y-3">
                  <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-zinc-600">
                    <span className="flex items-center gap-1.5">
                      <Quote className="w-3.5 h-3.5" aria-hidden="true" />
                      <EditableText
                        value={pageCopy.bookModalPraiseHeading || 'Praise & Endorsements'}
                        onSave={(next) => onUpdatePageCopy?.('bookModalPraiseHeading', next)}
                        isEditMode={Boolean(isEditMode && onUpdatePageCopy)}
                        as="span"
                        ariaLabel="Praise heading"
                      />
                    </span>
                    {canInlineEdit && (
                      <button
                        type="button"
                        onClick={() =>
                          onSaveBook?.({
                            ...book,
                            praise: [
                              ...(book.praise || []),
                              { quote: 'A luminous triumph.', source: 'Book Review' },
                            ],
                          })
                        }
                        className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add Praise</span>
                      </button>
                    )}
                  </div>
                  {(book.praise || []).map((item, idx) => (
                    <div key={idx} className="bg-zinc-50 p-3 border border-zinc-200 relative">
                      {canInlineEdit && (
                        <button
                          type="button"
                          onClick={() =>
                            onSaveBook?.({
                              ...book,
                              praise: (book.praise || []).filter((_, i) => i !== idx),
                            })
                          }
                          className="absolute top-2 right-2 p-1 text-zinc-400 hover:text-red-600 cursor-pointer"
                          title="Remove praise quote"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                      <EditableText
                        value={item.quote}
                        onSave={(next) => {
                          const updatedPraise = (book.praise || []).map((p, i) =>
                            i === idx ? { ...p, quote: next } : p
                          );
                          onSaveBook?.({ ...book, praise: updatedPraise });
                        }}
                        isEditMode={canInlineEdit}
                        multiline
                        as="p"
                        className="text-xs text-zinc-700 italic pr-6"
                        ariaLabel={`Praise quote ${idx + 1}`}
                      />
                      <div className="text-[11px] font-mono text-zinc-600 mt-1 text-right flex items-center justify-end gap-1">
                        <span>—</span>
                        <EditableText
                          value={item.source}
                          onSave={(next) => {
                            const updatedPraise = (book.praise || []).map((p, i) =>
                              i === idx ? { ...p, source: next } : p
                            );
                            onSaveBook?.({ ...book, praise: updatedPraise });
                          }}
                          isEditMode={canInlineEdit}
                          as="span"
                          ariaLabel={`Praise source ${idx + 1}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Connected Blog Articles & Backlinks */}
              {(() => {
                const connectedPosts = resolveBookConnectedPosts(
                  book,
                  blogPosts,
                  allBooks.length > 0 ? allBooks : [book]
                );
                if (connectedPosts.length === 0) return null;
                return (
                  <div className="pt-4 border-t border-zinc-200 space-y-2.5">
                    <span className="text-xs font-mono uppercase tracking-wider text-zinc-600 block">
                      Featured in Author Blog &amp; Book Guides ({connectedPosts.length})
                    </span>
                    <div className="space-y-2">
                      {connectedPosts.map((post) => (
                        <a
                          key={post.id}
                          href={getBlogPostPath(post)}
                          onClick={(e) => {
                            if (!onSelectBlogPost || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                            e.preventDefault();
                            onSelectBlogPost(post);
                          }}
                          className="block p-3 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 transition-colors"
                        >
                          <p className="text-xs font-serif font-semibold text-zinc-900">
                            {post.title.trim()}
                          </p>
                          <p className="text-[11px] text-zinc-600 line-clamp-2 mt-0.5">
                            {post.excerpt}
                          </p>
                        </a>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* Content Warnings Accordion */}
              {((book.contentWarnings && book.contentWarnings.length > 0) || canInlineEdit) && (
                <div className="pt-2 border-t border-zinc-200">
                  <button
                    type="button"
                    onClick={() => setShowContentWarnings(!showContentWarnings)}
                    className="w-full flex items-center justify-between text-left py-2.5 text-xs font-mono text-zinc-600 hover:text-zinc-900 cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5 text-zinc-600">
                      <AlertCircle className="w-3.5 h-3.5 text-zinc-600" aria-hidden="true" />
                      <span>Content Warnings (may contain mild spoilers)</span>
                    </span>
                    {showContentWarnings ? (
                      <ChevronUp className="w-4 h-4 text-zinc-600" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-zinc-600" aria-hidden="true" />
                    )}
                  </button>

                  {showContentWarnings && (
                    <div className="mt-2 p-3 bg-zinc-50 border border-zinc-200 text-xs text-zinc-700 space-y-2 font-mono">
                      <ul className="list-disc pl-4 space-y-1">
                        {(book.contentWarnings || []).map((warning, index) => (
                          <li key={index} className="flex items-center justify-between gap-2">
                            <EditableText
                              value={warning}
                              onSave={(next) => {
                                const updated = (book.contentWarnings || []).map((w, i) =>
                                  i === index ? next : w
                                );
                                onSaveBook?.({ ...book, contentWarnings: updated });
                              }}
                              isEditMode={canInlineEdit}
                              as="span"
                              ariaLabel={`Content warning ${index + 1}`}
                            />
                            {canInlineEdit && (
                              <button
                                type="button"
                                onClick={() =>
                                  onSaveBook?.({
                                    ...book,
                                    contentWarnings: (book.contentWarnings || []).filter(
                                      (_, i) => i !== index
                                    ),
                                  })
                                }
                                className="p-0.5 text-zinc-400 hover:text-red-600 cursor-pointer"
                                title="Remove warning"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                      {canInlineEdit && (
                        <button
                          type="button"
                          onClick={() =>
                            onSaveBook?.({
                              ...book,
                              contentWarnings: [
                                ...(book.contentWarnings || []),
                                'New content warning note',
                              ],
                            })
                          }
                          className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 bg-white border border-zinc-200 text-zinc-700 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add Warning</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

      {isPageMode && otherBooks.length > 0 && (
        <div className="px-6 sm:px-10 py-6 border-t border-zinc-200 bg-zinc-50 space-y-3">
          <h2 className="text-xs font-mono uppercase tracking-wider text-zinc-600">
            More Books by {authorName || 'Abhishek Morkhade'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {otherBooks.map((ob) => (
              <a
                key={ob.id}
                href={getBookPath(ob)}
                onClick={(e) => {
                  if (!onSelectOtherBook || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  onSelectOtherBook(ob);
                }}
                className="p-3 bg-white border border-zinc-200 hover:border-zinc-900 transition-colors block"
              >
                <p className="font-serif text-sm text-zinc-900 font-medium line-clamp-1">
                  {ob.title.trim()}
                </p>
                <p className="text-[11px] font-mono text-zinc-600 mt-0.5 line-clamp-1">
                  {ob.genre}
                  {ob.publisherInfo?.name ? ` · ${ob.publisherInfo.name.trim()}` : ''}
                </p>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  if (isPageMode) {
    return (
      <article
        className="py-10 sm:py-14 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto"
        aria-labelledby="modal-book-title"
      >
        {contentCard}
      </article>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-book-title"
    >
      {contentCard}
    </div>
  );
};
