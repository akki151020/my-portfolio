import React, { useState } from 'react';
import {
  AuthorProfile,
  FastFact,
  InspirationItem,
  EducationEntry,
  ParentInfo,
  AuthorityLink,
  KnowledgeFaqItem,
  Book,
  GalleryItem,
  PageId,
} from '../types';
import {
  Edit3,
  Save,
  X,
  Plus,
  Trash2,
  GraduationCap,
  Users,
  BookOpen,
  HelpCircle,
  RotateCcw,
  Copy,
  Check,
  ExternalLink,
  Mail,
} from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';
import { EditableText } from './EditableText';
import { EditableImage } from './EditableImage';
import {
  DEFAULT_SITE_URL,
  buildAuthorProfileLinks,
  buildAuthorTopicsAndPublishers,
  buildAuthorKnowledgeFaqs,
  buildPostalAddressFromLocation,
  resolveAuthorHomeLocation,
  resolveAuthorFaqs,
  getPagePath,
  getBookPath,
  toIsoDateString,
} from '../utils/seoData';
import { syncBookEditionFields, DEFAULT_AUTHOR_PORTRAIT_URL } from '../utils/authorData';
import { buildHeroImageAlt } from '../utils/imageAlt';

interface AboutSectionProps {
  author: AuthorProfile;
  books?: Book[];
  inspirations?: InspirationItem[];
  gallery?: GalleryItem[];
  pressEmail?: string;
  contactLocation?: string;
  isEditMode: boolean;
  onNavigate?: (page: PageId) => void;
  onSelectBook?: (book: Book, initialTab?: 'synopsis' | 'excerpt' | 'reviews') => void;
  onUpdateAuthor: (updates: Partial<AuthorProfile>) => void;
  onSaveBook?: (book: Book) => void;
  onSaveInspiration?: (item: InspirationItem) => void;
  onDeleteInspiration?: (id: string) => void;
  pageCopy?: Record<string, string>;
  onUpdatePageCopy?: (key: string, value: string) => void;
}

const FALLBACK_PORTRAIT = DEFAULT_AUTHOR_PORTRAIT_URL;

export const AboutSection: React.FC<AboutSectionProps> = ({
  author,
  books = [],
  inspirations = [],
  gallery = [],
  pressEmail,
  contactLocation,
  isEditMode,
  onNavigate,
  onSelectBook,
  onUpdateAuthor,
  onSaveBook,
  onSaveInspiration,
  onDeleteInspiration,
  pageCopy = {},
  onUpdatePageCopy,
}) => {
  const [copiedKey, setCopiedKey] = useState<'short' | 'full' | 'bib' | null>(null);
  const [isBioModalOpen, setIsBioModalOpen] = useState(false);
  const [formShortBio, setFormShortBio] = useState(author.shortBio);
  const [formLongBio, setFormLongBio] = useState(author.bioParagraphs.join('\n\n'));
  const [formHeadshotUrl, setFormHeadshotUrl] = useState(author.photoUrl);
  const [formCaption, setFormCaption] = useState(author.photoCaption || '');
  const [formLanguages, setFormLanguages] = useState(author.languages || 'English');
  const [formAwards, setFormAwards] = useState(author.awards || '');
  const [formTopics, setFormTopics] = useState(author.knownForTopics || '');
  const [formPublishersNote, setFormPublishersNote] = useState(author.publishersNote || '');
  const [formFastFacts, setFormFastFacts] = useState<FastFact[]>(author.fastFacts || []);
  const [formEducation, setFormEducation] = useState<EducationEntry[]>(author.education || []);
  const [formParents, setFormParents] = useState<ParentInfo>(author.parents || {});
  const [formBirthPlace, setFormBirthPlace] = useState(author.birthPlace || '');
  const [formNationality, setFormNationality] = useState(author.nationality || '');
  const [formAuthorityLinks, setFormAuthorityLinks] = useState<AuthorityLink[]>(
    author.authorityLinks || []
  );
  const [formFaqs, setFormFaqs] = useState<KnowledgeFaqItem[]>(() =>
    resolveAuthorFaqs({ author, books })
  );
  const [formFaqsCustomized, setFormFaqsCustomized] = useState<boolean>(
    Array.isArray(author.knowledgeFaqs)
  );
  const [formSocials, setFormSocials] = useState(author.socials);

  const [editingInspiration, setEditingInspiration] = useState<InspirationItem | null>(null);
  const [deletingInspiration, setDeletingInspiration] = useState<InspirationItem | null>(null);

  const educationList = author.education || [];
  const parentsInfo: ParentInfo = author.parents || {};

  const { topics, publishers, languages } = buildAuthorTopicsAndPublishers({ author, books });
  const knowledgeFaqs = resolveAuthorFaqs({ author, books });
  const hasCustomFaqs = Array.isArray(author.knowledgeFaqs);

  const openBioModal = () => {
    setFormShortBio(author.shortBio);
    setFormLongBio(author.bioParagraphs.join('\n\n'));
    setFormHeadshotUrl(author.photoUrl);
    setFormCaption(author.photoCaption || '');
    setFormLanguages(author.languages || languages.join(', '));
    setFormAwards(author.awards || '');
    setFormTopics(author.knownForTopics || topics.join(', '));
    setFormPublishersNote(author.publishersNote ?? publishers.join(', '));
    setFormFastFacts((author.fastFacts || []).map((f) => ({ ...f })));
    setFormEducation((author.education || []).map((e) => ({ ...e })));
    setFormParents({ ...(author.parents || {}) });
    setFormBirthPlace(author.birthPlace || '');
    setFormNationality(author.nationality || '');
    setFormAuthorityLinks((author.authorityLinks || []).map((l) => ({ ...l })));
    setFormFaqs(resolveAuthorFaqs({ author, books }).map((f) => ({ ...f })));
    setFormFaqsCustomized(Array.isArray(author.knowledgeFaqs));
    setFormSocials({ ...author.socials });
    setIsBioModalOpen(true);
  };

  const handleSaveBio = (e: React.FormEvent) => {
    e.preventDefault();
    const paragraphs = formLongBio.split('\n\n').map((p) => p.trim()).filter(Boolean);
    const cleanedFaqs = formFaqs
      .map((f, idx) => ({
        id: f.id || `faq-${Date.now()}-${idx}`,
        question: f.question.trim(),
        answer: f.answer.trim(),
      }))
      .filter((f) => f.question || f.answer);

    onUpdateAuthor({
      shortBio: formShortBio.trim(),
      bioParagraphs: paragraphs.length > 0 ? paragraphs : author.bioParagraphs,
      photoUrl: formHeadshotUrl.trim() || author.photoUrl,
      photoCaption: formCaption.trim(),
      fastFacts: formFastFacts.filter((f) => f.label.trim() && f.value.trim()),
      education: formEducation.filter((ed) => ed.institution.trim() || ed.degree.trim()),
      parents: {
        fatherName: formParents.fatherName?.trim() || '',
        motherName: formParents.motherName?.trim() || '',
        familyLocation: formParents.familyLocation?.trim() || '',
        familyNote: formParents.familyNote?.trim() || '',
      },
      birthPlace: formBirthPlace.trim(),
      nationality: formNationality.trim(),
      languages: formLanguages.trim() || 'English',
      awards: formAwards.trim(),
      knownForTopics: formTopics.trim(),
      publishersNote: formPublishersNote.trim() || undefined,
      knowledgeFaqs: formFaqsCustomized ? cleanedFaqs : undefined,
      authorityLinks: formAuthorityLinks.filter((l) => l.label.trim() && l.url.trim()),
      socials: formSocials,
    });
    setIsBioModalOpen(false);
  };

  const handleUpdateFaq = (faqId: string, updates: Partial<KnowledgeFaqItem>) => {
    const nextFaqs = knowledgeFaqs.map((f) => (f.id === faqId ? { ...f, ...updates } : f));
    onUpdateAuthor({ knowledgeFaqs: nextFaqs });
  };

  const handleAddFaq = () => {
    const newFaq: KnowledgeFaqItem = {
      id: 'faq-' + Date.now(),
      question: `What is ${author.name} known for?`,
      answer: 'Add a clear, concise answer for readers and Google Knowledge Graph.',
    };
    onUpdateAuthor({ knowledgeFaqs: [...knowledgeFaqs, newFaq] });
  };

  const handleDeleteFaq = (faqId: string) => {
    const nextFaqs = knowledgeFaqs.filter((f) => f.id !== faqId);
    onUpdateAuthor({ knowledgeFaqs: nextFaqs });
  };

  const handleResetAutoFaqs = () => {
    onUpdateAuthor({ knowledgeFaqs: undefined });
  };

  const updateEducationEntry = (id: string, updates: Partial<EducationEntry>) => {
    const updated = educationList.map((entry) =>
      entry.id === id ? { ...entry, ...updates } : entry
    );
    onUpdateAuthor({ education: updated });
  };

  const addEducationEntry = () => {
    const newEntry: EducationEntry = {
      id: 'edu-' + Date.now(),
      degree: 'Degree / Qualification',
      field: 'Field of Study',
      institution: 'University or School Name',
      location: 'City, Country',
      year: 'Year',
    };
    onUpdateAuthor({ education: [...educationList, newEntry] });
  };

  const removeEducationEntry = (id: string) => {
    onUpdateAuthor({ education: educationList.filter((entry) => entry.id !== id) });
  };

  const updateParentField = (updates: Partial<ParentInfo>) => {
    onUpdateAuthor({
      parents: {
        ...parentsInfo,
        ...updates,
      },
    });
  };

  const fastFactsList =
    author.fastFacts && author.fastFacts.length > 0
      ? author.fastFacts
      : [
          { id: 'ff-1', label: 'Occupation', value: 'Author, Novelist' },
          { id: 'ff-2', label: 'Genres', value: topics.slice(0, 3).join(', ') || 'Fiction' },
        ];

  return (
    <section id="about" className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
      <div className="space-y-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200/80 pb-6">
          <div>
            <EditableText
              value={pageCopy.aboutKicker || 'Biography'}
              onSave={(next) => onUpdatePageCopy?.('aboutKicker', next)}
              isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
              as="span"
              className="text-xs uppercase tracking-[0.2em] font-medium text-stone-600 inline-block"
              ariaLabel="About section kicker"
            />
            <EditableText
              value={pageCopy.aboutHeading || `About ${author.name}`}
              onSave={(next) => onUpdatePageCopy?.('aboutHeading', next)}
              isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
              as="h1"
              className="font-editorial text-3xl sm:text-4xl text-stone-900 font-normal mt-1"
              ariaLabel="About section heading"
            />
          </div>

          {isEditMode && (
            <button
              type="button"
              onClick={openBioModal}
              className="self-start sm:self-auto px-4 py-2 bg-stone-900 text-white hover:bg-stone-800 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Bio & Fast Facts</span>
            </button>
          )}
        </div>

        {/* 2-Column Editorial Layout with Person Schema Microdata */}
        <div
          itemScope
          itemType="https://schema.org/Person"
          className="space-y-14"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-12 lg:gap-16 items-start">
            {/* Left Column: Portrait & Knowledge Card */}
            <div className="md:col-span-5 space-y-6">
              <div className="w-full aspect-4/5 overflow-hidden bg-stone-100 relative group border border-stone-200/70">
                <EditableImage
                  itemProp="image"
                  src={author.photoUrl || FALLBACK_PORTRAIT}
                  fallbackSrc={FALLBACK_PORTRAIT}
                  alt={buildHeroImageAlt({
                    authorName: author.name,
                    authorPhotoCaption: author.photoCaption,
                    heroImage: author.photoUrl,
                    subtitle: author.subtitle,
                  })}
                  loading="eager"
                  decoding="sync"
                  fetchPriority="high"
                  targetWidth={640}
                  responsiveWidths={[480, 640, 800]}
                  sizes="(max-width: 767px) 92vw, 39vw"
                  width={640}
                  height={800}
                  className="w-full h-full object-cover object-top"
                  isEditMode={isEditMode}
                  onSave={(nextUrl) => onUpdateAuthor({ photoUrl: nextUrl })}
                  label="Author Headshot"
                />
              </div>

              {(author.photoCaption || isEditMode) && (
                <EditableText
                  value={author.photoCaption || ''}
                  onSave={(next) => onUpdateAuthor({ photoCaption: next })}
                  isEditMode={isEditMode}
                  as="p"
                  placeholder="Add portrait caption"
                  className="text-[11px] text-stone-600 leading-normal"
                  ariaLabel="Author photo caption"
                />
              )}

              {/* Editable Fast Facts Card */}
              <div className="pt-4 border-t border-stone-200/70 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2 pb-1">
                  <EditableText
                    value={pageCopy.aboutFactsHeading || 'Fast Facts & Reference'}
                    onSave={(next) => onUpdatePageCopy?.('aboutFactsHeading', next)}
                    isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                    as="div"
                    className="text-[10px] uppercase tracking-[0.18em] text-stone-600 font-medium"
                    ariaLabel="Fast facts heading"
                  />
                  {isEditMode && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateAuthor({
                          fastFacts: [
                            ...fastFactsList,
                            { id: 'ff-' + Date.now(), label: 'Detail', value: 'Value' },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 px-2 py-0.5 bg-stone-100 hover:bg-stone-200 text-stone-700 text-[10px] font-medium cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Fact</span>
                    </button>
                  )}
                </div>

                <div className="divide-y divide-stone-100">
                  <div className="py-1.5 flex justify-between gap-4">
                    <EditableText
                      value={pageCopy.aboutFactNameLabel || 'Name'}
                      onSave={(next) => onUpdatePageCopy?.('aboutFactNameLabel', next)}
                      isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                      as="span"
                      className="text-stone-600"
                      ariaLabel="Fast fact name label"
                    />
                    <EditableText
                      value={author.name}
                      onSave={(next) => onUpdateAuthor({ name: next })}
                      isEditMode={isEditMode}
                      as="span"
                      className="text-stone-900 font-medium text-right"
                      ariaLabel="Author full name"
                    />
                  </div>
                  <meta itemProp="name" content={author.name} />
                  {fastFactsList.map((fact) => (
                    <div key={fact.id} className="py-1.5 flex items-center justify-between gap-3">
                      <EditableText
                        value={fact.label}
                        onSave={(next) =>
                          onUpdateAuthor({
                            fastFacts: fastFactsList.map((f) =>
                              f.id === fact.id ? { ...f, label: next } : f
                            ),
                          })
                        }
                        isEditMode={isEditMode}
                        as="span"
                        className="text-stone-600"
                        ariaLabel="Fact label"
                      />
                      <div className="flex items-center gap-1.5 justify-end">
                        <EditableText
                          value={fact.value}
                          onSave={(next) =>
                            onUpdateAuthor({
                              fastFacts: fastFactsList.map((f) =>
                                f.id === fact.id ? { ...f, value: next } : f
                              ),
                            })
                          }
                          isEditMode={isEditMode}
                          as="span"
                          className="text-stone-800 text-right"
                          ariaLabel="Fact value"
                        />
                        {isEditMode && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateAuthor({
                                fastFacts: fastFactsList.filter((f) => f.id !== fact.id),
                              })
                            }
                            aria-label={`Delete fact ${fact.label}`}
                            className="p-0.5 text-stone-400 hover:text-red-600 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  <div className="py-1.5 flex justify-between gap-4">
                    <EditableText
                      value={pageCopy.aboutFactLangLabel || 'Languages'}
                      onSave={(next) => onUpdatePageCopy?.('aboutFactLangLabel', next)}
                      isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                      as="span"
                      className="text-stone-600"
                      ariaLabel="Fast fact languages label"
                    />
                    <span itemProp="knowsLanguage" className="text-stone-800 text-right">
                      <EditableText
                        value={author.languages || languages.join(', ')}
                        onSave={(next) => onUpdateAuthor({ languages: next })}
                        isEditMode={isEditMode}
                        as="span"
                        ariaLabel="Published languages"
                      />
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Bio Narrative */}
            <div className="md:col-span-7 space-y-8">
              <EditableText
                value={author.shortBio}
                onSave={(next) => onUpdateAuthor({ shortBio: next })}
                isEditMode={isEditMode}
                multiline
                as="p"
                className="font-editorial text-lg sm:text-xl text-stone-800 leading-relaxed font-normal italic"
                ariaLabel="Short bio quote"
              />

              <div className="space-y-4 text-stone-600 text-sm sm:text-base leading-relaxed font-normal">
                {author.bioParagraphs.map((paragraph, index) => (
                  <div key={index} className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <EditableText
                        value={paragraph}
                        onSave={(next) => {
                          const updated = [...author.bioParagraphs];
                          updated[index] = next;
                          onUpdateAuthor({ bioParagraphs: updated });
                        }}
                        isEditMode={isEditMode}
                        multiline
                        as="p"
                        ariaLabel={`Biography paragraph ${index + 1}`}
                      />
                    </div>
                    {isEditMode && author.bioParagraphs.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateAuthor({
                            bioParagraphs: author.bioParagraphs.filter((_, i) => i !== index),
                          })
                        }
                        aria-label={`Remove biography paragraph ${index + 1}`}
                        className="p-1 text-stone-400 hover:text-red-600 cursor-pointer shrink-0 mt-0.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
                {isEditMode && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateAuthor({
                        bioParagraphs: [
                          ...author.bioParagraphs,
                          'Write another paragraph about your books, background, or creative journey.',
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-medium cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Bio Paragraph</span>
                  </button>
                )}
              </div>

              <div className="pt-6 border-t border-stone-200/70 space-y-4 text-xs text-stone-600 leading-relaxed">
                <div className="flex items-center justify-between gap-2">
                  <EditableText
                    value={pageCopy.aboutAuthorityHeading || 'Notable Works, Publishers & Topics'}
                    onSave={(next) => onUpdatePageCopy?.('aboutAuthorityHeading', next)}
                    isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                    as="span"
                    className="uppercase tracking-wider text-[11px] text-stone-600 font-medium inline-block"
                    ariaLabel="Literary authority heading"
                  />
                  {onNavigate && (
                    <div className="flex flex-wrap items-center gap-3">
                      <a
                        href={getPagePath('books')}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                          e.preventDefault();
                          onNavigate('books');
                        }}
                        className="py-2 px-1 min-h-[36px] text-[11px] font-medium text-stone-800 underline underline-offset-4 hover:text-stone-600 inline-flex items-center gap-1"
                      >
                        <BookOpen className="w-3 h-3" aria-hidden="true" />
                        <EditableText
                          value={pageCopy.aboutViewBibLabel || 'View Full Bibliography'}
                          onSave={(next) => onUpdatePageCopy?.('aboutViewBibLabel', next)}
                          isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                          as="span"
                          ariaLabel="View bibliography link label"
                        />
                      </a>
                      <span className="text-stone-300" aria-hidden="true">·</span>
                      <a
                        href={getPagePath('blogs')}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                          e.preventDefault();
                          onNavigate('blogs');
                        }}
                        className="py-2 px-1 min-h-[36px] inline-flex items-center text-[11px] font-medium text-stone-700 underline underline-offset-4 hover:text-stone-950"
                      >
                        Blogs &amp; Guides
                      </a>
                      <span className="text-stone-300" aria-hidden="true">·</span>
                      <a
                        href={getPagePath('gallery')}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                          e.preventDefault();
                          onNavigate('gallery');
                        }}
                        className="py-2 px-1 min-h-[36px] inline-flex items-center text-[11px] font-medium text-stone-700 underline underline-offset-4 hover:text-stone-950"
                      >
                        Photo Gallery
                      </a>
                    </div>
                  )}
                </div>

                {books.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {books.map((book) => {
                      const bookHref = getBookPath(book);
                      const bookIsoDate = toIsoDateString(book.releaseDate);
                      const cleanTitle = book.title.trim();
                      const cleanPubName = book.publisherInfo?.name?.trim() || '';
                      return (
                      <article
                        key={book.id}
                        itemProp="workExample"
                        itemScope
                        itemType="https://schema.org/Book"
                        className="p-3 bg-white border border-stone-200/80 hover:border-stone-400 transition-colors space-y-1"
                      >
                        <meta itemProp="url" content={`${DEFAULT_SITE_URL}${bookHref}`} />
                        <meta itemProp="name" content={cleanTitle} />
                        {bookIsoDate && <meta itemProp="datePublished" content={bookIsoDate} />}
                        <span itemProp="author" itemScope itemType="https://schema.org/Person">
                          <meta itemProp="name" content={author.name.trim()} />
                        </span>
                        {isEditMode && onSaveBook ? (
                          <span className="block">
                            <EditableText
                              value={book.title}
                              onSave={(next) => onSaveBook({ ...book, title: next })}
                              isEditMode={isEditMode}
                              as="span"
                              className="font-editorial text-sm text-stone-900 block"
                              ariaLabel={`Edit ${cleanTitle} title`}
                            />
                          </span>
                        ) : (
                          <a
                            href={bookHref}
                            onClick={(e) => {
                              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                              if (onSelectBook) {
                                e.preventDefault();
                                onSelectBook(book, 'synopsis');
                              } else if (onNavigate) {
                                e.preventDefault();
                                onNavigate('books');
                              }
                            }}
                            className="py-1.5 min-h-[36px] flex items-center font-editorial text-sm text-stone-900 hover:underline underline-offset-4 leading-snug"
                          >
                            <span className="line-clamp-2">{cleanTitle}</span>
                          </a>
                        )}
                        <div className="text-[11px] text-stone-600 flex flex-wrap items-center gap-1">
                          <span itemProp="genre">
                            <EditableText
                              value={book.genre}
                              onSave={(next) => onSaveBook?.({ ...book, genre: next })}
                              isEditMode={isEditMode && Boolean(onSaveBook)}
                              as="span"
                              ariaLabel={`Edit ${cleanTitle} genre`}
                            />
                          </span>
                          {(cleanPubName || (isEditMode && onSaveBook)) && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span itemProp="publisher" itemScope itemType="https://schema.org/Organization">
                                <meta itemProp="name" content={cleanPubName || 'Independent Press'} />
                                <EditableText
                                  value={book.publisherInfo?.name || ''}
                                  onSave={(next) =>
                                    onSaveBook?.(syncBookEditionFields(book, {}, { name: next }))
                                  }
                                  isEditMode={isEditMode && Boolean(onSaveBook)}
                                  as="span"
                                  placeholder="Add publisher"
                                  ariaLabel={`Edit ${cleanTitle} publisher`}
                                />
                              </span>
                            </>
                          )}
                        </div>
                        {(book.isbn || book.publisherInfo?.isbn13 || (isEditMode && onSaveBook)) && (
                          <div className="text-[10px] font-mono text-stone-600 flex items-center gap-1">
                            <span>ISBN:</span>
                            <span itemProp="isbn">
                              <EditableText
                                value={(book.isbn || book.publisherInfo?.isbn13 || '').trim()}
                                onSave={(next) =>
                                  onSaveBook?.(syncBookEditionFields(book, { isbn: next }))
                                }
                                isEditMode={isEditMode && Boolean(onSaveBook)}
                                as="span"
                                placeholder="Add ISBN"
                                ariaLabel={`Edit ${cleanTitle} ISBN`}
                              />
                            </span>
                          </div>
                        )}
                      </article>
                      );
                    })}
                  </div>
                )}

                <div className="space-y-1.5 pt-1">
                  <div className="flex flex-wrap items-baseline gap-1.5">
                    <EditableText
                      value={pageCopy.aboutGenresLabel || 'Genres & Expertise:'}
                      onSave={(next) => onUpdatePageCopy?.('aboutGenresLabel', next)}
                      isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                      as="span"
                      className="text-stone-600"
                      ariaLabel="Genres label"
                    />
                    <span itemProp="knowsAbout" className="text-stone-800 font-medium">
                      <EditableText
                        value={author.knownForTopics || topics.join(', ')}
                        onSave={(next) => onUpdateAuthor({ knownForTopics: next })}
                        isEditMode={isEditMode}
                        as="span"
                        ariaLabel="Author topics and genres"
                      />
                    </span>
                  </div>
                  {(publishers.length > 0 || author.publishersNote?.trim() || isEditMode) && (
                    <div className="flex flex-wrap items-baseline gap-1.5">
                      <EditableText
                        value={pageCopy.aboutPublishersLabel || 'Publishers:'}
                        onSave={(next) => onUpdatePageCopy?.('aboutPublishersLabel', next)}
                        isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                        as="span"
                        className="text-stone-600"
                        ariaLabel="Publishers label"
                      />
                      <span className="text-stone-800">
                        <EditableText
                          value={author.publishersNote ?? publishers.join(', ')}
                          onSave={(next) =>
                            onUpdateAuthor({ publishersNote: next.trim() || undefined })
                          }
                          isEditMode={isEditMode}
                          as="span"
                          allowEmpty
                          placeholder="Add publishers"
                          ariaLabel="Author publishers summary"
                        />
                      </span>
                    </div>
                  )}
                  {(author.awards?.trim() || isEditMode) && (
                    <div className="flex flex-wrap items-baseline gap-1.5">
                      <EditableText
                        value={pageCopy.aboutMilestonesLabel || 'Milestones & Recognition:'}
                        onSave={(next) => onUpdatePageCopy?.('aboutMilestonesLabel', next)}
                        isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                        as="span"
                        className="text-stone-600"
                        ariaLabel="Milestones label"
                      />
                      <span itemProp="award" className="text-stone-800">
                        <EditableText
                          value={author.awards || ''}
                          onSave={(next) => onUpdateAuthor({ awards: next })}
                          isEditMode={isEditMode}
                          as="span"
                          allowEmpty
                          placeholder="Add bestseller milestones, awards, or media features"
                          ariaLabel="Author awards and milestones"
                        />
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-stone-200/70 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                <EditableText
                  value={pageCopy.aboutProfilesLabel || 'Profiles & Links:'}
                  onSave={(next) => onUpdatePageCopy?.('aboutProfilesLabel', next)}
                  isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                  as="span"
                  className="text-[11px] uppercase tracking-wider text-stone-600"
                  ariaLabel="Profiles and links label"
                />
                {buildAuthorProfileLinks(author).map((link, idx) => (
                  <React.Fragment key={link.id}>
                    {idx > 0 && (
                      <span className="text-stone-300" aria-hidden="true">
                        ·
                      </span>
                    )}
                    <a
                      href={link.url}
                      target="_blank"
                      rel="me noopener noreferrer"
                      itemProp="sameAs"
                      className="py-2 px-1 min-h-[36px] inline-flex items-center text-stone-700 hover:text-stone-950 transition-colors underline underline-offset-4"
                    >
                      {link.label}
                    </a>
                  </React.Fragment>
                ))}
                {isEditMode && (
                  <button
                    type="button"
                    onClick={openBioModal}
                    className="ml-auto px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-medium cursor-pointer"
                  >
                    + Add / Edit Links
                  </button>
                )}
              </div>
            </div>
          </div>

        {/* Crawler-Friendly Education & Parents Section (Google Knowledge Panel Entity Block) */}
        <section
          aria-labelledby="education-parents-heading"
          className="pt-10 border-t border-stone-200/80 space-y-8"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <EditableText
                value={pageCopy.aboutEduKicker || 'Credentials & Heritage'}
                onSave={(next) => onUpdatePageCopy?.('aboutEduKicker', next)}
                isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                as="span"
                className="text-xs uppercase tracking-[0.2em] font-medium text-stone-600 inline-block"
                ariaLabel="Education and parents kicker"
              />
              <EditableText
                id="education-parents-heading"
                value={pageCopy.aboutEduHeading || 'Education & Parents'}
                onSave={(next) => onUpdatePageCopy?.('aboutEduHeading', next)}
                isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                as="h2"
                className="font-editorial text-2xl text-stone-900 mt-1"
                ariaLabel="Education and parents heading"
              />
            </div>

            {isEditMode && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={addEducationEntry}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Education</span>
                </button>
                <button
                  type="button"
                  onClick={openBioModal}
                  className="inline-flex items-center gap-1 px-3 py-1.5 border border-stone-300 text-stone-700 hover:border-stone-900 text-xs font-medium cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit All Details</span>
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Education Column (alumniOf -> EducationalOrganization) */}
            <div className="lg:col-span-7 bg-white border border-stone-200/80 p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
                <GraduationCap className="w-4 h-4 text-stone-500" />
                <EditableText
                  value={pageCopy.aboutEduCardTitle || 'Education & Academic Background'}
                  onSave={(next) => onUpdatePageCopy?.('aboutEduCardTitle', next)}
                  isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                  as="h3"
                  className="text-xs uppercase tracking-[0.16em] font-semibold text-stone-800"
                  ariaLabel="Education card heading"
                />
              </div>

              {educationList.length === 0 ? (
                <p className="text-xs text-stone-500 italic">
                  {isEditMode
                    ? 'Click "Add Education" to list your university, college, school, and degrees.'
                    : 'Academic credentials will appear here.'}
                </p>
              ) : (
                <div className="divide-y divide-stone-100">
                  {educationList.map((edu) => {
                    const safeEduUrl =
                      edu.url && /^https?:\/\//i.test(edu.url.trim()) ? edu.url.trim() : '';
                    const eduAddr = buildPostalAddressFromLocation(
                      edu.location,
                      /india|indian/i.test(author.nationality || '') ? 'IN' : undefined
                    );
                    return (
                    <article
                      key={edu.id}
                      itemProp="alumniOf"
                      itemScope
                      itemType="https://schema.org/EducationalOrganization"
                      className="py-3.5 first:pt-0 last:pb-0 relative space-y-1"
                    >
                      {isEditMode && (
                        <button
                          type="button"
                          onClick={() => removeEducationEntry(edu.id)}
                          className="absolute top-3 right-0 p-1 text-stone-400 hover:text-red-700 cursor-pointer"
                          title="Remove education entry"
                          aria-label="Remove education entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <div className="flex flex-wrap items-baseline justify-between gap-2 pr-7">
                        {isEditMode || !safeEduUrl ? (
                          <EditableText
                            value={edu.institution}
                            onSave={(next) => updateEducationEntry(edu.id, { institution: next })}
                            isEditMode={isEditMode}
                            as="h4"
                            placeholder="University / College Name"
                            className="font-editorial text-lg text-stone-900"
                            ariaLabel="Educational institution name"
                          />
                        ) : (
                          <h4 className="font-editorial text-lg text-stone-900">
                            <a
                              href={safeEduUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              itemProp="url"
                              className="inline-flex items-center gap-1.5 hover:underline underline-offset-4 decoration-stone-400"
                            >
                              <span>{edu.institution}</span>
                              <ExternalLink className="w-3.5 h-3.5 text-stone-400 shrink-0" aria-hidden="true" />
                            </a>
                          </h4>
                        )}
                        {isEditMode && safeEduUrl && <meta itemProp="url" content={safeEduUrl} />}
                        <meta itemProp="name" content={edu.institution} />
                        {(edu.year || isEditMode) && (
                          <EditableText
                            value={edu.year || ''}
                            onSave={(next) => updateEducationEntry(edu.id, { year: next })}
                            isEditMode={isEditMode}
                            as="span"
                            placeholder="Year"
                            className="text-xs font-mono text-stone-600"
                            ariaLabel="Graduation year"
                          />
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-700">
                        <EditableText
                          value={edu.degree}
                          onSave={(next) => updateEducationEntry(edu.id, { degree: next })}
                          isEditMode={isEditMode}
                          as="span"
                          placeholder="Degree (e.g. B.A., M.A., Ph.D.)"
                          className="font-medium text-stone-900"
                          ariaLabel="Degree"
                        />
                        {(edu.field || isEditMode) && (
                          <>
                            <span className="text-stone-300" aria-hidden="true">·</span>
                            <EditableText
                              value={edu.field || ''}
                              onSave={(next) => updateEducationEntry(edu.id, { field: next })}
                              isEditMode={isEditMode}
                              as="span"
                              placeholder="Field of study"
                              className="text-stone-600"
                              ariaLabel="Field of study"
                            />
                          </>
                        )}
                        {(edu.location || isEditMode) && (
                          <>
                            <span className="text-stone-300" aria-hidden="true">·</span>
                            <span
                              itemProp="address"
                              itemScope
                              itemType="https://schema.org/PostalAddress"
                            >
                              <EditableText
                                value={edu.location || ''}
                                onSave={(next) => updateEducationEntry(edu.id, { location: next })}
                                isEditMode={isEditMode}
                                as="span"
                                placeholder="City, State"
                                className="text-stone-600"
                                ariaLabel="Institution location"
                              />
                              {eduAddr?.addressLocality && (
                                <meta itemProp="addressLocality" content={eduAddr.addressLocality} />
                              )}
                              {eduAddr?.addressRegion && (
                                <meta itemProp="addressRegion" content={eduAddr.addressRegion} />
                              )}
                              {eduAddr?.addressCountry && (
                                <meta itemProp="addressCountry" content={eduAddr.addressCountry} />
                              )}
                            </span>
                          </>
                        )}
                      </div>
                    </article>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Parents & Family Column (parent -> Person, birthPlace -> Place) */}
            <div className="lg:col-span-5 bg-white border border-stone-200/80 p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
                <Users className="w-4 h-4 text-stone-500" />
                <EditableText
                  value={pageCopy.aboutParentsCardTitle || 'Parents & Family Details'}
                  onSave={(next) => onUpdatePageCopy?.('aboutParentsCardTitle', next)}
                  isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                  as="h3"
                  className="text-xs uppercase tracking-[0.16em] font-semibold text-stone-800"
                  ariaLabel="Parents card heading"
                />
              </div>

              <dl className="divide-y divide-stone-100 text-xs">
                {(parentsInfo.fatherName || isEditMode) && (
                  <div
                    className="py-2.5 flex justify-between gap-4"
                    itemProp="parent"
                    itemScope
                    itemType="https://schema.org/Person"
                  >
                    <dt className="text-stone-600 shrink-0">
                      <EditableText
                        value={pageCopy.aboutLabelFather || 'Father'}
                        onSave={(next) => onUpdatePageCopy?.('aboutLabelFather', next)}
                        isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                        as="span"
                        ariaLabel="Father field label"
                      />
                    </dt>
                    <dd className="text-stone-900 font-medium text-right">
                      <EditableText
                        value={parentsInfo.fatherName || ''}
                        onSave={(next) => updateParentField({ fatherName: next })}
                        isEditMode={isEditMode}
                        as="span"
                        placeholder="Add father's full name"
                        ariaLabel="Father's name"
                      />
                      {parentsInfo.fatherName && (
                        <meta itemProp="name" content={parentsInfo.fatherName} />
                      )}
                    </dd>
                  </div>
                )}

                {(parentsInfo.motherName || isEditMode) && (
                  <div
                    className="py-2.5 flex justify-between gap-4"
                    itemProp="parent"
                    itemScope
                    itemType="https://schema.org/Person"
                  >
                    <dt className="text-stone-600 shrink-0">
                      <EditableText
                        value={pageCopy.aboutLabelMother || 'Mother'}
                        onSave={(next) => onUpdatePageCopy?.('aboutLabelMother', next)}
                        isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                        as="span"
                        ariaLabel="Mother field label"
                      />
                    </dt>
                    <dd className="text-stone-900 font-medium text-right">
                      <EditableText
                        value={parentsInfo.motherName || ''}
                        onSave={(next) => updateParentField({ motherName: next })}
                        isEditMode={isEditMode}
                        as="span"
                        placeholder="Add mother's full name"
                        ariaLabel="Mother's name"
                      />
                      {parentsInfo.motherName && (
                        <meta itemProp="name" content={parentsInfo.motherName} />
                      )}
                    </dd>
                  </div>
                )}

                {(author.birthPlace || isEditMode) && (
                  <div
                    className="py-2.5 flex justify-between gap-4"
                    itemProp="birthPlace"
                    itemScope
                    itemType="https://schema.org/Place"
                  >
                    <dt className="text-stone-600 shrink-0">
                      <EditableText
                        value={pageCopy.aboutLabelBirthplace || 'Birthplace / Hometown'}
                        onSave={(next) => onUpdatePageCopy?.('aboutLabelBirthplace', next)}
                        isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                        as="span"
                        ariaLabel="Birthplace field label"
                      />
                    </dt>
                    <dd className="text-stone-800 text-right">
                      <EditableText
                        value={author.birthPlace || ''}
                        onSave={(next) => onUpdateAuthor({ birthPlace: next })}
                        isEditMode={isEditMode}
                        as="span"
                        placeholder="City, State, Country"
                        ariaLabel="Birthplace"
                      />
                      {author.birthPlace && (
                        <meta itemProp="name" content={author.birthPlace} />
                      )}
                    </dd>
                  </div>
                )}

                {(() => {
                  const basedIn = resolveAuthorHomeLocation({
                    author,
                    contactSettings: { location: contactLocation },
                  });
                  if (!basedIn || basedIn.toLowerCase() === (author.birthPlace || '').trim().toLowerCase()) {
                    return null;
                  }
                  return (
                    <div
                      className="py-2.5 flex justify-between gap-4"
                      itemProp="homeLocation"
                      itemScope
                      itemType="https://schema.org/Place"
                    >
                      <dt className="text-stone-600 shrink-0">Based In</dt>
                      <dd className="text-stone-800 text-right">
                        <span itemProp="name">{basedIn}</span>
                      </dd>
                    </div>
                  );
                })()}

                {(author.nationality || isEditMode) && (
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-stone-600 shrink-0">
                      <EditableText
                        value={pageCopy.aboutLabelNationality || 'Nationality'}
                        onSave={(next) => onUpdatePageCopy?.('aboutLabelNationality', next)}
                        isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                        as="span"
                        ariaLabel="Nationality field label"
                      />
                    </dt>
                    <dd className="text-stone-800 text-right" itemProp="nationality">
                      <EditableText
                        value={author.nationality || ''}
                        onSave={(next) => onUpdateAuthor({ nationality: next })}
                        isEditMode={isEditMode}
                        as="span"
                        placeholder="e.g. Indian"
                        ariaLabel="Nationality"
                      />
                    </dd>
                  </div>
                )}

                {(parentsInfo.familyLocation || isEditMode) && (
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-stone-600 shrink-0">
                      <EditableText
                        value={pageCopy.aboutLabelFamilyRoots || 'Family Roots'}
                        onSave={(next) => onUpdatePageCopy?.('aboutLabelFamilyRoots', next)}
                        isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                        as="span"
                        ariaLabel="Family roots field label"
                      />
                    </dt>
                    <dd className="text-stone-800 text-right">
                      <EditableText
                        value={parentsInfo.familyLocation || ''}
                        onSave={(next) => updateParentField({ familyLocation: next })}
                        isEditMode={isEditMode}
                        as="span"
                        placeholder="Family city or origin"
                        ariaLabel="Family location"
                      />
                    </dd>
                  </div>
                )}
              </dl>

              {(parentsInfo.familyNote || isEditMode) && (
                <div className="pt-2 border-t border-stone-100">
                  <EditableText
                    value={parentsInfo.familyNote || ''}
                    onSave={(next) => updateParentField({ familyNote: next })}
                    isEditMode={isEditMode}
                    multiline
                    as="p"
                    placeholder="Optional note about parents or family background for Knowledge Panel crawlers..."
                    className="text-xs text-stone-600 leading-relaxed"
                    ariaLabel="Family background note"
                  />
                </div>
              )}

              {!isEditMode &&
                !parentsInfo.fatherName &&
                !parentsInfo.motherName &&
                !author.birthPlace &&
                !author.nationality && (
                  <p className="text-xs text-stone-600">
                    Family details have not been added yet. Enable Edit Mode to populate parent
                    names and birthplace for search engines.
                  </p>
                )}
            </div>
          </div>
        </section>
      </div>

        {/* My Inspirations Strip */}
        {inspirations.length > 0 && (
          <div className="pt-10 border-t border-stone-200/80 space-y-6">
            <div className="flex items-end justify-between gap-4">
              <div>
                <EditableText
                  value={pageCopy.aboutInspKicker || 'Creative Roots'}
                  onSave={(next) => onUpdatePageCopy?.('aboutInspKicker', next)}
                  isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                  as="span"
                  className="text-xs uppercase tracking-[0.2em] font-medium text-stone-600 inline-block"
                  ariaLabel="Inspirations kicker"
                />
                <EditableText
                  value={pageCopy.aboutInspHeading || 'My Inspirations'}
                  onSave={(next) => onUpdatePageCopy?.('aboutInspHeading', next)}
                  isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                  as="h2"
                  className="font-editorial text-2xl text-stone-900 mt-1"
                  ariaLabel="Inspirations heading"
                />
              </div>
              {isEditMode && onSaveInspiration && (
                <button
                  type="button"
                  onClick={() =>
                    setEditingInspiration({
                      id: 'insp-' + Date.now(),
                      name: 'New Inspiration',
                      role: 'Role / Field',
                      summary: 'Why they inspire your storytelling.',
                    })
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-stone-900 text-white text-xs font-medium cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Inspiration</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {inspirations.map((insp) => (
                <div key={insp.id} className="relative p-5 bg-white border border-stone-200/80 space-y-1.5">
                  {isEditMode && onSaveInspiration && onDeleteInspiration && (
                    <div className="absolute top-3 right-3 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setEditingInspiration({ ...insp })}
                        className="p-1 text-stone-500 hover:text-stone-900 cursor-pointer"
                        title="Edit inspiration"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingInspiration(insp)}
                        className="p-1 text-stone-500 hover:text-red-700 cursor-pointer"
                        title="Delete inspiration"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                  <EditableText
                    value={insp.name}
                    onSave={(next) => onSaveInspiration?.({ ...insp, name: next })}
                    isEditMode={isEditMode && Boolean(onSaveInspiration)}
                    as="h3"
                    className="font-editorial text-lg text-stone-900 pr-10"
                    ariaLabel="Inspiration name"
                  />
                  <EditableText
                    value={insp.role}
                    onSave={(next) => onSaveInspiration?.({ ...insp, role: next })}
                    isEditMode={isEditMode && Boolean(onSaveInspiration)}
                    as="p"
                    className="text-[11px] uppercase tracking-wider text-stone-600"
                    ariaLabel="Inspiration role"
                  />
                  <EditableText
                    value={insp.summary}
                    onSave={(next) => onSaveInspiration?.({ ...insp, summary: next })}
                    isEditMode={isEditMode && Boolean(onSaveInspiration)}
                    multiline
                    as="p"
                    className="text-xs text-stone-600 leading-relaxed pt-1"
                    ariaLabel="Inspiration summary"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Crawler-Friendly Editable Knowledge Graph FAQ (Matches FAQPage JSON-LD) */}
        {(knowledgeFaqs.length > 0 || isEditMode) && (
          <section
            aria-labelledby="about-faq-heading"
            itemScope
            itemType="https://schema.org/FAQPage"
            className="pt-10 border-t border-stone-200/80 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div id="about-faq-heading">
                <span className="text-xs uppercase tracking-[0.2em] font-medium text-stone-600 inline-flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5" />
                  <EditableText
                    value={pageCopy.aboutFaqKicker || 'Quick Reference'}
                    onSave={(next) => onUpdatePageCopy?.('aboutFaqKicker', next)}
                    isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                    as="span"
                    ariaLabel="FAQ section kicker"
                  />
                </span>
                <EditableText
                  value={pageCopy.aboutFaqHeading || `Frequently Asked Questions About ${author.name}`}
                  onSave={(next) => onUpdatePageCopy?.('aboutFaqHeading', next)}
                  isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                  as="h2"
                  className="font-editorial text-2xl text-stone-900 mt-1"
                  ariaLabel="About FAQ heading"
                />
              </div>

              {isEditMode && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAddFaq}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add FAQ</span>
                  </button>
                  {hasCustomFaqs && (
                    <button
                      type="button"
                      onClick={handleResetAutoFaqs}
                      title="Regenerate FAQs automatically from your current bio, books, education, and parents"
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-stone-300 text-stone-700 hover:border-stone-900 text-xs font-medium cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Sync Auto FAQs</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {knowledgeFaqs.length === 0 ? (
              <p className="text-xs text-stone-500 italic">
                No FAQs yet. Click &ldquo;Add FAQ&rdquo; or &ldquo;Sync Auto FAQs&rdquo; to build Knowledge Graph Q&amp;A items.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {knowledgeFaqs.map((faq, idx) => (
                  <div
                    key={faq.id}
                    itemProp="mainEntity"
                    itemScope
                    itemType="https://schema.org/Question"
                    className="bg-white border border-stone-200/80 p-5 space-y-1.5 relative"
                  >
                    {isEditMode && (
                      <button
                        type="button"
                        onClick={() => handleDeleteFaq(faq.id)}
                        className="absolute top-3 right-3 p-1 text-stone-400 hover:text-red-700 cursor-pointer"
                        title="Delete FAQ"
                        aria-label={`Delete FAQ ${idx + 1}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <span itemProp="name" className="block pr-7">
                      <EditableText
                        value={faq.question}
                        onSave={(next) => handleUpdateFaq(faq.id, { question: next })}
                        isEditMode={isEditMode}
                        as="h3"
                        placeholder="Enter FAQ question"
                        className="font-editorial text-base text-stone-900"
                        ariaLabel={`FAQ question ${idx + 1}`}
                      />
                    </span>
                    <div itemProp="acceptedAnswer" itemScope itemType="https://schema.org/Answer">
                      <span itemProp="text" className="block">
                        <EditableText
                          value={faq.answer}
                          onSave={(next) => handleUpdateFaq(faq.id, { answer: next })}
                          isEditMode={isEditMode}
                          multiline
                          as="p"
                          placeholder="Enter FAQ answer"
                          className="text-xs text-stone-600 leading-relaxed"
                          ariaLabel={`FAQ answer ${idx + 1}`}
                        />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Press & Media Kit (Copy-ready bio, ISBN citations & approved photos for editorial coverage) */}
        <section
          id="press-kit"
          aria-labelledby="press-kit-heading"
          className="pt-10 border-t border-stone-200/80 space-y-6 scroll-mt-24"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs uppercase tracking-[0.2em] font-medium text-stone-600 inline-block">
                Media &amp; Press Resources
              </span>
              <h2 id="press-kit-heading" className="font-editorial text-2xl text-stone-900 mt-1">
                Press &amp; Media Kit
              </h2>
              <p className="text-xs text-stone-600 mt-1 max-w-2xl leading-relaxed">
                Approved biography copy, book citation list, and high-resolution portrait links for journalists, podcasts, literary blogs, and event organizers. Credit: {author.name}.
              </p>
            </div>
            {pressEmail?.trim() && (
              <a
                href={`mailto:${pressEmail.trim()}?subject=${encodeURIComponent(`Press / Review Inquiry — ${author.name}`)}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 border border-stone-300 hover:border-stone-900 text-xs font-medium text-stone-800 hover:text-stone-950 transition-colors shrink-0 self-start sm:self-auto"
              >
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{pressEmail.trim()}</span>
              </a>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white border border-stone-200/80 p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <h3 className="text-xs uppercase tracking-[0.16em] font-semibold text-stone-700">
                  Short Bio
                </h3>
                <p className="text-xs text-stone-600 leading-relaxed line-clamp-5">
                  {author.shortBio}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(author.shortBio || '').catch(() => {});
                  setCopiedKey('short');
                  window.setTimeout(() => setCopiedKey(null), 2000);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-stone-300 hover:border-stone-900 text-xs font-medium text-stone-800 transition-colors cursor-pointer"
              >
                {copiedKey === 'short' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                    <span>Copied Short Bio</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy Short Bio</span>
                  </>
                )}
              </button>
            </div>

            <div className="bg-white border border-stone-200/80 p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <h3 className="text-xs uppercase tracking-[0.16em] font-semibold text-stone-700">
                  Full Biography
                </h3>
                <p className="text-xs text-stone-600 leading-relaxed line-clamp-5">
                  {author.bioParagraphs.join(' ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(author.bioParagraphs.join('\n\n')).catch(() => {});
                  setCopiedKey('full');
                  window.setTimeout(() => setCopiedKey(null), 2000);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-stone-300 hover:border-stone-900 text-xs font-medium text-stone-800 transition-colors cursor-pointer"
              >
                {copiedKey === 'full' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                    <span>Copied Full Bio</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy Full Bio</span>
                  </>
                )}
              </button>
            </div>

            <div className="bg-white border border-stone-200/80 p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <h3 className="text-xs uppercase tracking-[0.16em] font-semibold text-stone-700">
                  Press Photos &amp; Citations
                </h3>
                <ul className="space-y-1.5 text-xs text-stone-700">
                  <li>
                    <a
                      href={author.photoUrl || FALLBACK_PORTRAIT}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-stone-950"
                    >
                      <span>Official Portrait (High-Res)</span>
                      <ExternalLink className="w-3 h-3 text-stone-500" aria-hidden="true" />
                    </a>
                  </li>
                  {gallery.slice(0, 2).map((item) => (
                    <li key={item.id}>
                      <a
                        href={item.imageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-stone-950"
                      >
                        <span className="truncate max-w-[200px]">{item.title}</span>
                        <ExternalLink className="w-3 h-3 text-stone-500 shrink-0" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                  {onNavigate && (
                    <li>
                      <a
                        href={getPagePath('gallery')}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                          e.preventDefault();
                          onNavigate('gallery');
                        }}
                        className="underline underline-offset-4 hover:text-stone-950"
                      >
                        Browse full photo gallery
                      </a>
                    </li>
                  )}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => {
                  const citation = books
                    .map(
                      (b) =>
                        `${b.title.trim()} (${b.releaseDate})${b.isbn?.trim() ? ` — ISBN ${b.isbn.trim()}` : ''} — ${DEFAULT_SITE_URL}${getBookPath(b)}`
                    )
                    .join('\n');
                  navigator.clipboard?.writeText(citation).catch(() => {});
                  setCopiedKey('bib');
                  window.setTimeout(() => setCopiedKey(null), 2000);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-stone-300 hover:border-stone-900 text-xs font-medium text-stone-800 transition-colors cursor-pointer"
              >
                {copiedKey === 'bib' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                    <span>Copied Book List</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy Book &amp; ISBN List</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Edit Bio Modal */}
      {isBioModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsBioModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white w-full max-w-2xl shadow-xl p-6 border border-stone-200 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-editorial text-lg text-stone-900">
                Edit Author Biography & Facts
              </h3>
              <button
                type="button"
                onClick={() => setIsBioModalOpen(false)}
                className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBio} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-stone-700 mb-1">
                  Short Bio (Lead Summary)
                </label>
                <textarea
                  rows={3}
                  value={formShortBio}
                  onChange={(e) => setFormShortBio(e.target.value)}
                  className="w-full p-2.5 bg-stone-50 border border-stone-200 text-stone-900 focus:outline-hidden focus:border-stone-900"
                />
              </div>

              <div>
                <label className="block font-medium text-stone-700 mb-1">
                  Full Narrative Biography (Separate paragraphs with double Enter)
                </label>
                <textarea
                  rows={5}
                  value={formLongBio}
                  onChange={(e) => setFormLongBio(e.target.value)}
                  className="w-full p-2.5 bg-stone-50 border border-stone-200 text-stone-900 focus:outline-hidden focus:border-stone-900 font-mono text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Headshot Image URL</label>
                  <input
                    type="text"
                    value={formHeadshotUrl}
                    onChange={(e) => setFormHeadshotUrl(e.target.value)}
                    className="w-full p-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Photo Caption</label>
                  <input
                    type="text"
                    value={formCaption}
                    onChange={(e) => setFormCaption(e.target.value)}
                    className="w-full p-2 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-stone-100 space-y-2.5">
                <label className="font-semibold text-stone-700 uppercase tracking-wider text-[11px] block">
                  SEO Authority: Topics, Languages &amp; Honors
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block font-medium text-stone-700 mb-1">
                      Genres &amp; Expertise Topics (knowsAbout, comma-separated)
                    </label>
                    <input
                      type="text"
                      value={formTopics}
                      onChange={(e) => setFormTopics(e.target.value)}
                      placeholder="e.g. Contemporary Romance, Crime Thriller, Suspense, Fantasy"
                      className="w-full p-2 bg-stone-50 border border-stone-200 text-stone-900"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-stone-700 mb-1">
                      Languages (knowsLanguage)
                    </label>
                    <input
                      type="text"
                      value={formLanguages}
                      onChange={(e) => setFormLanguages(e.target.value)}
                      placeholder="e.g. English, Hindi"
                      className="w-full p-2 bg-stone-50 border border-stone-200 text-stone-900"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-stone-700 mb-1">
                      Awards &amp; Milestones (award)
                    </label>
                    <input
                      type="text"
                      value={formAwards}
                      onChange={(e) => setFormAwards(e.target.value)}
                      placeholder="e.g. Bestselling Author, 40,000+ Copies"
                      className="w-full p-2 bg-stone-50 border border-stone-200 text-stone-900"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-medium text-stone-700 mb-1">
                      Publishers Summary (overrides auto-extracted publishers list)
                    </label>
                    <input
                      type="text"
                      value={formPublishersNote}
                      onChange={(e) => setFormPublishersNote(e.target.value)}
                      placeholder="e.g. Penguin Random House, HarperCollins"
                      className="w-full p-2 bg-stone-50 border border-stone-200 text-stone-900"
                    />
                  </div>
                </div>
              </div>

              {/* Editable Fast Facts */}
              <div className="pt-3 border-t border-stone-100 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-stone-700 uppercase tracking-wider text-[11px]">
                    Fast Facts Table
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setFormFastFacts([
                        ...formFastFacts,
                        { id: 'ff-' + Date.now(), label: 'Award', value: 'Goodreads Choice Winner' },
                      ])
                    }
                    className="text-stone-900 underline underline-offset-4 font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Fact</span>
                  </button>
                </div>
                {formFastFacts.map((fact, idx) => (
                  <div key={fact.id} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={fact.label}
                      onChange={(e) => {
                        const copy = [...formFastFacts];
                        copy[idx] = { ...copy[idx], label: e.target.value };
                        setFormFastFacts(copy);
                      }}
                      placeholder="Label"
                      className="w-32 px-2.5 py-1.5 bg-stone-50 border border-stone-200 text-stone-900"
                    />
                    <input
                      type="text"
                      value={fact.value}
                      onChange={(e) => {
                        const copy = [...formFastFacts];
                        copy[idx] = { ...copy[idx], value: e.target.value };
                        setFormFastFacts(copy);
                      }}
                      placeholder="Value"
                      className="flex-1 px-2.5 py-1.5 bg-stone-50 border border-stone-200 text-stone-900"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setFormFastFacts(formFastFacts.filter((item) => item.id !== fact.id))
                      }
                      className="p-1 text-stone-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Editable Education Entries */}
              <div className="pt-3 border-t border-stone-100 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-stone-700 uppercase tracking-wider text-[11px]">
                    Education (Knowledge Panel alumniOf)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setFormEducation([
                        ...formEducation,
                        {
                          id: 'edu-' + Date.now(),
                          degree: '',
                          field: '',
                          institution: '',
                          location: '',
                          year: '',
                        },
                      ])
                    }
                    className="text-stone-900 underline underline-offset-4 font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Education</span>
                  </button>
                </div>
                {formEducation.map((edu, idx) => (
                  <div key={edu.id} className="p-2.5 bg-stone-50 border border-stone-200 space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={edu.institution}
                        onChange={(e) => {
                          const copy = [...formEducation];
                          copy[idx] = { ...copy[idx], institution: e.target.value };
                          setFormEducation(copy);
                        }}
                        placeholder="University / College / School"
                        className="flex-1 px-2.5 py-1.5 bg-white border border-stone-200 text-stone-900"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setFormEducation(formEducation.filter((item) => item.id !== edu.id))
                        }
                        className="p-1 text-stone-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <input
                        type="text"
                        value={edu.degree}
                        onChange={(e) => {
                          const copy = [...formEducation];
                          copy[idx] = { ...copy[idx], degree: e.target.value };
                          setFormEducation(copy);
                        }}
                        placeholder="Degree (e.g. B.A.)"
                        className="px-2.5 py-1.5 bg-white border border-stone-200 text-stone-900"
                      />
                      <input
                        type="text"
                        value={edu.field || ''}
                        onChange={(e) => {
                          const copy = [...formEducation];
                          copy[idx] = { ...copy[idx], field: e.target.value };
                          setFormEducation(copy);
                        }}
                        placeholder="Field of study"
                        className="px-2.5 py-1.5 bg-white border border-stone-200 text-stone-900"
                      />
                      <input
                        type="text"
                        value={edu.location || ''}
                        onChange={(e) => {
                          const copy = [...formEducation];
                          copy[idx] = { ...copy[idx], location: e.target.value };
                          setFormEducation(copy);
                        }}
                        placeholder="City, Country"
                        className="px-2.5 py-1.5 bg-white border border-stone-200 text-stone-900"
                      />
                      <input
                        type="text"
                        value={edu.year || ''}
                        onChange={(e) => {
                          const copy = [...formEducation];
                          copy[idx] = { ...copy[idx], year: e.target.value };
                          setFormEducation(copy);
                        }}
                        placeholder="Year"
                        className="px-2.5 py-1.5 bg-white border border-stone-200 text-stone-900"
                      />
                    </div>
                    <input
                      type="url"
                      value={edu.url || ''}
                      onChange={(e) => {
                        const copy = [...formEducation];
                        copy[idx] = { ...copy[idx], url: e.target.value };
                        setFormEducation(copy);
                      }}
                      placeholder="Official institution website URL (https://...)"
                      className="w-full px-2.5 py-1.5 bg-white border border-stone-200 text-stone-900 font-mono text-[11px]"
                    />
                  </div>
                ))}
              </div>

              {/* Editable Parents & Family */}
              <div className="pt-3 border-t border-stone-100 space-y-2.5">
                <label className="font-semibold text-stone-700 uppercase tracking-wider text-[11px] block">
                  Parents &amp; Birthplace (Knowledge Panel Details)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={formParents.fatherName || ''}
                    onChange={(e) => setFormParents({ ...formParents, fatherName: e.target.value })}
                    placeholder="Father's Full Name"
                    className="px-2.5 py-1.5 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                  <input
                    type="text"
                    value={formParents.motherName || ''}
                    onChange={(e) => setFormParents({ ...formParents, motherName: e.target.value })}
                    placeholder="Mother's Full Name"
                    className="px-2.5 py-1.5 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                  <input
                    type="text"
                    value={formBirthPlace}
                    onChange={(e) => setFormBirthPlace(e.target.value)}
                    placeholder="Birthplace (City, State, Country)"
                    className="px-2.5 py-1.5 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                  <input
                    type="text"
                    value={formNationality}
                    onChange={(e) => setFormNationality(e.target.value)}
                    placeholder="Nationality"
                    className="px-2.5 py-1.5 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                </div>
                <input
                  type="text"
                  value={formParents.familyLocation || ''}
                  onChange={(e) =>
                    setFormParents({ ...formParents, familyLocation: e.target.value })
                  }
                  placeholder="Family Hometown / Roots"
                  className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-200 text-stone-900"
                />
                <textarea
                  rows={2}
                  value={formParents.familyNote || ''}
                  onChange={(e) => setFormParents({ ...formParents, familyNote: e.target.value })}
                  placeholder="Short family background summary (optional)"
                  className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>

              {/* Editable Authority & Other Links (Wikidata, Amazon Author, Google Books, YouTube, Custom) */}
              <div className="pt-3 border-t border-stone-100 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-semibold text-stone-700 uppercase tracking-wider text-[11px]">
                    Other Links &amp; Knowledge Graph Authority (sameAs)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setFormAuthorityLinks([
                        ...formAuthorityLinks,
                        { id: 'auth-' + Date.now(), label: 'Custom Link', url: '' },
                      ])
                    }
                    className="text-stone-900 underline underline-offset-4 font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Link</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {['Open Library', 'LibraryThing', 'Amazon Author', 'Google Books', 'YouTube'].map(
                    (preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() =>
                          setFormAuthorityLinks([
                            ...formAuthorityLinks,
                            {
                              id: 'auth-' + Date.now() + '-' + preset.toLowerCase().replace(/\s+/g, ''),
                              label: preset,
                              url: '',
                            },
                          ])
                        }
                        className="px-2 py-0.5 bg-stone-100 hover:bg-stone-200 text-stone-700 text-[10px] font-medium cursor-pointer"
                      >
                        + {preset}
                      </button>
                    )
                  )}
                </div>
                {formAuthorityLinks.map((link, idx) => (
                  <div key={link.id} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={link.label}
                      onChange={(e) => {
                        const copy = [...formAuthorityLinks];
                        copy[idx] = { ...copy[idx], label: e.target.value };
                        setFormAuthorityLinks(copy);
                      }}
                      placeholder="Platform / Link Name"
                      className="w-36 px-2.5 py-1.5 bg-stone-50 border border-stone-200 text-stone-900"
                    />
                    <input
                      type="text"
                      value={link.url}
                      onChange={(e) => {
                        const copy = [...formAuthorityLinks];
                        copy[idx] = { ...copy[idx], url: e.target.value };
                        setFormAuthorityLinks(copy);
                      }}
                      placeholder="https://..."
                      className="flex-1 px-2.5 py-1.5 bg-stone-50 border border-stone-200 text-stone-900 font-mono text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setFormAuthorityLinks(
                          formAuthorityLinks.filter((item) => item.id !== link.id)
                        )
                      }
                      aria-label={`Remove ${link.label || 'custom'} link`}
                      className="p-1 text-stone-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Editable Social URLs */}
              <div className="pt-3 border-t border-stone-100 space-y-2">
                <label className="font-semibold text-stone-700 uppercase tracking-wider text-[11px] block">
                  Social &amp; Profile Links (SEO sameAs)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={formSocials.linkedin || ''}
                    onChange={(e) => setFormSocials({ ...formSocials, linkedin: e.target.value })}
                    placeholder="LinkedIn URL (https://linkedin.com/in/...)"
                    className="px-2.5 py-1.5 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                  <input
                    type="text"
                    value={formSocials.imdb || ''}
                    onChange={(e) => setFormSocials({ ...formSocials, imdb: e.target.value })}
                    placeholder="IMDb URL (https://www.imdb.com/name/...)"
                    className="px-2.5 py-1.5 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                  <input
                    type="text"
                    value={formSocials.instagram || ''}
                    onChange={(e) => setFormSocials({ ...formSocials, instagram: e.target.value })}
                    placeholder="Instagram URL"
                    className="px-2.5 py-1.5 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                  <input
                    type="text"
                    value={formSocials.tiktok || ''}
                    onChange={(e) => setFormSocials({ ...formSocials, tiktok: e.target.value })}
                    placeholder="TikTok URL"
                    className="px-2.5 py-1.5 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                  <input
                    type="text"
                    value={formSocials.goodreads || ''}
                    onChange={(e) => setFormSocials({ ...formSocials, goodreads: e.target.value })}
                    placeholder="Goodreads URL"
                    className="px-2.5 py-1.5 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                  <input
                    type="text"
                    value={formSocials.facebook || ''}
                    onChange={(e) => setFormSocials({ ...formSocials, facebook: e.target.value })}
                    placeholder="Facebook URL"
                    className="px-2.5 py-1.5 bg-stone-50 border border-stone-200 text-stone-900"
                  />
                  <input
                    type="text"
                    value={formSocials.spotify || ''}
                    onChange={(e) => setFormSocials({ ...formSocials, spotify: e.target.value })}
                    placeholder="Spotify URL"
                    className="px-2.5 py-1.5 bg-stone-50 border border-stone-200 text-stone-900 sm:col-span-2"
                  />
                </div>
              </div>

              {/* Editable FAQs (FAQPage Knowledge Graph) */}
              <div className="pt-3 border-t border-stone-100 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-semibold text-stone-700 uppercase tracking-wider text-[11px]">
                    Frequently Asked Questions (FAQPage SEO)
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setFormFaqsCustomized(true);
                        setFormFaqs([
                          ...formFaqs,
                          {
                            id: 'faq-' + Date.now(),
                            question: '',
                            answer: '',
                          },
                        ]);
                      }}
                      className="text-stone-900 underline underline-offset-4 font-medium inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add FAQ</span>
                    </button>
                    {formFaqsCustomized && (
                      <button
                        type="button"
                        onClick={() => {
                          setFormFaqsCustomized(false);
                          setFormFaqs(buildAuthorKnowledgeFaqs({ author, books }));
                        }}
                        className="text-stone-500 hover:text-stone-900 underline underline-offset-4 font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Reset Auto</span>
                      </button>
                    )}
                  </div>
                </div>
                <div className="space-y-2.5">
                  {formFaqs.map((faq, idx) => (
                    <div key={faq.id} className="p-2.5 bg-stone-50 border border-stone-200 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={faq.question}
                          onChange={(e) => {
                            setFormFaqsCustomized(true);
                            const copy = [...formFaqs];
                            copy[idx] = { ...copy[idx], question: e.target.value };
                            setFormFaqs(copy);
                          }}
                          placeholder="FAQ Question"
                          className="flex-1 px-2.5 py-1.5 bg-white border border-stone-200 text-stone-900 font-medium"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setFormFaqsCustomized(true);
                            setFormFaqs(formFaqs.filter((item) => item.id !== faq.id));
                          }}
                          aria-label={`Remove FAQ ${idx + 1}`}
                          className="p-1 text-stone-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={faq.answer}
                        onChange={(e) => {
                          setFormFaqsCustomized(true);
                          const copy = [...formFaqs];
                          copy[idx] = { ...copy[idx], answer: e.target.value };
                          setFormFaqs(copy);
                        }}
                        placeholder="FAQ Answer"
                        className="w-full px-2.5 py-1.5 bg-white border border-stone-200 text-stone-700"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-stone-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsBioModalOpen(false)}
                  className="px-3 py-1.5 text-stone-600 hover:text-stone-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-stone-900 text-white font-medium hover:bg-stone-800 flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Biography</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Inspiration Editor Modal */}
      {editingInspiration && onSaveInspiration && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingInspiration(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white w-full max-w-lg border border-stone-200 shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-editorial text-lg text-stone-900">Edit Inspiration</h3>
              <button
                type="button"
                onClick={() => setEditingInspiration(null)}
                className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSaveInspiration(editingInspiration);
                setEditingInspiration(null);
              }}
              className="space-y-3.5 text-xs"
            >
              <div>
                <label className="block font-medium text-stone-700 mb-1">Name</label>
                <input
                  type="text"
                  required
                  value={editingInspiration.name}
                  onChange={(e) =>
                    setEditingInspiration({ ...editingInspiration, name: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Field / Role</label>
                <input
                  type="text"
                  value={editingInspiration.role}
                  onChange={(e) =>
                    setEditingInspiration({ ...editingInspiration, role: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Summary</label>
                <textarea
                  rows={3}
                  value={editingInspiration.summary}
                  onChange={(e) =>
                    setEditingInspiration({ ...editingInspiration, summary: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 text-stone-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingInspiration(null)}
                  className="px-4 py-2 border border-stone-200 text-stone-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-stone-900 text-white font-medium cursor-pointer"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deletingInspiration)}
        title="Delete Inspiration"
        message={`Remove "${deletingInspiration?.name}"?`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (deletingInspiration && onDeleteInspiration) {
            onDeleteInspiration(deletingInspiration.id);
          }
        }}
        onCancel={() => setDeletingInspiration(null)}
      />
    </section>
  );
};
