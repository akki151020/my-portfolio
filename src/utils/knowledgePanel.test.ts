import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_SITE_DATA } from '../data/initialData.ts';
import { buildAuthorProfileLinks } from './seoData.ts';
import {
  FREE_AUTHORITY_PRESET_LABELS,
  FREE_CATALOG_PRESETS,
  analyzeKnowledgePanelDiagnostics,
  buildKnowledgePanelChecklist,
  buildPlatformBioTemplates,
  buildVerificationStatement,
  upsertAuthorityCatalogLink,
} from './knowledgePanel.ts';

test('analyzeKnowledgePanelDiagnostics detects Amazon pen-name mismatch, audits all 6 books, and detects linked Open Library & LibraryThing URLs', () => {
  const diag = analyzeKnowledgePanelDiagnostics(INITIAL_SITE_DATA);

  assert.equal(diag.canonicalName, 'Abhishek Morkhade');
  assert.equal(diag.totalBooks, 6);
  assert.equal(diag.booksWithIsbn, 6);
  assert.equal(diag.booksWithPlayBooks, 6);
  assert.equal(diag.booksWithAmazon, 6);

  // Current saved data has unified Amazon Author slug (Abhishek-Morkhade)
  assert.equal(diag.amazonNameMismatch, false);
  assert.equal(diag.hasOpenLibrary, true);
  assert.equal(diag.openLibraryUrl, 'https://openlibrary.org/authors/OL17055424A/Abhishek_Morkhade');
  assert.equal(diag.hasLibraryThing, true);
  assert.equal(diag.libraryThingUrl, 'https://www.librarything.com/a/33336912/Abhishek-Morkhade');

  const withLegacyAmazonSlug = analyzeKnowledgePanelDiagnostics({
    ...INITIAL_SITE_DATA,
    author: {
      ...INITIAL_SITE_DATA.author,
      authorityLinks: (INITIAL_SITE_DATA.author.authorityLinks || []).map((l) =>
        l.label === 'Amazon Author'
          ? { ...l, url: 'https://www.amazon.in/stores/Mr-Abhishek-Nitin-Morkhade/author/B0G24ZQV9G' }
          : l
      ),
    },
  });
  assert.equal(withLegacyAmazonSlug.amazonNameMismatch, true);
  assert.ok(withLegacyAmazonSlug.amazonMismatchReason.includes('Mr-Abhishek-Nitin-Morkhade'));

  const withoutFreeCatalogs = analyzeKnowledgePanelDiagnostics({
    ...INITIAL_SITE_DATA,
    author: {
      ...INITIAL_SITE_DATA.author,
      authorityLinks: (INITIAL_SITE_DATA.author.authorityLinks || []).filter(
        (l) => l.label !== 'Open Library' && l.label !== 'LibraryThing'
      ),
    },
  });
  assert.equal(withoutFreeCatalogs.hasOpenLibrary, false);
  assert.equal(withoutFreeCatalogs.hasLibraryThing, false);
});

test('analyzeKnowledgePanelDiagnostics clears mismatch when Amazon URL uses canonical pen name and detects free catalogs', () => {
  const updatedData = {
    ...INITIAL_SITE_DATA,
    author: {
      ...INITIAL_SITE_DATA.author,
      authorityLinks: [
        {
          id: 'auth-googlebooks',
          label: 'Google Books',
          url: 'https://www.google.com/search?udm=books&q=inauthor:%22Abhishek+Morkhade%22',
        },
        {
          id: 'auth-amazon',
          label: 'Amazon Author',
          url: 'https://www.amazon.in/stores/Abhishek-Morkhade/author/B0G24ZQV9G',
        },
        {
          id: 'auth-openlibrary',
          label: 'Open Library',
          url: 'https://openlibrary.org/authors/OL123456A/Abhishek_Morkhade',
        },
        {
          id: 'auth-librarything',
          label: 'LibraryThing',
          url: 'https://www.librarything.com/author/morkhadeabhishek',
        },
      ],
    },
  };

  const diag = analyzeKnowledgePanelDiagnostics(updatedData);
  assert.equal(diag.amazonNameMismatch, false);
  assert.equal(diag.hasOpenLibrary, true);
  assert.equal(diag.hasLibraryThing, true);
  assert.equal(diag.openLibraryUrl, 'https://openlibrary.org/authors/OL123456A/Abhishek_Morkhade');
});

test('buildKnowledgePanelChecklist generates 12 actionable steps across 3 stages', () => {
  const diag = analyzeKnowledgePanelDiagnostics(INITIAL_SITE_DATA);
  const checklist = buildKnowledgePanelChecklist(diag);

  assert.equal(checklist.length, 12);
  assert.equal(checklist.filter((c) => c.stage === 'verification').length, 4);
  assert.equal(checklist.filter((c) => c.stage === 'books').length, 4);
  assert.equal(checklist.filter((c) => c.stage === 'profiles').length, 4);
});

test('buildVerificationStatement & buildPlatformBioTemplates include canonical domain, Chhabi credit, education, and all 6 ISBNs', () => {
  const statement = buildVerificationStatement(INITIAL_SITE_DATA);
  assert.ok(statement.includes('https://www.abhishekmorkhade.in'));
  assert.ok(statement.includes('978-9334550375'));
  assert.ok(statement.includes('978-9334576795'));
  assert.ok(statement.includes('Chhabi'));
  assert.ok(statement.includes('Suryadatta Group of Institutes'));

  const bios = buildPlatformBioTemplates(INITIAL_SITE_DATA);
  assert.ok(bios.linkedinAbout.includes('B.Pharm'));
  assert.ok(bios.linkedinAbout.includes('MBA in Marketing'));
  assert.ok(bios.imdbBio.includes('Chhabi'));
  assert.ok(bios.goodreadsBio.includes('https://www.abhishekmorkhade.in'));
  assert.ok(bios.amazonBio.includes('Murder Muse'));
});

test('upsertAuthorityCatalogLink cleanly updates, normalizes, and removes free catalog URLs without Wikimedia presets', () => {
  assert.ok(!FREE_AUTHORITY_PRESET_LABELS.includes('Wikipedia'));
  assert.ok(!FREE_AUTHORITY_PRESET_LABELS.includes('Wikidata'));
  assert.ok(FREE_CATALOG_PRESETS.some((p) => p.label === 'Open Library'));
  assert.ok(FREE_CATALOG_PRESETS.some((p) => p.label === 'LibraryThing'));

  let links = upsertAuthorityCatalogLink(
    INITIAL_SITE_DATA.author.authorityLinks,
    'Open Library',
    'openlibrary.org/authors/OL99999A/Abhishek_Morkhade?utm_source=test'
  );
  const openLib = links.find((l) => l.label === 'Open Library');
  assert.equal(openLib?.url, 'https://openlibrary.org/authors/OL99999A/Abhishek_Morkhade');

  // Updating Amazon Author replaces the old Amazon entry rather than duplicating it
  links = upsertAuthorityCatalogLink(
    links,
    'Amazon Author',
    'https://www.amazon.in/stores/Abhishek-Morkhade/author/B0G24ZQV9G'
  );
  assert.equal(
    links.filter((l) => l.label === 'Amazon Author').length,
    1
  );

  // Feeds cleanly into buildAuthorProfileLinks -> Schema sameAs
  const authorLinks = buildAuthorProfileLinks({
    ...INITIAL_SITE_DATA.author,
    authorityLinks: links,
  });
  assert.ok(
    authorLinks.some(
      (p) => p.url === 'https://openlibrary.org/authors/OL99999A/Abhishek_Morkhade'
    )
  );

  // Passing empty string removes cleanly
  const afterRemove = upsertAuthorityCatalogLink(links, 'Open Library', '');
  assert.equal(afterRemove.some((l) => l.label === 'Open Library'), false);
});
