import React, { useState } from 'react';
import { PrincipleItem, InspirationItem, ContactSettings } from '../types';
import { Plus, Edit, Trash2, X, Save } from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';
import { EditableText } from './EditableText';

interface PrinciplesPageProps {
  principles: PrincipleItem[];
  inspirations: InspirationItem[];
  principlesIntro: string;
  isEditMode: boolean;
  onSavePrinciple: (item: PrincipleItem) => void;
  onDeletePrinciple: (id: string) => void;
  onSaveInspiration: (item: InspirationItem) => void;
  onDeleteInspiration: (id: string) => void;
  onUpdateSettings: (updates: Partial<ContactSettings>) => void;
  pageCopy?: Record<string, string>;
  onUpdatePageCopy?: (key: string, value: string) => void;
}

export const PrinciplesPage: React.FC<PrinciplesPageProps> = ({
  principles,
  inspirations,
  principlesIntro,
  isEditMode,
  onSavePrinciple,
  onDeletePrinciple,
  onSaveInspiration,
  onDeleteInspiration,
  onUpdateSettings,
  pageCopy = {},
  onUpdatePageCopy,
}) => {
  const [editingPrinciple, setEditingPrinciple] = useState<PrincipleItem | null>(null);
  const [deletingPrinciple, setDeletingPrinciple] = useState<PrincipleItem | null>(null);
  const [editingInspiration, setEditingInspiration] = useState<InspirationItem | null>(null);
  const [deletingInspiration, setDeletingInspiration] = useState<InspirationItem | null>(null);
  const [isEditingIntro, setIsEditingIntro] = useState(false);
  const [introDraft, setIntroDraft] = useState(principlesIntro);

  const handleSaveIntro = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({ principlesIntro: introDraft.trim() || principlesIntro });
    setIsEditingIntro(false);
  };

  return (
    <section id="principles" className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
      <div className="space-y-16">
        {/* Guiding Principles (shaunak.in "Noble Truth" equivalent) */}
        <div className="space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200/80 pb-6">
            <div className="max-w-2xl space-y-2">
              <EditableText
                value={pageCopy.principlesKicker || 'Creative Philosophy'}
                onSave={(next) => onUpdatePageCopy?.('principlesKicker', next)}
                isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                as="span"
                className="text-xs uppercase tracking-[0.2em] font-medium text-stone-400 inline-block"
                ariaLabel="Principles kicker"
              />
              <EditableText
                value={pageCopy.principlesHeading || 'Guiding Principles'}
                onSave={(next) => onUpdatePageCopy?.('principlesHeading', next)}
                isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                as="h1"
                className="font-editorial text-3xl sm:text-4xl text-stone-900 font-normal tracking-tight"
                ariaLabel="Principles heading"
              />
              <EditableText
                value={principlesIntro}
                onSave={(next) => onUpdateSettings({ principlesIntro: next })}
                isEditMode={isEditMode}
                multiline
                as="p"
                className="text-sm text-stone-600 leading-relaxed"
                ariaLabel="Principles intro statement"
              />
            </div>

            {isEditMode && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setIntroDraft(principlesIntro);
                    setIsEditingIntro(true);
                  }}
                  className="px-3 py-2 border border-stone-300 text-stone-700 text-xs font-medium hover:border-stone-900 cursor-pointer"
                >
                  Edit Statement
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setEditingPrinciple({
                      id: 'prin-' + Date.now(),
                      number: String(principles.length + 1).padStart(2, '0'),
                      title: 'New Guiding Principle',
                      description: 'Describe what guides your craft and community.',
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Principle</span>
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {principles.map((item) => (
              <article
                key={item.id}
                className="relative p-7 bg-white border border-stone-200/80 space-y-3"
              >
                {isEditMode && (
                  <div className="absolute top-4 right-4 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingPrinciple({ ...item })}
                      className="p-1.5 text-stone-500 hover:text-stone-900 border border-stone-200 cursor-pointer"
                      title="Edit principle"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingPrinciple(item)}
                      className="p-1.5 text-stone-500 hover:text-red-700 border border-stone-200 cursor-pointer"
                      title="Delete principle"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div className="text-xs font-mono tracking-widest text-stone-400 flex items-center gap-1.5">
                  <span>PRINCIPLE</span>
                  <EditableText
                    value={item.number}
                    onSave={(next) => onSavePrinciple({ ...item, number: next })}
                    isEditMode={isEditMode}
                    as="span"
                    ariaLabel="Principle number"
                  />
                </div>
                <EditableText
                  value={item.title}
                  onSave={(next) => onSavePrinciple({ ...item, title: next })}
                  isEditMode={isEditMode}
                  as="h2"
                  className="font-editorial text-2xl text-stone-900 pr-16"
                  ariaLabel="Principle title"
                />
                <EditableText
                  value={item.description}
                  onSave={(next) => onSavePrinciple({ ...item, description: next })}
                  isEditMode={isEditMode}
                  multiline
                  as="p"
                  className="text-sm text-stone-600 leading-relaxed"
                  ariaLabel="Principle description"
                />
              </article>
            ))}
          </div>
        </div>

        {/* My Inspirations (matching shaunak.in Inspiration section) */}
        <div className="pt-8 border-t border-stone-200/80 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <EditableText
                value={pageCopy.principlesInspKicker || 'Mentors & Influences'}
                onSave={(next) => onUpdatePageCopy?.('principlesInspKicker', next)}
                isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                as="span"
                className="text-xs uppercase tracking-[0.2em] font-medium text-stone-400 inline-block"
                ariaLabel="Inspirations kicker"
              />
              <EditableText
                value={pageCopy.principlesInspHeading || 'My Inspirations'}
                onSave={(next) => onUpdatePageCopy?.('principlesInspHeading', next)}
                isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                as="h2"
                className="font-editorial text-2xl sm:text-3xl text-stone-900 font-normal mt-1"
                ariaLabel="Inspirations heading"
              />
            </div>

            {isEditMode && (
              <button
                type="button"
                onClick={() =>
                  setEditingInspiration({
                    id: 'insp-' + Date.now(),
                    name: 'New Inspiration',
                    role: 'Author / Scientist',
                    summary: 'Why their work shapes my stories.',
                  })
                }
                className="self-start sm:self-auto inline-flex items-center gap-1.5 px-4 py-2 bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Inspiration</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {inspirations.map((insp) => (
              <div
                key={insp.id}
                className="relative p-5 bg-white border border-stone-200/80 space-y-2"
              >
                {isEditMode && (
                  <div className="absolute top-3 right-3 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setEditingInspiration({ ...insp })}
                      className="p-1 text-stone-500 hover:text-stone-900 cursor-pointer"
                      title="Edit inspiration"
                    >
                      <Edit className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingInspiration(insp)}
                      className="p-1 text-stone-500 hover:text-red-700 cursor-pointer"
                      title="Delete inspiration"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                )}

                <EditableText
                  value={insp.name}
                  onSave={(next) => onSaveInspiration({ ...insp, name: next })}
                  isEditMode={isEditMode}
                  as="h3"
                  className="font-editorial text-lg text-stone-900 pr-12"
                  ariaLabel="Inspiration name"
                />
                <EditableText
                  value={insp.role}
                  onSave={(next) => onSaveInspiration({ ...insp, role: next })}
                  isEditMode={isEditMode}
                  as="p"
                  className="text-[11px] uppercase tracking-wider text-stone-400"
                  ariaLabel="Inspiration role"
                />
                <EditableText
                  value={insp.summary}
                  onSave={(next) => onSaveInspiration({ ...insp, summary: next })}
                  isEditMode={isEditMode}
                  multiline
                  as="p"
                  className="text-xs text-stone-600 leading-relaxed pt-1"
                  ariaLabel="Inspiration summary"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Intro Modal */}
      {isEditingIntro && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsEditingIntro(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white w-full max-w-lg border border-stone-200 shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-editorial text-lg text-stone-900">Edit Principles Intro</h3>
              <button
                type="button"
                onClick={() => setIsEditingIntro(false)}
                className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveIntro} className="space-y-4 text-xs">
              <textarea
                rows={4}
                value={introDraft}
                onChange={(e) => setIntroDraft(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditingIntro(false)}
                  className="px-4 py-2 border border-stone-200 text-stone-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-stone-900 text-white font-medium cursor-pointer"
                >
                  Save Statement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Principle Editor Modal */}
      {editingPrinciple && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingPrinciple(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white w-full max-w-lg border border-stone-200 shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-editorial text-lg text-stone-900">Edit Guiding Principle</h3>
              <button
                type="button"
                onClick={() => setEditingPrinciple(null)}
                className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSavePrinciple(editingPrinciple);
                setEditingPrinciple(null);
              }}
              className="space-y-3.5 text-xs"
            >
              <div className="grid grid-cols-4 gap-3">
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Number</label>
                  <input
                    type="text"
                    value={editingPrinciple.number}
                    onChange={(e) =>
                      setEditingPrinciple({ ...editingPrinciple, number: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
                <div className="col-span-3">
                  <label className="block font-medium text-stone-700 mb-1">Title</label>
                  <input
                    type="text"
                    required
                    value={editingPrinciple.title}
                    onChange={(e) =>
                      setEditingPrinciple({ ...editingPrinciple, title: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Description</label>
                <textarea
                  rows={4}
                  value={editingPrinciple.description}
                  onChange={(e) =>
                    setEditingPrinciple({ ...editingPrinciple, description: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPrinciple(null)}
                  className="px-4 py-2 border border-stone-200 text-stone-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-stone-900 text-white font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Inspiration Editor Modal */}
      {editingInspiration && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingInspiration(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white w-full max-w-lg border border-stone-200 shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-editorial text-lg text-stone-900">Edit Inspiration</h3>
              <button
                type="button"
                onClick={() => setEditingInspiration(null)}
                className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSaveInspiration(editingInspiration);
                setEditingInspiration(null);
              }}
              className="space-y-3.5 text-xs"
            >
              <div>
                <label className="block font-medium text-stone-700 mb-1">Name</label>
                <input
                  type="text"
                  required
                  value={editingInspiration.name}
                  onChange={(e) =>
                    setEditingInspiration({ ...editingInspiration, name: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Field / Role</label>
                <input
                  type="text"
                  value={editingInspiration.role}
                  onChange={(e) =>
                    setEditingInspiration({ ...editingInspiration, role: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Why They Inspire You</label>
                <textarea
                  rows={3}
                  value={editingInspiration.summary}
                  onChange={(e) =>
                    setEditingInspiration({ ...editingInspiration, summary: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingInspiration(null)}
                  className="px-4 py-2 border border-stone-200 text-stone-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-stone-900 text-white font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deletingPrinciple)}
        title="Delete Principle"
        message={`Delete "${deletingPrinciple?.title}"?`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (deletingPrinciple) onDeletePrinciple(deletingPrinciple.id);
        }}
        onCancel={() => setDeletingPrinciple(null)}
      />

      <ConfirmModal
        isOpen={Boolean(deletingInspiration)}
        title="Delete Inspiration"
        message={`Delete "${deletingInspiration?.name}"?`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (deletingInspiration) onDeleteInspiration(deletingInspiration.id);
        }}
        onCancel={() => setDeletingInspiration(null)}
      />
    </section>
  );
};
