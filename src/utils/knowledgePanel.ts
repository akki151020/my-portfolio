import type { AuthorityLink, SiteData } from '../types/index.ts';
import {
  DEFAULT_SITE_URL,
  buildAuthorProfileLinks,
  normalizeProfileUrl,
} from './seoData.ts';

export type KnowledgePanelTab = 'verification' | 'books' | 'profiles';

export interface FreeCatalogPreset {
  id: 'openlibrary' | 'librarything' | 'youtube' | 'amazon' | 'googlebooks';
  label: string;
  placeholder: string;
  createUrl: string;
  guide: string;
  matchDomains: string[];
}

export const FREE_AUTHORITY_PRESET_LABELS: string[] = [
  'Open Library',
  'LibraryThing',
  'Amazon Author',
  'Google Books',
  'YouTube',
];

export const FREE_CATALOG_PRESETS: FreeCatalogPreset[] = [
  {
    id: 'openlibrary',
    label: 'Open Library',
    placeholder: 'https://openlibrary.org/authors/OL123456A/Abhishek_Morkhade',
    createUrl: 'https://openlibrary.org/books/add',
    guide:
      'Free Internet Archive catalog. Add all 6 ISBN-13 books under "Abhishek Morkhade", add your website to your author bio, and paste the author URL here.',
    matchDomains: ['openlibrary.org'],
  },
  {
    id: 'librarything',
    label: 'LibraryThing',
    placeholder: 'https://www.librarything.com/author/morkhadeabhishek',
    createUrl: 'https://www.librarything.com/addbooks',
    guide:
      'Free bibliographic catalog indexing library ISBN records. Import your 6 ISBN-13 editions, unify author attribution, and link your canonical author page.',
    matchDomains: ['librarything.com'],
  },
  {
    id: 'youtube',
    label: 'YouTube',
    placeholder: 'https://www.youtube.com/@abhishekmorkhade',
    createUrl: 'https://studio.youtube.com/',
    guide:
      'Google-owned entity property that frequently serves as an instant Knowledge Panel verification bridge when linked from your Search Console Google account.',
    matchDomains: ['youtube.com', 'youtu.be'],
  },
  {
    id: 'amazon',
    label: 'Amazon Author',
    placeholder: 'https://www.amazon.in/stores/Abhishek-Morkhade/author/B0G24ZQV9G',
    createUrl: 'https://author.amazon.in/',
    guide:
      'Update display pen name to "Abhishek Morkhade" (without "Mr" or middle name), claim all 6 editions in Author Central, and paste your updated store URL.',
    matchDomains: ['amazon.in', 'amazon.com', 'amazon.co.uk'],
  },
  {
    id: 'googlebooks',
    label: 'Google Books',
    placeholder: 'https://www.google.com/search?udm=books&q=inauthor:%22Abhishek+Morkhade%22',
    createUrl: 'https://play.google.com/books/publish/',
    guide:
      'Confirm all 6 ISBN-13 titles list "Abhishek Morkhade" identically across publisher metadata and Google Play Books Partner Center.',
    matchDomains: ['books.google.', 'play.google.com/store/books', 'google.com/search'],
  },
];

export interface BookUnificationRow {
  id: string;
  title: string;
  isbn13: string;
  publisher: string;
  releaseDate: string;
  hasPlayBooksUrl: boolean;
  playBooksUrl: string;
  hasAmazonUrl: boolean;
  amazonUrl: string;
  readyForGoogleBooks: boolean;
}

export interface KnowledgePanelDiagnostics {
  canonicalName: string;
  canonicalUrl: string;
  amazonUrl: string;
  amazonNameMismatch: boolean;
  amazonMismatchReason: string;
  totalBooks: number;
  booksWithIsbn: number;
  booksWithPlayBooks: number;
  booksWithAmazon: number;
  bookRows: BookUnificationRow[];
  hasOpenLibrary: boolean;
  openLibraryUrl: string;
  hasLibraryThing: boolean;
  libraryThingUrl: string;
  hasYouTube: boolean;
  youTubeUrl: string;
  hasGoogleBooks: boolean;
  googleBooksUrl: string;
  linkedInUrl: string;
  imdbUrl: string;
  goodreadsUrl: string;
  instagramUrl: string;
  facebookUrl: string;
  sameAsCount: number;
}

export interface KnowledgePanelChecklistItem {
  id: string;
  stage: KnowledgePanelTab;
  title: string;
  detail: string;
  actionHint: string;
}

export interface PlatformBioTemplates {
  linkedinHeadline: string;
  linkedinAbout: string;
  imdbBio: string;
  goodreadsBio: string;
  amazonBio: string;
}

function findMatchingAuthorityUrl(
  links: Array<{ label: string; url: string }>,
  domainSubstrings: string[],
  labelKeywords: string[]
): string {
  const match = links.find((item) => {
    const lowerUrl = item.url.toLowerCase();
    const lowerLabel = item.label.toLowerCase();
    return (
      domainSubstrings.some((domain) => lowerUrl.includes(domain)) ||
      labelKeywords.some((kw) => lowerLabel.includes(kw))
    );
  });
  return match?.url || '';
}

function detectAmazonPenNameMismatch(
  amazonUrl: string,
  canonicalName: string
): { mismatch: boolean; reason: string } {
  if (!amazonUrl) {
    return {
      mismatch: true,
      reason: 'No Amazon Author Central URL is currently linked in your profile.',
    };
  }
  try {
    const parsed = new URL(amazonUrl);
    const segments = parsed.pathname.split('/').filter(Boolean);
    const storesIdx = segments.findIndex((s) => s.toLowerCase() === 'stores');
    const slug = storesIdx >= 0 && segments[storesIdx + 1] ? segments[storesIdx + 1] : '';
    if (!slug) {
      return { mismatch: false, reason: '' };
    }
    const slugTokens = slug
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
    const canonicalTokens = canonicalName
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean);

    const hasHonorific = slugTokens.some((t) => ['mr', 'mrs', 'ms', 'dr'].includes(t));
    const hasExtraMiddleTokens = slugTokens.length !== canonicalTokens.length ||
      slugTokens.some((token, idx) => canonicalTokens[idx] !== token);

    if (hasHonorific || hasExtraMiddleTokens) {
      return {
        mismatch: true,
        reason: `Amazon Author slug "${slug}" differs from canonical "${canonicalName}", which prevents Google from merging all 6 books onto one author entity.`,
      };
    }
  } catch {
    return {
      mismatch: true,
      reason: 'Amazon Author URL format could not be parsed cleanly.',
    };
  }
  return { mismatch: false, reason: '' };
}

export function analyzeKnowledgePanelDiagnostics(
  siteData: SiteData,
  canonicalBaseUrl = DEFAULT_SITE_URL
): KnowledgePanelDiagnostics {
  const canonicalName = (siteData.author.name || 'Abhishek Morkhade').trim();
  const canonicalUrl = normalizeProfileUrl(canonicalBaseUrl) || DEFAULT_SITE_URL;
  const profileLinks = buildAuthorProfileLinks(siteData.author);

  const amazonUrl = findMatchingAuthorityUrl(
    profileLinks,
    ['amazon.in', 'amazon.com', 'amazon.co.uk'],
    ['amazon']
  );
  const amazonCheck = detectAmazonPenNameMismatch(amazonUrl, canonicalName);

  const openLibraryUrl = findMatchingAuthorityUrl(
    profileLinks,
    ['openlibrary.org'],
    ['open library', 'openlibrary']
  );
  const libraryThingUrl = findMatchingAuthorityUrl(
    profileLinks,
    ['librarything.com'],
    ['librarything']
  );
  const youTubeUrl = findMatchingAuthorityUrl(
    profileLinks,
    ['youtube.com', 'youtu.be'],
    ['youtube']
  );
  const googleBooksUrl = findMatchingAuthorityUrl(
    profileLinks,
    ['books.google.', 'google.com/search'],
    ['google books', 'play books']
  );

  const linkedInUrl = normalizeProfileUrl(siteData.author.socials?.linkedin);
  const imdbUrl = normalizeProfileUrl(siteData.author.socials?.imdb);
  const goodreadsUrl = normalizeProfileUrl(siteData.author.socials?.goodreads);
  const instagramUrl = normalizeProfileUrl(siteData.author.socials?.instagram);
  const facebookUrl = normalizeProfileUrl(siteData.author.socials?.facebook);

  const bookRows: BookUnificationRow[] = (siteData.books || []).map((book) => {
    const isbn13 = (book.isbn || book.publisherInfo?.isbn13 || '').trim();
    const publisher = (book.publisherInfo?.name || '').trim();
    const playLink = (book.buyLinks || []).find(
      (b) =>
        b.retailer.toLowerCase().includes('play') ||
        b.url.toLowerCase().includes('play.google.com/store/books')
    );
    const amazonLink = (book.buyLinks || []).find(
      (b) =>
        b.retailer.toLowerCase().includes('amazon') ||
        b.url.toLowerCase().includes('amzn.') ||
        b.url.toLowerCase().includes('amazon.')
    );
    const playBooksUrl = normalizeProfileUrl(playLink?.url);
    const bookAmazonUrl = normalizeProfileUrl(amazonLink?.url);
    return {
      id: book.id,
      title: book.title,
      isbn13,
      publisher,
      releaseDate: book.releaseDate || '',
      hasPlayBooksUrl: Boolean(playBooksUrl),
      playBooksUrl,
      hasAmazonUrl: Boolean(bookAmazonUrl),
      amazonUrl: bookAmazonUrl,
      readyForGoogleBooks: Boolean(isbn13 && publisher && playBooksUrl),
    };
  });

  return {
    canonicalName,
    canonicalUrl,
    amazonUrl,
    amazonNameMismatch: amazonCheck.mismatch,
    amazonMismatchReason: amazonCheck.reason,
    totalBooks: bookRows.length,
    booksWithIsbn: bookRows.filter((b) => Boolean(b.isbn13)).length,
    booksWithPlayBooks: bookRows.filter((b) => b.hasPlayBooksUrl).length,
    booksWithAmazon: bookRows.filter((b) => b.hasAmazonUrl).length,
    bookRows,
    hasOpenLibrary: Boolean(openLibraryUrl),
    openLibraryUrl,
    hasLibraryThing: Boolean(libraryThingUrl),
    libraryThingUrl,
    hasYouTube: Boolean(youTubeUrl),
    youTubeUrl,
    hasGoogleBooks: Boolean(googleBooksUrl),
    googleBooksUrl,
    linkedInUrl,
    imdbUrl,
    goodreadsUrl,
    instagramUrl,
    facebookUrl,
    sameAsCount: profileLinks.length,
  };
}

export function buildKnowledgePanelChecklist(
  diagnostics: KnowledgePanelDiagnostics
): KnowledgePanelChecklistItem[] {
  return [
    {
      id: 'kp-v-gsc-owner',
      stage: 'verification',
      title: 'Match exact Google Search Console Owner account',
      detail: `Confirm your Google Account holds "Owner" (not Full/Restricted) status for both https://www.abhishekmorkhade.in/ and the Domain property abhishekmorkhade.in.`,
      actionHint: 'Different Google accounts between Search Console and Claim form cause instant verification rejection.',
    },
    {
      id: 'kp-v-incognito-login',
      stage: 'verification',
      title: 'Run "Get verified" in a clean Incognito single-account session',
      detail: 'Open Incognito, sign into ONLY your primary Search Console Owner Google account, then authenticate Official Site + active social channels (Facebook / YouTube).',
      actionHint: 'Clears stale OAuth tokens and "Switch to an authorized account" verification loops.',
    },
    {
      id: 'kp-v-reciprocal-links',
      stage: 'verification',
      title: 'Add official website link-backs on every public profile',
      detail: `Set ${diagnostics.canonicalUrl} as the Official Website inside LinkedIn Contact Info, IMDb, Goodreads, Instagram, Facebook, and Amazon Author.`,
      actionHint: 'Completes the bidirectional rel="me" / sameAs loop required by Google’s automated claim check.',
    },
    {
      id: 'kp-v-manual-claim',
      stage: 'verification',
      title: 'Submit fallback Manual Evidence + Search Central follow-up if needed',
      detail: 'Copy the Verification Evidence Statement below, attach a Search Console Owner screenshot + government photo ID, and escalate via Search Central Community if stalled >14 days.',
      actionHint: 'Bypasses frozen automated OAuth verification queues safely without paid services.',
    },
    {
      id: 'kp-b-amazon-penname',
      stage: 'books',
      title: 'Unify Amazon Author Central pen name & claim all 6 books',
      detail: diagnostics.amazonNameMismatch
        ? `Rename Amazon Author Central profile to "${diagnostics.canonicalName}" (removing "Mr" and "Nitin"), claim all 6 ISBN-13 editions on author.amazon.in, and update your stored URL.`
        : `Verify all ${diagnostics.totalBooks} books appear inside your "${diagnostics.canonicalName}" Amazon Author Central bibliography.`,
      actionHint: 'Merges fragmented store pages so Google recognizes one unified 6-book bibliography.',
    },
    {
      id: 'kp-b-google-play',
      stage: 'books',
      title: 'Align author credit across Google Play Books & ISBN-13 metadata',
      detail: `Check all ${diagnostics.totalBooks} titles on Google Play Books Partner Center / publisher feeds so contributor name reads "${diagnostics.canonicalName}" identically on every ISBN-13.`,
      actionHint: 'Triggers Google Books to group all 6 books inside your Knowledge Panel "Books" carousel.',
    },
    {
      id: 'kp-b-goodreads-editions',
      stage: 'books',
      title: 'Merge missing editions onto Goodreads Author profile',
      detail: 'Use your verified Goodreads Author Dashboard (71218883.Abhishek_Morkhade) to link any missing ISBN-13 editions and merge alternate name spellings.',
      actionHint: 'Goodreads feeds major Knowledge Graph entity reconciliation for fiction authors.',
    },
    {
      id: 'kp-b-open-catalog-isbns',
      stage: 'books',
      title: 'Catalog all 6 ISBN-13s on Open Library & LibraryThing',
      detail: 'Create free records for any unlisted ISBN-13s and bind each book to one canonical "Abhishek Morkhade" author entry.',
      actionHint: 'Free public library catalogs strengthen entity confidence without needing Wikimedia.',
    },
    {
      id: 'kp-p-linkedin',
      stage: 'profiles',
      title: 'Sync LinkedIn Profile (Bio, Education & Website)',
      detail: 'Copy the standardized LinkedIn Headline, About summary, MBA in Marketing (Suryadatta Group of Institutes, Pune), and B.Pharm (Dr. R. G. Bhoyar Institute, Wardha).',
      actionHint: 'LinkedIn is a primary structured signal for the Knowledge Panel Education section.',
    },
    {
      id: 'kp-p-imdb',
      stage: 'profiles',
      title: 'Sync IMDb Profile (nm18938917) Bio & Official Site',
      detail: 'Update your IMDb biography with your standardized author summary, Marathi film Chhabi continuity credit, and https://www.abhishekmorkhade.in official link.',
      actionHint: 'IMDb strengthens Google entity photos and credit reconciliation.',
    },
    {
      id: 'kp-p-openlibrary',
      stage: 'profiles',
      title: diagnostics.hasOpenLibrary
        ? 'Open Library Author URL linked in Schema.org'
        : 'Save your free Open Library Author URL',
      detail: diagnostics.hasOpenLibrary
        ? `Connected (${diagnostics.openLibraryUrl}). Confirm all 6 ISBN-13 editions and ${diagnostics.canonicalUrl} appear in your Open Library bio.`
        : 'Paste your Open Library author URL (openlibrary.org/authors/OL...A) below so it auto-publishes into JSON-LD sameAs and <link rel="me">.',
      actionHint: 'Adds a permanent Internet Archive bibliographic authority link.',
    },
    {
      id: 'kp-p-librarything',
      stage: 'profiles',
      title: diagnostics.hasLibraryThing
        ? 'LibraryThing Author URL linked in Schema.org'
        : 'Save your free LibraryThing Author URL (and YouTube if active)',
      detail: diagnostics.hasLibraryThing
        ? `Connected (${diagnostics.libraryThingUrl}). Ensure all 6 books and your website link appear on LibraryThing (plus YouTube if active).`
        : 'Paste your LibraryThing author URL (and optional YouTube channel URL) below to maximize crawler cross-verification.',
      actionHint: 'Expands free non-Wikimedia entity corroboration.',
    },
  ];
}

export function buildVerificationStatement(
  siteData: SiteData,
  canonicalBaseUrl = DEFAULT_SITE_URL
): string {
  const canonicalUrl = normalizeProfileUrl(canonicalBaseUrl) || DEFAULT_SITE_URL;
  const authorName = (siteData.author.name || 'Abhishek Morkhade').trim();
  const eduLines = (siteData.author.education || [])
    .map((e) =>
      `- ${[e.degree, e.field].filter(Boolean).join(' in ')} — ${e.institution}${e.location ? `, ${e.location}` : ''}${e.year ? ` (${e.year})` : ''}`
    )
    .join('\n');

  const bookLines = (siteData.books || [])
    .map(
      (b, i) =>
        `${i + 1}. ${b.title} | ISBN-13: ${b.isbn || b.publisherInfo?.isbn13 || 'N/A'} | Publisher: ${b.publisherInfo?.name || 'Official Edition'}`
    )
    .join('\n');

  const profileLines = buildAuthorProfileLinks(siteData.author)
    .map((p) => `- ${p.label}: ${p.url}`)
    .join('\n');

  return [
    `KNOWLEDGE PANEL VERIFICATION EVIDENCE STATEMENT`,
    `Canonical Entity Name: ${authorName}`,
    `Official Domain (Search Console Verified Owner): ${canonicalUrl}`,
    `Birthplace / Base: ${siteData.author.birthPlace || 'Shegaon, Maharashtra'} · Pune, Maharashtra, India`,
    `Primary Roles: Published Author (6 novels across HarperCollins India, Penguin Random House India, Rupa Publications India, Namya Press), Marketing Strategist, Script & Continuity Crew (Marathi feature film "Chhabi")`,
    ``,
    `1. EDUCATION CREDENTIALS (alumniOf):`,
    eduLines || '- MBA in Marketing (Suryadatta Group of Institutes, Pune) & B.Pharm (Wardha)',
    ``,
    `2. PUBLISHED BIBLIOGRAPHY (${(siteData.books || []).length} TITLES WITH ISBN-13):`,
    bookLines,
    ``,
    `3. BIDIRECTIONALLY LINKED OFFICIAL PROFILES (rel="me" & schema:sameAs):`,
    profileLines,
    ``,
    `Ownership Declaration: I am ${authorName}, the legal owner of ${canonicalUrl} (verified via Google Search Console Owner property) and administrator of the official social and author accounts listed above.`,
  ].join('\n');
}

export function buildPlatformBioTemplates(
  siteData: SiteData,
  canonicalBaseUrl = DEFAULT_SITE_URL
): PlatformBioTemplates {
  const canonicalUrl = normalizeProfileUrl(canonicalBaseUrl) || DEFAULT_SITE_URL;
  const name = (siteData.author.name || 'Abhishek Morkhade').trim();
  const titlesList = (siteData.books || []).map((b) => b.title.replace(/^Penguin's\s*-\s*/i, '')).join(', ');

  const linkedinHeadline = `Indian Author (HarperCollins India, Penguin Random House India, Rupa) | RomCom, Crime Thriller & Fantasy | MBA in Marketing (Pune) & B.Pharm`;

  const linkedinAbout = [
    `${name} is an Indian author, screen continuity contributor, and marketing strategist born in Shegaon, Maharashtra and based in Pune.`,
    `Published Works (${(siteData.books || []).length} Books): ${titlesList} — across HarperCollins India, Penguin Random House India, Rupa Publications India, and Namya Press.`,
    `Film & Media: Contributed as Script & Continuity Crew on the Marathi feature film "Chhabi" (IMDb: nm18938917) alongside brand storytelling for 50+ organizations.`,
    `Education: MBA in Marketing from Suryadatta Group of Institutes, Pune (2024–2026) and Bachelor of Pharmacy (B.Pharm) from Dr. R. G. Bhoyar Institute of Pharmaceutical Education & Research, Wardha (2019–2023).`,
    `Official Website: ${canonicalUrl}`,
  ].join('\n\n');

  const imdbBio = [
    `${name} is an Indian novelist, screen continuity crew member, and marketing strategist from Shegaon and Pune, Maharashtra. Known for his script and continuity work on the Marathi feature film "Chhabi", he is also the bestselling author of six published books across contemporary romance, crime thrillers, and fantasy — including "No More Lies", "What Are We Now" (HarperCollins India), "Murder Muse" (Penguin Random House India), "The Moonwroth Crown Volume I" (Rupa Publications India), "Whisper Of The Vanishing", and "So.. Am I Temporarily In" (Namya Press).`,
    `He holds a Bachelor of Pharmacy (B.Pharm) degree from Wardha and an MBA in Marketing from Suryadatta Group of Institutes, Pune.`,
    `Official Website: ${canonicalUrl}`,
  ].join('\n\n');

  const goodreadsBio = [
    `${name} is an Indian bestselling author of contemporary romantic comedies, investigative crime thrillers, and fantasy epics. Born in Shegaon, Maharashtra and based in Pune, he holds a B.Pharm degree and an MBA in Marketing, and contributed to the continuity department of the Marathi feature film "Chhabi".`,
    `His six published titles include "Murder Muse" (Penguin Random House India), "No More Lies" and "What Are We Now" (HarperCollins India), "The Moonwroth Crown Volume I" (Rupa Publications India), "Whisper Of The Vanishing", and "So.. Am I Temporarily In".`,
    `Connect with readers & verify bibliography at ${canonicalUrl}`,
  ].join('\n\n');

  const amazonBio = [
    `${name} writes fast-paced contemporary romance, investigative crime fiction, and epic fantasy with cinematic pacing and emotionally grounded characters.`,
    `His published catalog features "Murder Muse" (Penguin Random House India), "No More Lies" and "What Are We Now" (HarperCollins India), "The Moonwroth Crown Volume I" (Rupa Publications India), "Whisper Of The Vanishing", and "So.. Am I Temporarily In". Alongside writing, he holds a B.Pharm degree and an MBA in Marketing in Pune, and worked on script and continuity for the Marathi feature film "Chhabi".`,
    `Official Author Website: ${canonicalUrl}`,
  ].join('\n\n');

  return {
    linkedinHeadline,
    linkedinAbout,
    imdbBio,
    goodreadsBio,
    amazonBio,
  };
}

export function upsertAuthorityCatalogLink(
  existingLinks: AuthorityLink[] | undefined,
  label: string,
  rawUrl: string
): AuthorityLink[] {
  const list = (existingLinks || []).map((item) => ({ ...item }));
  const cleanLabel = label.trim();
  const normalizedUrl = normalizeProfileUrl(rawUrl);

  const preset = FREE_CATALOG_PRESETS.find(
    (p) => p.label.toLowerCase() === cleanLabel.toLowerCase()
  );

  const isSameCatalog = (item: AuthorityLink): boolean => {
    if (item.label.trim().toLowerCase() === cleanLabel.toLowerCase()) {
      return true;
    }
    if (preset) {
      const lowerUrl = item.url.toLowerCase();
      return preset.matchDomains.some((d) => lowerUrl.includes(d));
    }
    return false;
  };

  const filtered = list.filter((item) => !isSameCatalog(item));

  if (!normalizedUrl) {
    return filtered;
  }

  const existingMatch = list.find(isSameCatalog);
  const id =
    existingMatch?.id ||
    `auth-${cleanLabel.toLowerCase().replace(/[^a-z0-9]+/g, '')}-${Date.now()}`;

  return [
    ...filtered,
    {
      id,
      label: cleanLabel,
      url: normalizedUrl,
    },
  ];
}
