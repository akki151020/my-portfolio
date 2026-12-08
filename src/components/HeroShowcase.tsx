import React, { useState } from 'react';
import { HeroConfig, AuthorProfile, PageId, HeroStat } from '../types';
import { DEFAULT_SITE_URL, getPagePath } from '../utils/seoData';
import { ArrowRight, Edit3, Plus, Trash2, Save, X } from 'lucide-react';
import { EditableText } from './EditableText';
import { EditableImage, ImageSaveMetadata } from './EditableImage';
import { buildHeroImageAlt, deriveMetadataFromUpload } from '../utils/imageAlt';
import { resolveImageSrc } from '../utils/imageUpload';
import { DEFAULT_AUTHOR_PORTRAIT_URL } from '../utils/authorData';

interface HeroShowcaseProps {
  hero: HeroConfig;
  author: AuthorProfile;
  isEditMode: boolean;
  onNavigate: (page: PageId) => void;
  onUpdateHero: (updates: Partial<HeroConfig>) => void;
}

const FALLBACK_PORTRAIT = DEFAULT_AUTHOR_PORTRAIT_URL;

export const HeroShowcase: React.FC<HeroShowcaseProps> = ({
  hero,
  author,
  isEditMode,
  onNavigate,
  onUpdateHero,
}) => {
  const [isEditingHero, setIsEditingHero] = useState(false);
  const [draft, setDraft] = useState<HeroConfig>(hero);

  const openEditor = () => {
    setDraft({
      ...hero,
      stats: hero.stats.map((s) => ({ ...s })),
    });
    setIsEditingHero(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateHero(draft);
    setIsEditingHero(false);
  };

  const handleStatChange = (id: string, field: keyof HeroStat, value: string) => {
    setDraft((prev) => ({
      ...prev,
      stats: prev.stats.map((st) => (st.id === id ? { ...st, [field]: value } : st)),
    }));
  };

  const handleAddStat = () => {
    setDraft((prev) => ({
      ...prev,
      stats: [...prev.stats, { id: 'stat-' + Date.now(), value: '10+', label: 'New Milestone' }],
    }));
  };

  const handleRemoveStat = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      stats: prev.stats.filter((st) => st.id !== id),
    }));
  };

  const pageOptions: Array<{ value: PageId; label: string }> = [
    { value: 'books', label: 'Books' },
    { value: 'about', label: 'About' },
    { value: 'gallery', label: 'Gallery' },
    { value: 'blogs', label: 'Blogs' },
    { value: 'home', label: 'Home' },
  ];

  const activeHeroImage = resolveImageSrc(hero.heroImage, FALLBACK_PORTRAIT) || FALLBACK_PORTRAIT;
  const heroAlt = buildHeroImageAlt({
    authorName: author.name,
    heroImageCaption: hero.heroImageCaption,
    authorPhotoCaption: author.photoCaption,
    heroImage: activeHeroImage,
    heroImageFileName: hero.heroImageFileName,
    subtitle: author.subtitle,
  });

  const handleHeroImageMetadataSave = (meta: ImageSaveMetadata) => {
    const nextUpdates: Partial<HeroConfig> = {
      heroImage: meta.url,
      heroImageFileName: meta.fileName,
    };
    if (!hero.heroImageCaption?.trim() && meta.fileName) {
      const derived = deriveMetadataFromUpload(
        { name: meta.fileName, lastModified: meta.lastModified },
        author.name
      );
      if (derived.fileLabel) {
        nextUpdates.heroImageCaption = derived.suggestedCaption;
      }
    }
    onUpdateHero(nextUpdates);
  };

  return (
    <section className="pt-10 pb-14 sm:pt-16 sm:pb-20 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto border-b border-stone-200/70 relative">
      {isEditMode && (
        <div className="mb-6 flex justify-end">
          <button
            type="button"
            onClick={openEditor}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 transition-colors cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Hero & Metrics</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        {/* Left: Editorial Hero Typography & CTAs */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex items-center gap-3">
            <span
              className="inline-block w-8 h-0.5 shrink-0"
              style={{ backgroundColor: author.accentColor || '#DF6C81' }}
              aria-hidden="true"
            />
            <EditableText
              value={hero.kicker}
              onSave={(next) => onUpdateHero({ kicker: next })}
              isEditMode={isEditMode}
              as="span"
              className="text-[11px] uppercase tracking-[0.22em] font-medium text-stone-600"
              ariaLabel="Hero kicker"
            />
          </div>

          <EditableText
            value={hero.headline}
            onSave={(next) => onUpdateHero({ headline: next })}
            isEditMode={isEditMode}
            multiline
            as="h1"
            className="font-editorial text-4xl sm:text-5xl lg:text-[54px] text-stone-900 font-normal leading-[1.08] tracking-tight"
            inputClassName="font-editorial text-2xl sm:text-3xl"
            ariaLabel="Hero headline"
          />

          <EditableText
            value={hero.subheadline}
            onSave={(next) => onUpdateHero({ subheadline: next })}
            isEditMode={isEditMode}
            multiline
            as="p"
            className="text-sm sm:text-base text-stone-600 leading-relaxed max-w-xl"
            ariaLabel="Hero subheadline"
          />

          <div className="pt-2 flex flex-wrap items-center gap-4">
            <a
              href={getPagePath(hero.primaryCtaPage)}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                onNavigate(hero.primaryCtaPage);
              }}
              className="px-6 py-3 bg-stone-900 text-white text-xs uppercase tracking-[0.16em] font-medium hover:bg-stone-800 transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <EditableText
                value={hero.primaryCtaLabel}
                onSave={(next) => onUpdateHero({ primaryCtaLabel: next })}
                isEditMode={isEditMode}
                as="span"
                ariaLabel="Primary CTA label"
              />
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </a>

            <a
              href={getPagePath(hero.secondaryCtaPage)}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                onNavigate(hero.secondaryCtaPage);
              }}
              className="px-6 py-3 min-h-[44px] border border-stone-300 text-stone-800 text-xs uppercase tracking-[0.16em] font-medium hover:border-stone-900 hover:text-stone-950 transition-colors inline-flex items-center cursor-pointer"
            >
              <EditableText
                value={hero.secondaryCtaLabel}
                onSave={(next) => onUpdateHero({ secondaryCtaLabel: next })}
                isEditMode={isEditMode}
                as="span"
                ariaLabel="Secondary CTA label"
              />
            </a>
          </div>

          {/* 4-Column Impact Metrics Row */}
          {((hero.stats && hero.stats.length > 0) || isEditMode) && (
            <div className="pt-8 mt-8 border-t border-stone-200/80 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
                {(hero.stats || []).map((stat) => (
                  <div key={stat.id} className="space-y-1 min-w-0 relative group/stat">
                    {isEditMode && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateHero({
                            stats: hero.stats.filter((s) => s.id !== stat.id),
                          })
                        }
                        aria-label={`Remove stat ${stat.label}`}
                        title="Remove metric"
                        className="absolute -top-1 right-0 p-0.5 text-stone-600 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                    <EditableText
                      value={stat.value}
                      onSave={(next) =>
                        onUpdateHero({
                          stats: hero.stats.map((s) => (s.id === stat.id ? { ...s, value: next } : s)),
                        })
                      }
                      isEditMode={isEditMode}
                      as="div"
                      className={`font-editorial text-stone-900 font-normal leading-tight break-words pr-4 ${
                        stat.value.length > 10
                          ? 'text-lg sm:text-xl'
                          : stat.value.length > 6
                          ? 'text-xl sm:text-2xl'
                          : 'text-2xl sm:text-3xl'
                      }`}
                      ariaLabel="Stat value"
                    />
                    <EditableText
                      value={stat.label}
                      onSave={(next) =>
                        onUpdateHero({
                          stats: hero.stats.map((s) => (s.id === stat.id ? { ...s, label: next } : s)),
                        })
                      }
                      isEditMode={isEditMode}
                      as="div"
                      className="text-[11px] uppercase tracking-wider text-stone-600"
                      ariaLabel="Stat label"
                    />
                  </div>
                ))}
              </div>
              {isEditMode && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateHero({
                      stats: [
                        ...(hero.stats || []),
                        { id: 'stat-' + Date.now(), value: '10+', label: 'New Milestone' },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-medium cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Counter</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right: Clean Asymmetric Author Frame with Schema.org ImageObject Metadata */}
        <div className="lg:col-span-5">
          <figure
            itemScope
            itemType="https://schema.org/ImageObject"
            className="max-w-sm mx-auto lg:ml-auto space-y-2.5"
          >
            <meta
              itemProp="contentUrl"
              content={
                /^https?:\/\//i.test(activeHeroImage)
                  ? activeHeroImage
                  : `${DEFAULT_SITE_URL}${activeHeroImage.startsWith('/') ? '' : '/'}${activeHeroImage}`
              }
            />
            <meta
              itemProp="url"
              content={
                /^https?:\/\//i.test(activeHeroImage)
                  ? activeHeroImage
                  : `${DEFAULT_SITE_URL}${activeHeroImage.startsWith('/') ? '' : '/'}${activeHeroImage}`
              }
            />
            <meta itemProp="name" content={`${author.name} Official Portrait`} />
            <meta itemProp="caption" content={hero.heroImageCaption || heroAlt} />
            <meta itemProp="description" content={heroAlt} />
            <meta itemProp="creditText" content={author.name} />
            <meta itemProp="copyrightNotice" content={`© ${new Date().getFullYear()} ${author.name}`} />
            <link itemProp="license" href={`${DEFAULT_SITE_URL}/terms`} />
            <link itemProp="acquireLicensePage" href={`${DEFAULT_SITE_URL}/terms`} />
            <span itemProp="creator" itemScope itemType="https://schema.org/Person">
              <meta itemProp="name" content={author.name} />
            </span>
            <span itemProp="author" itemScope itemType="https://schema.org/Person">
              <meta itemProp="name" content={author.name} />
            </span>
            <div className="aspect-4/5 overflow-hidden bg-stone-100 border border-stone-200/80">
              <EditableImage
                src={activeHeroImage}
                fallbackSrc={FALLBACK_PORTRAIT}
                alt={heroAlt}
                itemProp="thumbnailUrl"
                loading="eager"
                decoding="sync"
                fetchPriority="high"
                targetWidth={640}
                responsiveWidths={[480, 640, 800]}
                sizes="(max-width: 1023px) 92vw, 384px"
                width={640}
                height={800}
                className="w-full h-full object-cover object-top"
                isEditMode={isEditMode}
                onSave={(nextUrl) => onUpdateHero({ heroImage: nextUrl })}
                onSaveMetadata={handleHeroImageMetadataSave}
                label="Hero Portrait"
              />
            </div>
            {(hero.heroImageCaption || isEditMode) && (
              <figcaption>
                <EditableText
                  value={hero.heroImageCaption || ''}
                  onSave={(next) => onUpdateHero({ heroImageCaption: next })}
                  isEditMode={isEditMode}
                  as="p"
                  placeholder="Add portrait caption"
                  className="text-[11px] text-stone-600 tracking-wide"
                  ariaLabel="Hero portrait caption"
                />
              </figcaption>
            )}
          </figure>
        </div>
      </div>

      {/* Hero & Stats Editor Modal */}
      {isEditingHero && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsEditingHero(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white w-full max-w-2xl border border-stone-200 shadow-2xl p-6 max-h-[90vh] overflow-y-auto space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-editorial text-xl text-stone-900">Edit Hero Banner & Impact Metrics</h3>
              <button
                type="button"
                onClick={() => setIsEditingHero(false)}
                className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-stone-700 mb-1">Top Kicker Label</label>
                <input
                  type="text"
                  value={draft.kicker}
                  onChange={(e) => setDraft({ ...draft, kicker: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>

              <div>
                <label className="block font-medium text-stone-700 mb-1">Hero Headline</label>
                <input
                  type="text"
                  value={draft.headline}
                  onChange={(e) => setDraft({ ...draft, headline: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900 font-editorial text-base"
                />
              </div>

              <div>
                <label className="block font-medium text-stone-700 mb-1">Subheadline</label>
                <textarea
                  rows={3}
                  value={draft.subheadline}
                  onChange={(e) => setDraft({ ...draft, subheadline: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Primary Button Label</label>
                  <input
                    type="text"
                    value={draft.primaryCtaLabel}
                    onChange={(e) => setDraft({ ...draft, primaryCtaLabel: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Primary Button Destination</label>
                  <select
                    value={draft.primaryCtaPage}
                    onChange={(e) => setDraft({ ...draft, primaryCtaPage: e.target.value as PageId })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  >
                    {pageOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Secondary Button Label</label>
                  <input
                    type="text"
                    value={draft.secondaryCtaLabel}
                    onChange={(e) => setDraft({ ...draft, secondaryCtaLabel: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Secondary Button Destination</label>
                  <select
                    value={draft.secondaryCtaPage}
                    onChange={(e) => setDraft({ ...draft, secondaryCtaPage: e.target.value as PageId })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  >
                    {pageOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Hero Image URL</label>
                  <input
                    type="text"
                    value={draft.heroImage}
                    onChange={(e) => setDraft({ ...draft, heroImage: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900 font-mono text-[11px]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Image Caption</label>
                  <input
                    type="text"
                    value={draft.heroImageCaption || ''}
                    onChange={(e) => setDraft({ ...draft, heroImageCaption: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
              </div>

              {/* Impact Stats */}
              <div className="pt-3 border-t border-stone-100 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="font-semibold uppercase tracking-wider text-stone-700 text-[11px]">
                    Impact Numbers (Home Counters)
                  </label>
                  <button
                    type="button"
                    onClick={handleAddStat}
                    className="inline-flex items-center gap-1 text-stone-800 hover:text-stone-950 font-medium underline underline-offset-4 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Counter</span>
                  </button>
                </div>
                <div className="space-y-2">
                  {draft.stats.map((st) => (
                    <div key={st.id} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={st.value}
                        onChange={(e) => handleStatChange(st.id, 'value', e.target.value)}
                        placeholder="4M+"
                        className="w-28 px-2.5 py-1.5 bg-stone-50 border border-stone-200 text-stone-900 font-semibold"
                      />
                      <input
                        type="text"
                        value={st.label}
                        onChange={(e) => handleStatChange(st.id, 'label', e.target.value)}
                        placeholder="Metric label"
                        className="flex-1 px-2.5 py-1.5 bg-stone-50 border border-stone-200 text-stone-900"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveStat(st.id)}
                        className="p-1.5 text-stone-400 hover:text-red-600 cursor-pointer"
                        title="Remove metric"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-stone-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditingHero(false)}
                  className="px-4 py-2 border border-stone-200 text-stone-600 hover:text-stone-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-stone-900 text-white font-medium hover:bg-stone-800 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Hero</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
