import React from 'react';
import { ContactSettings, PageId } from '../types';
import { getPagePath } from '../utils/seoData';
import { EditableText } from './EditableText';
import { ArrowLeft, Mail, ShieldCheck, FileText } from 'lucide-react';

interface LegalPageProps {
  mode: 'privacy' | 'terms';
  authorName: string;
  contactSettings: ContactSettings;
  isEditMode: boolean;
  onNavigate: (page: PageId) => void;
  onUpdateSettings: (updates: Partial<ContactSettings>) => void;
}

export const LegalPage: React.FC<LegalPageProps> = ({
  mode,
  authorName,
  contactSettings,
  isEditMode,
  onNavigate,
  onUpdateSettings,
}) => {
  const isPrivacy = mode === 'privacy';
  const title = isPrivacy ? 'Privacy Policy' : 'Terms of Use';
  const textValue = isPrivacy ? contactSettings.privacyText : contactSettings.termsText;

  const handleLinkNav = (e: React.MouseEvent<HTMLAnchorElement>, page: PageId) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(page);
  };

  return (
    <section className="py-14 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
      <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-3 text-xs text-stone-500">
        <a
          href={getPagePath('home')}
          onClick={(e) => handleLinkNav(e, 'home')}
          className="inline-flex items-center gap-1.5 text-stone-700 hover:text-stone-950 font-medium transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Home</span>
        </a>
        <span aria-hidden="true">/</span>
        <span className="text-stone-900 font-medium">{title}</span>
      </nav>

      <header className="pb-8 border-b border-stone-200/80 space-y-3">
        <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] font-medium text-stone-500">
          {isPrivacy ? <ShieldCheck className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
          <span>{authorName} Official Website</span>
        </div>
        <h1 className="font-editorial text-3xl sm:text-4xl text-stone-900">{title}</h1>
        <p className="text-sm text-stone-500">
          Published legal notice for {authorName} and visitors of this official website.
        </p>
      </header>

      <article className="py-8 space-y-6 text-sm sm:text-base text-stone-700 leading-relaxed whitespace-pre-line">
        <EditableText
          value={textValue}
          onSave={(next) =>
            onUpdateSettings(isPrivacy ? { privacyText: next } : { termsText: next })
          }
          isEditMode={isEditMode}
          multiline
          as="div"
          ariaLabel={`${title} content`}
        />
        {!isPrivacy && (
          <section
            id="image-license"
            className="p-5 bg-stone-50 border border-stone-200/80 space-y-2 text-xs sm:text-sm text-stone-700"
          >
            <h2 className="font-editorial text-lg text-stone-900">
              Official Photograph, Cover Art &amp; Press Image License
            </h2>
            <p>
              All official author portraits, event photography, book covers, and editorial images
              displayed on this site are copyrighted works belonging to {authorName} and respective
              publishing houses.
            </p>
            <p>
              Media outlets, literary reviewers, bookstores, and educational institutions may
              request editorial usage permissions or acquire licensing clearance by contacting{' '}
              {contactSettings.email?.trim() ? (
                <a
                  href={`mailto:${contactSettings.email.trim()}`}
                  className="text-stone-900 underline underline-offset-4 hover:text-stone-600"
                >
                  {contactSettings.email.trim()}
                </a>
              ) : (
                'our editorial office'
              )}
              {contactSettings.publicityEmail?.trim() ? (
                <>
                  {' '}or{' '}
                  <a
                    href={`mailto:${contactSettings.publicityEmail.trim()}`}
                    className="text-stone-900 underline underline-offset-4 hover:text-stone-600"
                  >
                    {contactSettings.publicityEmail.trim()}
                  </a>
                </>
              ) : null}
              .
            </p>
          </section>
        )}
      </article>

      <div className="mt-6 pt-8 border-t border-stone-200/80 grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs text-stone-600">
        <div className="p-5 bg-white border border-stone-200/80 space-y-2">
          <h2 className="font-editorial text-base text-stone-900">Editorial &amp; Reader Contact</h2>
          {contactSettings.email?.trim() ? (
            <p className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-stone-500 shrink-0" />
              <a
                href={`mailto:${contactSettings.email.trim()}`}
                className="text-stone-900 underline underline-offset-4 hover:text-stone-600"
              >
                {contactSettings.email.trim()}
              </a>
            </p>
          ) : (
            <p className="text-stone-500">Official studio contact address can be configured in Studio settings.</p>
          )}
          {contactSettings.location?.trim() && (
            <p className="text-stone-500">Studio Base: {contactSettings.location.trim()}</p>
          )}
        </div>

        <div className="p-5 bg-white border border-stone-200/80 space-y-2">
          <h2 className="font-editorial text-base text-stone-900">Related Pages</h2>
          <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1">
            <a
              href={getPagePath(isPrivacy ? 'terms' : 'privacy')}
              onClick={(e) => handleLinkNav(e, isPrivacy ? 'terms' : 'privacy')}
              className="text-stone-900 underline underline-offset-4 hover:text-stone-600"
            >
              {isPrivacy ? 'Terms of Use' : 'Privacy Policy'}
            </a>
            <a
              href={getPagePath('about')}
              onClick={(e) => handleLinkNav(e, 'about')}
              className="text-stone-900 underline underline-offset-4 hover:text-stone-600"
            >
              About {authorName}
            </a>
            <a
              href={getPagePath('books')}
              onClick={(e) => handleLinkNav(e, 'books')}
              className="text-stone-900 underline underline-offset-4 hover:text-stone-600"
            >
              Books &amp; Catalog
            </a>
            <a
              href={getPagePath('blogs')}
              onClick={(e) => handleLinkNav(e, 'blogs')}
              className="text-stone-900 underline underline-offset-4 hover:text-stone-600"
            >
              Blogs &amp; Journal
            </a>
            <a
              href={getPagePath('gallery')}
              onClick={(e) => handleLinkNav(e, 'gallery')}
              className="text-stone-900 underline underline-offset-4 hover:text-stone-600"
            >
              Photo Gallery
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
