import React, { useState } from 'react';
import { AuthorProfile, ContactSettings } from '../types';
import { CheckCircle2, Send, ExternalLink, Edit3, X, Save } from 'lucide-react';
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
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [isEditingContact, setIsEditingContact] = useState(false);
  const [draft, setDraft] = useState(contactSettings);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!formData.name.trim()) errs.name = 'Please enter your name.';
    if (!formData.email.trim() || !formData.email.includes('@'))
      errs.email = 'Please enter a valid email.';
    if (!formData.message.trim()) errs.message = 'Please write a message.';
    return errs;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    setSubmitted(true);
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

  return (
    <section
      id="contact"
      className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto"
    >
      <div className="space-y-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200/80 pb-6">
          <div>
            <EditableText
              value={pageCopy.contactKicker || 'Inquiries'}
              onSave={(next) => onUpdatePageCopy?.('contactKicker', next)}
              isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
              as="h2"
              className="text-xs uppercase tracking-[0.2em] font-medium text-stone-400"
              ariaLabel="Contact kicker"
            />
            <EditableText
              value={pageCopy.contactHeading || 'Get in Touch'}
              onSave={(next) => onUpdatePageCopy?.('contactHeading', next)}
              isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
              as="p"
              className="font-editorial text-3xl sm:text-4xl text-stone-900 font-normal mt-1"
              ariaLabel="Contact heading"
            />
          </div>

          {isEditMode && (
            <button
              type="button"
              onClick={openEditor}
              className="self-start sm:self-auto px-4 py-2 bg-stone-900 text-white hover:bg-stone-800 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Contact Info</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Column: Direct Studio, Representation & Media Inquiries */}
          <div className="md:col-span-5 space-y-6 text-xs text-stone-600">
            <div className="space-y-1.5">
              <EditableText
                value={pageCopy.contactDeskLabel || 'Studio & General Desk'}
                onSave={(next) => onUpdatePageCopy?.('contactDeskLabel', next)}
                isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                as="span"
                className="uppercase tracking-wider text-[11px] text-stone-400 font-medium inline-block"
                ariaLabel="Studio desk label"
              />
              <EditableText
                value={contactSettings.email}
                onSave={(next) => onUpdateSettings({ email: next })}
                isEditMode={isEditMode}
                as="p"
                className="font-medium text-stone-900"
                ariaLabel="Studio email"
              />
              <p className="text-stone-500 flex flex-wrap items-center gap-1.5">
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
              <div className="space-y-2 pt-4 border-t border-stone-200/70">
                <EditableText
                  value={pageCopy.contactRepLabel || 'Literary Representation'}
                  onSave={(next) => onUpdatePageCopy?.('contactRepLabel', next)}
                  isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                  as="span"
                  className="uppercase tracking-wider text-[11px] text-stone-400 font-medium inline-block"
                  ariaLabel="Representation label"
                />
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
                  ariaLabel="Agency name"
                />
                {author.representation.agencyUrl && (
                  <a
                    href={author.representation.agencyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-stone-900 underline underline-offset-4 hover:text-stone-500 inline-flex items-center gap-1 pt-1"
                  >
                    <span>Agency Website</span>
                    <ExternalLink className="w-2.5 h-2.5 opacity-60" />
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
                className="uppercase tracking-wider text-[11px] text-stone-400 font-medium inline-block"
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
              <EditableText
                value={contactSettings.publicityEmail}
                onSave={(next) => onUpdateSettings({ publicityEmail: next })}
                isEditMode={isEditMode}
                as="p"
                className="text-stone-500"
                ariaLabel="Publicity email"
              />
            </div>

            <div className="space-y-2 pt-4 border-t border-stone-200/70">
              <EditableText
                value={pageCopy.contactClubsLabel || 'Book Clubs & Events'}
                onSave={(next) => onUpdatePageCopy?.('contactClubsLabel', next)}
                isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                as="span"
                className="uppercase tracking-wider text-[11px] text-stone-400 font-medium inline-block"
                ariaLabel="Book clubs label"
              />
              <EditableText
                value={contactSettings.clubNote}
                onSave={(next) => onUpdateSettings({ clubNote: next })}
                isEditMode={isEditMode}
                multiline
                as="p"
                className="leading-relaxed text-stone-500"
                ariaLabel="Book clubs note"
              />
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
                  className="mt-3 text-xs text-stone-900 underline underline-offset-4 font-medium cursor-pointer"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block text-stone-700 font-medium mb-1">Your Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Full name"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-hidden focus:border-stone-900 transition-colors"
                  />
                  {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name}</p>}
                </div>

                <div>
                  <label className="block text-stone-700 font-medium mb-1">Email Address</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="email@domain.com"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-hidden focus:border-stone-900 transition-colors"
                  />
                  {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
                </div>

                <div>
                  <label className="block text-stone-700 font-medium mb-1">Inquiry</label>
                  <select
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900 focus:outline-hidden focus:border-stone-900 transition-colors cursor-pointer"
                  >
                    <option value="general">Reader Note</option>
                    <option value="bookclub">Book Club Visit Request</option>
                    <option value="event">Festival / Event Invitation</option>
                    <option value="media">Press & Interview Query</option>
                    <option value="rights">Subrights & Translations</option>
                  </select>
                </div>

                <div>
                  <label className="block text-stone-700 font-medium mb-1">Message</label>
                  <textarea
                    rows={4}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Your note..."
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-hidden focus:border-stone-900 transition-colors"
                  />
                  {errors.message && <p className="text-xs text-red-600 mt-1">{errors.message}</p>}
                </div>

                <button
                  type="submit"
                  className="px-6 py-2.5 bg-stone-900 hover:bg-stone-800 text-white text-xs font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3 h-3" />
                  <span>Send Note</span>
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
                className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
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
