import React, { useState, useMemo, useEffect, useRef } from 'react';
import { GalleryItem, PageId } from '../types';
import { DEFAULT_SITE_URL, getPagePath, toIsoDateString } from '../utils/seoData';
import { Plus, Edit, Trash2, ChevronLeft, ChevronRight, X, Save, Upload } from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';
import { EditableText } from './EditableText';
import { EditableImage, ImageSaveMetadata } from './EditableImage';
import { resolveImageSrc } from '../utils/imageUpload';
import { buildGalleryImageAlt, deriveMetadataFromUpload } from '../utils/imageAlt';

interface GalleryPageProps {
  gallery: GalleryItem[];
  authorName?: string;
  isEditMode: boolean;
  onSavePhoto: (item: GalleryItem) => void;
  onDeletePhoto: (id: string) => void;
  onNavigate?: (page: PageId) => void;
  pageCopy?: Record<string, string>;
  onUpdatePageCopy?: (key: string, value: string) => void;
}

const FALLBACK_GALLERY_IMG = '/src/assets/images/gallery_bookstore_signing_1795781238514.jpg';

export const GalleryPage: React.FC<GalleryPageProps> = ({
  gallery,
  authorName = 'Author',
  isEditMode,
  onSavePhoto,
  onDeletePhoto,
  onNavigate,
  pageCopy = {},
  onUpdatePageCopy,
}) => {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [editingItem, setEditingItem] = useState<GalleryItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<GalleryItem | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(gallery.map((g) => g.category)))],
    [gallery]
  );

  const filtered = useMemo(() => {
    if (selectedCategory === 'all') return gallery;
    return gallery.filter((g) => g.category === selectedCategory);
  }, [gallery, selectedCategory]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % filtered.length));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + filtered.length) % filtered.length
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIndex, filtered.length]);

  const handleOpenNew = () => {
    setUploadError(null);
    setEditingItem({
      id: 'gal-' + Date.now(),
      title: `${authorName} — New Photo`,
      category: 'Book Tours',
      date: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      caption: `Official photograph of ${authorName}.`,
      imageUrl: FALLBACK_GALLERY_IMG,
    });
  };

  const buildPhotoUpdateFromMetadata = (item: GalleryItem, meta: ImageSaveMetadata): GalleryItem => {
    const hasGenericTitle =
      !item.title.trim() ||
      item.title.trim().toLowerCase() === 'untitled photo' ||
      item.title.trim().toLowerCase() === `${authorName.toLowerCase()} — new photo`;
    const hasGenericCaption =
      !item.caption.trim() ||
      item.caption.trim().toLowerCase() === `official photograph of ${authorName.toLowerCase()}.`;

    if (!meta.fileName) {
      return { ...item, imageUrl: meta.url, imageFileName: undefined };
    }

    const derived = deriveMetadataFromUpload(
      { name: meta.fileName, lastModified: meta.lastModified },
      authorName
    );
    return {
      ...item,
      imageUrl: meta.url,
      imageFileName: meta.fileName,
      title: hasGenericTitle && derived.fileLabel ? derived.suggestedTitle : item.title,
      caption: hasGenericCaption ? derived.suggestedCaption : item.caption,
      date: item.date || derived.suggestedDate || item.date,
    };
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingItem) return;
    setUploadError(null);
    setIsUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read selected file.'));
        reader.readAsDataURL(file);
      });
      const res = await fetch('/api/upload-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      });
      const json = (await res.json().catch(() => null)) as { url?: string; error?: string } | null;
      if (!res.ok || !json?.url) {
        throw new Error(json?.error || 'Could not upload image.');
      }
      setEditingItem((prev) =>
        prev
          ? buildPhotoUpdateFromMetadata(prev, {
              url: json.url!,
              fileName: file.name,
              mimeType: file.type,
              lastModified: file.lastModified,
            })
          : prev
      );
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleFormSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    onSavePhoto({
      ...editingItem,
      title: editingItem.title.trim() || 'Untitled Photo',
      imageUrl: resolveImageSrc(editingItem.imageUrl, FALLBACK_GALLERY_IMG) || FALLBACK_GALLERY_IMG,
    });
    setEditingItem(null);
  };

  const activeLightboxItem = lightboxIndex !== null ? filtered[lightboxIndex] : null;
  const activeLightboxAlt = activeLightboxItem
    ? buildGalleryImageAlt({
        title: activeLightboxItem.title,
        caption: activeLightboxItem.caption,
        authorName,
        category: activeLightboxItem.category,
        date: activeLightboxItem.date,
        imageUrl: activeLightboxItem.imageUrl || FALLBACK_GALLERY_IMG,
        imageFileName: activeLightboxItem.imageFileName,
      })
    : '';

  return (
    <section
      id="gallery"
      itemScope
      itemType="https://schema.org/ImageGallery"
      className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto"
    >
      <meta itemProp="name" content={`${authorName} Photo Gallery`} />
      <link itemProp="url" href={`${DEFAULT_SITE_URL}/gallery`} />
      <div className="space-y-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200/80 pb-6">
          <div className="max-w-2xl space-y-2">
            <EditableText
              value={pageCopy.galleryKicker || 'Memories & Moments'}
              onSave={(next) => onUpdatePageCopy?.('galleryKicker', next)}
              isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
              as="span"
              className="text-xs uppercase tracking-[0.2em] font-medium text-stone-600 inline-block"
              ariaLabel="Gallery kicker"
            />
            <EditableText
              value={pageCopy.galleryHeading || 'Photo Gallery'}
              onSave={(next) => onUpdatePageCopy?.('galleryHeading', next)}
              isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
              as="h1"
              className="font-editorial text-3xl sm:text-4xl text-stone-900 font-normal tracking-tight"
              ariaLabel="Gallery heading"
            />
            <EditableText
              value={
                pageCopy.gallerySubtext ||
                'Snapshots from bookstore signings, quiet mornings at the writing desk, campus literacy drives, and speaking panels.'
              }
              onSave={(next) => onUpdatePageCopy?.('gallerySubtext', next)}
              isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
              multiline
              as="p"
              className="text-sm text-stone-600 leading-relaxed"
              ariaLabel="Gallery subtitle"
            />
          </div>

          {isEditMode && (
            <button
              type="button"
              onClick={handleOpenNew}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 px-4 py-2 bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Photo</span>
            </button>
          )}
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-6 text-xs uppercase tracking-wider font-medium text-stone-600">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCategory(cat);
                setLightboxIndex(null);
              }}
              className={`py-2 px-1 border-b transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'border-stone-900 text-stone-900 font-semibold'
                  : 'border-transparent hover:text-stone-950'
              }`}
            >
              {cat === 'all' ? `${pageCopy.galleryAllTabLabel || 'All Photos'} (${gallery.length})` : cat}
            </button>
          ))}
        </div>

        {/* Clean Uncluttered Image Grid with Schema.org ImageObject Microdata */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {filtered.map((item, idx) => {
            const safeImgSrc =
              resolveImageSrc(item.imageUrl, FALLBACK_GALLERY_IMG) || FALLBACK_GALLERY_IMG;
            const absoluteImgUrl = /^https?:\/\//i.test(safeImgSrc)
              ? safeImgSrc
              : `${DEFAULT_SITE_URL}${safeImgSrc.startsWith('/') ? '' : '/'}${safeImgSrc}`;
            const isoImgDate = toIsoDateString(item.date);
            const seoAlt = buildGalleryImageAlt({
              title: item.title,
              caption: item.caption,
              authorName,
              category: item.category,
              date: item.date,
              imageUrl: safeImgSrc,
              imageFileName: item.imageFileName,
            });
            return (
              <figure
                key={item.id}
                itemProp="associatedMedia"
                itemScope
                itemType="https://schema.org/ImageObject"
                className="group relative space-y-2.5"
              >
                <meta itemProp="contentUrl" content={absoluteImgUrl} />
                <meta itemProp="url" content={absoluteImgUrl} />
                <meta itemProp="name" content={`${item.title} — ${authorName}`} />
                <meta itemProp="caption" content={item.caption || seoAlt} />
                <meta itemProp="description" content={seoAlt} />
                <meta itemProp="creditText" content={authorName} />
                <meta itemProp="copyrightNotice" content={`© ${new Date().getFullYear()} ${authorName}`} />
                <link itemProp="license" href={`${DEFAULT_SITE_URL}/terms`} />
                <link itemProp="acquireLicensePage" href={`${DEFAULT_SITE_URL}/terms`} />
                <span itemProp="creator" itemScope itemType="https://schema.org/Person">
                  <meta itemProp="name" content={authorName} />
                </span>
                <span itemProp="author" itemScope itemType="https://schema.org/Person">
                  <meta itemProp="name" content={authorName} />
                </span>
                {isoImgDate && <meta itemProp="datePublished" content={isoImgDate} />}

                {isEditMode && (
                  <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setUploadError(null);
                        setEditingItem({ ...item });
                      }}
                      className="p-1.5 bg-white/95 border border-stone-200 text-stone-700 hover:text-stone-950 shadow-xs cursor-pointer"
                      title="Edit photo"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingItem(item)}
                      className="p-1.5 bg-white/95 border border-stone-200 text-stone-700 hover:text-red-700 shadow-xs cursor-pointer"
                      title="Delete photo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div className="aspect-4/3 overflow-hidden bg-stone-100 border border-stone-200/80">
                  <EditableImage
                    src={safeImgSrc}
                    fallbackSrc={FALLBACK_GALLERY_IMG}
                    alt={seoAlt}
                    itemProp="thumbnailUrl"
                    loading="lazy"
                    targetWidth={480}
                    responsiveWidths={[360, 480, 640]}
                    sizes="(max-width: 639px) 92vw, (max-width: 1023px) 45vw, 352px"
                    width={480}
                    height={360}
                    isEditMode={isEditMode}
                    onSave={(nextUrl) => onSavePhoto({ ...item, imageUrl: nextUrl })}
                    onSaveMetadata={(meta) => onSavePhoto(buildPhotoUpdateFromMetadata(item, meta))}
                    onReaderClick={() => setLightboxIndex(idx)}
                    className="w-full h-full object-cover object-top group-hover:scale-[1.02] transition-transform duration-300"
                    label="Gallery Photo"
                  />
                </div>

                <figcaption className="space-y-0.5">
                  <div className="flex items-baseline justify-between gap-3">
                    {isEditMode ? (
                      <EditableText
                        value={item.title}
                        onSave={(next) => onSavePhoto({ ...item, title: next })}
                        isEditMode={isEditMode}
                        as="h2"
                        className="font-editorial text-base text-stone-900"
                        ariaLabel="Photo title"
                      />
                    ) : (
                      <h2 className="font-editorial text-base text-stone-900">
                        <button
                          type="button"
                          onClick={() => setLightboxIndex(idx)}
                          className="py-1 text-left hover:text-stone-600 transition-colors cursor-pointer"
                        >
                          {item.title}
                        </button>
                      </h2>
                    )}
                    <EditableText
                      value={item.date}
                      onSave={(next) => onSavePhoto({ ...item, date: next })}
                      isEditMode={isEditMode}
                      as="span"
                      className="text-[11px] text-stone-600 shrink-0"
                      ariaLabel="Photo date"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-wider text-stone-600">
                    <EditableText
                      value={item.category}
                      onSave={(next) => onSavePhoto({ ...item, category: next })}
                      isEditMode={isEditMode}
                      as="span"
                      className="font-medium text-stone-600"
                      ariaLabel="Photo category"
                    />
                  </div>
                  <EditableText
                    value={item.caption}
                    onSave={(next) => onSavePhoto({ ...item, caption: next })}
                    isEditMode={isEditMode}
                    multiline
                    as="p"
                    className="text-xs text-stone-600 leading-relaxed"
                    ariaLabel="Photo caption"
                  />
                </figcaption>
              </figure>
            );
          })}
        </div>

        {/* Internal Cross-Links for Site Navigation & Crawlers */}
        <nav
          aria-label="Explore more author pages"
          className="pt-6 border-t border-stone-200/80 flex flex-wrap items-center justify-between gap-4 text-xs text-stone-600"
        >
          <span className="uppercase tracking-[0.15em] text-[10px] font-medium text-stone-600">
            Continue Exploring
          </span>
          <div className="flex flex-wrap items-center gap-5 font-medium text-stone-800">
            <a
              href={getPagePath('books')}
              onClick={(e) => {
                if (!onNavigate || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                onNavigate('books');
              }}
              className="py-1.5 inline-flex items-center underline underline-offset-4 decoration-stone-400 hover:decoration-stone-900"
            >
              Browse Published Books &amp; Reviews
            </a>
            <a
              href={getPagePath('blogs')}
              onClick={(e) => {
                if (!onNavigate || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                onNavigate('blogs');
              }}
              className="py-1.5 inline-flex items-center underline underline-offset-4 decoration-stone-400 hover:decoration-stone-900"
            >
              Read Blogs &amp; Book Guides
            </a>
            <a
              href={getPagePath('about')}
              onClick={(e) => {
                if (!onNavigate || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                onNavigate('about');
              }}
              className="py-1.5 inline-flex items-center underline underline-offset-4 decoration-stone-400 hover:decoration-stone-900"
            >
              Author Biography &amp; Credentials
            </a>
          </div>
        </nav>
      </div>

      {/* Lightbox Modal */}
      {activeLightboxItem && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxIndex(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="gallery-lightbox-title"
        >
          <div
            className="bg-white w-full max-w-4xl border border-stone-200 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-16/10 bg-stone-900 flex items-center justify-center">
              <EditableImage
                src={activeLightboxItem.imageUrl || FALLBACK_GALLERY_IMG}
                fallbackSrc={FALLBACK_GALLERY_IMG}
                alt={activeLightboxAlt}
                loading="eager"
                targetWidth={1024}
                responsiveWidths={[640, 800, 1024]}
                sizes="(max-width: 896px) 95vw, 896px"
                isEditMode={isEditMode}
                onSave={(nextUrl) => onSavePhoto({ ...activeLightboxItem, imageUrl: nextUrl })}
                onSaveMetadata={(meta) =>
                  onSavePhoto(buildPhotoUpdateFromMetadata(activeLightboxItem, meta))
                }
                className="w-full h-full object-contain"
                label="Gallery Photo"
              />
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                className="absolute top-3 right-3 p-2 bg-white/90 text-stone-800 hover:bg-white cursor-pointer"
                aria-label="Close lightbox"
              >
                <X className="w-4 h-4" />
              </button>
              {filtered.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((lightboxIndex - 1 + filtered.length) % filtered.length)
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2 bg-white/90 text-stone-800 hover:bg-white cursor-pointer"
                    aria-label="Previous photo"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxIndex((lightboxIndex + 1) % filtered.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-white/90 text-stone-800 hover:bg-white cursor-pointer"
                    aria-label="Next photo"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white">
              <div className="min-w-0 flex-1 space-y-0.5">
                <EditableText
                  id="gallery-lightbox-title"
                  value={activeLightboxItem.title}
                  onSave={(next) => onSavePhoto({ ...activeLightboxItem, title: next })}
                  isEditMode={isEditMode}
                  as="h2"
                  className="font-editorial text-lg text-stone-900"
                  ariaLabel="Lightbox photo title"
                />
                <EditableText
                  value={activeLightboxItem.caption}
                  onSave={(next) => onSavePhoto({ ...activeLightboxItem, caption: next })}
                  isEditMode={isEditMode}
                  multiline
                  as="p"
                  className="text-xs text-stone-600"
                  ariaLabel="Lightbox photo caption"
                />
              </div>
              <div className="text-[11px] uppercase tracking-wider text-stone-600 shrink-0 flex items-center gap-1.5">
                <EditableText
                  value={activeLightboxItem.category}
                  onSave={(next) => onSavePhoto({ ...activeLightboxItem, category: next })}
                  isEditMode={isEditMode}
                  as="span"
                  ariaLabel="Lightbox photo category"
                />
                <span aria-hidden="true">·</span>
                <EditableText
                  value={activeLightboxItem.date}
                  onSave={(next) => onSavePhoto({ ...activeLightboxItem, date: next })}
                  isEditMode={isEditMode}
                  as="span"
                  ariaLabel="Lightbox photo date"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Photo Editor Modal */}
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
              <h3 className="font-editorial text-lg text-stone-900">Edit Gallery Photo</h3>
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
                <label className="block font-medium text-stone-700 mb-1">Photo Title</label>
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

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-medium text-stone-700">Image URL or Upload</label>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-800 text-[11px] font-medium cursor-pointer disabled:opacity-50"
                  >
                    <Upload className="w-3 h-3" />
                    <span>{isUploading ? 'Uploading...' : 'Upload Photo'}</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleUploadFile}
                    className="hidden"
                  />
                </div>
                <input
                  type="text"
                  value={editingItem.imageUrl}
                  onChange={(e) => setEditingItem({ ...editingItem, imageUrl: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900 font-mono text-[11px]"
                />
                {uploadError && <p className="text-[11px] text-red-700 mt-1">{uploadError}</p>}
              </div>

              <div>
                <label className="block font-medium text-stone-700 mb-1">Caption</label>
                <textarea
                  rows={3}
                  value={editingItem.caption}
                  onChange={(e) => setEditingItem({ ...editingItem, caption: e.target.value })}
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
                  <span>Save Photo</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deletingItem)}
        title="Delete Gallery Photo"
        message={`Are you sure you want to remove "${deletingItem?.title}" from the gallery?`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (deletingItem) onDeletePhoto(deletingItem.id);
        }}
        onCancel={() => setDeletingItem(null)}
      />
    </section>
  );
};
