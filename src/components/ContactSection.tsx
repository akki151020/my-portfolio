import React, { useState } from 'react';
import { AuthorProfile, ContactSettings } from '../types';
import { CheckCircle2, Send, ExternalLink, Edit3, X, Save, Copy, Check, Film, FileText } from 'lucide-react';
import { EditableText } from './EditableText';

interface ContactSectionProps {
  author: AuthorProfile;
  contactSettings: ContactSettings;
  isEditMode: boolean;
  onUpdateSettings: (updates: Partial<ContactSettings>) => void;
  onUpdateAuthor?: (updates: Partial<AuthorProfile>) => void;
  pageCopy?: Record<string, string>;
  onUpdatePageCopy?: (key: string, value: string) => void;
}

export const ContactSection: React.FC<ContactSectionProps> = ({
  author,
  contactSettings,
  isEditMode,
  onUpdateSettings,
  onUpdateAuthor,
  pageCopy = {},
  onUpdatePageCopy,
}) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: 'general',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [copiedKey, setCopiedKey] = useState<'short' | 'full' | 'photo' | null>(null);

  const [isEditingContact, setIsEditingContact] = useState(false);
  const [draft, setDraft] = useState(contactSettings);

  const handleCopyKit = async (key: 'short' | 'full' | 'photo', value: string) => {
    let copied = false;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied && typeof document !== 'undefined') {
      const ta = document.createElement('textarea');
      ta.value = value;
      ta.setAttribute('readonly', '');
      ta.className = 'sr-only';
      document.body.appendChild(ta);
      ta.select();
      try {
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      } finally {
        document.body.removeChild(ta);
      }
    }
    if (copied) {
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2200);
    }
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!formData.name.trim()) errs.name = 'Please enter your name.';
    if (!formData.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim()))
      errs.email = 'Please enter a valid email.';
    if (!formData.message.trim()) errs.message = 'Please write a message.';
    return errs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    setSubmitError('');
    setIsSubmitting(true);
    try {
      if (typeof fetch !== 'undefined') {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        }).catch(() => null);
        if (res && res.status === 400) {
          const payload = (await res.json().catch(() => null)) as { error?: string } | null;
          setSubmitError(payload?.error || 'Please verify all required fields.');
          return;
        }
      }
      setSubmitted(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditor = () => {
    setDraft({ ...contactSettings });
    setIsEditingContact(true);
  };

  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(draft);
    setIsEditingContact(false);
  };

  const fullBioText = [author.shortBio, ...author.bioParagraphs].filter(Boolean).join('\n\n');

  return (
    <section
      id="contact"
      className="scroll-mt-24 py-12 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto border-t border-stone-200/80"
    >
      <div className="space-y-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200/80 pb-6">
          <div>
            <EditableText
              value={pageCopy.contactKicker || 'Inquiries & Press'}
              onSave={(next) => onUpdatePageCopy?.('contactKicker', next)}
              isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
              as="span"
              className="text-xs uppercase tracking-[0.2em] font-medium text-stone-600 inline-block"
              ariaLabel="Contact kicker"
            />
            <EditableText
              value={pageCopy.contactHeading || 'Contact, Media Kit & Representation'}
              onSave={(next) => onUpdatePageCopy?.('contactHeading', next)}
              isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
              as="h2"
              className="font-editorial text-3xl sm:text-4xl text-stone-900 font-normal mt-1"
              ariaLabel="Contact heading"
            />
          </div>

          {isEditMode && (
            <button
              type="button"
              onClick={openEditor}
              className="self-start sm:self-auto px-4 py-2 min-h-[36px] bg-stone-900 text-white hover:bg-stone-800 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Contact Info</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Column: Direct Studio, Representation, Media Kit & School Visits */}
          <div className="md:col-span-5 space-y-6 text-xs text-stone-700">
            <div className="space-y-1.5">
              <EditableText
                value={pageCopy.contactDeskLabel || 'Studio & General Desk'}
                onSave={(next) => onUpdatePageCopy?.('contactDeskLabel', next)}
                isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                as="span"
                className="uppercase tracking-wider text-[11px] text-stone-600 font-medium inline-block"
                ariaLabel="Studio desk label"
              />
              {isEditMode ? (
                <EditableText
                  value={contactSettings.email}
                  onSave={(next) => onUpdateSettings({ email: next })}
                  isEditMode={isEditMode}
                  as="p"
                  className="font-medium text-stone-900"
                  ariaLabel="Studio email"
                />
              ) : (
                <p>
                  <a
                    href={`mailto:${contactSettings.email.trim()}`}
                    className="py-1 inline-flex items-center font-medium text-stone-900 underline underline-offset-4 hover:text-stone-600"
                  >
                    {contactSettings.email}
                  </a>
                </p>
              )}
              <p className="text-stone-600 flex flex-wrap items-center gap-1.5">
                <EditableText
                  value={contactSettings.location}
                  onSave={(next) => onUpdateSettings({ location: next })}
                  isEditMode={isEditMode}
                  as="span"
                  ariaLabel="Studio location"
                />
                <span aria-hidden="true">·</span>
                <EditableText
                  value={contactSettings.officeHours}
                  onSave={(next) => onUpdateSettings({ officeHours: next })}
                  isEditMode={isEditMode}
                  as="span"
                  ariaLabel="Office hours"
                />
              </p>
            </div>

            {author.representation && (
              <div className="space-y-2.5 pt-4 border-t border-stone-200/70">
                <EditableText
                  value={pageCopy.contactRepLabel || 'Literary & Film Representation'}
                  onSave={(next) => onUpdatePageCopy?.('contactRepLabel', next)}
                  isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                  as="span"
                  className="uppercase tracking-wider text-[11px] text-stone-600 font-medium inline-block"
                  ariaLabel="Representation label"
                />
                <div>
                  <EditableText
                    value={author.representation.agentName}
                    onSave={(next) =>
                      onUpdateAuthor?.({
                        representation: {
                          agentName: next,
                          agency: author.representation?.agency || '',
                          agencyUrl: author.representation?.agencyUrl || '',
                          filmAgent: author.representation?.filmAgent,
                          filmAgency: author.representation?.filmAgency,
                        },
                      })
                    }
                    isEditMode={isEditMode && Boolean(onUpdateAuthor)}
                    as="p"
                    className="font-medium text-stone-900"
                    ariaLabel="Agent name"
                  />
                  <EditableText
                    value={author.representation.agency}
                    onSave={(next) =>
                      onUpdateAuthor?.({
                        representation: {
                          agentName: author.representation?.agentName || '',
                          agency: next,
                          agencyUrl: author.representation?.agencyUrl || '',
                          filmAgent: author.representation?.filmAgent,
                          filmAgency: author.representation?.filmAgency,
                        },
                      })
                    }
                    isEditMode={isEditMode && Boolean(onUpdateAuthor)}
                    as="p"
                    className="text-stone-600"
                    ariaLabel="Agency name"
                  />
                </div>
                {(author.representation.filmAgent || author.representation.filmAgency) && (
                  <div className="pt-1 flex items-start gap-2 text-stone-600">
                    <Film className="w-3.5 h-3.5 text-stone-600 mt-0.5 shrink-0" aria-hidden="true" />
                    <div>
                      <p className="font-medium text-stone-900">
                        {author.representation.filmAgent || 'Film & TV Rights'}
                      </p>
                      {author.representation.filmAgency && (
                        <p className="text-stone-600">{author.representation.filmAgency}</p>
                      )}
                    </div>
                  </div>
                )}
                {author.representation.agencyUrl && (
                  <a
                    href={author.representation.agencyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-1.5 min-h-[36px] text-stone-900 underline underline-offset-4 hover:text-stone-600 inline-flex items-center gap-1"
                  >
                    <span>Agency Website</span>
                    <ExternalLink className="w-2.5 h-2.5 text-stone-600" aria-hidden="true" />
                  </a>
                )}
              </div>
            )}

            <div className="space-y-2 pt-4 border-t border-stone-200/70">
              <EditableText
                value={pageCopy.contactPublicityLabel || 'Publicity & Media'}
                onSave={(next) => onUpdatePageCopy?.('contactPublicityLabel', next)}
                isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                as="span"
                className="uppercase tracking-wider text-[11px] text-stone-600 font-medium inline-block"
                ariaLabel="Publicity label"
              />
              <EditableText
                value={contactSettings.publicityName}
                onSave={(next) => onUpdateSettings({ publicityName: next })}
                isEditMode={isEditMode}
                as="p"
                className="text-stone-900 font-medium"
                ariaLabel="Publicity name"
              />
              {isEditMode ? (
                <EditableText
                  value={contactSettings.publicityEmail}
                  onSave={(next) => onUpdateSettings({ publicityEmail: next })}
                  isEditMode={isEditMode}
                  as="p"
                  className="text-stone-600"
                  ariaLabel="Publicity email"
                />
              ) : (
                <p>
                  <a
                    href={`mailto:${contactSettings.publicityEmail.trim()}`}
                    className="py-1 inline-flex items-center text-stone-700 underline underline-offset-4 hover:text-stone-950"
                  >
                    {contactSettings.publicityEmail}
                  </a>
                </p>
              )}
            </div>

            <div className="space-y-2 pt-4 border-t border-stone-200/70">
              <EditableText
                value={pageCopy.contactClubsLabel || 'Book Clubs & School Visits'}
                onSave={(next) => onUpdatePageCopy?.('contactClubsLabel', next)}
                isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                as="span"
                className="uppercase tracking-wider text-[11px] text-stone-600 font-medium inline-block"
                ariaLabel="Book clubs label"
              />
              <EditableText
                value={contactSettings.clubNote}
                onSave={(next) => onUpdateSettings({ clubNote: next })}
                isEditMode={isEditMode}
                multiline
                as="p"
                className="leading-relaxed text-stone-600"
                ariaLabel="Book clubs note"
              />
            </div>

            {/* Press & Media Kit Quick Copy Box */}
            <div className="p-4 bg-white border border-stone-200/90 space-y-3">
              <div className="flex items-center gap-2 text-stone-900 font-medium">
                <FileText className="w-3.5 h-3.5 text-stone-700 shrink-0" aria-hidden="true" />
                <span className="uppercase tracking-wider text-[11px]">Press &amp; Media Kit</span>
              </div>
              <p className="text-[11px] text-stone-600 leading-relaxed">
                Quick-copy official biography text and verified high-resolution headshot link for festival programs, interviews, and bookstore features.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyKit('short', author.shortBio)}
                  className="px-3 py-1.5 min-h-[36px] bg-stone-50 hover:bg-stone-100 border border-stone-200 text-stone-800 text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedKey === 'short' ? <Check className="w-3 h-3 text-emerald-700" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === 'short' ? 'Short Bio Copied' : 'Copy Short Bio'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyKit('full', fullBioText)}
                  className="px-3 py-1.5 min-h-[36px] bg-stone-50 hover:bg-stone-100 border border-stone-200 text-stone-800 text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedKey === 'full' ? <Check className="w-3 h-3 text-emerald-700" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === 'full' ? 'Full Bio Copied' : 'Copy Full Bio'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyKit('photo', author.photoUrl)}
                  className="px-3 py-1.5 min-h-[36px] bg-stone-50 hover:bg-stone-100 border border-stone-200 text-stone-800 text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedKey === 'photo' ? <Check className="w-3 h-3 text-emerald-700" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === 'photo' ? 'Photo URL Copied' : 'Copy Headshot URL'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Contact Form */}
          <div className="md:col-span-7 bg-white border border-stone-200/80 p-6 sm:p-8">
            {submitted ? (
              <div className="py-12 text-center space-y-3">
                <CheckCircle2 className="w-6 h-6 text-stone-900 mx-auto" />
                <h3 className="font-editorial text-lg text-stone-900">Message Delivered</h3>
                <p className="text-xs text-stone-600 max-w-sm mx-auto">
                  Thank you for writing. Your note has been forwarded to the author's studio desk.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setFormData({ name: '', email: '', subject: 'general', message: '' });
                  }}
                  className="mt-3 py-2 px-3 min-h-[36px] text-xs text-stone-900 underline underline-offset-4 font-medium cursor-pointer"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                {submitError && (
                  <p className="p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs">
                    {submitError}
                  </p>
                )}
                <div>
                  <label htmlFor="contact-name" className="block text-stone-700 font-medium mb-1">
                    Your Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Full name"
                    className="w-full min-h-[40px] px-3 py-2 bg-stone-50 border border-stone-300 text-stone-900 placeholder:text-stone-600 focus:outline-hidden focus:border-stone-900 transition-colors"
                  />
                  {errors.name && <p className="text-xs text-red-700 mt-1">{errors.name}</p>}
                </div>

                <div>
                  <label htmlFor="contact-email" className="block text-stone-700 font-medium mb-1">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="email@domain.com"
                    className="w-full min-h-[40px] px-3 py-2 bg-stone-50 border border-stone-300 text-stone-900 placeholder:text-stone-600 focus:outline-hidden focus:border-stone-900 transition-colors"
                  />
                  {errors.email && <p className="text-xs text-red-700 mt-1">{errors.email}</p>}
                </div>

                <div>
                  <label htmlFor="contact-subject" className="block text-stone-700 font-medium mb-1">
                    Inquiry
                  </label>
                  <select
                    id="contact-subject"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="w-full min-h-[40px] px-3 py-2 bg-stone-50 border border-stone-300 text-stone-900 focus:outline-hidden focus:border-stone-900 transition-colors cursor-pointer"
                  >
                    <option value="general">Reader Note</option>
                    <option value="bookclub">Book Club / School Visit Request</option>
                    <option value="event">Festival / Book Fair Invitation</option>
                    <option value="media">Press &amp; Interview Query</option>
                    <option value="rights">Subrights, Translation &amp; Film Inquiries</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-stone-700 font-medium mb-1">
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Your note..."
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 text-stone-900 placeholder:text-stone-600 focus:outline-hidden focus:border-stone-900 transition-colors"
                  />
                  {errors.message && <p className="text-xs text-red-700 mt-1">{errors.message}</p>}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 min-h-[40px] bg-stone-900 hover:bg-stone-800 disabled:opacity-70 text-white text-xs font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3 h-3" />
                  <span>{isSubmitting ? 'Sending...' : 'Send Note'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Contact Info Editor Modal */}
      {isEditingContact && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsEditingContact(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white w-full max-w-lg border border-stone-200 shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-editorial text-lg text-stone-900">Edit Contact Information</h3>
              <button
                type="button"
                onClick={() => setIsEditingContact(false)}
                aria-label="Close contact editor"
                className="p-2 text-stone-600 hover:text-stone-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveContact} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Studio Email</label>
                  <input
                    type="text"
                    value={draft.email}
                    onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Location</label>
                  <input
                    type="text"
                    value={draft.location}
                    onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Available Hours</label>
                <input
                  type="text"
                  value={draft.officeHours}
                  onChange={(e) => setDraft({ ...draft, officeHours: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Publicity Team Name</label>
                  <input
                    type="text"
                    value={draft.publicityName}
                    onChange={(e) => setDraft({ ...draft, publicityName: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Publicity Email</label>
                  <input
                    type="text"
                    value={draft.publicityEmail}
                    onChange={(e) => setDraft({ ...draft, publicityEmail: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Book Clubs & Events Note</label>
                <textarea
                  rows={3}
                  value={draft.clubNote}
                  onChange={(e) => setDraft({ ...draft, clubNote: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditingContact(false)}
                  className="px-4 py-2 border border-stone-200 text-stone-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-stone-900 text-white font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Contact Info</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
