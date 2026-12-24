import React, { useState } from 'react';
import { AuthorProfile, ContactSettings, PageId } from '../types';
import { buildAuthorProfileLinks, getPagePath } from '../utils/seoData';
import { X, Edit3, Save, ExternalLink, Mail } from 'lucide-react';
import { EditableText } from './EditableText';

interface FooterProps {
  author: AuthorProfile;
  contactSettings: ContactSettings;
  isEditMode: boolean;
  onNavigate: (page: PageId) => void;
  onUpdateSettings: (updates: Partial<ContactSettings>) => void;
  onUpdateAuthor?: (updates: Partial<AuthorProfile>) => void;
  onOpenLinksEditor?: () => void;
  pageCopy?: Record<string, string>;
  onUpdatePageCopy?: (key: string, value: string) => void;
}

export const Footer: React.FC<FooterProps> = ({
  author,
  contactSettings,
  isEditMode,
  onNavigate,
  onUpdateSettings,
  onUpdateAuthor,
  onOpenLinksEditor,
  pageCopy = {},
  onUpdatePageCopy,
}) => {
  const [modalType, setModalType] = useState<'terms' | 'privacy' | null>(null);
  const [isEditingFooter, setIsEditingFooter] = useState(false);
  const [draft, setDraft] = useState({
    email: contactSettings.email,
    copyrightText: contactSettings.copyrightText,
    termsText: contactSettings.termsText,
    privacyText: contactSettings.privacyText,
  });

  const openEditor = () => {
    setDraft({
      email: contactSettings.email,
      copyrightText: contactSettings.copyrightText,
      termsText: contactSettings.termsText,
      privacyText: contactSettings.privacyText,
    });
    setIsEditingFooter(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(draft);
    setIsEditingFooter(false);
  };

  const footerNav: Array<{ id: PageId; label: string }> = [
    { id: 'home', label: pageCopy.navHomeLabel || 'Home' },
    { id: 'about', label: pageCopy.navAboutLabel || 'About' },
    { id: 'books', label: pageCopy.navBooksLabel || 'Books' },
    { id: 'gallery', label: pageCopy.navGalleryLabel || 'Gallery' },
    { id: 'blogs', label: pageCopy.navBlogsLabel || 'Blogs' },
  ];

  const profileLinks = buildAuthorProfileLinks(author);

  const handleNavLink = (e: React.MouseEvent<HTMLAnchorElement>, id: PageId) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(id);
  };

  return (
    <footer className="bg-white border-t border-stone-200/70 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-stone-100">
          <div>
            {isEditMode && onUpdateAuthor ? (
              <>
                <EditableText
                  value={author.name}
                  onSave={(next) => onUpdateAuthor({ name: next })}
                  isEditMode={isEditMode}
                  as="div"
                  className="font-editorial text-xl text-stone-900"
                  ariaLabel="Footer author name"
                />
                <EditableText
                  value={author.subtitle}
                  onSave={(next) => onUpdateAuthor({ subtitle: next })}
                  isEditMode={isEditMode}
                  as="p"
                  className="text-xs text-stone-600 mt-1"
                  ariaLabel="Footer author subtitle"
                />
              </>
            ) : (
              <>
                <a
                  href={getPagePath('home')}
                  onClick={(e) => handleNavLink(e, 'home')}
                  className="font-editorial text-xl text-stone-900 hover:text-stone-600 transition-colors inline-block py-1"
                >
                  {author.name}
                </a>
                <p className="text-xs text-stone-600 mt-1">{author.subtitle}</p>
              </>
            )}
          </div>

          <nav aria-label="Footer Navigation" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-stone-700">
            {footerNav.map((link) => (
              <a
                key={link.id}
                href={getPagePath(link.id)}
                onClick={(e) => handleNavLink(e, link.id)}
                className="py-2 px-1 min-h-[36px] inline-flex items-center hover:text-stone-950 transition-colors cursor-pointer"
              >
                {link.label}
              </a>
            ))}
            <a
              href="/about#press-kit"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                onNavigate('about');
                setTimeout(() => {
                  document.getElementById('press-kit')?.scrollIntoView({ behavior: 'smooth' });
                }, 140);
              }}
              className="py-2 px-1 min-h-[36px] inline-flex items-center hover:text-stone-950 transition-colors cursor-pointer"
            >
              Press Kit
            </a>
            <a
              href="/about#contact"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                onNavigate('about');
                setTimeout(() => {
                  document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
                }, 140);
              }}
              className="py-2 px-1 min-h-[36px] inline-flex items-center hover:text-stone-950 transition-colors cursor-pointer"
            >
              Contact &amp; Press
            </a>
          </nav>
        </div>

        {(profileLinks.length > 0 || (isEditMode && onOpenLinksEditor)) && (
          <div
            itemScope
            itemType="https://schema.org/Person"
            className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-stone-100 text-xs"
          >
            <meta itemProp="name" content={author.name} />
            <nav aria-label="Official Profiles & Knowledge Graph Links" className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <EditableText
                value={pageCopy.footerProfilesLabel || 'Official Profiles:'}
                onSave={(next) => onUpdatePageCopy?.('footerProfilesLabel', next)}
                isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                as="span"
                className="text-[10px] uppercase tracking-[0.18em] text-stone-600 font-medium"
                ariaLabel="Footer official profiles label"
              />
              {profileLinks.map((link, idx) => (
                <React.Fragment key={link.id}>
                  {idx > 0 && <span className="text-stone-400" aria-hidden="true">·</span>}
                  <a
                    href={link.url}
                    target="_blank"
                    rel="me noopener noreferrer"
                    itemProp="sameAs"
                    className="py-2 min-h-[36px] text-stone-700 hover:text-stone-950 inline-flex items-center gap-1 transition-colors underline underline-offset-4"
                  >
                    <span>{link.label}</span>
                    <ExternalLink className="w-2.5 h-2.5 text-stone-600" aria-hidden="true" />
                  </a>
                </React.Fragment>
              ))}
            </nav>

            {isEditMode && onOpenLinksEditor && (
              <button
                type="button"
                onClick={onOpenLinksEditor}
                className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-medium cursor-pointer"
              >
                + Add / Edit Social &amp; Other Links
              </button>
            )}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-600">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1">
            <p className="inline-flex flex-wrap items-center gap-1">
              <span>© {new Date().getFullYear()}</span>
              <EditableText
                value={contactSettings.copyrightText || `${author.name}. All rights reserved.`}
                onSave={(next) => onUpdateSettings({ copyrightText: next })}
                isEditMode={isEditMode}
                as="span"
                ariaLabel="Footer copyright line"
              />
            </p>
            {(contactSettings.email?.trim() || isEditMode) && (
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3 h-3 text-stone-600" aria-hidden="true" />
                {isEditMode ? (
                  <EditableText
                    value={contactSettings.email || 'studio@abhishekmorkhade.com'}
                    onSave={(next) => onUpdateSettings({ email: next })}
                    isEditMode={true}
                    as="span"
                    ariaLabel="Footer studio contact email"
                  />
                ) : (
                  <a
                    href={`mailto:${contactSettings.email.trim()}`}
                    className="py-2 min-h-[36px] inline-flex items-center hover:text-stone-950 underline underline-offset-4 transition-colors"
                  >
                    {contactSettings.email.trim()}
                  </a>
                )}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px]">
            {isEditMode && (
              <>
                <button
                  type="button"
                  onClick={openEditor}
                  className="py-2 min-h-[36px] text-stone-700 hover:text-stone-950 underline underline-offset-4 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>Edit Legal & Footer</span>
                </button>
                <span className="text-stone-400" aria-hidden="true">·</span>
              </>
            )}
            {isEditMode && onUpdatePageCopy ? (
              <>
                <EditableText
                  value={pageCopy.footerTermsLabel || 'Terms of Use'}
                  onSave={(next) => onUpdatePageCopy('footerTermsLabel', next)}
                  isEditMode={true}
                  as="span"
                  ariaLabel="Terms of Use link label"
                />
                <span className="text-stone-400" aria-hidden="true">·</span>
                <EditableText
                  value={pageCopy.footerPrivacyLabel || 'Privacy Policy'}
                  onSave={(next) => onUpdatePageCopy('footerPrivacyLabel', next)}
                  isEditMode={true}
                  as="span"
                  ariaLabel="Privacy Policy link label"
                />
              </>
            ) : (
              <>
                <a
                  href={getPagePath('terms')}
                  onClick={(e) => handleNavLink(e, 'terms')}
                  className="py-2 px-1 min-h-[36px] inline-flex items-center hover:text-stone-950 transition-colors cursor-pointer"
                >
                  {pageCopy.footerTermsLabel || 'Terms of Use'}
                </a>
                <span className="text-stone-400" aria-hidden="true">·</span>
                <a
                  href={getPagePath('privacy')}
                  onClick={(e) => handleNavLink(e, 'privacy')}
                  className="py-2 px-1 min-h-[36px] inline-flex items-center hover:text-stone-950 transition-colors cursor-pointer"
                >
                  {pageCopy.footerPrivacyLabel || 'Privacy Policy'}
                </a>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Terms / Privacy Reader Modal */}
      {modalType && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setModalType(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white w-full max-w-lg shadow-xl p-6 border border-stone-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="text-base font-editorial text-stone-900">
                {modalType === 'terms' ? 'Terms of Use' : 'Privacy Policy'}
              </h3>
              <button
                type="button"
                onClick={() => setModalType(null)}
                className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-stone-600 space-y-3 leading-relaxed max-h-[60vh] overflow-y-auto pr-1 whitespace-pre-line">
              <EditableText
                value={modalType === 'terms' ? contactSettings.termsText : contactSettings.privacyText}
                onSave={(next) =>
                  onUpdateSettings(
                    modalType === 'terms' ? { termsText: next } : { privacyText: next }
                  )
                }
                isEditMode={isEditMode}
                multiline
                as="div"
                ariaLabel={modalType === 'terms' ? 'Terms of Use text' : 'Privacy Policy text'}
              />
            </div>

            <div className="pt-3 border-t border-stone-100 text-right">
              <button
                type="button"
                onClick={() => setModalType(null)}
                className="px-4 py-1.5 bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer & Legal Editor Modal */}
      {isEditingFooter && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsEditingFooter(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white w-full max-w-lg shadow-xl p-6 border border-stone-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-editorial text-lg text-stone-900">Edit Footer & Legal Notice</h3>
              <button
                type="button"
                onClick={() => setIsEditingFooter(false)}
                className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-stone-700 mb-1">Studio Contact Email</label>
                <input
                  type="email"
                  value={draft.email}
                  onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Copyright Line</label>
                <input
                  type="text"
                  value={draft.copyrightText}
                  onChange={(e) => setDraft({ ...draft, copyrightText: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Terms of Use Text</label>
                <textarea
                  rows={4}
                  value={draft.termsText}
                  onChange={(e) => setDraft({ ...draft, termsText: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Privacy Policy Text</label>
                <textarea
                  rows={4}
                  value={draft.privacyText}
                  onChange={(e) => setDraft({ ...draft, privacyText: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditingFooter(false)}
                  className="px-4 py-2 border border-stone-200 text-stone-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-stone-900 text-white font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Footer</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </footer>
  );
};
