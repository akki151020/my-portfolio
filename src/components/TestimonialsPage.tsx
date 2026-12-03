import React, { useState } from 'react';
import { TestimonialItem, Book, ReaderReview, FAQItem, ContactSettings } from '../types';
import { Plus, Edit, Trash2, Star, Quote, X, Save } from 'lucide-react';
import { ReviewsSection } from './ReviewsSection';
import { FAQSection } from './FAQSection';
import { ConfirmModal } from './ConfirmModal';
import { EditableText } from './EditableText';

interface TestimonialsPageProps {
  testimonials: TestimonialItem[];
  reviews: ReaderReview[];
  books: Book[];
  faqs: FAQItem[];
  authorName: string;
  publisherNote: string;
  isEditMode: boolean;
  onSaveTestimonial: (item: TestimonialItem) => void;
  onDeleteTestimonial: (id: string) => void;
  onOpenReviewModal: (defaultBookId?: string) => void;
  onDeleteReview: (reviewId: string) => void;
  onUpdateReview?: (reviewId: string, updates: Partial<ReaderReview>) => void;
  onEditReview?: (review: ReaderReview) => void;
  onAddStudioReview?: (defaultBookId?: string) => void;
  onSaveFaq: (item: FAQItem) => void;
  onDeleteFaq: (id: string) => void;
  onUpdateSettings: (updates: Partial<ContactSettings>) => void;
  pageCopy?: Record<string, string>;
  onUpdatePageCopy?: (key: string, value: string) => void;
}

export const TestimonialsPage: React.FC<TestimonialsPageProps> = ({
  testimonials,
  reviews,
  books,
  faqs,
  authorName,
  publisherNote,
  isEditMode,
  onSaveTestimonial,
  onDeleteTestimonial,
  onOpenReviewModal,
  onDeleteReview,
  onUpdateReview,
  onEditReview,
  onAddStudioReview,
  onSaveFaq,
  onDeleteFaq,
  onUpdateSettings,
  pageCopy = {},
  onUpdatePageCopy,
}) => {
  const [editingItem, setEditingItem] = useState<TestimonialItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<TestimonialItem | null>(null);

  const handleOpenNew = () => {
    setEditingItem({
      id: 'test-' + Date.now(),
      quote: 'An unforgettable story brimming with wit, warmth, and scientific heart.',
      authorName: 'Book Critic / Fellow Author',
      role: 'Editorial Review',
      organization: 'Literary Journal',
      rating: 5,
    });
  };

  const handleFormSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    onSaveTestimonial({
      ...editingItem,
      authorName: editingItem.authorName.trim() || 'Anonymous Critic',
    });
    setEditingItem(null);
  };

  return (
    <div>
      {/* Editorial Praise & Endorsements */}
      <section id="testimonials" className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
        <div className="space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200/80 pb-6">
            <div className="max-w-2xl space-y-2">
              <EditableText
                value={pageCopy.testimonialsKicker || 'Praise & Endorsements'}
                onSave={(next) => onUpdatePageCopy?.('testimonialsKicker', next)}
                isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                as="span"
                className="text-xs uppercase tracking-[0.2em] font-medium text-stone-400 inline-block"
                ariaLabel="Testimonials kicker"
              />
              <EditableText
                value={pageCopy.testimonialsHeading || 'Testimonials & Critical Acclaim'}
                onSave={(next) => onUpdatePageCopy?.('testimonialsHeading', next)}
                isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                as="h1"
                className="font-editorial text-3xl sm:text-4xl text-stone-900 font-normal tracking-tight"
                ariaLabel="Testimonials heading"
              />
              <EditableText
                value={
                  pageCopy.testimonialsSubtext ||
                  'Reflections from fellow novelists, literary critics, and readers worldwide.'
                }
                onSave={(next) => onUpdatePageCopy?.('testimonialsSubtext', next)}
                isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                multiline
                as="p"
                className="text-sm text-stone-600 leading-relaxed"
                ariaLabel="Testimonials subtitle"
              />
            </div>

            {isEditMode && (
              <button
                type="button"
                onClick={handleOpenNew}
                className="self-start sm:self-auto inline-flex items-center gap-1.5 px-4 py-2 bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Testimonial</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((item) => (
              <article
                key={item.id}
                className="relative p-7 bg-white border border-stone-200/80 flex flex-col justify-between space-y-6"
              >
                {isEditMode && (
                  <div className="absolute top-3 right-3 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setEditingItem({ ...item })}
                      className="p-1.5 text-stone-500 hover:text-stone-900 border border-stone-200 cursor-pointer"
                      title="Edit testimonial"
                    >
                      <Edit className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingItem(item)}
                      className="p-1.5 text-stone-500 hover:text-red-700 border border-stone-200 cursor-pointer"
                      title="Delete testimonial"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                )}

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Quote className="w-5 h-5 text-stone-300" />
                    <div className="flex items-center gap-0.5 text-amber-500">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-3.5 h-3.5 ${
                            item.rating >= star ? 'fill-amber-500 text-amber-500' : 'text-stone-200'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <EditableText
                    value={item.quote}
                    onSave={(next) => onSaveTestimonial({ ...item, quote: next })}
                    isEditMode={isEditMode}
                    multiline
                    as="p"
                    className="font-editorial text-base text-stone-800 leading-relaxed italic"
                    ariaLabel="Testimonial quote"
                  />
                </div>

                <div className="pt-4 border-t border-stone-100">
                  <EditableText
                    value={item.authorName}
                    onSave={(next) => onSaveTestimonial({ ...item, authorName: next })}
                    isEditMode={isEditMode}
                    as="div"
                    className="text-sm font-medium text-stone-900"
                    ariaLabel="Testimonial author"
                  />
                  <div className="text-[11px] uppercase tracking-wider text-stone-400 flex flex-wrap items-center gap-1.5 mt-0.5">
                    <EditableText
                      value={item.role}
                      onSave={(next) => onSaveTestimonial({ ...item, role: next })}
                      isEditMode={isEditMode}
                      as="span"
                      ariaLabel="Testimonial role"
                    />
                    <span aria-hidden="true">·</span>
                    <EditableText
                      value={item.organization}
                      onSave={(next) => onSaveTestimonial({ ...item, organization: next })}
                      isEditMode={isEditMode}
                      as="span"
                      ariaLabel="Testimonial organization"
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Public Reader Reviews (No Login Required) */}
      <ReviewsSection
        reviews={reviews}
        books={books}
        authorName={authorName}
        onOpenReviewModal={onOpenReviewModal}
        onDeleteReview={onDeleteReview}
        onUpdateReview={onUpdateReview}
        onEditReview={onEditReview}
        onAddStudioReview={onAddStudioReview}
        isEditing={isEditMode}
        pageCopy={pageCopy}
        onUpdatePageCopy={onUpdatePageCopy}
      />

      {/* Editable FAQ Accordion */}
      <FAQSection
        faqs={faqs}
        authorName={authorName}
        publisherNote={publisherNote}
        isEditMode={isEditMode}
        onSaveFaq={onSaveFaq}
        onDeleteFaq={onDeleteFaq}
        onUpdateSettings={onUpdateSettings}
        pageCopy={pageCopy}
        onUpdatePageCopy={onUpdatePageCopy}
      />

      {/* Testimonial Editor Modal */}
      {editingItem && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingItem(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white w-full max-w-lg border border-stone-200 shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-editorial text-lg text-stone-900">Edit Testimonial</h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleFormSave} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-stone-700 mb-1">Quote</label>
                <textarea
                  rows={3}
                  required
                  value={editingItem.quote}
                  onChange={(e) => setEditingItem({ ...editingItem, quote: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Name / Publication</label>
                  <input
                    type="text"
                    required
                    value={editingItem.authorName}
                    onChange={(e) => setEditingItem({ ...editingItem, authorName: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Star Rating</label>
                  <select
                    value={editingItem.rating}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, rating: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{n} Stars</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Role / Title</label>
                  <input
                    type="text"
                    value={editingItem.role}
                    onChange={(e) => setEditingItem({ ...editingItem, role: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Organization</label>
                  <input
                    type="text"
                    value={editingItem.organization}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, organization: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-stone-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 border border-stone-200 text-stone-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-stone-900 text-white font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Testimonial</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deletingItem)}
        title="Delete Testimonial"
        message={`Remove testimonial from "${deletingItem?.authorName}"?`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (deletingItem) onDeleteTestimonial(deletingItem.id);
        }}
        onCancel={() => setDeletingItem(null)}
      />
    </div>
  );
};
