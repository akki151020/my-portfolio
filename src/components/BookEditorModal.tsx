import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Book, Category, BuyLink, PraiseQuote, ReaderReview } from '../types';
import { syncBookEditionFields, getBookRatingSummary } from '../utils/authorData';
import { resolveImageSrc } from '../utils/imageUpload';
import { X, Plus, Trash2, Upload, Save, Star, Search } from 'lucide-react';

interface BookEditorModalProps {
  book: Book;
  categories: Category[];
  isOpen: boolean;
  onClose: () => void;
  onSave: (updated: Book) => void;
  reviews?: ReaderReview[];
  onAddBookReview?: (reviewInput: {
    bookId: string;
    bookTitle: string;
    authorName: string;
    rating: number;
    reviewTitle?: string;
    content: string;
  }) => void;
  onUpdateReview?: (reviewId: string, updates: Partial<ReaderReview>) => void;
  onDeleteReview?: (reviewId: string) => void;
}

const PRESET_COVERS = [
  { label: "Crime / Thriller (Murder Muse)", url: 'https://m.media-amazon.com/images/W/BW_MEDIAX_AVIF_MEASUREMENT_1306696-T4/images/I/711AZlgMywL._SL1500_.jpg' },
  { label: 'Suspense (Whisper Of The Vanishing)', url: 'https://m.media-amazon.com/images/W/BW_MEDIAX_AVIF_MEASUREMENT_1306696-T4/images/I/71CQgged59L._SL1368_.jpg' },
  { label: 'Contemporary Romance (No More Lies)', url: 'https://m.media-amazon.com/images/W/BW_MEDIAX_AVIF_MEASUREMENT_1306696-T4/images/I/81KGYU--YTL._SY522_.jpg' },
  { label: 'Fantasy (The Moonwroth Crown)', url: 'https://m.media-amazon.com/images/W/BW_MEDIAX_AVIF_MEASUREMENT_1306696-T4/images/I/81-fUA6vpkL._SL1500_.jpg' },
];

const COMMON_RETAILERS = ['Amazon', 'Barnes & Noble', 'Kobo', 'Bookshop.org', 'Apple Books', 'Audible'];

function buildInitialBook(book: Book): Book {
  return syncBookEditionFields(book, {});
}

export const BookEditorModal: React.FC<BookEditorModalProps> = ({
  book: initialBook,
  categories,
  isOpen,
  onClose,
  onSave,
  reviews = [],
  onAddBookReview,
  onUpdateReview,
  onDeleteReview,
}) => {
  const [formData, setFormData] = useState<Book>(() => buildInitialBook(initialBook));
  const [synopsisText, setSynopsisText] = useState(initialBook.synopsis.join('\n\n'));
  const [warningsText, setWarningsText] = useState((initialBook.contentWarnings || []).join('\n'));
  const [praiseList, setPraiseList] = useState<PraiseQuote[]>(initialBook.praise || []);
  const [excerptTitle, setExcerptTitle] = useState(initialBook.excerpt?.title || '');
  const [excerptContent, setExcerptContent] = useState(initialBook.excerpt?.content || '');
  const [isUploading, setIsUploading] = useState(false);
  const [showAddReviewForm, setShowAddReviewForm] = useState(false);
  const [newRevAuthor, setNewRevAuthor] = useState('');
  const [newRevRating, setNewRevRating] = useState(5);
  const [newRevHeadline, setNewRevHeadline] = useState('');
  const [newRevContent, setNewRevContent] = useState('');
  const [reviewSearch, setReviewSearch] = useState('');
  const [visibleReviewsCount, setVisibleReviewsCount] = useState(10);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen && initialBook) {
      setFormData(buildInitialBook(initialBook));
      setSynopsisText(initialBook.synopsis.join('\n\n'));
      setWarningsText((initialBook.contentWarnings || []).join('\n'));
      setPraiseList((initialBook.praise || []).map((p) => ({ ...p })));
      setExcerptTitle(initialBook.excerpt?.title || '');
      setExcerptContent(initialBook.excerpt?.content || '');
      setShowAddReviewForm(false);
      setNewRevAuthor('');
      setNewRevRating(5);
      setNewRevHeadline('');
      setNewRevContent('');
      setReviewSearch('');
      setVisibleReviewsCount(10);
    }
  }, [initialBook, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const publisher = formData.publisherInfo || {
    name: '',
    imprint: '',
    parentCompany: '',
    url: '',
    isbn13: formData.isbn || '',
    publicationCity: '',
  };

  const updatePublisherField = (field: keyof typeof publisher, value: string) => {
    setFormData((prev) => syncBookEditionFields(prev, {}, { [field]: value }));
  };

  const handleUploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/upload-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: file.name,
          dataUrl: base64Data,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.url) {
          setFormData((prev) => ({ ...prev, coverImage: json.url }));
          setIsUploading(false);
          return;
        }
      }
      setFormData((prev) => ({ ...prev, coverImage: base64Data }));
    } catch {
      // ignore upload error
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddBuyLink = (retailerName = 'Amazon') => {
    setFormData((prev) => ({
      ...prev,
      buyLinks: [
        ...prev.buyLinks,
        { retailer: retailerName, url: 'https://' + retailerName.toLowerCase().replace(/[^a-z]/g, '') + '.com' },
      ],
    }));
  };

  const handleUpdateBuyLink = (index: number, field: keyof BuyLink, value: string | boolean) => {
    setFormData((prev) => {
      const links = prev.buyLinks.map((link, idx) => {
        if (field === 'isPrimary' && value === true) {
          return { ...link, isPrimary: idx === index };
        }
        return idx === index ? { ...link, [field]: value } : link;
      });
      return { ...prev, buyLinks: links };
    });
  };

  const handleRemoveBuyLink = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      buyLinks: prev.buyLinks.filter((_, i) => i !== index),
    }));
  };

  const handleAddPraise = () => {
    setPraiseList((prev) => [...prev, { quote: 'Compelling and unforgettable.', source: 'Literary Review' }]);
  };

  const handleUpdatePraise = (index: number, field: keyof PraiseQuote, value: string) => {
    setPraiseList((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const handleRemovePraise = (index: number) => {
    setPraiseList((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSynopsis = synopsisText
      .split('\n\n')
      .map((p) => p.trim())
      .filter(Boolean);
    const cleanWarnings = warningsText
      .split('\n')
      .map((w) => w.trim())
      .filter(Boolean);
    const cleanPraise = praiseList
      .map((p) => ({ quote: p.quote.trim(), source: p.source.trim() }))
      .filter((p) => p.quote.length > 0);

    const hasExcerpt = excerptTitle.trim().length > 0 || excerptContent.trim().length > 0;

    const updated: Book = syncBookEditionFields(formData, {
      synopsis: cleanSynopsis.length > 0 ? cleanSynopsis : ['No synopsis provided.'],
      contentWarnings: cleanWarnings,
      praise: cleanPraise,
      excerpt: hasExcerpt
        ? {
            title: excerptTitle.trim() || 'Excerpt',
            content: excerptContent.trim(),
          }
        : undefined,
    });

    onSave(updated);
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[70] bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Edit Book"
    >
      <div
        className="bg-white w-full max-w-3xl rounded-xl shadow-2xl overflow-hidden my-6 border border-stone-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 bg-stone-50">
          <div>
            <h3 className="text-base font-bold text-stone-900 font-editorial">
              {formData.title ? `Edit Book: ${formData.title}` : 'Add New Book'}
            </h3>
            <p className="text-xs text-stone-500">
              Edit title, publisher, imprint, ISBN, release date, cover image, synopsis, praise, and retailer links.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg cursor-pointer"
            aria-label="Close book editor"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 max-h-[80vh] overflow-y-auto space-y-6 text-xs">
          {/* Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-medium text-stone-700 mb-1">Book Title *</label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400"
              />
            </div>
            <div>
              <label className="block font-medium text-stone-700 mb-1">Genre *</label>
              <input
                type="text"
                required
                value={formData.genre}
                onChange={(e) => setFormData({ ...formData, genre: e.target.value })}
                placeholder="e.g. Contemporary Romance, Crime Thriller, Fantasy"
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400"
              />
            </div>
            <div>
              <label className="block font-medium text-stone-700 mb-1">Category *</label>
              <select
                value={formData.categoryId}
                onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-stone-700 mb-1">Series / Universe Subtitle</label>
              <input
                type="text"
                value={formData.series || ''}
                onChange={(e) => setFormData({ ...formData, series: e.target.value })}
                placeholder="e.g. Contemporary Romance · #1"
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400"
              />
            </div>
            <div>
              <label className="block font-medium text-stone-700 mb-1">Format</label>
              <select
                value={formData.format}
                onChange={(e) => setFormData({ ...formData, format: e.target.value as Book['format'] })}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400"
              >
                <option value="novel">Novel (Full Length)</option>
                <option value="novella">Novella (Short Work)</option>
                <option value="audio">Audio Exclusive</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-stone-700 mb-1">Release Date</label>
              <input
                type="text"
                value={formData.releaseDate}
                onChange={(e) => setFormData({ ...formData, releaseDate: e.target.value })}
                placeholder="e.g. September 14, 2021"
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400"
              />
            </div>
          </div>

          {/* Publisher, Imprint & ISBN Metadata */}
          <div className="space-y-3 pt-4 border-t border-stone-200">
            <div>
              <h4 className="font-semibold text-stone-800 uppercase tracking-wider text-[11px]">
                Publisher, Imprint & Edition Details
              </h4>
              <p className="text-[11px] text-stone-500">
                Shown on catalog cards, inside book details, and in Schema.org structured metadata.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-stone-700 mb-1">Publisher Name</label>
                <input
                  type="text"
                  value={publisher.name || ''}
                  onChange={(e) => updatePublisherField('name', e.target.value)}
                  placeholder="e.g. HarperCollins India"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400"
                />
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Imprint</label>
                <input
                  type="text"
                  value={publisher.imprint || ''}
                  onChange={(e) => updatePublisherField('imprint', e.target.value)}
                  placeholder="e.g. HarperFiction India"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400"
                />
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">ISBN / ISBN-13</label>
                <input
                  type="text"
                  value={formData.isbn || ''}
                  onChange={(e) =>
                    setFormData((prev) => syncBookEditionFields(prev, { isbn: e.target.value }))
                  }
                  placeholder="e.g. 978-9334576795"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 font-mono text-[11px] focus:outline-hidden focus:ring-1 focus:ring-stone-400"
                />
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Parent Company</label>
                <input
                  type="text"
                  value={publisher.parentCompany || ''}
                  onChange={(e) => updatePublisherField('parentCompany', e.target.value)}
                  placeholder="e.g. HarperCollins Publishers"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400"
                />
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Publication City</label>
                <input
                  type="text"
                  value={publisher.publicationCity || ''}
                  onChange={(e) => updatePublisherField('publicationCity', e.target.value)}
                  placeholder="e.g. New Delhi"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400"
                />
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Publisher Website URL</label>
                <input
                  type="text"
                  value={publisher.url || ''}
                  onChange={(e) => updatePublisherField('url', e.target.value)}
                  placeholder="https://www.penguinrandomhouse.com"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 font-mono text-[11px] focus:outline-hidden focus:ring-1 focus:ring-stone-400"
                />
              </div>
            </div>
          </div>

          {/* Cover Image Selector & Upload */}
          <div className="space-y-2 pt-3 border-t border-stone-200">
            <label className="block font-medium text-stone-700">Cover Image (Link or Upload)</label>
            <div className="flex items-start gap-3">
              <img
                src={resolveImageSrc(formData.coverImage, PRESET_COVERS[0].url)}
                alt="Cover preview"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = PRESET_COVERS[0].url;
                }}
                className="w-12 h-16 object-cover border border-stone-200 rounded shrink-0 bg-stone-100"
              />
              <div className="flex-1 space-y-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={formData.coverImage}
                    onChange={(e) => setFormData({ ...formData, coverImage: e.target.value })}
                    placeholder="/src/assets/images/... or https://..."
                    className="flex-1 px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400 font-mono text-[11px]"
                  />
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleUploadCover}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className="px-3 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg font-medium inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isUploading ? 'Uploading...' : 'Upload'}</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <span className="text-[11px] text-stone-400 self-center mr-1">Cover Presets:</span>
                  {PRESET_COVERS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setFormData({ ...formData, coverImage: preset.url })}
                      className="px-2 py-1 bg-stone-100 hover:bg-stone-200 rounded text-[10px] text-stone-700 transition-colors cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Tagline & Synopsis */}
          <div className="space-y-4 pt-3 border-t border-stone-200">
            <div>
              <label className="block font-medium text-stone-700 mb-1">Book Hook / Tagline</label>
              <input
                type="text"
                value={formData.tagline}
                onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                placeholder="When a fake relationship between scientists meets..."
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400"
              />
            </div>
            <div>
              <label className="block font-medium text-stone-700 mb-1">
                Full Synopsis (Separate paragraphs with blank lines; first paragraph shows on cards)
              </label>
              <textarea
                rows={5}
                value={synopsisText}
                onChange={(e) => setSynopsisText(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400 font-sans"
              />
            </div>
          </div>

          {/* Direct Retailer Purchase Links */}
          <div className="space-y-3 pt-3 border-t border-stone-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <label className="font-medium text-stone-700">Direct Retailer Links</label>
                <p className="text-[11px] text-stone-500">Mark one retailer as Primary for the main CTA button.</p>
              </div>
              <div className="flex items-center gap-1.5">
                {COMMON_RETAILERS.slice(0, 3).map((ret) => (
                  <button
                    key={ret}
                    type="button"
                    onClick={() => handleAddBuyLink(ret)}
                    className="text-[10px] px-2 py-1 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded transition-colors cursor-pointer"
                  >
                    + {ret}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handleAddBuyLink('Custom Retailer')}
                  className="flex items-center gap-1 text-[11px] text-stone-600 hover:text-stone-900 ml-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Custom</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {formData.buyLinks.map((link, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <label className="flex items-center gap-1 text-[10px] text-stone-600 shrink-0 cursor-pointer" title="Set as primary buy button">
                    <input
                      type="radio"
                      name="primary-buy-link"
                      checked={Boolean(link.isPrimary)}
                      onChange={() => handleUpdateBuyLink(idx, 'isPrimary', true)}
                    />
                    <span>Primary</span>
                  </label>
                  <input
                    type="text"
                    value={link.retailer}
                    onChange={(e) => handleUpdateBuyLink(idx, 'retailer', e.target.value)}
                    placeholder="e.g. Amazon, Kobo, Barnes & Noble"
                    className="w-1/3 px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-md text-stone-900"
                  />
                  <input
                    type="text"
                    value={link.url}
                    onChange={(e) => handleUpdateBuyLink(idx, 'url', e.target.value)}
                    placeholder="https://..."
                    className="flex-1 px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-md text-stone-900 font-mono text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveBuyLink(idx)}
                    className="p-1.5 text-stone-400 hover:text-red-600 cursor-pointer"
                    title="Remove link"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Praise & Endorsements */}
          <div className="space-y-3 pt-3 border-t border-stone-200">
            <div className="flex items-center justify-between">
              <label className="font-medium text-stone-700">Praise & Endorsements</label>
              <button
                type="button"
                onClick={handleAddPraise}
                className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Add Quote</span>
              </button>
            </div>
            {praiseList.length === 0 ? (
              <p className="text-[11px] text-stone-400 italic">No praise quotes added yet.</p>
            ) : (
              <div className="space-y-2">
                {praiseList.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-2 p-2.5 bg-stone-50 border border-stone-200 rounded-lg">
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={item.quote}
                        onChange={(e) => handleUpdatePraise(idx, 'quote', e.target.value)}
                        placeholder="Praise quote..."
                        className="sm:col-span-2 px-2.5 py-1.5 bg-white border border-stone-200 rounded text-stone-900"
                      />
                      <input
                        type="text"
                        value={item.source}
                        onChange={(e) => handleUpdatePraise(idx, 'source', e.target.value)}
                        placeholder="Source / Reviewer"
                        className="px-2.5 py-1.5 bg-white border border-stone-200 rounded text-stone-900"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemovePraise(idx)}
                      className="p-1.5 text-stone-400 hover:text-red-600 cursor-pointer"
                      title="Remove praise quote"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Excerpt */}
          <div className="space-y-3 pt-3 border-t border-stone-200">
            <label className="block font-medium text-stone-700">Book Excerpt (Optional)</label>
            <input
              type="text"
              value={excerptTitle}
              onChange={(e) => setExcerptTitle(e.target.value)}
              placeholder="Excerpt Title (e.g. Chapter One)"
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400"
            />
            <textarea
              rows={4}
              value={excerptContent}
              onChange={(e) => setExcerptContent(e.target.value)}
              placeholder="Paste sample chapter or opening excerpt..."
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400"
            />
          </div>

          {/* Reader Reviews & Google Star Rating */}
          <div className="space-y-4 pt-3 border-t border-stone-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-semibold text-stone-800 uppercase tracking-wider text-[11px]">
                  Reader Reviews &amp; Google Star Rating
                </h4>
                <p className="text-[11px] text-stone-500">
                  Leave overrides blank to auto-calculate from written reviews, or set exact totals for Google Search rich snippets.
                </p>
              </div>
              {(() => {
                const summary = getBookRatingSummary(formData, reviews);
                return (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 border border-amber-200 text-amber-900 rounded font-mono text-[11px]">
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                    {summary.count > 0 ? (
                      <span>
                        {summary.average.toFixed(1)} ({summary.count}{' '}
                        {summary.count === 1 ? 'review' : 'reviews'})
                      </span>
                    ) : (
                      <span>No reviews yet</span>
                    )}
                  </span>
                );
              })()}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="book-custom-rating"
                  className="block font-medium text-stone-700 mb-1"
                >
                  Star Rating Override (1.0 – 5.0, optional)
                </label>
                <input
                  id="book-custom-rating"
                  type="number"
                  step="0.1"
                  min="1"
                  max="5"
                  value={formData.customRating ?? ''}
                  onChange={(e) => {
                    const raw = e.target.value.trim();
                    if (!raw) {
                      setFormData({ ...formData, customRating: undefined });
                      return;
                    }
                    const parsed = Number(raw);
                    if (Number.isFinite(parsed)) {
                      setFormData({
                        ...formData,
                        customRating: Number(Math.min(5, Math.max(1, parsed)).toFixed(1)),
                      });
                    }
                  }}
                  placeholder="Auto-calculated from reviews"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400"
                />
              </div>
              <div>
                <label
                  htmlFor="book-custom-review-count"
                  className="block font-medium text-stone-700 mb-1"
                >
                  Total Number of Reviews Override (optional)
                </label>
                <input
                  id="book-custom-review-count"
                  type="number"
                  min="0"
                  step="1"
                  value={formData.customReviewCount ?? ''}
                  onChange={(e) => {
                    const raw = e.target.value.trim();
                    if (!raw) {
                      setFormData({ ...formData, customReviewCount: undefined });
                      return;
                    }
                    const parsed = Number(raw);
                    if (Number.isFinite(parsed) && parsed >= 0) {
                      setFormData({ ...formData, customReviewCount: Math.round(parsed) });
                    }
                  }}
                  placeholder="Auto-count written reviews"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400"
                />
              </div>
            </div>

            {(() => {
              const bookReviews = (reviews || []).filter((r) => r.bookId === formData.id);
              return (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-stone-700">
                      Written Reviews for This Book ({bookReviews.length})
                    </span>
                    {onAddBookReview && (
                      <button
                        type="button"
                        onClick={() => setShowAddReviewForm(!showAddReviewForm)}
                        className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 bg-stone-900 text-white rounded hover:bg-stone-800 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>{showAddReviewForm ? 'Cancel New Review' : 'Add Review'}</span>
                      </button>
                    )}
                  </div>

                  {showAddReviewForm && onAddBookReview && (
                    <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          aria-label="Reviewer name"
                          value={newRevAuthor}
                          onChange={(e) => setNewRevAuthor(e.target.value)}
                          placeholder="Reviewer name *"
                          className="px-2.5 py-1.5 bg-white border border-stone-200 rounded text-stone-900"
                        />
                        <div className="flex items-center gap-1 px-2 py-1 bg-white border border-stone-200 rounded">
                          <span className="text-stone-500 mr-1">Rating:</span>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setNewRevRating(star)}
                              className="p-0.5 cursor-pointer"
                              aria-label={`New review ${star} stars`}
                            >
                              <Star
                                className={`w-4 h-4 ${
                                  newRevRating >= star
                                    ? 'fill-amber-500 text-amber-500'
                                    : 'text-stone-300'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                      <input
                        type="text"
                        aria-label="Review headline"
                        value={newRevHeadline}
                        onChange={(e) => setNewRevHeadline(e.target.value)}
                        placeholder="Review headline (optional)"
                        className="w-full px-2.5 py-1.5 bg-white border border-stone-200 rounded text-stone-900"
                      />
                      <textarea
                        rows={2}
                        aria-label="Review content"
                        value={newRevContent}
                        onChange={(e) => setNewRevContent(e.target.value)}
                        placeholder="Write reader review text *"
                        className="w-full px-2.5 py-1.5 bg-white border border-stone-200 rounded text-stone-900"
                      />
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            if (!newRevContent.trim()) return;
                            onAddBookReview({
                              bookId: formData.id,
                              bookTitle: formData.title || 'Book Title',
                              authorName: newRevAuthor.trim() || 'Reader',
                              rating: newRevRating,
                              reviewTitle: newRevHeadline.trim() || undefined,
                              content: newRevContent.trim(),
                            });
                            setNewRevAuthor('');
                            setNewRevRating(5);
                            setNewRevHeadline('');
                            setNewRevContent('');
                            setShowAddReviewForm(false);
                          }}
                          className="px-3 py-1.5 bg-stone-900 text-white rounded font-medium hover:bg-stone-800 cursor-pointer"
                        >
                          Save This Review
                        </button>
                      </div>
                    </div>
                  )}

                  {bookReviews.length === 0 ? (
                    <p className="text-[11px] text-stone-400 italic">
                      No written reviews saved for this book yet. Click &ldquo;Add Review&rdquo; above to add one.
                    </p>
                  ) : (() => {
                    const q = reviewSearch.trim().toLowerCase();
                    const filteredEditorReviews = q
                      ? bookReviews.filter(
                          (rev) =>
                            rev.authorName.toLowerCase().includes(q) ||
                            (rev.reviewTitle || '').toLowerCase().includes(q) ||
                            rev.content.toLowerCase().includes(q) ||
                            `${rev.rating}`.includes(q)
                        )
                      : bookReviews;
                    const visibleEditorReviews = filteredEditorReviews.slice(0, visibleReviewsCount);

                    return (
                      <div className="space-y-2.5">
                        {bookReviews.length > 5 && (
                          <div className="flex items-center justify-between gap-2">
                            <div className="relative flex-1">
                              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                type="search"
                                value={reviewSearch}
                                onChange={(e) => {
                                  setReviewSearch(e.target.value);
                                  setVisibleReviewsCount(10);
                                }}
                                placeholder="Search written reviews by reader name or text..."
                                aria-label="Search written reviews in editor"
                                className="w-full pl-8 pr-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded text-stone-900"
                              />
                            </div>
                            <span className="text-[11px] font-mono text-stone-500 shrink-0">
                              Showing {visibleEditorReviews.length} of {filteredEditorReviews.length}
                            </span>
                          </div>
                        )}
                        {filteredEditorReviews.length === 0 ? (
                          <p className="text-[11px] text-stone-400 italic">
                            No written reviews match &ldquo;{reviewSearch}&rdquo;.
                          </p>
                        ) : (
                          visibleEditorReviews.map((rev) => (
                            <div
                              key={rev.id}
                              className="p-3 bg-stone-50 border border-stone-200 rounded-lg space-y-2"
                            >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                  key={star}
                                  type="button"
                                  disabled={!onUpdateReview}
                                  onClick={() => onUpdateReview?.(rev.id, { rating: star })}
                                  className="p-0.5 cursor-pointer"
                                  aria-label={`Set ${rev.authorName} rating to ${star} stars`}
                                >
                                  <Star
                                    className={`w-3.5 h-3.5 ${
                                      rev.rating >= star
                                        ? 'fill-amber-500 text-amber-500'
                                        : 'text-stone-300'
                                    }`}
                                  />
                                </button>
                              ))}
                              <span className="ml-1 font-mono text-stone-500">{rev.rating}.0</span>
                            </div>
                            {onDeleteReview && (
                              <button
                                type="button"
                                onClick={() => onDeleteReview(rev.id)}
                                className="p-1 text-stone-400 hover:text-red-600 cursor-pointer"
                                title="Delete review"
                                aria-label={`Delete review by ${rev.authorName}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={rev.authorName}
                              onChange={(e) =>
                                onUpdateReview?.(rev.id, { authorName: e.target.value })
                              }
                              placeholder="Reviewer name"
                              className="px-2.5 py-1 bg-white border border-stone-200 rounded text-stone-900"
                            />
                            <input
                              type="text"
                              value={rev.date}
                              onChange={(e) => onUpdateReview?.(rev.id, { date: e.target.value })}
                              placeholder="Review date"
                              className="px-2.5 py-1 bg-white border border-stone-200 rounded text-stone-900 font-mono text-[11px]"
                            />
                          </div>
                          <input
                            type="text"
                            value={rev.reviewTitle || ''}
                            onChange={(e) =>
                              onUpdateReview?.(rev.id, { reviewTitle: e.target.value })
                            }
                            placeholder="Review headline"
                            className="w-full px-2.5 py-1 bg-white border border-stone-200 rounded text-stone-900"
                          />
                          <textarea
                            rows={2}
                            value={rev.content}
                            onChange={(e) => onUpdateReview?.(rev.id, { content: e.target.value })}
                            placeholder="Review content"
                            className="w-full px-2.5 py-1 bg-white border border-stone-200 rounded text-stone-900"
                          />
                        </div>
                          ))
                        )}
                        {filteredEditorReviews.length > visibleReviewsCount && (
                          <button
                            type="button"
                            onClick={() => setVisibleReviewsCount((prev) => prev + 10)}
                            className="w-full py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded font-medium cursor-pointer"
                          >
                            Load More Reviews ({filteredEditorReviews.length - visibleReviewsCount} remaining)
                          </button>
                        )}
                      </div>
                    );
                  })()}
                </div>
              );
            })()}
          </div>

          {/* Content Warnings */}
          <div className="space-y-2 pt-3 border-t border-stone-200">
            <label className="block font-medium text-stone-700">
              Content Warnings (One per line)
            </label>
            <textarea
              rows={3}
              value={warningsText}
              onChange={(e) => setWarningsText(e.target.value)}
              placeholder="e.g. Mild language&#10;Academic impostor syndrome&#10;Open door sexual content"
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400"
            />
          </div>

          {/* Footer Actions */}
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
              <span>Save Book</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
