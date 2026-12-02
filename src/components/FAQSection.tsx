import React, { useState } from 'react';
import { ChevronDown, Building2, Plus, Edit, Trash2, X, Save } from 'lucide-react';
import { FAQItem, ContactSettings } from '../types';
import { ConfirmModal } from './ConfirmModal';
import { EditableText } from './EditableText';

interface FAQSectionProps {
  faqs?: FAQItem[];
  authorName: string;
  publisherNote?: string;
  isEditMode?: boolean;
  onSaveFaq?: (item: FAQItem) => void;
  onDeleteFaq?: (id: string) => void;
  onUpdateSettings?: (updates: Partial<ContactSettings>) => void;
  pageCopy?: Record<string, string>;
  onUpdatePageCopy?: (key: string, value: string) => void;
}

export const FAQSection: React.FC<FAQSectionProps> = ({
  faqs = [],
  authorName,
  publisherNote,
  isEditMode = false,
  onSaveFaq,
  onDeleteFaq,
  onUpdateSettings,
  pageCopy = {},
  onUpdatePageCopy,
}) => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [editingFaq, setEditingFaq] = useState<FAQItem | null>(null);
  const [deletingFaq, setDeletingFaq] = useState<FAQItem | null>(null);
  const [editingPubNote, setEditingPubNote] = useState(false);
  const [pubNoteDraft, setPubNoteDraft] = useState(publisherNote || '');

  const toggle = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section
      id="faq"
      itemScope
      itemType="https://schema.org/FAQPage"
      className="py-16 sm:py-20 border-b border-zinc-200 bg-white"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <EditableText
              value={pageCopy.faqHeading || 'Frequently Asked Questions'}
              onSave={(next) => onUpdatePageCopy?.('faqHeading', next)}
              isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
              as="h2"
              className="font-serif text-3xl sm:text-4xl text-zinc-900 tracking-tight"
              ariaLabel="FAQ heading"
            />
            <EditableText
              value={
                pageCopy.faqSubtext ||
                `Answers to frequent reader questions about ${authorName}'s reading order, publisher editions, and background.`
              }
              onSave={(next) => onUpdatePageCopy?.('faqSubtext', next)}
              isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
              multiline
              as="p"
              className="text-zinc-600 text-sm mt-2 max-w-xl leading-relaxed font-sans"
              ariaLabel="FAQ subtitle"
            />
          </div>

          {isEditMode && onSaveFaq && (
            <button
              type="button"
              onClick={() =>
                setEditingFaq({
                  id: 'faq-' + Date.now(),
                  category: 'books',
                  question: 'New Reader Question',
                  answer: 'Clear, helpful answer for readers.',
                })
              }
              className="self-start sm:self-auto px-3.5 py-2 bg-zinc-900 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add FAQ</span>
            </button>
          )}
        </div>

        {/* Publisher Information Box */}
        <div className="p-4 sm:p-5 bg-zinc-50 border border-zinc-200 mb-8 flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="p-2 bg-white border border-zinc-200 text-zinc-700 shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="text-xs text-zinc-600 space-y-1 flex-1">
              <EditableText
                value={pageCopy.faqPublisherHeading || 'Official Editions & Publisher'}
                onSave={(next) => onUpdatePageCopy?.('faqPublisherHeading', next)}
                isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                as="div"
                className="font-mono uppercase tracking-wider font-semibold text-zinc-900"
                ariaLabel="Publisher box heading"
              />
              <EditableText
                value={
                  publisherNote ||
                  `${authorName}'s catalog is officially published worldwide by Berkley, an imprint of Penguin Random House LLC. Audiobooks are produced and distributed by Penguin Audio.`
                }
                onSave={(next) => onUpdateSettings?.({ publisherNote: next })}
                isEditMode={isEditMode && Boolean(onUpdateSettings)}
                multiline
                as="p"
                className="leading-relaxed"
                ariaLabel="Publisher note"
              />
            </div>
          </div>
          {isEditMode && onUpdateSettings && (
            <button
              type="button"
              onClick={() => {
                setPubNoteDraft(publisherNote || '');
                setEditingPubNote(true);
              }}
              className="p-1.5 text-zinc-500 hover:text-zinc-900 border border-zinc-200 bg-white cursor-pointer shrink-0"
              title="Edit Publisher Note"
            >
              <Edit className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Accordion Questions */}
        <div className="divide-y divide-zinc-200 border-y border-zinc-200">
          {faqs.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.id}
                itemScope
                itemProp="mainEntity"
                itemType="https://schema.org/Question"
                className="py-5"
              >
                <div className="flex items-center justify-between gap-3">
                  {isEditMode && onSaveFaq ? (
                    <div className="flex-1 flex items-center justify-between gap-4">
                      <EditableText
                        value={item.question}
                        onSave={(next) => onSaveFaq({ ...item, question: next })}
                        isEditMode={isEditMode}
                        as="span"
                        className="font-serif text-lg sm:text-xl text-zinc-900 font-normal"
                        ariaLabel="FAQ question"
                      />
                      <button
                        type="button"
                        onClick={() => toggle(idx)}
                        className="p-1 text-zinc-400 hover:text-zinc-900 cursor-pointer shrink-0"
                        aria-label={isOpen ? 'Collapse answer' : 'Expand answer'}
                        aria-expanded={isOpen}
                      >
                        <ChevronDown
                          className={`w-5 h-5 transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-zinc-900' : ''
                          }`}
                        />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggle(idx)}
                      className="flex-1 text-left flex items-center justify-between gap-4 group focus:outline-hidden cursor-pointer"
                      aria-expanded={isOpen}
                    >
                      <span
                        itemProp="name"
                        className="font-serif text-lg sm:text-xl text-zinc-900 group-hover:text-zinc-600 transition-colors font-normal"
                      >
                        {item.question}
                      </span>
                      <ChevronDown
                        className={`w-5 h-5 text-zinc-400 group-hover:text-zinc-900 transition-transform duration-200 shrink-0 ${
                          isOpen ? 'rotate-180 text-zinc-900' : ''
                        }`}
                      />
                    </button>
                  )}

                  {isEditMode && onSaveFaq && onDeleteFaq && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingFaq({ ...item })}
                        className="p-1.5 text-zinc-500 hover:text-zinc-900 cursor-pointer"
                        title="Edit FAQ"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingFaq(item)}
                        className="p-1.5 text-zinc-500 hover:text-red-700 cursor-pointer"
                        title="Delete FAQ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {isOpen && (
                  <div
                    itemScope
                    itemProp="acceptedAnswer"
                    itemType="https://schema.org/Answer"
                    className="mt-3 pr-6 text-sm text-zinc-600 leading-relaxed font-sans"
                  >
                    <div itemProp="text" className="space-y-2">
                      <EditableText
                        value={item.answer}
                        onSave={(next) => onSaveFaq?.({ ...item, answer: next })}
                        isEditMode={isEditMode && Boolean(onSaveFaq)}
                        multiline
                        as="p"
                        ariaLabel="FAQ answer"
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Edit FAQ Modal */}
      {editingFaq && onSaveFaq && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingFaq(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white w-full max-w-lg border border-stone-200 shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-editorial text-lg text-stone-900">Edit FAQ Item</h3>
              <button
                type="button"
                onClick={() => setEditingFaq(null)}
                className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSaveFaq(editingFaq);
                setEditingFaq(null);
              }}
              className="space-y-3.5 text-xs"
            >
              <div>
                <label className="block font-medium text-stone-700 mb-1">Category</label>
                <select
                  value={editingFaq.category}
                  onChange={(e) =>
                    setEditingFaq({ ...editingFaq, category: e.target.value as FAQItem['category'] })
                  }
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                >
                  <option value="books">Books</option>
                  <option value="reading-order">Reading Order</option>
                  <option value="publishing">Publishing</option>
                  <option value="biography">Biography</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Question</label>
                <input
                  type="text"
                  required
                  value={editingFaq.question}
                  onChange={(e) => setEditingFaq({ ...editingFaq, question: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Answer</label>
                <textarea
                  rows={4}
                  required
                  value={editingFaq.answer}
                  onChange={(e) => setEditingFaq({ ...editingFaq, answer: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingFaq(null)}
                  className="px-4 py-2 border border-stone-200 text-stone-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-stone-900 text-white font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save FAQ</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Publisher Note Modal */}
      {editingPubNote && onUpdateSettings && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingPubNote(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white w-full max-w-lg border border-stone-200 shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-editorial text-lg text-stone-900">Edit Publisher Summary</h3>
              <button
                type="button"
                onClick={() => setEditingPubNote(false)}
                className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onUpdateSettings({ publisherNote: pubNoteDraft.trim() });
                setEditingPubNote(false);
              }}
              className="space-y-4 text-xs"
            >
              <textarea
                rows={4}
                value={pubNoteDraft}
                onChange={(e) => setPubNoteDraft(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPubNote(false)}
                  className="px-4 py-2 border border-stone-200 text-stone-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-stone-900 text-white font-medium cursor-pointer"
                >
                  Save Note
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deletingFaq)}
        title="Delete FAQ"
        message={`Delete question "${deletingFaq?.question}"?`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (deletingFaq && onDeleteFaq) onDeleteFaq(deletingFaq.id);
        }}
        onCancel={() => setDeletingFaq(null)}
      />
    </section>
  );
};
