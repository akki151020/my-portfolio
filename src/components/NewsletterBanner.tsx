import React, { useState } from 'react';
import { AuthorProfile } from '../types';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import { EditableText } from './EditableText';

interface NewsletterBannerProps {
  author: AuthorProfile;
  isEditMode: boolean;
  onEditAuthor?: () => void;
  onUpdateAuthor?: (updates: Partial<AuthorProfile>) => void;
  onNavigate?: (page: 'home' | 'about' | 'books' | 'blogs' | 'gallery', hash?: string) => void;
  pageCopy?: Record<string, string>;
  onUpdatePageCopy?: (key: string, value: string) => void;
}

export const NewsletterBanner: React.FC<NewsletterBannerProps> = ({
  author,
  isEditMode,
  onEditAuthor,
  onUpdateAuthor,
  onNavigate,
  pageCopy = {},
  onUpdatePageCopy,
}) => {
  const [email, setEmail] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please provide a valid email address.');
      return;
    }
    setError('');
    setIsSubmitting(true);
    try {
      if (typeof fetch !== 'undefined') {
        await fetch('/api/newsletter', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanEmail }),
        }).catch(() => {});
      }
      setIsSubscribed(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 border-y border-stone-200/60 bg-stone-50/50">
      <div className="max-w-xl mx-auto text-center space-y-4">
        <EditableText
          value={pageCopy.newsletterKicker || 'Newsletter'}
          onSave={(next) => onUpdatePageCopy?.('newsletterKicker', next)}
          isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
          as="span"
          className="text-[10px] uppercase tracking-[0.25em] font-medium text-stone-600 inline-block"
          ariaLabel="Newsletter kicker"
        />

        <EditableText
          value={author.newsletterHeading}
          onSave={(next) => onUpdateAuthor?.({ newsletterHeading: next })}
          isEditMode={isEditMode && Boolean(onUpdateAuthor)}
          multiline
          as="h2"
          className="font-editorial text-2xl sm:text-3xl text-stone-900 font-normal leading-snug"
          ariaLabel="Newsletter heading"
        />

        <EditableText
          value={author.newsletterSubtext}
          onSave={(next) => onUpdateAuthor?.({ newsletterSubtext: next })}
          isEditMode={isEditMode && Boolean(onUpdateAuthor)}
          multiline
          as="p"
          className="text-xs sm:text-sm text-stone-600 leading-relaxed max-w-md mx-auto"
          ariaLabel="Newsletter subtext"
        />

        {isSubscribed ? (
          <div className="pt-4 space-y-3">
            <div className="flex items-center justify-center gap-2 text-xs text-stone-800">
              <CheckCircle2 className="w-4 h-4 text-stone-900 shrink-0" />
              <EditableText
                value={
                  pageCopy.newsletterSuccessText ||
                  'Thank you for subscribing! Check your inbox for updates.'
                }
                onSave={(next) => onUpdatePageCopy?.('newsletterSuccessText', next)}
                isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                as="span"
                ariaLabel="Newsletter confirmation text"
              />
            </div>
            <div>
              <a
                href="/books#extras"
                onClick={(e) => {
                  if (!onNavigate || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  onNavigate('books', 'extras');
                }}
                className="py-2 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-stone-900 underline underline-offset-4 hover:text-stone-600 cursor-pointer"
              >
                <span>Open Bonus Chapters &amp; Book Club Kit</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="pt-4 max-w-md mx-auto space-y-2">
            <div className="flex gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Your email address"
                className="flex-1 min-h-[40px] px-3 py-2.5 text-xs bg-white border border-stone-300 rounded text-stone-900 placeholder:text-stone-600 focus:outline-hidden focus:border-stone-900 transition-colors"
                aria-label="Email address"
              />
              {isEditMode && onUpdatePageCopy ? (
                <div className="px-4 py-2.5 min-h-[40px] bg-stone-900 text-white text-xs font-medium rounded flex items-center gap-1.5 shrink-0">
                  <EditableText
                    value={pageCopy.newsletterButtonLabel || 'Join'}
                    onSave={(next) => onUpdatePageCopy('newsletterButtonLabel', next)}
                    isEditMode={true}
                    as="span"
                    ariaLabel="Newsletter submit button label"
                  />
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    aria-label="Submit newsletter email"
                    className="hover:opacity-80 cursor-pointer"
                  >
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 min-h-[40px] bg-stone-900 hover:bg-stone-800 disabled:opacity-70 text-white text-xs font-medium rounded transition-colors flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <span>{isSubmitting ? 'Joining...' : pageCopy.newsletterButtonLabel || 'Join'}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>
            {error && <p className="text-xs text-red-700 text-left pl-1">{error}</p>}
            <EditableText
              value={pageCopy.newsletterDisclaimer || 'No spam. Unsubscribe anytime.'}
              onSave={(next) => onUpdatePageCopy?.('newsletterDisclaimer', next)}
              isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
              as="p"
              className="text-[10px] text-stone-600 pt-1 inline-block"
              ariaLabel="Newsletter disclaimer"
            />
          </form>
        )}

        {isEditMode && onEditAuthor && (
          <div className="pt-2">
            <button
              type="button"
              onClick={onEditAuthor}
              className="text-xs text-stone-600 hover:text-stone-900 underline font-medium cursor-pointer"
            >
              Open Site Customizer
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
