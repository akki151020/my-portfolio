import React, { useState, useEffect } from 'react';
import {
  SiteData,
  AuthorProfile,
  Book,
  BlogPost,
  HeroConfig,
  ContactSettings,
  PageId,
  ReaderReview,
  KnowledgeFaqItem,
} from '../types';
import {
  X,
  Palette,
  BookOpen,
  Download,
  Upload,
  RotateCcw,
  Plus,
  Trash2,
  Edit,
  Save,
  Check,
  Globe,
  Layout,
  ArrowRight,
  Star,
} from 'lucide-react';
import { SEOInspector } from './SEOInspector';
import { ConfirmModal } from './ConfirmModal';
import { resolveImageSrc } from '../utils/imageUpload';
import { resolveAuthorFaqs, buildAuthorKnowledgeFaqs } from '../utils/seoData';
import { DEFAULT_BOOK_COVER_URL } from '../utils/authorData';

interface EditorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  siteData: SiteData;
  onUpdateAuthor: (updates: Partial<AuthorProfile>) => void;
  onUpdateHero: (updates: Partial<HeroConfig>) => void;
  onUpdateContactSettings: (updates: Partial<ContactSettings>) => void;
  onNavigate: (page: PageId) => void;
  onAddBook: (categoryId: string) => void;
  onEditBook: (book: Book) => void;
  onDeleteBook: (bookId: string) => void;
  onAddCategory: (name: string, type: 'novel' | 'novella') => void;
  onDeleteCategory: (categoryId: string) => void;
  onAddBlogPost: () => void;
  onEditBlogPost: (post: BlogPost) => void;
  onDeleteBlogPost: (postId: string) => void;
  onAddStudioReview?: () => void;
  onEditReview?: (review: ReaderReview) => void;
  onDeleteReview?: (reviewId: string) => void;
  onResetData: () => void;
  onImportData: (data: SiteData) => void;
  onUpdatePageCopy?: (key: string, value: string) => void;
  initialTab?: 'pages' | 'branding' | 'books' | 'reviews' | 'blog' | 'seo' | 'backup';
}

const BRUSH_COLOR_PRESETS = [
  { name: 'Coastal Sky', color: '#7BB8C9' },
  { name: 'Romance Rose', color: '#E0929F' },
  { name: 'Sage Green', color: '#8FA89B' },
  { name: 'Sunset Peach', color: '#E8A27C' },
  { name: 'Lavender Mist', color: '#9D97B8' },
  { name: 'Deep Teal', color: '#4A7C87' },
];

export const EditorDrawer: React.FC<EditorDrawerProps> = ({
  isOpen,
  onClose,
  siteData,
  onUpdateAuthor,
  onUpdateHero,
  onUpdateContactSettings,
  onNavigate,
  onAddBook,
  onEditBook,
  onDeleteBook,
  onAddCategory,
  onDeleteCategory,
  onAddBlogPost,
  onEditBlogPost,
  onDeleteBlogPost,
  onAddStudioReview,
  onEditReview,
  onDeleteReview,
  onResetData,
  onImportData,
  onUpdatePageCopy,
  initialTab,
}) => {
  const [activeTab, setActiveTab] = useState<
    'pages' | 'branding' | 'books' | 'reviews' | 'blog' | 'seo' | 'backup'
  >('pages');
  const [authorForm, setAuthorForm] = useState<AuthorProfile>({ ...siteData.author });
  const [bioText, setBioText] = useState(siteData.author.bioParagraphs.join('\n\n'));
  const [heroForm, setHeroForm] = useState<HeroConfig>({ ...siteData.hero });
  const [contactForm, setContactForm] = useState<ContactSettings>({ ...siteData.contactSettings });
  const [faqsForm, setFaqsForm] = useState<KnowledgeFaqItem[]>(() =>
    resolveAuthorFaqs({ author: siteData.author, books: siteData.books })
  );
  const [faqsCustomized, setFaqsCustomized] = useState<boolean>(
    Array.isArray(siteData.author.knowledgeFaqs)
  );
  const [navLabelsForm, setNavLabelsForm] = useState<Record<string, string>>({});

  const [newCatName, setNewCatName] = useState('');
  const [newCatType, setNewCatType] = useState<'novel' | 'novella'>('novel');
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setAuthorForm({ ...siteData.author });
      setBioText(siteData.author.bioParagraphs.join('\n\n'));
      setHeroForm({ ...siteData.hero });
      setContactForm({ ...siteData.contactSettings });
      setFaqsForm(
        resolveAuthorFaqs({ author: siteData.author, books: siteData.books }).map((f) => ({ ...f }))
      );
      setFaqsCustomized(Array.isArray(siteData.author.knowledgeFaqs));
      setNavLabelsForm({
        navHomeLabel: siteData.pageCopy?.navHomeLabel || 'Home',
        navAboutLabel: siteData.pageCopy?.navAboutLabel || 'About',
        navBooksLabel: siteData.pageCopy?.navBooksLabel || 'Books',
        navGalleryLabel: siteData.pageCopy?.navGalleryLabel || 'Gallery',
        navBlogsLabel: siteData.pageCopy?.navBlogsLabel || 'Blogs',
      });
    }
  }, [isOpen, siteData]);

  useEffect(() => {
    if (isOpen && initialTab) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const notify = (text: string, type: 'success' | 'error' = 'success') => {
    setStatusMessage({ text, type });
    setTimeout(() => setStatusMessage(null), 3000);
  };

  const handleSaveAuthor = (e: React.FormEvent) => {
    e.preventDefault();
    const paragraphs = bioText.split('\n\n').map((p) => p.trim()).filter(Boolean);
    const cleanedAuthorityLinks = (authorForm.authorityLinks || [])
      .map((link) => ({
        ...link,
        label: link.label.trim(),
        url: link.url.trim(),
      }))
      .filter((link) => link.label && link.url);
    const cleanedFaqs = faqsForm
      .map((faq, idx) => ({
        id: faq.id || `faq-${Date.now()}-${idx}`,
        question: faq.question.trim(),
        answer: faq.answer.trim(),
      }))
      .filter((faq) => faq.question || faq.answer);

    onUpdateAuthor({
      ...authorForm,
      authorityLinks: cleanedAuthorityLinks,
      knowledgeFaqs: faqsCustomized ? cleanedFaqs : undefined,
      bioParagraphs: paragraphs.length > 0 ? paragraphs : authorForm.bioParagraphs,
    });
    notify('Author branding, FAQs, and biography saved.');
  };

  const handleSavePagesOverview = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateHero(heroForm);
    onUpdateContactSettings(contactForm);
    if (onUpdatePageCopy) {
      Object.entries(navLabelsForm).forEach(([k, v]) => {
        if (v.trim()) onUpdatePageCopy(k, v.trim());
      });
    }
    notify('Hero, Navigation Labels, and Footer settings saved.');
  };

  const handleExportJson = () => {
    const jsonStr = JSON.stringify(siteData, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `author-site-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Site backup downloaded as JSON.');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        onImportData(parsed);
        notify('Site data imported successfully.');
      } catch {
        notify('Invalid JSON file format.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleAddCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    onAddCategory(newCatName.trim(), newCatType);
    setNewCatName('');
  };

  const pageJumpLinks: Array<{ page: PageId; label: string; count?: number }> = [
    { page: 'home', label: 'Home Showcase' },
    { page: 'about', label: 'About, Education & Parents', count: siteData.author.education?.length || 0 },
    { page: 'books', label: 'Books Catalog', count: siteData.books.length },
    { page: 'gallery', label: 'Photo Gallery', count: siteData.gallery.length },
    { page: 'blogs', label: 'Blogs & Journal', count: siteData.blogPosts.length },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex justify-end"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col border-l border-stone-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 bg-stone-50">
          <div>
            <h3 className="text-base font-bold font-editorial text-stone-900">
              Site Customizer
            </h3>
            <p className="text-xs text-stone-500">
              Edit every page, section, hero stat, book, and theme preset.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
            aria-label="Close customizer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Inline Status Banner */}
        {statusMessage && (
          <div
            className={`px-6 py-2.5 text-xs flex items-center gap-2 border-b ${
              statusMessage.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex border-b border-stone-200 bg-stone-100/70 px-4 text-xs font-semibold overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('pages')}
            className={`py-3 px-2.5 border-b-2 flex items-center gap-1.5 transition-colors uppercase tracking-wider shrink-0 cursor-pointer ${
              activeTab === 'pages'
                ? 'border-stone-900 text-stone-900 bg-white'
                : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            <Layout className="w-3.5 h-3.5" />
            <span>Pages & Hero</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('branding')}
            className={`py-3 px-2.5 border-b-2 flex items-center gap-1.5 transition-colors uppercase tracking-wider shrink-0 cursor-pointer ${
              activeTab === 'branding'
                ? 'border-stone-900 text-stone-900 bg-white'
                : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Author Info</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('books')}
            className={`py-3 px-2.5 border-b-2 flex items-center gap-1.5 transition-colors uppercase tracking-wider shrink-0 cursor-pointer ${
              activeTab === 'books'
                ? 'border-stone-900 text-stone-900 bg-white'
                : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Catalog ({siteData.books.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reviews')}
            className={`py-3 px-2.5 border-b-2 flex items-center gap-1.5 transition-colors uppercase tracking-wider shrink-0 cursor-pointer ${
              activeTab === 'reviews'
                ? 'border-stone-900 text-stone-900 bg-white'
                : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            <Star className="w-3.5 h-3.5" />
            <span>Reviews ({siteData.reviews?.length || 0})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('blog')}
            className={`py-3 px-2.5 border-b-2 flex items-center gap-1.5 transition-colors uppercase tracking-wider shrink-0 cursor-pointer ${
              activeTab === 'blog'
                ? 'border-stone-900 text-stone-900 bg-white'
                : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            <Edit className="w-3.5 h-3.5" />
            <span>Blogs ({siteData.blogPosts?.length || 0})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('seo')}
            className={`py-3 px-2.5 border-b-2 flex items-center gap-1.5 transition-colors uppercase tracking-wider shrink-0 cursor-pointer ${
              activeTab === 'seo'
                ? 'border-stone-900 text-stone-900 bg-white'
                : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            <Globe className="w-3.5 h-3.5 text-amber-600" />
            <span>Theme & SEO</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('backup')}
            className={`py-3 px-2.5 border-b-2 flex items-center gap-1.5 transition-colors uppercase tracking-wider shrink-0 cursor-pointer ${
              activeTab === 'backup'
                ? 'border-stone-900 text-stone-900 bg-white'
                : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Backup</span>
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
          {/* TAB: PAGES, HERO & CONTACT SETTINGS */}
          {activeTab === 'pages' && (
            <div className="space-y-6">
              {/* Quick Jump to Edit Any Page Directly */}
              <div className="p-4 bg-stone-50 border border-stone-200 space-y-3">
                <h4 className="font-bold text-stone-900 uppercase tracking-wider text-[11px]">
                  Navigate & Edit Any Page Inline
                </h4>
                <p className="text-[11px] text-stone-500 leading-relaxed">
                  Click any page below to open it with inline Add, Edit, and Delete controls active.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {pageJumpLinks.map((item) => (
                    <button
                      key={item.page}
                      type="button"
                      onClick={() => {
                        onNavigate(item.page);
                        onClose();
                      }}
                      className="flex items-center justify-between px-3 py-2 bg-white border border-stone-200 hover:border-stone-900 text-stone-800 text-left transition-colors cursor-pointer"
                    >
                      <span className="truncate font-medium">
                        {item.label}
                        {typeof item.count === 'number' ? ` (${item.count})` : ''}
                      </span>
                      <ArrowRight className="w-3 h-3 text-stone-400 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Hero & Contact Form */}
              <form onSubmit={handleSavePagesOverview} className="space-y-4">
                <h4 className="font-bold text-stone-900 uppercase tracking-wider text-[11px] border-t border-stone-200 pt-4">
                  Home Hero Banner Copy
                </h4>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Hero Kicker</label>
                  <input
                    type="text"
                    value={heroForm.kicker}
                    onChange={(e) => setHeroForm({ ...heroForm, kicker: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Hero Headline</label>
                  <input
                    type="text"
                    value={heroForm.headline}
                    onChange={(e) => setHeroForm({ ...heroForm, headline: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Hero Subheadline</label>
                  <textarea
                    rows={2}
                    value={heroForm.subheadline}
                    onChange={(e) => setHeroForm({ ...heroForm, subheadline: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>

                <h4 className="font-bold text-stone-900 uppercase tracking-wider text-[11px] border-t border-stone-200 pt-4">
                  Footer, Publisher &amp; Legal Settings
                </h4>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Publisher / Imprint Note</label>
                  <input
                    type="text"
                    value={contactForm.publisherNote}
                    onChange={(e) =>
                      setContactForm({ ...contactForm, publisherNote: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Footer Copyright Text</label>
                  <input
                    type="text"
                    value={contactForm.copyrightText}
                    onChange={(e) =>
                      setContactForm({ ...contactForm, copyrightText: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-stone-700 mb-1">Terms Summary</label>
                    <input
                      type="text"
                      value={contactForm.termsText}
                      onChange={(e) =>
                        setContactForm({ ...contactForm, termsText: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-stone-700 mb-1">Privacy Summary</label>
                    <input
                      type="text"
                      value={contactForm.privacyText}
                      onChange={(e) =>
                        setContactForm({ ...contactForm, privacyText: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                    />
                  </div>
                </div>

                {onUpdatePageCopy && (
                  <div className="space-y-3 pt-3 border-t border-stone-200">
                    <h4 className="font-bold text-stone-900 uppercase tracking-wider text-[11px]">
                      Header &amp; Footer Navigation Labels
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {[
                        { key: 'navHomeLabel', title: 'Home Tab' },
                        { key: 'navAboutLabel', title: 'About Tab' },
                        { key: 'navBooksLabel', title: 'Books Tab' },
                        { key: 'navGalleryLabel', title: 'Gallery Tab' },
                        { key: 'navBlogsLabel', title: 'Blogs Tab' },
                      ].map((nav) => (
                        <div key={nav.key}>
                          <label className="block font-medium text-stone-600 mb-1 text-[11px]">
                            {nav.title}
                          </label>
                          <input
                            type="text"
                            value={navLabelsForm[nav.key] || ''}
                            onChange={(e) =>
                              setNavLabelsForm({ ...navLabelsForm, [nav.key]: e.target.value })
                            }
                            className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-200 text-stone-900"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 bg-stone-900 text-white font-semibold uppercase tracking-wider hover:bg-stone-800 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Hero, Nav &amp; Footer Settings</span>
                </button>
              </form>
            </div>
          )}

          {/* TAB: THEME & GOOGLE SEO INSPECTOR */}
          {activeTab === 'seo' && (
            <SEOInspector siteData={siteData} onUpdateAuthor={onUpdateAuthor} />
          )}

          {/* TAB: BRANDING & PROFILE */}
          {activeTab === 'branding' && (
            <form onSubmit={handleSaveAuthor} className="space-y-5">
              <div className="space-y-3">
                <h4 className="font-bold text-stone-900 uppercase tracking-wider text-[11px]">
                  Author Wordmark & Titles
                </h4>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Author Name</label>
                  <input
                    type="text"
                    value={authorForm.name}
                    onChange={(e) => setAuthorForm({ ...authorForm, name: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Author Subtitle</label>
                  <input
                    type="text"
                    value={authorForm.subtitle}
                    onChange={(e) => setAuthorForm({ ...authorForm, subtitle: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-stone-200">
                <h4 className="font-bold text-stone-900 uppercase tracking-wider text-[11px]">
                  Accent Palette
                </h4>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={authorForm.brushColor}
                    onChange={(e) => setAuthorForm({ ...authorForm, brushColor: e.target.value })}
                    className="w-10 h-10 cursor-pointer border border-stone-300"
                  />
                  <span className="font-mono text-stone-600">{authorForm.brushColor}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {BRUSH_COLOR_PRESETS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setAuthorForm({ ...authorForm, brushColor: preset.color })}
                      className="flex items-center gap-1.5 px-2.5 py-1 border border-stone-200 hover:border-stone-400 bg-white cursor-pointer"
                    >
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: preset.color }}
                      />
                      <span>{preset.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-stone-200">
                <label className="block font-medium text-stone-700">Primary Accent Color</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={authorForm.accentColor}
                    onChange={(e) => setAuthorForm({ ...authorForm, accentColor: e.target.value })}
                    className="w-10 h-10 cursor-pointer border border-stone-300"
                  />
                  <span className="font-mono text-stone-600">{authorForm.accentColor}</span>
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-stone-200">
                <h4 className="font-bold text-stone-900 uppercase tracking-wider text-[11px]">
                  Author Portrait Photo
                </h4>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Image URL</label>
                  <input
                    type="text"
                    value={authorForm.photoUrl}
                    onChange={(e) => setAuthorForm({ ...authorForm, photoUrl: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900 font-mono text-[11px]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Photo Caption</label>
                  <input
                    type="text"
                    value={authorForm.photoCaption || ''}
                    onChange={(e) =>
                      setAuthorForm({ ...authorForm, photoCaption: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-stone-200">
                <label className="block font-medium text-stone-700">Short Bio</label>
                <textarea
                  rows={2}
                  value={authorForm.shortBio}
                  onChange={(e) => setAuthorForm({ ...authorForm, shortBio: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900 leading-relaxed"
                />
              </div>

              <div className="space-y-2 pt-3 border-t border-stone-200">
                <label className="block font-medium text-stone-700">
                  Longer Narrative Biography (Separate paragraphs with double Enter)
                </label>
                <textarea
                  rows={5}
                  value={bioText}
                  onChange={(e) => setBioText(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900 leading-relaxed"
                />
              </div>

              <div className="space-y-3 pt-3 border-t border-stone-200">
                <h4 className="font-bold text-stone-900 uppercase tracking-wider text-[11px]">
                  Newsletter Banner Copy
                </h4>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Heading</label>
                  <input
                    type="text"
                    value={authorForm.newsletterHeading}
                    onChange={(e) =>
                      setAuthorForm({ ...authorForm, newsletterHeading: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Subtext</label>
                  <input
                    type="text"
                    value={authorForm.newsletterSubtext}
                    onChange={(e) =>
                      setAuthorForm({ ...authorForm, newsletterSubtext: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-stone-200">
                <h4 className="font-bold text-stone-900 uppercase tracking-wider text-[11px]">
                  SEO Authority: Topics, Languages &amp; Honors
                </h4>
                <p className="text-[11px] text-stone-500">
                  Boosts Google Knowledge Graph &amp; People-Also-Ask rankings for your author name and genres.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block font-medium text-stone-700 mb-1">
                      Genres &amp; Expertise Topics (knowsAbout, comma-separated)
                    </label>
                    <input
                      type="text"
                      value={authorForm.knownForTopics || ''}
                      onChange={(e) =>
                        setAuthorForm({ ...authorForm, knownForTopics: e.target.value })
                      }
                      placeholder="e.g. Contemporary Romance, Crime Thriller, Suspense, Fantasy"
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-stone-700 mb-1">
                      Languages (knowsLanguage)
                    </label>
                    <input
                      type="text"
                      value={authorForm.languages || ''}
                      onChange={(e) =>
                        setAuthorForm({ ...authorForm, languages: e.target.value })
                      }
                      placeholder="e.g. English, Hindi"
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-stone-700 mb-1">
                      Awards &amp; Milestones (award)
                    </label>
                    <input
                      type="text"
                      value={authorForm.awards || ''}
                      onChange={(e) =>
                        setAuthorForm({ ...authorForm, awards: e.target.value })
                      }
                      placeholder="e.g. Bestselling Author, 40,000+ Copies"
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-stone-200">
                <h4 className="font-bold text-stone-900 uppercase tracking-wider text-[11px]">
                  Social Profile Links
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-stone-700 mb-1">LinkedIn URL</label>
                    <input
                      type="text"
                      value={authorForm.socials.linkedin || ''}
                      onChange={(e) =>
                        setAuthorForm({
                          ...authorForm,
                          socials: { ...authorForm.socials, linkedin: e.target.value },
                        })
                      }
                      placeholder="https://www.linkedin.com/in/..."
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-stone-700 mb-1">IMDb URL</label>
                    <input
                      type="text"
                      value={authorForm.socials.imdb || ''}
                      onChange={(e) =>
                        setAuthorForm({
                          ...authorForm,
                          socials: { ...authorForm.socials, imdb: e.target.value },
                        })
                      }
                      placeholder="https://www.imdb.com/name/..."
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-stone-700 mb-1">Instagram URL</label>
                    <input
                      type="text"
                      value={authorForm.socials.instagram || ''}
                      onChange={(e) =>
                        setAuthorForm({
                          ...authorForm,
                          socials: { ...authorForm.socials, instagram: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-stone-700 mb-1">TikTok URL</label>
                    <input
                      type="text"
                      value={authorForm.socials.tiktok || ''}
                      onChange={(e) =>
                        setAuthorForm({
                          ...authorForm,
                          socials: { ...authorForm.socials, tiktok: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-stone-700 mb-1">Goodreads URL</label>
                    <input
                      type="text"
                      value={authorForm.socials.goodreads || ''}
                      onChange={(e) =>
                        setAuthorForm({
                          ...authorForm,
                          socials: { ...authorForm.socials, goodreads: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-stone-700 mb-1">Facebook URL</label>
                    <input
                      type="text"
                      value={authorForm.socials.facebook || ''}
                      onChange={(e) =>
                        setAuthorForm({
                          ...authorForm,
                          socials: { ...authorForm.socials, facebook: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 font-mono text-[11px]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-medium text-stone-700 mb-1">Spotify URL</label>
                    <input
                      type="text"
                      value={authorForm.socials.spotify || ''}
                      onChange={(e) =>
                        setAuthorForm({
                          ...authorForm,
                          socials: { ...authorForm.socials, spotify: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 font-mono text-[11px]"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-stone-200">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-bold text-stone-900 uppercase tracking-wider text-[11px]">
                    Other Links &amp; Knowledge Graph (sameAs)
                  </h4>
                  <button
                    type="button"
                    onClick={() =>
                      setAuthorForm({
                        ...authorForm,
                        authorityLinks: [
                          ...(authorForm.authorityLinks || []),
                          { id: 'auth-' + Date.now(), label: 'Custom Link', url: '' },
                        ],
                      })
                    }
                    className="text-[11px] font-medium text-stone-900 underline underline-offset-4 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Link</span>
                  </button>
                </div>
                <p className="text-[11px] text-stone-500">
                  Add free open book catalogs and external creator profiles to strengthen Google Knowledge Panel verification without paid PR or Wikimedia.
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {['Open Library', 'LibraryThing', 'Amazon Author', 'Google Books', 'YouTube'].map(
                    (preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() =>
                          setAuthorForm({
                            ...authorForm,
                            authorityLinks: [
                              ...(authorForm.authorityLinks || []),
                              {
                                id: 'auth-' + Date.now() + '-' + preset.toLowerCase().replace(/\s+/g, ''),
                                label: preset,
                                url: '',
                              },
                            ],
                          })
                        }
                        className="px-2 py-1 bg-stone-100 hover:bg-stone-200 text-stone-700 text-[10px] font-medium cursor-pointer"
                      >
                        + {preset}
                      </button>
                    )
                  )}
                </div>
                {(authorForm.authorityLinks || []).length > 0 && (
                  <div className="space-y-2">
                    {(authorForm.authorityLinks || []).map((link, idx) => (
                      <div key={link.id} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={link.label}
                          onChange={(e) => {
                            const updated = [...(authorForm.authorityLinks || [])];
                            updated[idx] = { ...updated[idx], label: e.target.value };
                            setAuthorForm({ ...authorForm, authorityLinks: updated });
                          }}
                          placeholder="Platform / Label"
                          className="w-36 px-2.5 py-1.5 bg-stone-50 border border-stone-200 text-stone-900"
                        />
                        <input
                          type="text"
                          value={link.url}
                          onChange={(e) => {
                            const updated = [...(authorForm.authorityLinks || [])];
                            updated[idx] = { ...updated[idx], url: e.target.value };
                            setAuthorForm({ ...authorForm, authorityLinks: updated });
                          }}
                          placeholder="https://..."
                          className="flex-1 px-2.5 py-1.5 bg-stone-50 border border-stone-200 text-stone-900 font-mono text-[11px]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setAuthorForm({
                              ...authorForm,
                              authorityLinks: (authorForm.authorityLinks || []).filter(
                                (item) => item.id !== link.id
                              ),
                            })
                          }
                          aria-label={`Remove ${link.label || 'custom'} link`}
                          className="p-1.5 text-stone-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-3 pt-3 border-t border-stone-200">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-stone-900 uppercase tracking-wider text-[11px]">
                    Parents &amp; Birthplace (Knowledge Panel)
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate('about');
                      onClose();
                    }}
                    className="text-[11px] text-stone-700 underline underline-offset-4 hover:text-stone-950 cursor-pointer"
                  >
                    Edit Education &amp; Parents on About Page →
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-stone-700 mb-1">Father's Name</label>
                    <input
                      type="text"
                      value={authorForm.parents?.fatherName || ''}
                      onChange={(e) =>
                        setAuthorForm({
                          ...authorForm,
                          parents: { ...(authorForm.parents || {}), fatherName: e.target.value },
                        })
                      }
                      placeholder="Father's full name"
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-stone-700 mb-1">Mother's Name</label>
                    <input
                      type="text"
                      value={authorForm.parents?.motherName || ''}
                      onChange={(e) =>
                        setAuthorForm({
                          ...authorForm,
                          parents: { ...(authorForm.parents || {}), motherName: e.target.value },
                        })
                      }
                      placeholder="Mother's full name"
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-stone-700 mb-1">Birthplace</label>
                    <input
                      type="text"
                      value={authorForm.birthPlace || ''}
                      onChange={(e) =>
                        setAuthorForm({ ...authorForm, birthPlace: e.target.value })
                      }
                      placeholder="City, State, Country"
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-stone-700 mb-1">Nationality</label>
                    <input
                      type="text"
                      value={authorForm.nationality || ''}
                      onChange={(e) =>
                        setAuthorForm({ ...authorForm, nationality: e.target.value })
                      }
                      placeholder="Nationality"
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-stone-200">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-bold text-stone-900 uppercase tracking-wider text-[11px]">
                    Quick Reference FAQs ({faqsForm.length})
                  </h4>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setFaqsCustomized(true);
                        setFaqsForm([
                          ...faqsForm,
                          { id: 'faq-' + Date.now(), question: '', answer: '' },
                        ]);
                      }}
                      className="text-[11px] font-medium text-stone-900 underline underline-offset-4 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add FAQ</span>
                    </button>
                    {faqsCustomized && (
                      <button
                        type="button"
                        onClick={() => {
                          setFaqsCustomized(false);
                          setFaqsForm(
                            buildAuthorKnowledgeFaqs({
                              author: authorForm,
                              books: siteData.books,
                            })
                          );
                        }}
                        className="text-[11px] font-medium text-stone-500 hover:text-stone-900 underline underline-offset-4 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Reset Auto</span>
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-[11px] text-stone-500">
                  Shown on the About page and emitted as Google Search FAQPage Schema.
                </p>
                <div className="space-y-2.5">
                  {faqsForm.map((faq, idx) => (
                    <div key={faq.id} className="p-2.5 bg-stone-50 border border-stone-200 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={faq.question}
                          onChange={(e) => {
                            setFaqsCustomized(true);
                            const copy = [...faqsForm];
                            copy[idx] = { ...copy[idx], question: e.target.value };
                            setFaqsForm(copy);
                          }}
                          placeholder="FAQ Question"
                          className="flex-1 px-2.5 py-1.5 bg-white border border-stone-200 text-stone-900 font-medium"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setFaqsCustomized(true);
                            setFaqsForm(faqsForm.filter((item) => item.id !== faq.id));
                          }}
                          aria-label={`Remove drawer FAQ ${idx + 1}`}
                          className="p-1 text-stone-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={faq.answer}
                        onChange={(e) => {
                          setFaqsCustomized(true);
                          const copy = [...faqsForm];
                          copy[idx] = { ...copy[idx], answer: e.target.value };
                          setFaqsForm(copy);
                        }}
                        placeholder="FAQ Answer"
                        className="w-full px-2.5 py-1.5 bg-white border border-stone-200 text-stone-700"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-stone-200">
                <button
                  type="submit"
                  className="w-full py-2.5 bg-stone-900 text-white font-semibold uppercase tracking-wider hover:bg-stone-800 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Author Profile &amp; FAQs</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB: BOOKS & CATEGORIES */}
          {activeTab === 'books' && (
            <div className="space-y-6">
              <div className="p-4 bg-stone-50 border border-stone-200 space-y-3">
                <h4 className="font-bold text-stone-900 uppercase tracking-wider text-[11px]">
                  Add Book Category
                </h4>
                <form onSubmit={handleAddCategorySubmit} className="flex gap-2">
                  <input
                    type="text"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="e.g. YA ROMANCE"
                    className="flex-1 px-3 py-1.5 bg-white border border-stone-200 text-stone-900"
                  />
                  <select
                    value={newCatType}
                    onChange={(e) => setNewCatType(e.target.value as 'novel' | 'novella')}
                    className="px-2 py-1.5 bg-white border border-stone-200 text-stone-900"
                  >
                    <option value="novel">Novel</option>
                    <option value="novella">Novella</option>
                  </select>
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-stone-900 text-white font-medium hover:bg-stone-800 cursor-pointer"
                  >
                    Add
                  </button>
                </form>
              </div>

              <div className="space-y-6">
                {siteData.categories.map((category) => {
                  const catBooks = siteData.books.filter((b) => b.categoryId === category.id);
                  return (
                    <div key={category.id} className="border border-stone-200 overflow-hidden">
                      <div className="bg-stone-100/80 px-4 py-2.5 flex items-center justify-between">
                        <span className="font-bold text-stone-900 font-editorial uppercase tracking-wider text-xs">
                          {category.name} ({catBooks.length})
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onAddBook(category.id)}
                            className="text-[11px] flex items-center gap-1 px-2 py-1 bg-white border border-stone-200 text-stone-800 hover:bg-stone-50 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add Book</span>
                          </button>
                          {siteData.categories.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmState({
                                  title: 'Delete Category',
                                  message: `Delete category "${category.name}" and reassign its books?`,
                                  confirmLabel: 'Delete Category',
                                  onConfirm: () => onDeleteCategory(category.id),
                                })
                              }
                              className="text-stone-400 hover:text-red-600 p-1 cursor-pointer"
                              title="Delete category"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="p-3 divide-y divide-stone-100">
                        {catBooks.length === 0 ? (
                          <p className="text-stone-400 italic py-2 text-center text-xs">
                            No books in this category yet.
                          </p>
                        ) : (
                          catBooks.map((book) => (
                            <div key={book.id} className="py-2.5 flex items-center justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <img
                                  src={resolveImageSrc(
                                    book.coverImage,
                                    DEFAULT_BOOK_COVER_URL
                                  )}
                                  alt={book.title}
                                  onError={(e) => {
                                    (e.currentTarget as HTMLImageElement).src =
                                      DEFAULT_BOOK_COVER_URL;
                                  }}
                                  className="w-10 h-14 object-cover border border-stone-200"
                                />
                                <div>
                                  <h5 className="font-semibold text-stone-900 text-xs">
                                    {book.title}
                                  </h5>
                                  <p className="text-[11px] text-stone-500">
                                    {book.series || book.releaseDate}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onEditBook(book)}
                                  className="p-1.5 bg-stone-50 hover:bg-stone-200 text-stone-700 cursor-pointer"
                                  title="Edit Book"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmState({
                                      title: 'Delete Book',
                                      message: `Delete book "${book.title}"?`,
                                      confirmLabel: 'Delete',
                                      onConfirm: () => onDeleteBook(book.id),
                                    })
                                  }
                                  className="p-1.5 bg-stone-50 hover:bg-red-100 text-stone-700 hover:text-red-700 cursor-pointer"
                                  title="Delete Book"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB: READER REVIEWS & PRAISE */}
          {activeTab === 'reviews' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-stone-200">
                <div>
                  <h4 className="font-bold text-stone-900 uppercase tracking-wider text-[11px]">
                    Reader Reviews ({siteData.reviews?.length || 0})
                  </h4>
                  <p className="text-stone-500 text-xs">
                    Edit ratings, book links, reviewer names, headlines, dates, or add curated reviews.
                  </p>
                </div>
                {onAddStudioReview && (
                  <button
                    type="button"
                    onClick={onAddStudioReview}
                    className="flex items-center gap-1 px-3 py-1.5 bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Review</span>
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {!siteData.reviews || siteData.reviews.length === 0 ? (
                  <p className="text-stone-400 italic text-center py-6">
                    No reader reviews yet.
                  </p>
                ) : (
                  siteData.reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-3 bg-stone-50 border border-stone-200 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-[10px] text-stone-500 uppercase tracking-wider">
                          <span className="font-semibold text-stone-800">{rev.bookTitle}</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-0.5 text-amber-600 font-semibold">
                            {rev.rating}.0 ★
                          </span>
                          <span>·</span>
                          <span>{rev.date}</span>
                        </div>
                        <h5 className="font-semibold text-stone-900 text-xs mt-1 truncate">
                          {rev.reviewTitle || `Review by ${rev.authorName}`}
                        </h5>
                        <p className="text-[11px] text-stone-600 line-clamp-2 mt-0.5">
                          {rev.content}
                        </p>
                        <p className="text-[10px] font-mono text-stone-400 mt-1">
                          By {rev.authorName}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {onEditReview && (
                          <button
                            type="button"
                            onClick={() => onEditReview(rev)}
                            className="p-1.5 bg-white border border-stone-200 hover:bg-stone-100 text-stone-700 cursor-pointer"
                            title="Edit Review"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {onDeleteReview && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                title: 'Delete Review',
                                message: `Delete review by "${rev.authorName}"?`,
                                confirmLabel: 'Delete',
                                onConfirm: () => onDeleteReview(rev.id),
                              })
                            }
                            className="p-1.5 bg-white border border-stone-200 hover:bg-red-50 text-stone-700 hover:text-red-700 cursor-pointer"
                            title="Delete Review"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-4 bg-stone-50 border border-stone-200 flex items-center justify-between gap-3">
                <div>
                  <h5 className="font-semibold text-stone-900 text-xs">
                    Books Catalog &amp; Reader Reviews ({siteData.books.length} books)
                  </h5>
                  <p className="text-[11px] text-stone-500">
                    Open Books &amp; Reviews page to add or edit book star ratings, review counts, and reader reviews inline.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('books');
                    onClose();
                  }}
                  className="px-3 py-1.5 bg-white border border-stone-300 hover:border-stone-900 text-stone-800 font-medium inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <span>Open Books</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}

          {/* TAB: BLOG POSTS */}
          {activeTab === 'blog' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-stone-200">
                <div>
                  <h4 className="font-bold text-stone-900 uppercase tracking-wider text-[11px]">
                    Blog & News Articles
                  </h4>
                  <p className="text-stone-500 text-xs">
                    Manage updates, announcements, and reader discussions.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onAddBlogPost}
                  className="flex items-center gap-1 px-3 py-1.5 bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Post</span>
                </button>
              </div>

              <div className="space-y-3">
                {!siteData.blogPosts || siteData.blogPosts.length === 0 ? (
                  <p className="text-stone-400 italic text-center py-6">
                    No blog posts created yet.
                  </p>
                ) : (
                  siteData.blogPosts.map((post) => (
                    <div
                      key={post.id}
                      className="p-3 bg-stone-50 border border-stone-200 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2 text-[10px] text-stone-500 uppercase tracking-wider">
                          <span className="font-semibold text-stone-700">{post.category}</span>
                          <span>·</span>
                          <span>{post.date}</span>
                        </div>
                        <h5 className="font-semibold text-stone-900 text-xs mt-0.5 line-clamp-1">
                          {post.title}
                        </h5>
                        <p className="text-[11px] text-stone-500">
                          {post.comments.length} comments · By {post.authorByline}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onEditBlogPost(post)}
                          className="p-1.5 bg-white border border-stone-200 hover:bg-stone-100 text-stone-700 cursor-pointer"
                          title="Edit Post"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              title: 'Delete Blog Post',
                              message: `Delete post "${post.title}"?`,
                              confirmLabel: 'Delete',
                              onConfirm: () => onDeleteBlogPost(post.id),
                            })
                          }
                          className="p-1.5 bg-white border border-stone-200 hover:bg-red-50 text-stone-700 hover:text-red-700 cursor-pointer"
                          title="Delete Post"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB: BACKUP & RESET */}
          {activeTab === 'backup' && (
            <div className="space-y-6">
              <div className="p-4 bg-stone-50 border border-stone-200 space-y-3">
                <h4 className="font-bold text-stone-900 uppercase tracking-wider text-[11px]">
                  Export Site Data (JSON)
                </h4>
                <p className="text-stone-600 text-xs leading-relaxed">
                  Download a complete backup of your author profile, pages, books, campaigns, gallery, and settings.
                </p>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="px-4 py-2 bg-stone-900 text-white font-medium hover:bg-stone-800 flex items-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Backup File</span>
                </button>
              </div>

              <div className="p-4 bg-stone-50 border border-stone-200 space-y-3">
                <h4 className="font-bold text-stone-900 uppercase tracking-wider text-[11px]">
                  Import Site Data (JSON)
                </h4>
                <p className="text-stone-600 text-xs leading-relaxed">
                  Restore an author site configuration from a previously exported JSON file.
                </p>
                <label className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-stone-300 cursor-pointer hover:bg-stone-50 font-medium text-stone-800">
                  <Upload className="w-4 h-4" />
                  <span>Choose JSON File to Import</span>
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleImportJson}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="p-4 bg-red-50/60 border border-red-200/80 space-y-3">
                <h4 className="font-bold text-red-900 uppercase tracking-wider text-[11px]">
                  Reset to Default Preset
                </h4>
                <p className="text-red-700 text-xs leading-relaxed">
                  Restore all pages, books, campaigns, gallery, and settings to the default catalog.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmState({
                      title: 'Reset All Site Data',
                      message:
                        'Are you sure you want to reset all pages, books, and profile settings to the default preset?',
                      confirmLabel: 'Reset Site Data',
                      onConfirm: () => {
                        onResetData();
                        notify('Site data reset to default presets.');
                      },
                    })
                  }
                  className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white font-medium flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset to Default Preset</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={Boolean(confirmState)}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        confirmLabel={confirmState?.confirmLabel || 'Confirm'}
        onConfirm={() => confirmState?.onConfirm()}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
};
