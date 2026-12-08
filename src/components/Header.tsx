import React, { useState } from 'react';
import { AuthorProfile, PageId } from '../types';
import { getPagePath } from '../utils/seoData';
import { Edit3, Menu, X, Eye } from 'lucide-react';
import { EditableText } from './EditableText';

interface HeaderProps {
  author: AuthorProfile;
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  canEdit: boolean;
  isEditMode: boolean;
  onToggleEditMode: () => void;
  onOpenQuickEdit: () => void;
  onUpdateAuthor?: (updates: Partial<AuthorProfile>) => void;
  pageCopy?: Record<string, string>;
}

export const Header: React.FC<HeaderProps> = ({
  author,
  activePage,
  onNavigate,
  canEdit,
  isEditMode,
  onToggleEditMode,
  onOpenQuickEdit,
  onUpdateAuthor,
  pageCopy = {},
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const primaryLinks: Array<{ id: PageId; label: string }> = [
    { id: 'home', label: pageCopy.navHomeLabel || 'Home' },
    { id: 'about', label: pageCopy.navAboutLabel || 'About' },
    { id: 'books', label: pageCopy.navBooksLabel || 'Books' },
    { id: 'gallery', label: pageCopy.navGalleryLabel || 'Gallery' },
    { id: 'blogs', label: pageCopy.navBlogsLabel || 'Blogs' },
  ];

  const allMobileLinks = primaryLinks;

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, id: PageId) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  const headerBg =
    author.themePreset === 'contemporary'
      ? 'bg-white/95'
      : author.themePreset === 'parchment'
      ? 'bg-[#FDFBF7]/95'
      : 'bg-[#FAF9F5]/95';

  return (
    <header
      className={`sticky top-0 z-40 ${headerBg} backdrop-blur-md border-b border-stone-200/70 transition-colors`}
    >
      {/* Edit Mode Control Strip (Studio Workspace Only) */}
      {canEdit && isEditMode && (
        <div className="bg-stone-900 text-stone-100 px-4 py-2 text-xs flex items-center justify-between border-b border-stone-800">
          <div className="flex items-center gap-2">
            <span className="font-medium tracking-wider uppercase text-[11px]">
              Direct Editing Active
            </span>
            <span className="hidden sm:inline text-stone-300">
              · Click any text or image on the website to edit &amp; save directly (Studio only)
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenQuickEdit}
              className="text-stone-200 hover:text-white underline underline-offset-4 text-xs font-medium cursor-pointer"
            >
              Site Customizer
            </button>
            <button
              type="button"
              onClick={onToggleEditMode}
              className="px-2.5 py-1 bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs transition-colors cursor-pointer"
            >
              Exit Edit
            </button>
          </div>
        </div>
      )}

      {/* 3-Zone Top Bar: Single-line Wordmark — Single-line Crawler-Friendly Nav — Single Primary Action */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between gap-6">
        {/* Zone 1: Clean Single-Line Wordmark */}
        {canEdit && isEditMode && onUpdateAuthor ? (
          <div className="whitespace-nowrap shrink-0 text-left">
            <EditableText
              value={author.name}
              onSave={(next) => onUpdateAuthor({ name: next })}
              isEditMode={isEditMode}
              as="span"
              className="font-editorial text-xl sm:text-2xl font-normal tracking-tight text-stone-900"
              ariaLabel="Author name"
            />
          </div>
        ) : (
          <a
            href={getPagePath('home')}
            onClick={(e) => handleNavClick(e, 'home')}
            className="cursor-pointer group whitespace-nowrap shrink-0 text-left"
          >
            <span className="font-editorial text-xl sm:text-2xl font-normal tracking-tight text-stone-900 group-hover:text-stone-600 transition-colors">
              {author.name}
            </span>
          </a>
        )}

        {/* Zone 2: Clean Single-Line Crawler-Friendly Navigation Tabs */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7 text-xs font-medium tracking-wider uppercase text-stone-600"
        >
          {primaryLinks.map((link) => {
            const isActive = activePage === link.id;
            return (
              <a
                key={link.id}
                href={getPagePath(link.id)}
                onClick={(e) => handleNavClick(e, link.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`transition-colors whitespace-nowrap shrink-0 py-2 px-1 min-h-[36px] inline-flex items-center border-b cursor-pointer ${
                  isActive
                    ? 'border-stone-900 text-stone-900 font-semibold'
                    : 'border-transparent text-stone-600 hover:text-stone-950'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action (Studio Only) + Mobile Trigger */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {canEdit && (
            <button
              type="button"
              onClick={onToggleEditMode}
              className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 text-xs transition-colors cursor-pointer whitespace-nowrap ${
                isEditMode
                  ? 'bg-stone-900 text-white font-medium'
                  : 'text-stone-700 hover:text-stone-950 border border-stone-300 hover:border-stone-900'
              }`}
              title={isEditMode ? 'Switch to Reader View' : 'Enable Edit Mode to click & edit any text'}
            >
              {isEditMode ? (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span>Reader View</span>
                </>
              ) : (
                <>
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Site</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 text-stone-700 hover:text-stone-950 hover:bg-stone-100 cursor-pointer"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav className="md:hidden px-4 pt-2 pb-5 border-t border-stone-200 bg-white space-y-1 max-h-[80vh] overflow-y-auto">
          {allMobileLinks.map((link) => {
            const isActive = activePage === link.id;
            return (
              <a
                key={link.id}
                href={getPagePath(link.id)}
                onClick={(e) => handleNavClick(e, link.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full py-2.5 px-3 text-left text-xs uppercase tracking-wider font-medium transition-colors block cursor-pointer ${
                  isActive
                    ? 'bg-stone-100 text-stone-900 font-semibold'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
                }`}
              >
                {link.label}
              </a>
            );
          })}
          {canEdit && (
            <div className="pt-3 mt-2 border-t border-stone-100 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  onToggleEditMode();
                  setMobileMenuOpen(false);
                }}
                className="text-xs font-medium text-stone-800 hover:text-stone-950 flex items-center gap-1.5 py-1.5 px-3 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{isEditMode ? 'Exit Edit Mode' : 'Edit Site'}</span>
              </button>
              {isEditMode && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenQuickEdit();
                    setMobileMenuOpen(false);
                  }}
                  className="text-xs font-medium text-stone-900 underline py-1.5 px-3 cursor-pointer"
                >
                  Site Customizer
                </button>
              )}
            </div>
          )}
        </nav>
      )}
    </header>
  );
};
