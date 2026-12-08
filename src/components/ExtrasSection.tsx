import React, { useState } from 'react';
import { BonusExtra } from '../types';
import { ChevronRight, X, Plus, Edit, Trash2, Save } from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';
import { EditableText } from './EditableText';

interface ExtrasSectionProps {
  extras: BonusExtra[];
  isEditMode: boolean;
  onSaveExtra: (extra: BonusExtra) => void;
  onDeleteExtra: (extraId: string) => void;
  pageCopy?: Record<string, string>;
  onUpdatePageCopy?: (key: string, value: string) => void;
}

export const ExtrasSection: React.FC<ExtrasSectionProps> = ({
  extras,
  isEditMode,
  onSaveExtra,
  onDeleteExtra,
  pageCopy = {},
  onUpdatePageCopy,
}) => {
  const [selectedExtra, setSelectedExtra] = useState<BonusExtra | null>(null);
  const [editingExtra, setEditingExtra] = useState<BonusExtra | null>(null);
  const [deletingExtra, setDeletingExtra] = useState<BonusExtra | null>(null);

  const handleOpenNew = () => {
    setEditingExtra({
      id: 'extra-' + Date.now(),
      title: 'New Exclusive Reader Bonus',
      category: 'Bonus Chapter',
      description: 'A special bonus scene written for readers.',
      readTime: '5 min read',
      content: 'Write your bonus story scene or book club questions here.',
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExtra) return;
    onSaveExtra({
      ...editingExtra,
      title: editingExtra.title.trim() || 'Untitled Bonus Extra',
    });
    setEditingExtra(null);
  };

  return (
    <section
      id="extras"
      className="scroll-mt-24 py-12 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto"
    >
      <div className="space-y-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200/80 pb-6">
          <div>
            <EditableText
              value={pageCopy.extrasKicker || 'Reader Hub'}
              onSave={(next) => onUpdatePageCopy?.('extrasKicker', next)}
              isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
              as="h2"
              className="text-xs uppercase tracking-[0.2em] font-medium text-stone-600"
              ariaLabel="Extras kicker"
            />
            <EditableText
              value={pageCopy.extrasHeading || 'Bonus Content & Extras'}
              onSave={(next) => onUpdatePageCopy?.('extrasHeading', next)}
              isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
              as="p"
              className="font-editorial text-3xl sm:text-4xl text-stone-900 font-normal mt-1"
              ariaLabel="Extras heading"
            />
          </div>

          {isEditMode && (
            <button
              type="button"
              onClick={handleOpenNew}
              className="self-start sm:self-auto px-4 py-2 bg-stone-900 text-white hover:bg-stone-800 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Extra</span>
            </button>
          )}
        </div>

        {/* Extras Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {extras.map((extra) => (
            <div
              key={extra.id}
              className="group relative flex flex-col justify-between p-6 bg-white border border-stone-200/80"
            >
              {isEditMode && (
                <div className="absolute top-3 right-3 flex items-center gap-1 z-20">
                  <button
                    type="button"
                    onClick={() => setEditingExtra({ ...extra })}
                    className="p-1 text-stone-500 hover:text-stone-900 text-xs cursor-pointer"
                    title="Edit extra"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingExtra(extra)}
                    className="p-1 text-stone-500 hover:text-red-600 text-xs cursor-pointer"
                    title="Delete extra"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="space-y-2">
                <div className="text-[11px] uppercase tracking-wider text-stone-600 font-medium flex flex-wrap items-center gap-1.5">
                  <span>{extra.category}</span>
                  {(extra.readTime || isEditMode) && (
                    <>
                      <span className="text-stone-300" aria-hidden="true">·</span>
                      <EditableText
                        value={extra.readTime || ''}
                        onSave={(next) => onSaveExtra({ ...extra, readTime: next })}
                        isEditMode={isEditMode}
                        as="span"
                        placeholder="Add read time"
                        ariaLabel="Extra read time"
                      />
                    </>
                  )}
                </div>

                <EditableText
                  value={extra.title}
                  onSave={(next) => onSaveExtra({ ...extra, title: next })}
                  isEditMode={isEditMode}
                  as="h3"
                  className="font-editorial text-lg text-stone-900 leading-snug pr-12"
                  ariaLabel="Extra title"
                />

                <EditableText
                  value={extra.description}
                  onSave={(next) => onSaveExtra({ ...extra, description: next })}
                  isEditMode={isEditMode}
                  multiline
                  as="p"
                  className="text-xs text-stone-600 leading-relaxed pt-1"
                  ariaLabel="Extra description"
                />
              </div>

              <div className="pt-4">
                <button
                  type="button"
                  onClick={() => setSelectedExtra(extra)}
                  className="py-2 min-h-[36px] text-xs text-stone-900 hover:text-stone-600 underline underline-offset-4 font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Open content</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Reader Modal */}
      {selectedExtra && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedExtra(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white w-full max-w-xl shadow-2xl p-6 sm:p-8 border border-stone-200 space-y-4 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-stone-100 pb-3">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-stone-600 font-medium">
                  {selectedExtra.category}
                </span>
                <EditableText
                  value={selectedExtra.title}
                  onSave={(next) => {
                    const updated = { ...selectedExtra, title: next };
                    setSelectedExtra(updated);
                    onSaveExtra(updated);
                  }}
                  isEditMode={isEditMode}
                  as="h3"
                  className="font-editorial text-xl sm:text-2xl text-stone-900"
                  ariaLabel="Selected extra title"
                />
              </div>
              <button
                type="button"
                onClick={() => setSelectedExtra(null)}
                aria-label="Close reader extra modal"
                className="p-2 text-stone-600 hover:text-stone-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <EditableText
              value={selectedExtra.content}
              onSave={(next) => {
                const updated = { ...selectedExtra, content: next };
                setSelectedExtra(updated);
                onSaveExtra(updated);
              }}
              isEditMode={isEditMode}
              multiline
              as="div"
              className="text-xs sm:text-sm text-stone-700 leading-relaxed space-y-4 whitespace-pre-line font-serif"
              ariaLabel="Selected extra content"
            />

            <div className="pt-3 border-t border-stone-100 text-right">
              <button
                type="button"
                onClick={() => setSelectedExtra(null)}
                className="px-4 py-1.5 bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Extra Editor Modal (Replaces native prompt) */}
      {editingExtra && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingExtra(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white w-full max-w-lg shadow-2xl p-6 border border-stone-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-editorial text-lg text-stone-900">Edit Bonus Extra</h3>
              <button
                type="button"
                onClick={() => setEditingExtra(null)}
                className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-stone-700 mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={editingExtra.title}
                  onChange={(e) => setEditingExtra({ ...editingExtra, title: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Category</label>
                  <select
                    value={editingExtra.category}
                    onChange={(e) =>
                      setEditingExtra({
                        ...editingExtra,
                        category: e.target.value as BonusExtra['category'],
                      })
                    }
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  >
                    <option value="Bonus Chapter">Bonus Chapter</option>
                    <option value="Deleted Scene">Deleted Scene</option>
                    <option value="Playlist">Playlist</option>
                    <option value="Book Club">Book Club</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Read Time / Format</label>
                  <input
                    type="text"
                    value={editingExtra.readTime || ''}
                    onChange={(e) => setEditingExtra({ ...editingExtra, readTime: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-stone-700 mb-1">Short Description</label>
                <input
                  type="text"
                  value={editingExtra.description}
                  onChange={(e) =>
                    setEditingExtra({ ...editingExtra, description: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>

              <div>
                <label className="block font-medium text-stone-700 mb-1">Full Bonus Content</label>
                <textarea
                  rows={5}
                  value={editingExtra.content}
                  onChange={(e) => setEditingExtra({ ...editingExtra, content: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingExtra(null)}
                  className="px-4 py-2 border border-stone-200 text-stone-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-stone-900 text-white font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Extra</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deletingExtra)}
        title="Delete Bonus Item"
        message={`Are you sure you want to delete "${deletingExtra?.title}"?`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (deletingExtra) onDeleteExtra(deletingExtra.id);
        }}
        onCancel={() => setDeletingExtra(null)}
      />
    </section>
  );
};
