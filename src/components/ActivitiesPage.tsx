import React, { useState, useMemo } from 'react';
import { ActivityItem } from '../types';
import { Plus, Edit, Trash2, Calendar, MapPin, X, Save } from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';
import { EditableText } from './EditableText';
import { EditableImage } from './EditableImage';

interface ActivitiesPageProps {
  activities: ActivityItem[];
  isEditMode: boolean;
  onSaveActivity: (item: ActivityItem) => void;
  onDeleteActivity: (id: string) => void;
  pageCopy?: Record<string, string>;
  onUpdatePageCopy?: (key: string, value: string) => void;
}

const FALLBACK_ACTIVITY_IMG = '/src/assets/images/activity_literary_panel_1795781240256.jpg';

export const ActivitiesPage: React.FC<ActivitiesPageProps> = ({
  activities,
  isEditMode,
  onSaveActivity,
  onDeleteActivity,
  pageCopy = {},
  onUpdatePageCopy,
}) => {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [editingItem, setEditingItem] = useState<ActivityItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<ActivityItem | null>(null);

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(activities.map((a) => a.category)))],
    [activities]
  );

  const filtered = useMemo(() => {
    if (selectedCategory === 'all') return activities;
    return activities.filter((a) => a.category === selectedCategory);
  }, [activities, selectedCategory]);

  const handleOpenNew = () => {
    setEditingItem({
      id: 'act-' + Date.now(),
      title: 'Upcoming Bookstore Conversation',
      category: 'Speaking Panel',
      date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
      location: 'Independent Bookshop / Livestream',
      description: 'An evening talk on writing, research, and connecting with readers.',
      imageUrl: FALLBACK_ACTIVITY_IMG,
    });
  };

  const handleFormSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    onSaveActivity({
      ...editingItem,
      title: editingItem.title.trim() || 'Untitled Activity',
      imageUrl: editingItem.imageUrl.trim() || FALLBACK_ACTIVITY_IMG,
    });
    setEditingItem(null);
  };

  return (
    <section id="activities" className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
      <div className="space-y-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200/80 pb-6">
          <div className="max-w-2xl space-y-2">
            <EditableText
              value={pageCopy.activitiesKicker || 'Appearances & Talks'}
              onSave={(next) => onUpdatePageCopy?.('activitiesKicker', next)}
              isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
              as="span"
              className="text-xs uppercase tracking-[0.2em] font-medium text-stone-400 inline-block"
              ariaLabel="Activities kicker"
            />
            <EditableText
              value={pageCopy.activitiesHeading || 'Activities, Panels & Workshops'}
              onSave={(next) => onUpdatePageCopy?.('activitiesHeading', next)}
              isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
              as="h1"
              className="font-editorial text-3xl sm:text-4xl text-stone-900 font-normal tracking-tight"
              ariaLabel="Activities heading"
            />
            <EditableText
              value={
                pageCopy.activitiesSubtext ||
                'Recent speaking engagements, campus STEM lectures, bookstore conversations, and international reader events.'
              }
              onSave={(next) => onUpdatePageCopy?.('activitiesSubtext', next)}
              isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
              multiline
              as="p"
              className="text-sm text-stone-600 leading-relaxed"
              ariaLabel="Activities subtitle"
            />
          </div>

          {isEditMode && (
            <button
              type="button"
              onClick={handleOpenNew}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 px-4 py-2 bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Activity</span>
            </button>
          )}
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-6 text-xs uppercase tracking-wider font-medium text-stone-400">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`py-1 border-b transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'border-stone-900 text-stone-900 font-semibold'
                  : 'border-transparent hover:text-stone-700'
              }`}
            >
              {cat === 'all' ? `All Activities (${activities.length})` : cat}
            </button>
          ))}
        </div>

        {/* Editorial Timeline Rows */}
        <div className="space-y-10">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="relative grid grid-cols-1 md:grid-cols-12 gap-8 items-center border-b border-stone-200/70 pb-10 last:border-b-0"
            >
              {isEditMode && (
                <div className="absolute top-0 right-0 flex items-center gap-1.5 z-10">
                  <button
                    type="button"
                    onClick={() => setEditingItem({ ...item })}
                    className="p-1.5 bg-white border border-stone-200 text-stone-700 hover:text-stone-950 cursor-pointer"
                    title="Edit activity"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingItem(item)}
                    className="p-1.5 bg-white border border-stone-200 text-stone-700 hover:text-red-700 cursor-pointer"
                    title="Delete activity"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="md:col-span-5 aspect-16/10 overflow-hidden bg-stone-100 border border-stone-200/70">
                <EditableImage
                  src={item.imageUrl || FALLBACK_ACTIVITY_IMG}
                  fallbackSrc={FALLBACK_ACTIVITY_IMG}
                  alt={item.title}
                  isEditMode={isEditMode}
                  onSave={(nextUrl) => onSaveActivity({ ...item, imageUrl: nextUrl })}
                  label="Activity Photo"
                />
              </div>

              <div className="md:col-span-7 space-y-3 pr-8">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] uppercase tracking-wider text-stone-400 font-medium">
                  <EditableText
                    value={item.category}
                    onSave={(next) => onSaveActivity({ ...item, category: next })}
                    isEditMode={isEditMode}
                    as="span"
                    className="text-stone-700"
                    ariaLabel="Activity category"
                  />
                  <span className="text-stone-300" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    <EditableText
                      value={item.date}
                      onSave={(next) => onSaveActivity({ ...item, date: next })}
                      isEditMode={isEditMode}
                      as="span"
                      ariaLabel="Activity date"
                    />
                  </span>
                  <span className="text-stone-300" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    <EditableText
                      value={item.location}
                      onSave={(next) => onSaveActivity({ ...item, location: next })}
                      isEditMode={isEditMode}
                      as="span"
                      ariaLabel="Activity location"
                    />
                  </span>
                </div>

                <EditableText
                  value={item.title}
                  onSave={(next) => onSaveActivity({ ...item, title: next })}
                  isEditMode={isEditMode}
                  as="h2"
                  className="font-editorial text-2xl text-stone-900 leading-snug"
                  ariaLabel="Activity title"
                />

                <EditableText
                  value={item.description}
                  onSave={(next) => onSaveActivity({ ...item, description: next })}
                  isEditMode={isEditMode}
                  multiline
                  as="p"
                  className="text-sm text-stone-600 leading-relaxed"
                  ariaLabel="Activity description"
                />
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Activity Editor Modal */}
      {editingItem && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingItem(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white w-full max-w-xl border border-stone-200 shadow-2xl p-6 max-h-[90vh] overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-editorial text-lg text-stone-900">Edit Activity</h3>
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
                <label className="block font-medium text-stone-700 mb-1">Activity / Event Title</label>
                <input
                  type="text"
                  required
                  value={editingItem.title}
                  onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Category</label>
                  <input
                    type="text"
                    value={editingItem.category}
                    onChange={(e) => setEditingItem({ ...editingItem, category: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Date</label>
                  <input
                    type="text"
                    value={editingItem.date}
                    onChange={(e) => setEditingItem({ ...editingItem, date: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Location</label>
                  <input
                    type="text"
                    value={editingItem.location}
                    onChange={(e) => setEditingItem({ ...editingItem, location: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Image URL</label>
                  <input
                    type="text"
                    value={editingItem.imageUrl}
                    onChange={(e) => setEditingItem({ ...editingItem, imageUrl: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900 font-mono text-[11px]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-stone-700 mb-1">Description</label>
                <textarea
                  rows={4}
                  value={editingItem.description}
                  onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>

              <div className="pt-3 border-t border-stone-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 border border-stone-200 text-stone-600 hover:text-stone-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-stone-900 text-white font-medium hover:bg-stone-800 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Activity</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deletingItem)}
        title="Delete Activity"
        message={`Are you sure you want to delete "${deletingItem?.title}"?`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (deletingItem) onDeleteActivity(deletingItem.id);
        }}
        onCancel={() => setDeletingItem(null)}
      />
    </section>
  );
};
