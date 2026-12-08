import React, { useState, useEffect } from 'react';
import { X, Star, Sparkles, CheckCircle2 } from 'lucide-react';
import { Book } from '../types';

interface ReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  books: Book[];
  defaultBookId?: string;
  onSaveReview: (review: {
    bookId: string;
    bookTitle: string;
    authorName: string;
    rating: number;
    reviewTitle?: string;
    content: string;
  }) => void;
}

export const ReviewModal: React.FC<ReviewModalProps> = ({
  isOpen,
  onClose,
  books,
  defaultBookId,
  onSaveReview,
}) => {
  const [selectedBookId, setSelectedBookId] = useState<string>(
    defaultBookId || (books.length > 0 ? books[0].id : '')
  );
  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [reviewTitle, setReviewTitle] = useState('');
  const [content, setContent] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSelectedBookId(defaultBookId || (books.length > 0 ? books[0].id : ''));
      setError('');
    }
  }, [isOpen, defaultBookId, books]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) {
      setError('Please provide your thoughts or review text.');
      return;
    }
    const book = books.find((b) => b.id === selectedBookId) || books[0];
    if (!book) {
      setError('Please select a valid book.');
      return;
    }

    onSaveReview({
      bookId: book.id,
      bookTitle: book.title,
      authorName: authorName.trim() || 'Reader',
      rating,
      reviewTitle: reviewTitle.trim() || undefined,
      content: content.trim(),
    });

    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setAuthorName('');
      setReviewTitle('');
      setContent('');
      setError('');
      onClose();
    }, 1200);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-modal-title"
    >
      <div
        className="relative w-full max-w-xl bg-white text-zinc-900 border border-zinc-200 shadow-2xl p-6 sm:p-8 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-zinc-600 hover:text-zinc-900 transition-colors focus:outline-hidden cursor-pointer"
          aria-label="Close review modal"
        >
          <X className="w-5 h-5" />
        </button>

        {submitted ? (
          <div className="py-12 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h3 className="font-serif text-2xl tracking-tight text-zinc-900">
              Thank You for Your Review!
            </h3>
            <p className="text-sm text-zinc-600 max-w-md mx-auto">
              Your rating and review have been shared with the reader community.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs uppercase tracking-widest font-mono text-zinc-700 bg-zinc-100 mb-2">
                Open to all readers &bull; No sign-in needed
              </div>
              <h2 id="review-modal-title" className="font-serif text-2xl sm:text-3xl text-zinc-900 tracking-tight">
                Leave a Reader Review
              </h2>
              <p className="text-xs sm:text-sm text-zinc-600 mt-1">
                Share your honest reading experience, favorite scenes, and thoughts on the story.
              </p>
            </div>

            {error && (
              <div className="p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 font-mono">
                {error}
              </div>
            )}

            {/* Book Selector */}
            <div className="space-y-1.5">
              <label htmlFor="review-book" className="block text-xs uppercase tracking-widest font-mono text-zinc-700">
                Book Title *
              </label>
              <select
                id="review-book"
                value={selectedBookId}
                onChange={(e) => setSelectedBookId(e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 text-sm bg-white border border-zinc-300 text-zinc-900 focus:outline-hidden focus:border-zinc-900"
              >
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title} ({b.genre})
                  </option>
                ))}
              </select>
            </div>

            {/* Interactive Star Rating */}
            <div className="space-y-1.5">
              <label className="block text-xs uppercase tracking-widest font-mono text-zinc-700">
                Your Rating *
              </label>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = (hoverRating ?? rating) >= star;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(null)}
                        className="p-1.5 text-zinc-400 hover:text-amber-500 transition-colors focus:outline-hidden cursor-pointer"
                        aria-label={`${star} star${star > 1 ? 's' : ''}`}
                      >
                        <Star
                          className={`w-7 h-7 ${
                            active
                              ? 'text-amber-500 fill-amber-500'
                              : 'text-zinc-300'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
                <span className="text-xs font-mono text-zinc-700 pl-2">
                  {rating} of 5 stars
                </span>
              </div>
            </div>

            {/* Reviewer Name */}
            <div className="space-y-1.5">
              <label htmlFor="reviewer-name" className="block text-xs uppercase tracking-widest font-mono text-zinc-700">
                Your Name / Reader Handle *
              </label>
              <input
                id="reviewer-name"
                type="text"
                placeholder="e.g. Aarav K. or Bookworm24 (No signup needed)"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 text-sm bg-white border border-zinc-300 text-zinc-900 placeholder:text-zinc-600 focus:outline-hidden focus:border-zinc-900"
                required
              />
            </div>

            {/* Review Title */}
            <div className="space-y-1.5">
              <label htmlFor="review-title" className="block text-xs uppercase tracking-widest font-mono text-zinc-700">
                Review Headline (Optional)
              </label>
              <input
                id="review-title"
                type="text"
                placeholder="e.g. Heartfelt banter and gripping suspense!"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 text-sm bg-white border border-zinc-300 text-zinc-900 placeholder:text-zinc-600 focus:outline-hidden focus:border-zinc-900"
              />
            </div>

            {/* Review Content */}
            <div className="space-y-1.5">
              <label htmlFor="review-content" className="block text-xs uppercase tracking-widest font-mono text-zinc-700">
                Review Text *
              </label>
              <textarea
                id="review-content"
                rows={4}
                placeholder="What did you enjoy about the characters, pacing, dialogue, or twists?"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-zinc-300 text-zinc-900 placeholder:text-zinc-600 focus:outline-hidden focus:border-zinc-900 resize-y"
                required
              />
            </div>

            <div className="pt-2 flex items-center justify-between border-t border-zinc-100">
              <p className="text-[11px] text-zinc-600 font-mono">
                Public reader community
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 min-h-[36px] text-xs uppercase tracking-widest font-mono text-zinc-700 hover:text-zinc-950 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 min-h-[36px] text-xs uppercase tracking-widest font-mono bg-zinc-900 text-white hover:bg-zinc-800 transition-colors shadow-xs cursor-pointer"
                >
                  Submit Review
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
