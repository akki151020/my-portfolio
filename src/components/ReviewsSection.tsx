import React, { useState, useMemo, useEffect } from 'react';
import { Star, MessageSquarePlus, Trash2, CheckCircle2, Filter, Edit, Plus, Search } from 'lucide-react';
import { Book, ReaderReview } from '../types';
import { EditableText } from './EditableText';
import { DEFAULT_SITE_URL, getBookPath, toIsoDateString } from '../utils/seoData';

interface ReviewsSectionProps {
  reviews: ReaderReview[];
  books: Book[];
  authorName?: string;
  onOpenReviewModal: (defaultBookId?: string) => void;
  onSelectBook?: (book: Book, initialTab?: 'synopsis' | 'excerpt' | 'reviews') => void;
  onDeleteReview?: (reviewId: string) => void;
  onUpdateReview?: (reviewId: string, updates: Partial<ReaderReview>) => void;
  onEditReview?: (review: ReaderReview) => void;
  onAddStudioReview?: (defaultBookId?: string) => void;
  isEditing?: boolean;
  pageCopy?: Record<string, string>;
  onUpdatePageCopy?: (key: string, value: string) => void;
}

const REVIEWS_PAGE_SIZE = 6;

export const ReviewsSection: React.FC<ReviewsSectionProps> = ({
  reviews,
  books,
  authorName = 'Abhishek Morkhade',
  onOpenReviewModal,
  onSelectBook,
  onDeleteReview,
  onUpdateReview,
  onEditReview,
  onAddStudioReview,
  isEditing = false,
  pageCopy = {},
  onUpdatePageCopy,
}) => {
  const [filterBookId, setFilterBookId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [visibleCount, setVisibleCount] = useState<number>(REVIEWS_PAGE_SIZE);

  useEffect(() => {
    setVisibleCount(REVIEWS_PAGE_SIZE);
  }, [filterBookId, searchQuery]);

  const filteredReviews = useMemo(() => {
    if (filterBookId === 'all') return reviews;
    return reviews.filter((r) => r.bookId === filterBookId);
  }, [reviews, filterBookId]);

  const searchedReviews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return filteredReviews;
    return filteredReviews.filter(
      (r) =>
        r.authorName.toLowerCase().includes(q) ||
        (r.reviewTitle || '').toLowerCase().includes(q) ||
        r.content.toLowerCase().includes(q) ||
        r.bookTitle.toLowerCase().includes(q) ||
        `${r.rating} star`.includes(q)
    );
  }, [filteredReviews, searchQuery]);

  const visibleReviews = useMemo(
    () => searchedReviews.slice(0, visibleCount),
    [searchedReviews, visibleCount]
  );

  const stats = useMemo(() => {
    const list = filteredReviews;
    if (list.length === 0) {
      return { average: 5.0, count: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } };
    }
    const sum = list.reduce((acc, r) => acc + r.rating, 0);
    const average = Number((sum / list.length).toFixed(1));
    const distribution: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    list.forEach((r) => {
      const star = Math.min(5, Math.max(1, Math.round(r.rating)));
      distribution[star] = (distribution[star] || 0) + 1;
    });
    return { average, count: list.length, distribution };
  }, [filteredReviews]);

  return (
    <section id="reviews" className="scroll-mt-24 py-20 sm:py-28 border-b border-zinc-200 bg-zinc-50/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div>
            <EditableText
              value={pageCopy.reviewsKicker || 'Reader Community'}
              onSave={(next) => onUpdatePageCopy?.('reviewsKicker', next)}
              isEditMode={isEditing && Boolean(onUpdatePageCopy)}
              as="div"
              className="text-xs uppercase tracking-widest font-mono text-zinc-600 mb-2"
              ariaLabel="Reviews kicker"
            />
            <EditableText
              value={pageCopy.reviewsHeading || 'Reader Reviews & Ratings'}
              onSave={(next) => onUpdatePageCopy?.('reviewsHeading', next)}
              isEditMode={isEditing && Boolean(onUpdatePageCopy)}
              as="h2"
              className="font-serif text-3xl sm:text-4xl text-zinc-900 tracking-tight"
              ariaLabel="Reviews heading"
            />
            <EditableText
              value={
                pageCopy.reviewsSubtext ||
                'Authentic reviews and thoughts from readers worldwide. Anyone can leave a rating—no account or login required.'
              }
              onSave={(next) => onUpdatePageCopy?.('reviewsSubtext', next)}
              isEditMode={isEditing && Boolean(onUpdatePageCopy)}
              multiline
              as="p"
              className="text-zinc-600 text-sm mt-2 max-w-xl font-sans"
              ariaLabel="Reviews subtitle"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isEditing && onAddStudioReview && (
              <button
                type="button"
                onClick={() => onAddStudioReview(filterBookId !== 'all' ? filterBookId : undefined)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white border border-zinc-300 text-zinc-800 text-xs uppercase tracking-widest font-mono hover:border-zinc-900 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Review (Studio)</span>
              </button>
            )}
            {isEditing && onUpdatePageCopy ? (
              <div className="inline-flex items-center gap-2 px-5 py-2.5 bg-zinc-900 text-white text-xs uppercase tracking-widest font-mono shadow-xs">
                <button
                  type="button"
                  onClick={() => onOpenReviewModal(filterBookId !== 'all' ? filterBookId : undefined)}
                  aria-label="Open write a review modal"
                  className="hover:opacity-80 cursor-pointer"
                >
                  <MessageSquarePlus className="w-4 h-4" />
                </button>
                <EditableText
                  value={pageCopy.reviewsCtaLabel || 'Write a Review'}
                  onSave={(next) => onUpdatePageCopy('reviewsCtaLabel', next)}
                  isEditMode={true}
                  as="span"
                  ariaLabel="Write a review button label"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onOpenReviewModal(filterBookId !== 'all' ? filterBookId : undefined)}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-zinc-900 text-white text-xs uppercase tracking-widest font-mono hover:bg-zinc-800 transition-colors shadow-xs cursor-pointer"
              >
                <MessageSquarePlus className="w-4 h-4" />
                <span>{pageCopy.reviewsCtaLabel || 'Write a Review'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Rating Overview Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 p-6 sm:p-8 bg-white border border-zinc-200 mb-12">
          {/* Average Rating Score */}
          <div className="lg:col-span-4 flex flex-col justify-center items-center sm:items-start border-b lg:border-b-0 lg:border-r border-zinc-100 pb-6 lg:pb-0 lg:pr-8">
            <div className="flex items-baseline gap-3">
              <span className="font-serif text-5xl sm:text-6xl text-zinc-900 font-bold">
                {stats.count > 0 ? stats.average.toFixed(1) : '5.0'}
              </span>
              <span className="text-zinc-600 font-mono text-lg">/ 5.0</span>
            </div>

            <div className="flex items-center gap-1 my-3">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`w-5 h-5 ${
                    (stats.average >= star || stats.count === 0)
                      ? 'text-amber-500 fill-amber-500'
                      : stats.average >= star - 0.5
                      ? 'text-amber-500 fill-amber-500/50'
                      : 'text-zinc-200'
                  }`}
                />
              ))}
            </div>

            <p className="text-xs font-mono text-zinc-600 uppercase tracking-wider">
              Based on {stats.count} reader rating{stats.count === 1 ? '' : 's'}
            </p>
            <EditableText
              value={pageCopy.reviewsCountNote || 'Public submissions open to all readers worldwide.'}
              onSave={(next) => onUpdatePageCopy?.('reviewsCountNote', next)}
              isEditMode={isEditing && Boolean(onUpdatePageCopy)}
              as="p"
              className="text-xs text-zinc-600 mt-2"
              ariaLabel="Reviews notice"
            />
          </div>

          {/* Star Distribution */}
          <div className="lg:col-span-8 flex flex-col justify-center space-y-2.5">
            {[5, 4, 3, 2, 1].map((stars) => {
              const countForStar = stats.distribution[stars as keyof typeof stats.distribution] || 0;
              const percentage = stats.count > 0 ? Math.round((countForStar / stats.count) * 100) : (stars === 5 ? 100 : 0);

              return (
                <div key={stars} className="flex items-center gap-3 text-xs font-mono">
                  <div className="flex items-center gap-1 w-16 text-zinc-600">
                    <span>{stars}</span>
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                  </div>
                  <div className="flex-1 h-2 bg-zinc-100 overflow-hidden">
                    <div
                      className="h-full bg-zinc-900 transition-all duration-300"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <div className="w-12 text-right text-zinc-600">
                    {percentage}%
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Book Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 text-xs font-mono">
          <div className="inline-flex items-center gap-1.5 text-zinc-600 uppercase tracking-widest mr-2 shrink-0">
            <Filter className="w-3.5 h-3.5" />
            <EditableText
              value={pageCopy.reviewsFilterLabel || 'Filter:'}
              onSave={(next) => onUpdatePageCopy?.('reviewsFilterLabel', next)}
              isEditMode={isEditing && Boolean(onUpdatePageCopy)}
              as="span"
              ariaLabel="Reviews filter label"
            />
          </div>

          {isEditing && onUpdatePageCopy ? (
            <div
              className={`px-3.5 py-2 min-h-[36px] transition-colors shrink-0 uppercase tracking-wider inline-flex items-center gap-1 ${
                filterBookId === 'all'
                  ? 'bg-zinc-900 text-white'
                  : 'bg-white border border-zinc-200 text-zinc-600'
              }`}
            >
              <EditableText
                value={pageCopy.reviewsAllTabLabel || 'All Books'}
                onSave={(next) => onUpdatePageCopy('reviewsAllTabLabel', next)}
                isEditMode={true}
                as="span"
                ariaLabel="All books review filter label"
              />
              <button
                type="button"
                onClick={() => setFilterBookId('all')}
                aria-label="Show all book reviews"
                className="cursor-pointer hover:underline"
              >
                ({reviews.length})
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setFilterBookId('all')}
              className={`px-3.5 py-2 min-h-[36px] transition-colors shrink-0 uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer ${
                filterBookId === 'all'
                  ? 'bg-zinc-900 text-white'
                  : 'bg-white border border-zinc-200 text-zinc-600 hover:text-zinc-950'
              }`}
            >
              <span>{pageCopy.reviewsAllTabLabel || 'All Books'}</span>
              <span>({reviews.length})</span>
            </button>
          )}

          {books.map((b) => {
            const count = reviews.filter((r) => r.bookId === b.id).length;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => setFilterBookId(b.id)}
                className={`px-3.5 py-2 min-h-[36px] transition-colors shrink-0 tracking-wider cursor-pointer ${
                  filterBookId === b.id
                    ? 'bg-zinc-900 text-white'
                    : 'bg-white border border-zinc-200 text-zinc-600 hover:text-zinc-950'
                }`}
              >
                {b.title} ({count})
              </button>
            );
          })}
        </div>

        {/* Search & Count Bar */}
        {filteredReviews.length > 6 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div className="relative w-full sm:max-w-sm">
              <Search className="w-4 h-4 text-zinc-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search reviews by reader name, book, or keyword..."
                aria-label="Search reader reviews"
                className="w-full pl-9 pr-3 py-2.5 bg-white border border-zinc-200 text-xs font-mono text-zinc-900 placeholder:text-zinc-600 focus:outline-hidden focus:border-zinc-900"
              />
            </div>
            <p className="text-xs font-mono text-zinc-600">
              Showing {visibleReviews.length} of {searchedReviews.length} review
              {searchedReviews.length === 1 ? '' : 's'}
            </p>
          </div>
        )}

        {/* Reviews List */}
        {searchedReviews.length === 0 ? (
          <div className="py-16 text-center bg-white border border-dashed border-zinc-300 p-8">
            <p className="font-serif text-lg text-zinc-700">
              {filteredReviews.length === 0
                ? 'No reviews yet for this title.'
                : 'No reviews match your search.'}
            </p>
            <p className="text-xs font-mono text-zinc-600 mt-1">
              {filteredReviews.length === 0
                ? 'Be the first reader to leave a rating and share your thoughts!'
                : 'Try a different reader name, keyword, or clear your search filter.'}
            </p>
            {filteredReviews.length === 0 ? (
              <button
                type="button"
                onClick={() => onOpenReviewModal(filterBookId !== 'all' ? filterBookId : undefined)}
                className="mt-4 px-4 py-2 bg-zinc-900 text-white text-xs uppercase tracking-widest font-mono hover:bg-zinc-800 cursor-pointer"
              >
                Write First Review
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-4 px-4 py-2 bg-zinc-900 text-white text-xs uppercase tracking-widest font-mono hover:bg-zinc-800 cursor-pointer"
              >
                Clear Search
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {visibleReviews.map((review) => {
                const matchedBook = books.find((b) => b.id === review.bookId);
                const bookHref = matchedBook ? getBookPath(matchedBook) : '';
                const cleanAuthorName = authorName.trim() || 'Abhishek Morkhade';
                const cleanBookTitle =
                  (matchedBook?.title || review.bookTitle || '').trim() || 'Published Book';
                const cleanBookUrl = bookHref ? `${DEFAULT_SITE_URL}${bookHref}` : '';
                const cleanBookIsbn = (
                  matchedBook?.isbn ||
                  matchedBook?.publisherInfo?.isbn13 ||
                  ''
                ).trim();
                const cleanReviewerName = (review.authorName || '').trim() || 'Verified Reader';
                const cleanHeadline =
                  (review.reviewTitle || '').trim() || `${cleanBookTitle} Reader Review`;
                const cleanBody =
                  (review.content || '').trim() || `Reader review for ${cleanBookTitle}.`;
                const normalizedRating = Math.min(5, Math.max(1, Number(review.rating) || 5));
                const isoDate = toIsoDateString(review.date);

                return (
              <article
                key={review.id}
                itemScope
                itemType="https://schema.org/Review"
                className="bg-white border border-zinc-200 p-6 sm:p-7 flex flex-col justify-between hover:border-zinc-400 transition-colors"
              >
                <meta itemProp="name" content={cleanHeadline} />
                {isoDate && <meta itemProp="datePublished" content={isoDate} />}
                <meta itemProp="reviewBody" content={cleanBody} />
                <div>
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div>
                      {/* Star Display (clickable in Edit Mode) */}
                      <div
                        itemProp="reviewRating"
                        itemScope
                        itemType="https://schema.org/Rating"
                        className="flex items-center gap-1 mb-1.5"
                      >
                        <meta itemProp="ratingValue" content={String(normalizedRating)} />
                        <meta itemProp="bestRating" content="5" />
                        <meta itemProp="worstRating" content="1" />
                        {[1, 2, 3, 4, 5].map((star) =>
                          isEditing && onUpdateReview ? (
                            <button
                              key={star}
                              type="button"
                              onClick={() => onUpdateReview(review.id, { rating: star })}
                              className="cursor-pointer p-0.5"
                              aria-label={`Rate ${star} stars for ${review.authorName}`}
                              title={`Set rating to ${star} stars`}
                            >
                              <Star
                                className={`w-4 h-4 ${
                                  review.rating >= star
                                    ? 'text-amber-500 fill-amber-500'
                                    : 'text-zinc-200 hover:text-amber-300'
                                }`}
                              />
                            </button>
                          ) : (
                            <Star
                              key={star}
                              className={`w-4 h-4 ${
                                review.rating >= star
                                  ? 'text-amber-500 fill-amber-500'
                                  : 'text-zinc-200'
                              }`}
                            />
                          )
                        )}
                        <span className="text-xs font-mono text-zinc-600 ml-1.5">
                          {review.rating}.0
                        </span>
                      </div>

                      <div
                        itemProp="itemReviewed"
                        itemScope
                        itemType="https://schema.org/Book"
                      >
                        <meta itemProp="name" content={cleanBookTitle} />
                        {cleanBookUrl && <meta itemProp="url" content={cleanBookUrl} />}
                        {cleanBookIsbn && <meta itemProp="isbn" content={cleanBookIsbn} />}
                        <span
                          itemProp="author"
                          itemScope
                          itemType="https://schema.org/Person"
                        >
                          <meta itemProp="name" content={cleanAuthorName} />
                        </span>
                        {matchedBook && !(isEditing && onUpdateReview) ? (
                          <a
                            href={bookHref}
                            aria-label={`${cleanBookTitle} — view book reviews`}
                            onClick={(e) => {
                              if (!onSelectBook || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                              e.preventDefault();
                              onSelectBook(matchedBook, 'reviews');
                            }}
                            className="inline-flex items-center py-1.5 min-h-[36px] text-[11px] font-mono uppercase tracking-wider text-zinc-700 hover:text-zinc-950 underline underline-offset-4 mb-1"
                          >
                            {review.bookTitle}
                          </a>
                        ) : (
                          <span className="inline-block mb-1">
                            <EditableText
                              value={review.bookTitle}
                              onSave={(next) => onUpdateReview?.(review.id, { bookTitle: next })}
                              isEditMode={isEditing && Boolean(onUpdateReview)}
                              as="span"
                              className="inline-block text-[11px] font-mono uppercase tracking-wider text-zinc-600"
                              ariaLabel="Reviewed book title"
                            />
                          </span>
                        )}
                      </div>
                    </div>

                    {isEditing && (onEditReview || onDeleteReview) && (
                      <div className="flex items-center gap-1">
                        {onEditReview && (
                          <button
                            type="button"
                            onClick={() => onEditReview(review)}
                            className="p-1.5 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
                            title="Edit Review"
                            aria-label={`Edit review by ${review.authorName}`}
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                        )}
                        {onDeleteReview && (
                          <button
                            type="button"
                            onClick={() => onDeleteReview(review.id)}
                            className="p-1.5 text-zinc-600 hover:text-rose-600 transition-colors cursor-pointer"
                            title="Delete Review"
                            aria-label={`Delete review by ${review.authorName}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {(review.reviewTitle || isEditing) && (
                    <span className="block">
                      <EditableText
                        value={review.reviewTitle || ''}
                        onSave={(next) => onUpdateReview?.(review.id, { reviewTitle: next })}
                        isEditMode={isEditing && Boolean(onUpdateReview)}
                        as="h3"
                        placeholder="Add review headline"
                        className="font-serif text-lg text-zinc-900 mb-2 leading-snug"
                        ariaLabel="Review title"
                      />
                    </span>
                  )}

                  <span className="block">
                    <EditableText
                      value={review.content}
                      onSave={(next) => onUpdateReview?.(review.id, { content: next })}
                      isEditMode={isEditing && Boolean(onUpdateReview)}
                      multiline
                      as="p"
                      className="text-sm text-zinc-600 leading-relaxed"
                      ariaLabel="Review body"
                    />
                  </span>
                </div>

                <div className="pt-5 mt-5 border-t border-zinc-100 flex items-center justify-between text-xs text-zinc-600 font-mono">
                  <div
                    itemProp="author"
                    itemScope
                    itemType="https://schema.org/Person"
                    className="flex items-center gap-1.5"
                  >
                    <meta itemProp="name" content={cleanReviewerName} />
                    <span>
                      <span>
                        <EditableText
                          value={review.authorName}
                          onSave={(next) => onUpdateReview?.(review.id, { authorName: next })}
                          isEditMode={isEditing && Boolean(onUpdateReview)}
                          as="span"
                          className="font-medium text-zinc-900"
                          ariaLabel="Reviewer name"
                        />
                      </span>
                    </span>
                    {review.verifiedReader && (
                      <span className="inline-flex items-center gap-0.5 text-emerald-700" title="Verified Reader Submission">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <EditableText
                          value={pageCopy.reviewsVerifiedLabel || 'Verified Reader'}
                          onSave={(next) => onUpdatePageCopy?.('reviewsVerifiedLabel', next)}
                          isEditMode={isEditing && Boolean(onUpdatePageCopy)}
                          as="span"
                          className="text-[10px] hidden sm:inline"
                          ariaLabel="Verified reader badge label"
                        />
                      </span>
                    )}
                  </div>
                  <EditableText
                    value={review.date}
                    onSave={(next) => onUpdateReview?.(review.id, { date: next })}
                    isEditMode={isEditing && Boolean(onUpdateReview)}
                    as="span"
                    className="text-zinc-600"
                    ariaLabel="Review date"
                  />
                </div>
              </article>
                );
              })}
            </div>

            {(searchedReviews.length > visibleCount || visibleCount > REVIEWS_PAGE_SIZE) && (
              <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
                {searchedReviews.length > visibleCount && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + REVIEWS_PAGE_SIZE)}
                    className="px-6 py-3 bg-zinc-900 text-white text-xs uppercase tracking-widest font-mono hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    Load More Reviews ({searchedReviews.length - visibleCount} remaining)
                  </button>
                )}
                {visibleCount > REVIEWS_PAGE_SIZE && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount(REVIEWS_PAGE_SIZE)}
                    className="px-5 py-3 bg-white border border-zinc-300 text-zinc-700 text-xs uppercase tracking-widest font-mono hover:border-zinc-900 hover:text-zinc-900 transition-colors cursor-pointer"
                  >
                    Show Fewer
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};
