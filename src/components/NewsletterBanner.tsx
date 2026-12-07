import React, { useState } from 'react';
import { AuthorProfile } from '../types';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import { EditableText } from './EditableText';

interface NewsletterBannerProps {
  author: AuthorProfile;
  isEditMode: boolean;
  onEditAuthor?: () => void;
  onUpdateAuthor?: (updates: Partial<AuthorProfile>) => void;
  pageCopy?: Record<string, string>;
  onUpdatePageCopy?: (key: string, value: string) => void;
}

export const NewsletterBanner: React.FC<NewsletterBannerProps> = ({
  author,
  isEditMode,
  onEditAuthor,
  onUpdateAuthor,
  pageCopy = {},
  onUpdatePageCopy,
}) => {
  const [email, setEmail] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      setError('Please provide a valid email address.');
      return;
    }
    setError('');
    setIsSubscribed(true);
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
          <div className="pt-4 flex items-center justify-center gap-2 text-xs text-stone-800">
            <CheckCircle2 className="w-4 h-4 text-stone-900" />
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
                className="flex-1 px-3 py-2.5 text-xs bg-white border border-stone-200 rounded text-stone-900 placeholder:text-stone-600 focus:outline-hidden focus:border-stone-900 transition-colors"
                aria-label="Email address"
              />
              {isEditMode && onUpdatePageCopy ? (
                <div className="px-4 py-2.5 bg-stone-900 text-white text-xs font-medium rounded flex items-center gap-1.5 shrink-0">
                  <EditableText
                    value={pageCopy.newsletterButtonLabel || 'Join'}
                    onSave={(next) => onUpdatePageCopy('newsletterButtonLabel', next)}
                    isEditMode={true}
                    as="span"
                    ariaLabel="Newsletter submit button label"
                  />
                  <button
                    type="submit"
                    aria-label="Submit newsletter email"
                    className="hover:opacity-80 cursor-pointer"
                  >
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-stone-900 hover:bg-stone-800 text-white text-xs font-medium rounded transition-colors flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <span>{pageCopy.newsletterButtonLabel || 'Join'}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>
            {error && <p className="text-xs text-red-600 text-left pl-1">{error}</p>}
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
