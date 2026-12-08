import React, { useState, useMemo } from 'react';
import { CampaignItem } from '../types';
import { Plus, Edit, Trash2, ArrowRight, ExternalLink, Search, X, Save } from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';
import { EditableText } from './EditableText';
import { EditableImage } from './EditableImage';

interface CampaignsPageProps {
  campaigns: CampaignItem[];
  isEditMode: boolean;
  onSaveCampaign: (item: CampaignItem) => void;
  onDeleteCampaign: (id: string) => void;
  pageCopy?: Record<string, string>;
  onUpdatePageCopy?: (key: string, value: string) => void;
}

const FALLBACK_CAMPAIGN_IMG = '/src/assets/images/campaign_stem_literacy_1795781239631.jpg';

export const CampaignsPage: React.FC<CampaignsPageProps> = ({
  campaigns,
  isEditMode,
  onSaveCampaign,
  onDeleteCampaign,
  pageCopy = {},
  onUpdatePageCopy,
}) => {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [readingItem, setReadingItem] = useState<CampaignItem | null>(null);
  const [editingItem, setEditingItem] = useState<CampaignItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<CampaignItem | null>(null);

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(campaigns.map((c) => c.category)))],
    [campaigns]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return campaigns.filter((c) => {
      if (selectedCategory !== 'all' && c.category !== selectedCategory) return false;
      if (q && !c.title.toLowerCase().includes(q) && !c.summary.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [campaigns, selectedCategory, searchQuery]);

  const handleOpenNew = () => {
    setEditingItem({
      id: 'camp-' + Date.now(),
      title: 'New Literary Initiative',
      category: 'Youth Literacy',
      year: new Date().getFullYear().toString(),
      status: 'Active',
      summary: 'Concise overview of this campaign and who it serves.',
      description: 'Full description of goals, milestones, and how readers or partners can participate.',
      imageUrl: FALLBACK_CAMPAIGN_IMG,
      impactStat: '500+ books shared',
      linkUrl: '',
      linkLabel: 'Learn More',
    });
  };

  const handleFormSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    onSaveCampaign({
      ...editingItem,
      title: editingItem.title.trim() || 'Untitled Campaign',
      imageUrl: editingItem.imageUrl.trim() || FALLBACK_CAMPAIGN_IMG,
    });
    setEditingItem(null);
  };

  return (
    <section id="campaigns" className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
      <div className="space-y-12">
        {/* Editorial Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200/80 pb-6">
          <div className="max-w-2xl space-y-2">
            <EditableText
              value={pageCopy.campaignsKicker || 'Advocacy & Community'}
              onSave={(next) => onUpdatePageCopy?.('campaignsKicker', next)}
              isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
              as="span"
              className="text-xs uppercase tracking-[0.2em] font-medium text-stone-600 inline-block"
              ariaLabel="Campaigns kicker"
            />
            <EditableText
              value={pageCopy.campaignsHeading || 'Campaigns & Initiatives'}
              onSave={(next) => onUpdatePageCopy?.('campaignsHeading', next)}
              isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
              as="h1"
              className="font-editorial text-3xl sm:text-4xl text-stone-900 font-normal tracking-tight"
              ariaLabel="Campaigns heading"
            />
            <EditableText
              value={
                pageCopy.campaignsSubtext ||
                'Author-led literacy initiatives, independent bookstore collaborations, and mentorship programs supporting women in science and debut writers.'
              }
              onSave={(next) => onUpdatePageCopy?.('campaignsSubtext', next)}
              isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
              multiline
              as="p"
              className="text-sm text-stone-600 leading-relaxed"
              ariaLabel="Campaigns subtitle"
            />
          </div>

          {isEditMode && (
            <button
              type="button"
              onClick={handleOpenNew}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 px-4 py-2 bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Campaign</span>
            </button>
          )}
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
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
                {cat === 'all' ? `All (${campaigns.length})` : cat}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search campaigns..."
              className="w-full pl-8 pr-3 py-1 text-xs bg-transparent border-b border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-hidden focus:border-stone-900"
            />
          </div>
        </div>

        {/* Campaigns Editorial Grid */}
        {filtered.length === 0 ? (
          <div className="py-16 text-center border border-dashed border-stone-200 text-stone-500 text-sm">
            No campaigns match your filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="group relative flex flex-col justify-between border border-stone-200/80 bg-white hover:border-stone-400 transition-colors"
              >
                {isEditMode && (
                  <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingItem({ ...item })}
                      className="p-1.5 bg-white/95 border border-stone-200 text-stone-700 hover:text-stone-950 shadow-xs cursor-pointer"
                      title="Edit campaign"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingItem(item)}
                      className="p-1.5 bg-white/95 border border-stone-200 text-stone-700 hover:text-red-700 shadow-xs cursor-pointer"
                      title="Delete campaign"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div>
                  <div className="aspect-16/10 w-full overflow-hidden bg-stone-100">
                    <EditableImage
                      src={item.imageUrl || FALLBACK_CAMPAIGN_IMG}
                      fallbackSrc={FALLBACK_CAMPAIGN_IMG}
                      alt={item.title}
                      isEditMode={isEditMode}
                      onSave={(nextUrl) => onSaveCampaign({ ...item, imageUrl: nextUrl })}
                      onReaderClick={() => setReadingItem(item)}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      label="Campaign Image"
                    />
                  </div>

                  <div className="p-6 space-y-3">
                    <div className="text-[11px] uppercase tracking-wider text-stone-400 font-medium flex flex-wrap items-center gap-1.5">
                      <EditableText
                        value={item.category}
                        onSave={(next) => onSaveCampaign({ ...item, category: next })}
                        isEditMode={isEditMode}
                        as="span"
                        ariaLabel="Campaign category"
                      />
                      <span className="text-stone-300" aria-hidden="true">·</span>
                      <span>{item.status}</span>
                      <span className="text-stone-300" aria-hidden="true">·</span>
                      <EditableText
                        value={item.year}
                        onSave={(next) => onSaveCampaign({ ...item, year: next })}
                        isEditMode={isEditMode}
                        as="span"
                        ariaLabel="Campaign year"
                      />
                    </div>

                    {isEditMode ? (
                      <EditableText
                        value={item.title}
                        onSave={(next) => onSaveCampaign({ ...item, title: next })}
                        isEditMode={isEditMode}
                        as="h2"
                        className="font-editorial text-xl text-stone-900 leading-snug"
                        ariaLabel="Campaign title"
                      />
                    ) : (
                      <h2
                        onClick={() => setReadingItem(item)}
                        className="font-editorial text-xl text-stone-900 group-hover:text-stone-600 transition-colors leading-snug cursor-pointer"
                      >
                        {item.title}
                      </h2>
                    )}

                    <EditableText
                      value={item.summary}
                      onSave={(next) => onSaveCampaign({ ...item, summary: next })}
                      isEditMode={isEditMode}
                      multiline
                      as="p"
                      className="text-xs text-stone-600 leading-relaxed line-clamp-3"
                      ariaLabel="Campaign summary"
                    />
                  </div>
                </div>

                <div className="px-6 pb-6 pt-3 border-t border-stone-100 flex items-center justify-between gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => setReadingItem(item)}
                    className="text-stone-900 hover:text-stone-500 font-medium underline underline-offset-4 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Read details</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>

                  {(item.impactStat || isEditMode) && (
                    <EditableText
                      value={item.impactStat || ''}
                      onSave={(next) => onSaveCampaign({ ...item, impactStat: next })}
                      isEditMode={isEditMode}
                      as="span"
                      placeholder="Add impact highlight"
                      className="text-[11px] text-stone-500 truncate"
                      ariaLabel="Campaign impact stat"
                    />
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Campaign Reader Modal */}
      {readingItem && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setReadingItem(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white w-full max-w-2xl border border-stone-200 shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="aspect-16/9 w-full bg-stone-100 overflow-hidden relative">
              <EditableImage
                src={readingItem.imageUrl || FALLBACK_CAMPAIGN_IMG}
                fallbackSrc={FALLBACK_CAMPAIGN_IMG}
                alt={readingItem.title}
                isEditMode={isEditMode}
                onSave={(nextUrl) => {
                  const updated = { ...readingItem, imageUrl: nextUrl };
                  setReadingItem(updated);
                  onSaveCampaign(updated);
                }}
                label="Campaign Image"
              />
              <button
                type="button"
                onClick={() => setReadingItem(null)}
                className="absolute top-3 right-3 z-10 p-1.5 bg-white/90 text-stone-700 hover:text-stone-950 cursor-pointer"
                aria-label="Close campaign modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-4">
              <div className="text-[11px] uppercase tracking-wider text-stone-400 font-medium">
                <span>{readingItem.category}</span>
                <span className="mx-1.5 text-stone-300" aria-hidden="true">·</span>
                <span>{readingItem.status}</span>
                <span className="mx-1.5 text-stone-300" aria-hidden="true">·</span>
                <span>{readingItem.year}</span>
              </div>

              <EditableText
                value={readingItem.title}
                onSave={(next) => {
                  const updated = { ...readingItem, title: next };
                  setReadingItem(updated);
                  onSaveCampaign(updated);
                }}
                isEditMode={isEditMode}
                as="h3"
                className="font-editorial text-2xl sm:text-3xl text-stone-900"
                ariaLabel="Campaign modal title"
              />

              {readingItem.impactStat && (
                <p className="text-xs font-medium uppercase tracking-wider text-stone-700 py-2 border-y border-stone-100">
                  Impact: {readingItem.impactStat}
                </p>
              )}

              <EditableText
                value={readingItem.description}
                onSave={(next) => {
                  const updated = { ...readingItem, description: next };
                  setReadingItem(updated);
                  onSaveCampaign(updated);
                }}
                isEditMode={isEditMode}
                multiline
                as="p"
                className="text-sm text-stone-700 leading-relaxed whitespace-pre-line"
                ariaLabel="Campaign full description"
              />

              <div className="pt-4 border-t border-stone-100 flex items-center justify-between">
                {readingItem.linkUrl ? (
                  <a
                    href={readingItem.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-900 underline underline-offset-4 hover:text-stone-600"
                  >
                    <span>{readingItem.linkLabel || 'Visit Initiative'}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <span />
                )}

                <button
                  type="button"
                  onClick={() => setReadingItem(null)}
                  className="px-4 py-1.5 bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Campaign Editor Modal */}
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
              <h3 className="font-editorial text-lg text-stone-900">Edit Campaign</h3>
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
                <label className="block font-medium text-stone-700 mb-1">Campaign Title</label>
                <input
                  type="text"
                  required
                  value={editingItem.title}
                  onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                  <label className="block font-medium text-stone-700 mb-1">Year</label>
                  <input
                    type="text"
                    value={editingItem.year}
                    onChange={(e) => setEditingItem({ ...editingItem, year: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Status</label>
                  <select
                    value={editingItem.status}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        status: e.target.value as CampaignItem['status'],
                      })
                    }
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  >
                    <option value="Active">Active</option>
                    <option value="Ongoing">Ongoing</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-stone-700 mb-1">Card Summary</label>
                <textarea
                  rows={2}
                  value={editingItem.summary}
                  onChange={(e) => setEditingItem({ ...editingItem, summary: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>

              <div>
                <label className="block font-medium text-stone-700 mb-1">Full Description</label>
                <textarea
                  rows={4}
                  value={editingItem.description}
                  onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Impact Highlight</label>
                  <input
                    type="text"
                    value={editingItem.impactStat || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, impactStat: e.target.value })}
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-stone-700 mb-1">External Link URL (Optional)</label>
                  <input
                    type="text"
                    value={editingItem.linkUrl || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, linkUrl: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Link Label</label>
                  <input
                    type="text"
                    value={editingItem.linkLabel || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, linkLabel: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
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
                  <span>Save Campaign</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deletingItem)}
        title="Delete Campaign"
        message={`Are you sure you want to delete "${deletingItem?.title}"?`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (deletingItem) onDeleteCampaign(deletingItem.id);
        }}
        onCancel={() => setDeletingItem(null)}
      />
    </section>
  );
};
