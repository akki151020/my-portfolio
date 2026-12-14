import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  AlertTriangle,
  BookOpen,
  ShieldCheck,
  Library,
  Save,
} from 'lucide-react';
import type { AuthorProfile, SiteData } from '../types/index.ts';
import { normalizeProfileUrl } from '../utils/seoData.ts';
import {
  FREE_CATALOG_PRESETS,
  type KnowledgePanelTab,
  analyzeKnowledgePanelDiagnostics,
  buildKnowledgePanelChecklist,
  buildPlatformBioTemplates,
  buildVerificationStatement,
  upsertAuthorityCatalogLink,
} from '../utils/knowledgePanel.ts';

const STORAGE_KEY = 'abhishek_kp_checklist_v1';

interface KnowledgePanelWorkbenchProps {
  siteData: SiteData;
  onUpdateAuthor: (updates: Partial<AuthorProfile>) => void;
}

function loadCheckedIds(): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export const KnowledgePanelWorkbench: React.FC<KnowledgePanelWorkbenchProps> = ({
  siteData,
  onUpdateAuthor,
}) => {
  const [activeTab, setActiveTab] = useState<KnowledgePanelTab>('verification');
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>(() => loadCheckedIds());
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [catalogInputs, setCatalogInputs] = useState<Record<string, string>>({});
  const [savedLabel, setSavedLabel] = useState<string | null>(null);
  const [catalogError, setCatalogError] = useState<Record<string, string>>({});

  const diagnostics = useMemo(() => analyzeKnowledgePanelDiagnostics(siteData), [siteData]);
  const checklist = useMemo(() => buildKnowledgePanelChecklist(diagnostics), [diagnostics]);
  const verificationStatement = useMemo(() => buildVerificationStatement(siteData), [siteData]);
  const bioTemplates = useMemo(() => buildPlatformBioTemplates(siteData), [siteData]);

  useEffect(() => {
    setCatalogInputs({
      'Open Library': diagnostics.openLibraryUrl,
      LibraryThing: diagnostics.libraryThingUrl,
      YouTube: diagnostics.youTubeUrl,
      'Amazon Author': diagnostics.amazonUrl,
      'Google Books': diagnostics.googleBooksUrl,
    });
  }, [
    diagnostics.openLibraryUrl,
    diagnostics.libraryThingUrl,
    diagnostics.youTubeUrl,
    diagnostics.amazonUrl,
    diagnostics.googleBooksUrl,
  ]);

  const toggleChecked = (id: string) => {
    setCheckedIds((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        }
      } catch {
        // Ignore storage quota issues cleanly
      }
      return next;
    });
  };

  const handleCopy = (key: string, text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1800);
  };

  const handleSaveCatalogUrl = (label: string) => {
    const raw = (catalogInputs[label] || '').trim();
    if (raw) {
      const normalized = normalizeProfileUrl(raw);
      if (!normalized) {
        setCatalogError((prev) => ({
          ...prev,
          [label]: 'Enter a valid https:// profile URL.',
        }));
        return;
      }
    }
    setCatalogError((prev) => ({ ...prev, [label]: '' }));
    const nextLinks = upsertAuthorityCatalogLink(siteData.author.authorityLinks, label, raw);
    onUpdateAuthor({ authorityLinks: nextLinks });
    setSavedLabel(label);
    window.setTimeout(() => setSavedLabel((curr) => (curr === label ? null : curr)), 2000);
  };

  const completedCount = checklist.filter((item) => Boolean(checkedIds[item.id])).length;
  const progressPct = checklist.length > 0 ? Math.round((completedCount / checklist.length) * 100) : 0;

  const stageCounts = {
    verification: checklist.filter((i) => i.stage === 'verification' && checkedIds[i.id]).length,
    books: checklist.filter((i) => i.stage === 'books' && checkedIds[i.id]).length,
    profiles: checklist.filter((i) => i.stage === 'profiles' && checkedIds[i.id]).length,
  };

  const activeItems = checklist.filter((item) => item.stage === activeTab);

  const allIsbnsText = diagnostics.bookRows
    .map((b, idx) => `${idx + 1}. ${b.title} — ISBN-13: ${b.isbn13 || 'Missing'} (${b.publisher})`)
    .join('\n');

  const bioCards: Array<{ key: string; title: string; subtitle: string; text: string }> = [
    {
      key: 'linkedin-headline',
      title: 'LinkedIn Headline',
      subtitle: 'Matches author entity roles + publishers',
      text: bioTemplates.linkedinHeadline,
    },
    {
      key: 'linkedin-about',
      title: 'LinkedIn About + Education',
      subtitle: 'B.Pharm (Wardha) · MBA Marketing (Pune) · 6 Books',
      text: bioTemplates.linkedinAbout,
    },
    {
      key: 'imdb-bio',
      title: 'IMDb Mini Biography (nm18938917)',
      subtitle: 'Chhabi script/continuity credit + bibliography',
      text: bioTemplates.imdbBio,
    },
    {
      key: 'goodreads-bio',
      title: 'Goodreads Author Bio',
      subtitle: 'Unifies author profile 71218883.Abhishek_Morkhade',
      text: bioTemplates.goodreadsBio,
    },
    {
      key: 'amazon-bio',
      title: 'Amazon Author Central Bio',
      subtitle: 'Pairs with unified "Abhishek Morkhade" pen name',
      text: bioTemplates.amazonBio,
    },
  ];

  return (
    <section
      aria-label="Knowledge Panel Verification & Catalog Workbench"
      className="p-4 bg-[#FAF9F5] border border-stone-200 space-y-4"
    >
      {/* Workbench Header */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-bold text-stone-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-800" />
            <span>Knowledge Panel Claim &amp; Catalog Sync</span>
          </h4>
          <span className="font-mono text-[11px] text-stone-700 tabular-nums">
            {completedCount}/{checklist.length} done · {diagnostics.booksWithIsbn}/{diagnostics.totalBooks} ISBNs ·{' '}
            {diagnostics.sameAsCount} sameAs
          </span>
        </div>

        <div className="w-full bg-stone-200 h-1.5 overflow-hidden">
          <div
            className="bg-amber-900 h-1.5 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {diagnostics.amazonNameMismatch && (
          <div className="p-2.5 bg-white border border-amber-300 text-[11px] text-stone-800 flex items-start justify-between gap-3">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong className="font-semibold text-stone-950">Pen-name mismatch detected:</strong>{' '}
                {diagnostics.amazonMismatchReason}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (activeTab !== 'books') {
                  setActiveTab('books');
                }
                window.setTimeout(() => {
                  const el = document.getElementById('kp-amazon-url-input') as HTMLInputElement | null;
                  if (el) {
                    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    el.focus();
                  }
                }, 50);
              }}
              className="shrink-0 text-[11px] font-semibold text-amber-900 underline underline-offset-4 hover:text-stone-950 cursor-pointer"
            >
              {activeTab === 'books' ? 'Update URL ↓' : 'Fix in Books'}
            </button>
          </div>
        )}
      </div>

      {/* 3-Step Segmented Tabs */}
      <div
        role="tablist"
        aria-label="Knowledge Panel Workflow Stages"
        className="grid grid-cols-1 sm:grid-cols-3 border border-stone-200 bg-white divide-y sm:divide-y-0 sm:divide-x divide-stone-200"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'verification'}
          onClick={() => setActiveTab('verification')}
          className={`px-3 py-2 text-left text-[11px] transition-colors cursor-pointer ${
            activeTab === 'verification'
              ? 'bg-stone-900 text-white font-semibold'
              : 'text-stone-700 hover:bg-stone-50 font-medium'
          }`}
        >
          <span className="block">1. Unblock Verification</span>
          <span
            className={`font-mono text-[10px] tabular-nums ${
              activeTab === 'verification' ? 'text-stone-300' : 'text-stone-500'
            }`}
          >
            {stageCounts.verification}/4 completed
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'books'}
          onClick={() => setActiveTab('books')}
          className={`px-3 py-2 text-left text-[11px] transition-colors cursor-pointer ${
            activeTab === 'books'
              ? 'bg-stone-900 text-white font-semibold'
              : 'text-stone-700 hover:bg-stone-50 font-medium'
          }`}
        >
          <span className="block">2. Unify 6 Books</span>
          <span
            className={`font-mono text-[10px] tabular-nums ${
              activeTab === 'books' ? 'text-stone-300' : 'text-stone-500'
            }`}
          >
            {stageCounts.books}/4 · {diagnostics.booksWithIsbn} ISBNs
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'profiles'}
          onClick={() => setActiveTab('profiles')}
          className={`px-3 py-2 text-left text-[11px] transition-colors cursor-pointer ${
            activeTab === 'profiles'
              ? 'bg-stone-900 text-white font-semibold'
              : 'text-stone-700 hover:bg-stone-50 font-medium'
          }`}
        >
          <span className="block">3. Profiles &amp; Free Catalogs</span>
          <span
            className={`font-mono text-[10px] tabular-nums ${
              activeTab === 'profiles' ? 'text-stone-300' : 'text-stone-500'
            }`}
          >
            {stageCounts.profiles}/4 · Open Catalogs
          </span>
        </button>
      </div>

      {/* Interactive Checklist Rows for Current Stage */}
      <div className="bg-white border border-stone-200 divide-y divide-stone-200">
        {activeItems.map((item) => {
          const isChecked = Boolean(checkedIds[item.id]);
          const checkboxId = `kp-chk-${item.id}`;
          return (
            <label
              key={item.id}
              htmlFor={checkboxId}
              className="flex items-start gap-3 p-3 cursor-pointer hover:bg-stone-50/80 transition-colors"
            >
              <input
                id={checkboxId}
                type="checkbox"
                checked={isChecked}
                onChange={() => toggleChecked(item.id)}
                className="mt-0.5 h-4 w-4 accent-stone-900 cursor-pointer shrink-0"
              />
              <div className="space-y-0.5 min-w-0">
                <span
                  className={`block text-[11px] font-semibold ${
                    isChecked ? 'line-through text-stone-400' : 'text-stone-900'
                  }`}
                >
                  {item.title}
                </span>
                <p className="text-[11px] text-stone-600 leading-relaxed">{item.detail}</p>
                <p className="text-[10px] text-stone-500">Why it matters: {item.actionHint}</p>
              </div>
            </label>
          );
        })}
      </div>

      {/* Stage 1 Specific Panel: Verification Evidence Statement & Links */}
      {activeTab === 'verification' && (
        <div className="bg-white border border-stone-200 p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-stone-900 text-[11px]">
                Fallback Manual Verification Statement
              </p>
              <p className="text-[10px] text-stone-500">
                Ready-to-paste evidence for Google’s Representative Claim Form or Search Central thread
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('statement', verificationStatement)}
              className="px-2.5 py-1.5 bg-stone-900 hover:bg-stone-800 text-white text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedKey === 'statement' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied Statement</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Statement</span>
                </>
              )}
            </button>
          </div>

          <pre className="p-2.5 bg-stone-50 border border-stone-200 font-mono text-[10px] text-stone-700 whitespace-pre-wrap max-h-40 overflow-y-auto leading-relaxed">
            {verificationStatement}
          </pre>

          <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px]">
            <a
              href="https://search.google.com/search-console"
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-900 hover:text-stone-950 underline underline-offset-4 inline-flex items-center gap-1 font-medium"
            >
              <span>Open Search Console</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="https://support.google.com/websearch/community"
              target="_blank"
              rel="noopener noreferrer"
              className="text-stone-700 hover:text-stone-950 underline underline-offset-4 inline-flex items-center gap-1 font-medium"
            >
              <span>Google Search Central Help Community</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      )}

      {/* Stage 2 Specific Panel: All 6 Books ISBN-13 Matrix + Quick Amazon Author URL Fix */}
      {activeTab === 'books' && (
        <div className="space-y-3">
          <div className="bg-white border border-stone-200 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-stone-700" />
                <span className="font-semibold text-stone-900 text-[11px]">
                  6-Book ISBN-13 &amp; Contributor Audit ({diagnostics.canonicalName})
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('all-isbns', allIsbnsText)}
                className="px-2 py-1 border border-stone-300 hover:border-stone-900 text-stone-800 text-[10px] font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                {copiedKey === 'all-isbns' ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-700" />
                    <span>Copied All 6 ISBNs</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy All 6 ISBNs</span>
                  </>
                )}
              </button>
            </div>

            <div className="divide-y divide-stone-200 border border-stone-200">
              {diagnostics.bookRows.map((book) => (
                <div
                  key={book.id}
                  className="px-2.5 py-2 flex items-center justify-between gap-2 text-[11px] bg-white hover:bg-stone-50/70"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-stone-900 truncate">{book.title}</p>
                    <p className="text-[10px] text-stone-500 font-mono tabular-nums">
                      ISBN-13: {book.isbn13 || 'Missing'} · {book.publisher || 'Publisher TBD'} · Play Books:{' '}
                      {book.hasPlayBooksUrl ? 'Linked' : 'Missing'} · Amazon:{' '}
                      {book.hasAmazonUrl ? 'Linked' : 'Missing'}
                    </p>
                  </div>
                  {book.isbn13 && (
                    <button
                      type="button"
                      onClick={() => handleCopy(`isbn-${book.id}`, book.isbn13)}
                      aria-label={`Copy ISBN for ${book.title}`}
                      className="shrink-0 px-2 py-1 bg-stone-100 hover:bg-stone-200 text-stone-800 font-mono text-[10px] inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === `isbn-${book.id}` ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-700" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>ISBN</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Direct Amazon Author URL Updater */}
          <div className="bg-white border border-stone-200 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="kp-amazon-url-input"
                className="font-semibold text-stone-900 text-[11px]"
              >
                Update Canonical Amazon Author Central URL
              </label>
              <a
                href="https://author.amazon.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] text-amber-900 underline underline-offset-4 inline-flex items-center gap-1"
              >
                <span>Open author.amazon.in</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <div className="flex items-center gap-2">
              <input
                id="kp-amazon-url-input"
                type="url"
                value={catalogInputs['Amazon Author'] || ''}
                onChange={(e) =>
                  setCatalogInputs((prev) => ({ ...prev, 'Amazon Author': e.target.value }))
                }
                placeholder="https://www.amazon.in/stores/Abhishek-Morkhade/author/B0G24ZQV9G"
                className="flex-1 px-2.5 py-1.5 bg-stone-50 border border-stone-200 font-mono text-[11px] text-stone-900"
              />
              <button
                type="button"
                onClick={() => handleSaveCatalogUrl('Amazon Author')}
                className="px-3 py-1.5 bg-stone-900 hover:bg-stone-800 text-white text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                {savedLabel === 'Amazon Author' ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Saved</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>Save URL</span>
                  </>
                )}
              </button>
            </div>
            {catalogError['Amazon Author'] && (
              <p className="text-[10px] text-red-700">{catalogError['Amazon Author']}</p>
            )}
          </div>
        </div>
      )}

      {/* Stage 3 Specific Panel: Copy-Ready Bios + Free Open Catalog Manager */}
      {activeTab === 'profiles' && (
        <div className="space-y-3">
          {/* Free Non-Wikimedia Catalog Links */}
          <div className="bg-white border border-stone-200 p-3 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Library className="w-3.5 h-3.5 text-amber-800" />
                <span className="font-semibold text-stone-900 text-[11px]">
                  Free Open Book &amp; Creator Catalogs (Zero Wikimedia / Zero Cost)
                </span>
              </div>
            </div>
            <p className="text-[11px] text-stone-600 leading-relaxed">
              Saving any catalog URL below automatically injects it into your Schema.org{' '}
              <code className="font-mono text-stone-800">Person.sameAs</code>, HTML{' '}
              <code className="font-mono text-stone-800">&lt;link rel=&quot;me&quot;&gt;</code>, About page,
              Footer, and <code className="font-mono text-stone-800">/llms.txt</code>.
            </p>

            <div className="space-y-3 divide-y divide-stone-100">
              {FREE_CATALOG_PRESETS.map((preset) => {
                const inputId = `kp-catalog-${preset.id}`;
                const currentVal = catalogInputs[preset.label] || '';
                const isSavedInSite = Boolean(normalizeProfileUrl(currentVal));
                return (
                  <div key={preset.id} className="pt-2.5 first:pt-0 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor={inputId} className="font-semibold text-stone-900 text-[11px]">
                        {preset.label}{' '}
                        <span className="font-normal text-stone-500">
                          · {isSavedInSite ? 'Active in Schema.org' : 'Not linked yet'}
                        </span>
                      </label>
                      <a
                        href={preset.createUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] text-amber-900 hover:text-stone-950 underline underline-offset-4 inline-flex items-center gap-1"
                      >
                        <span>Open Free Submission</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <p className="text-[10px] text-stone-500 leading-relaxed">{preset.guide}</p>
                    <div className="flex items-center gap-2">
                      <input
                        id={inputId}
                        type="url"
                        value={currentVal}
                        onChange={(e) =>
                          setCatalogInputs((prev) => ({ ...prev, [preset.label]: e.target.value }))
                        }
                        placeholder={preset.placeholder}
                        className="flex-1 px-2.5 py-1.5 bg-stone-50 border border-stone-200 font-mono text-[11px] text-stone-900"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveCatalogUrl(preset.label)}
                        aria-label={`Save ${preset.label} URL`}
                        className="px-2.5 py-1.5 bg-stone-900 hover:bg-stone-800 text-white text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        {savedLabel === preset.label ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Saved</span>
                          </>
                        ) : (
                          <>
                            <Save className="w-3.5 h-3.5" />
                            <span>Save</span>
                          </>
                        )}
                      </button>
                    </div>
                    {catalogError[preset.label] && (
                      <p className="text-[10px] text-red-700">{catalogError[preset.label]}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Standardized Platform Bio Copiers */}
          <div className="bg-white border border-stone-200 p-3 space-y-2.5">
            <p className="font-semibold text-stone-900 text-[11px]">
              One-Click Unified Bio Copy (LinkedIn · IMDb · Goodreads · Amazon)
            </p>
            <div className="space-y-2">
              {bioCards.map((card) => (
                <div key={card.key} className="p-2.5 border border-stone-200 bg-stone-50/60 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-stone-900 text-[11px]">{card.title}</span>
                      <span className="text-[10px] text-stone-500"> · {card.subtitle}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(card.key, card.text)}
                      aria-label={`Copy ${card.title}`}
                      className="px-2 py-1 bg-white border border-stone-300 hover:border-stone-900 text-stone-800 text-[10px] font-medium inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      {copiedKey === card.key ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-700" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-[10px] text-stone-600 line-clamp-2 leading-relaxed">{card.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
