import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Star, Save } from 'lucide-react';
import { Book, ReaderReview } from '../types';

interface ReviewEditorModalProps {
  review: ReaderReview | null;
  books: Book[];
  isOpen: boolean;
  onClose: () => void;
  onSave: (updated: ReaderReview) => void;
}

export const ReviewEditorModal: React.FC<ReviewEditorModalProps> = ({
  review,
  books,
  isOpen,
  onClose,
  onSave,
}) => {
  const [formData, setFormData] = useState<ReaderReview | null>(review);
  const [hoverRating, setHoverRating] = useState<number | null>(null);

  useEffect(() => {
    if (isOpen && review) {
      setFormData({ ...review });
    }
  }, [review, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || !formData || typeof document === 'undefined') return null;

  const handleBookChange = (bookId: string) => {
    const selected = books.find((b) => b.id === bookId);
    setFormData((prev) =>
      prev
        ? {
            ...prev,
            bookId,
            bookTitle: selected ? selected.title : prev.bookTitle,
          }
        : prev
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData) return;
    const matchedBook = books.find((b) => b.id === formData.bookId);
    onSave({
      ...formData,
      bookTitle: matchedBook ? matchedBook.title : formData.bookTitle,
      authorName: formData.authorName.trim() || 'Reader',
      reviewTitle: formData.reviewTitle?.trim() || undefined,
      content: formData.content.trim(),
      rating: Math.min(5, Math.max(1, Math.round(formData.rating))),
      date:
        formData.date.trim() ||
        new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
    });
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[70] bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Edit Reader Review"
    >
      <div
        className="bg-white w-full max-w-xl rounded-xl shadow-2xl overflow-hidden my-6 border border-stone-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 bg-stone-50">
          <div>
            <h3 className="text-base font-bold text-stone-900 font-editorial">
              Edit Reader Review
            </h3>
            <p className="text-xs text-stone-500">
              Update book assignment, star rating, reviewer name, headline, date, and review text.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg cursor-pointer"
            aria-label="Close review editor"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 max-h-[80vh] overflow-y-auto space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-medium text-stone-700 mb-1">Book *</label>
              <select
                value={formData.bookId}
                onChange={(e) => handleBookChange(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400"
              >
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-stone-700 mb-1">Review Date</label>
              <input
                type="text"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                placeholder="e.g. November 14, 2024"
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-stone-700 mb-1">Star Rating *</label>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = (hoverRating ?? formData.rating) >= star;
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setFormData({ ...formData, rating: star })}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(null)}
                      className="p-1 transition-colors cursor-pointer"
                      aria-label={`Set ${star} star${star > 1 ? 's' : ''}`}
                    >
                      <Star
                        className={`w-6 h-6 ${
                          active ? 'text-amber-500 fill-amber-500' : 'text-stone-200'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <span className="font-mono text-stone-600">{formData.rating} / 5 stars</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-medium text-stone-700 mb-1">Reviewer Name *</label>
              <input
                type="text"
                required
                value={formData.authorName}
                onChange={(e) => setFormData({ ...formData, authorName: e.target.value })}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400"
              />
            </div>

            <div>
              <label className="block font-medium text-stone-700 mb-1">Review Headline</label>
              <input
                type="text"
                value={formData.reviewTitle || ''}
                onChange={(e) => setFormData({ ...formData, reviewTitle: e.target.value })}
                placeholder="Optional review title"
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-stone-700 mb-1">Review Content *</label>
            <textarea
              rows={4}
              required
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400"
            />
          </div>

          <label className="flex items-center gap-2 text-stone-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={Boolean(formData.verifiedReader)}
              onChange={(e) => setFormData({ ...formData, verifiedReader: e.target.checked })}
              className="rounded border-stone-300 text-stone-900 focus:ring-stone-500"
            />
            <span>Mark as Verified Reader review</span>
          </label>

          <div className="pt-4 border-t border-stone-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-stone-200 text-stone-700 rounded-lg hover:bg-stone-50 font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-stone-900 text-white rounded-lg hover:bg-stone-800 font-semibold flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Review</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
