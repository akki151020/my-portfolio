import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_SITE_ROUTES,
  LEGAL_ROUTES,
  generateSchemaGraph,
  getSeoMetadata,
  analyzeSeoHealth,
  getPagePath,
  getBookSlug,
  getBookPath,
  parseBookSlugFromPath,
  toIsoDateString,
  parsePathnamePage,
  generateRobotsTxt,
  generateSitemapXml,
  generateLlmsTxt,
  generateCrawlerNoscriptHtml,
  generateStaticFallbackHtml,
  normalizeProfileUrl,
  buildAuthorProfileLinks,
  buildAuthorTopicsAndPublishers,
  buildAuthorKnowledgeFaqs,
  resolveAuthorFaqs,
  getCleanBookDescription,
} from './seoData.ts';
import { injectRouteSeoIntoHtml } from './htmlSeo.ts';
import { INITIAL_SITE_DATA } from '../data/initialData.ts';

test('getPagePath and parsePathnamePage expose clean 5 routes and map retired contact/campaigns cleanly', () => {
  assert.equal(ALL_SITE_ROUTES.length, 5);
  assert.deepEqual(
    ALL_SITE_ROUTES.map((r) => r.id),
    ['home', 'about', 'books', 'gallery', 'blogs']
  );

  assert.equal(getPagePath('home'), '/');
  assert.equal(getPagePath('gallery'), '/gallery');
  assert.equal(getPagePath('blogs'), '/blogs');

  assert.equal(parsePathnamePage('/'), 'home');
  assert.equal(parsePathnamePage('/about'), 'about');
  assert.equal(parsePathnamePage('/books'), 'books');
  assert.equal(parsePathnamePage('/gallery/'), 'gallery');
  assert.equal(parsePathnamePage('/blogs'), 'blogs');
  assert.equal(parsePathnamePage('/contact'), 'about');
  assert.equal(parsePathnamePage('/campaigns'), 'home');
  assert.equal(parsePathnamePage('/unknown-route'), 'home');
});

test('generateSchemaGraph links gallery photos, education alumniOf, parents, birthplace, books without fake price, and authority sameAs', () => {
  const enrichedData = {
    ...INITIAL_SITE_DATA,
    author: {
      ...INITIAL_SITE_DATA.author,
      birthPlace: 'Pune, Maharashtra, India',
      nationality: 'Indian',
      education: [
        {
          id: 'edu-1',
          degree: 'B.A.',
          field: 'English Literature',
          institution: 'Savitribai Phule Pune University',
          location: 'Pune, India',
          year: '2021',
        },
      ],
      parents: {
        fatherName: 'Rajesh Morkhade',
        motherName: 'Sunita Morkhade',
        familyLocation: 'Maharashtra, India',
      },
      authorityLinks: [
        { id: 'auth-1', label: 'Wikidata', url: 'https://www.wikidata.org/wiki/Q123456' },
      ],
    },
  };

  const schema = generateSchemaGraph(enrichedData, 'https://example.com', 'gallery') as {
    '@context': string;
    '@graph': Array<any>;
  };

  assert.equal(schema['@context'], 'https://schema.org');
  assert.ok(Array.isArray(schema['@graph']));

  const person = schema['@graph'].find((item) => item['@type'] === 'Person');
  assert.ok(person, 'Person entity must exist');

  // Gallery photos connected to Person.image alongside headshot with creditText & copyrightNotice
  assert.ok(Array.isArray(person.image), 'Person.image must be an array of ImageObjects');
  assert.equal(person.image.length, 1 + enrichedData.gallery.length);
  assert.equal(person.image[0]['@type'], 'ImageObject');
  assert.equal(person.image[0].creditText, INITIAL_SITE_DATA.author.name);
  assert.ok(
    person.image.some((img: any) => img['@id'] === `https://example.com/gallery#${enrichedData.gallery[0].id}`)
  );

  // Education & Parents & BirthPlace & sameAs
  assert.ok(Array.isArray(person.alumniOf));
  assert.equal(person.alumniOf[0].name, 'Savitribai Phule Pune University');
  assert.ok(Array.isArray(person.parent));
  assert.deepEqual(
    person.parent.map((p: any) => p.name),
    ['Rajesh Morkhade', 'Sunita Morkhade']
  );
  assert.equal(person.birthPlace.name, 'Pune, Maharashtra, India');
  assert.equal(person.nationality, 'Indian');
  assert.ok(person.sameAs.includes('https://www.wikidata.org/wiki/Q123456'));

  // Book entities include bookEdition/imprint and do not fabricate a hardcoded price
  const bookNode = schema['@graph'].find((item) => item['@type'] === 'Book');
  assert.ok(bookNode);
  assert.equal(bookNode.offers?.[0]?.price, undefined);
  assert.ok(Array.isArray(bookNode.sameAs) && bookNode.sameAs.length > 0);

  // Gallery page node and ImageGallery entity
  const galleryPage = schema['@graph'].find((item) => item['@id'] === 'https://example.com/gallery#webpage');
  assert.ok(galleryPage);
  assert.equal(galleryPage['@type'], 'ImageGallery');

  const gallery = schema['@graph'].find((item) => item['@id'] === 'https://example.com/gallery#gallery');
  assert.ok(gallery, 'ImageGallery entity must exist');
  assert.equal(gallery.associatedMedia.length, enrichedData.gallery.length);
  assert.equal(gallery.image.length, enrichedData.gallery.length);

  // Breadcrumbs strictly match clean 5 routes without contact or campaigns
  const breadcrumbs = schema['@graph'].find((item) => item['@type'] === 'BreadcrumbList');
  assert.equal(breadcrumbs.itemListElement.length, 5);
  for (const crumb of breadcrumbs.itemListElement) {
    assert.equal(crumb.item.includes('campaigns'), false);
    assert.equal(crumb.item.includes('contact'), false);
    assert.equal(crumb.item.includes('#/'), false);
  }
});

test('getSeoMetadata produces targeted titles, gallery ogImage, safe fallback for data URIs, and clean canonicals', () => {
  for (const route of ALL_SITE_ROUTES) {
    const meta = getSeoMetadata(INITIAL_SITE_DATA, route.id, 'https://example.com');
    assert.ok(meta.title.includes('Ali Hazelwood'));
    assert.ok(meta.description.length >= 40);
    assert.equal(meta.canonicalUrl.includes('#'), false);
    assert.ok(meta.canonicalUrl.startsWith('https://example.com'));
  }

  const galleryMeta = getSeoMetadata(INITIAL_SITE_DATA, 'gallery', 'https://example.com');
  assert.ok(galleryMeta.ogImage.includes(INITIAL_SITE_DATA.gallery[0].imageUrl));

  // Data URI must never become https://example.com/data:image/...
  const dataUriAuthor = {
    ...INITIAL_SITE_DATA,
    author: { ...INITIAL_SITE_DATA.author, photoUrl: 'data:image/png;base64,iVBORw0KGgo=' },
  };
  const dataUriMeta = getSeoMetadata(dataUriAuthor, 'home', 'https://example.com');
  assert.equal(dataUriMeta.ogImage.includes('data:'), false);
  assert.ok(dataUriMeta.ogImage.startsWith('https://example.com/src/assets/'));
});

test('sitemap, robots, llms.txt, and crawler fallback include Gallery & About without Contact or Campaigns', () => {
  const baseUrl = 'https://example.com';
  const enrichedData = {
    ...INITIAL_SITE_DATA,
    author: {
      ...INITIAL_SITE_DATA.author,
      birthPlace: 'Nagpur, India',
      education: [
        {
          id: 'edu-1',
          degree: 'M.A.',
          field: 'Literature',
          institution: 'Nagpur University',
          year: '2020',
        },
      ],
      parents: {
        fatherName: 'Anil Sharma',
        motherName: 'Kavita Sharma',
      },
    },
  };

  const robots = generateRobotsTxt(baseUrl);
  assert.ok(robots.includes('Googlebot-Image'));
  assert.ok(robots.includes('Sitemap: https://example.com/sitemap.xml'));

  const sitemap = generateSitemapXml(enrichedData, baseUrl);
  assert.equal(sitemap.includes('/campaigns'), false);
  assert.equal(sitemap.includes('/contact'), false);
  assert.ok(sitemap.includes('<loc>https://example.com/gallery</loc>'));
  assert.ok(sitemap.includes('<image:caption>'));

  const llms = generateLlmsTxt(enrichedData, baseUrl);
  assert.ok(llms.includes('Nagpur University'));
  assert.ok(llms.includes('Anil Sharma'));
  assert.ok(llms.includes('Official Photo Gallery'));
  assert.equal(llms.includes('/contact'), false);
  assert.equal(llms.includes('Campaigns & Initiatives'), false);

  const noscriptAbout = generateCrawlerNoscriptHtml(enrichedData, 'about', baseUrl);
  assert.ok(noscriptAbout.includes('Nagpur University'));
  assert.ok(noscriptAbout.includes('Anil Sharma'));
  assert.ok(noscriptAbout.includes('Kavita Sharma'));

  const noscriptGallery = generateCrawlerNoscriptHtml(enrichedData, 'gallery', baseUrl);
  assert.ok(noscriptGallery.includes('<img src='));
  assert.ok(noscriptGallery.includes('<a href="/gallery">'));
  assert.equal(noscriptGallery.includes('/contact'), false);
  assert.equal(noscriptGallery.includes('/campaigns'), false);
});

test('analyzeSeoHealth detects incomplete vs complete Parents & Education checks with 5 routes', () => {
  const withoutParents = analyzeSeoHealth(INITIAL_SITE_DATA);
  const parentsCheckMissing = withoutParents.checks.find((c) => c.name.includes('Parents'));
  assert.equal(parentsCheckMissing?.passed, false);

  const withParents = analyzeSeoHealth({
    ...INITIAL_SITE_DATA,
    author: {
      ...INITIAL_SITE_DATA.author,
      parents: { fatherName: 'Father Name', motherName: 'Mother Name' },
    },
  });
  assert.equal(withParents.score, 100);
  assert.equal(withParents.totalRoutes, 5);
});

test('buildAuthorProfileLinks & normalizeProfileUrl emit LinkedIn, IMDb, and custom links cleanly across Schema sameAs, llms.txt, and noscript', () => {
  assert.equal(normalizeProfileUrl('linkedin.com/in/author'), 'https://linkedin.com/in/author');
  assert.equal(normalizeProfileUrl('javascript:alert(1)'), '');
  assert.equal(normalizeProfileUrl('   '), '');

  const profileData = {
    ...INITIAL_SITE_DATA,
    author: {
      ...INITIAL_SITE_DATA.author,
      socials: {
        ...INITIAL_SITE_DATA.author.socials,
        linkedin: 'linkedin.com/in/abhishek-morkhade',
        imdb: 'https://www.imdb.com/name/nm1234567/',
      },
      authorityLinks: [
        { id: 'auth-wiki', label: 'Wikidata', url: 'https://www.wikidata.org/wiki/Q999999' },
        { id: 'auth-dup', label: 'LinkedIn Duplicate', url: 'https://linkedin.com/in/abhishek-morkhade' },
        { id: 'auth-amazon', label: 'Amazon Author', url: 'amazon.com/author/example' },
      ],
    },
  };

  const links = buildAuthorProfileLinks(profileData.author);
  assert.equal(links.some((l) => /twitter/i.test(l.label)), false);
  assert.ok(links.some((l) => l.label === 'LinkedIn' && l.url === 'https://linkedin.com/in/abhishek-morkhade'));
  assert.ok(links.some((l) => l.label === 'IMDb' && l.url === 'https://www.imdb.com/name/nm1234567/'));
  assert.ok(links.some((l) => l.label === 'Amazon Author' && l.url === 'https://amazon.com/author/example'));
  assert.equal(
    links.filter((l) => l.url === 'https://linkedin.com/in/abhishek-morkhade').length,
    1,
    'Duplicate sameAs URLs must be deduplicated'
  );

  const schema = generateSchemaGraph(profileData, 'https://example.com', 'home') as {
    '@graph': Array<any>;
  };
  const person = schema['@graph'].find((item) => item['@type'] === 'Person');
  assert.ok(person.sameAs.includes('https://linkedin.com/in/abhishek-morkhade'));
  assert.ok(person.sameAs.includes('https://www.imdb.com/name/nm1234567/'));
  assert.ok(person.sameAs.includes('https://www.wikidata.org/wiki/Q999999'));
  assert.ok(person.sameAs.includes('https://amazon.com/author/example'));

  const llms = generateLlmsTxt(profileData, 'https://example.com');
  assert.ok(llms.includes('## Official Social & Authority Profiles (sameAs)'));
  assert.ok(llms.includes('LinkedIn: https://linkedin.com/in/abhishek-morkhade'));
  assert.ok(llms.includes('IMDb: https://www.imdb.com/name/nm1234567/'));

  const noscriptHome = generateCrawlerNoscriptHtml(profileData, 'home', 'https://example.com');
  assert.ok(noscriptHome.includes('<nav aria-label="Official Profiles">'));
  assert.ok(noscriptHome.includes('href="https://linkedin.com/in/abhishek-morkhade" rel="me noopener noreferrer"'));
  assert.ok(noscriptHome.includes('href="https://www.imdb.com/name/nm1234567/" rel="me noopener noreferrer"'));
  assert.equal(person.sameAs.includes('https://www.dijkstraagency.com/agent-page.php?agent_id=Le'), false);
});

test('About page emits FAQPage Schema, knowsLanguage, topics, awards, and removes Literary Representation clutter', () => {
  const richData = {
    ...INITIAL_SITE_DATA,
    author: {
      ...INITIAL_SITE_DATA.author,
      languages: 'English, Hindi',
      awards: 'Bestselling Author',
      knownForTopics: 'Contemporary Romance, Crime Thriller',
      parents: { fatherName: 'Nitin Morkhade', motherName: 'Shalini Morkhade' },
    },
  };

  const summary = buildAuthorTopicsAndPublishers(richData);
  assert.ok(summary.topics.includes('Contemporary Romance'));
  assert.ok(summary.topics.includes('Crime Thriller'));
  assert.deepEqual(summary.languages, ['English', 'Hindi']);
  assert.ok(summary.publishers.length > 0);

  const faqs = buildAuthorKnowledgeFaqs(richData);
  assert.ok(faqs.some((f) => f.question.startsWith('Who is ')));
  assert.ok(faqs.some((f) => f.question.startsWith('What books has ')));
  assert.ok(faqs.some((f) => f.question.includes('parents')));

  const aboutSchema = generateSchemaGraph(richData, 'https://example.com', 'about') as {
    '@graph': Array<any>;
  };
  const person = aboutSchema['@graph'].find((item) => item['@type'] === 'Person');
  assert.deepEqual(person.knowsLanguage, ['English', 'Hindi']);
  assert.equal(person.award, 'Bestselling Author');
  assert.ok(person.knowsAbout.includes('Crime Thriller'));

  const faqPage = aboutSchema['@graph'].find((item) => item['@type'] === 'FAQPage');
  assert.ok(faqPage, 'About route must emit FAQPage structured data');
  assert.ok(faqPage.mainEntity.length >= 3);

  const llms = generateLlmsTxt(richData, 'https://example.com');
  assert.equal(llms.includes('Literary Agent:'), false);
  assert.ok(llms.includes('## Frequently Asked Questions'));
  assert.ok(llms.includes('Genres & Topics:'));

  const noscriptAbout = generateCrawlerNoscriptHtml(richData, 'about', 'https://example.com');
  assert.equal(noscriptAbout.includes('Literary Representation:'), false);
  assert.ok(noscriptAbout.includes('Notable Works, Genres &amp; Publishers'));
  assert.ok(noscriptAbout.includes('Frequently Asked Questions'));
});

test('resolveAuthorFaqs uses custom knowledgeFaqs and syncs custom FAQs and publishersNote to Schema, llms.txt, noscript, and SEO health', () => {
  const autoResolved = resolveAuthorFaqs(INITIAL_SITE_DATA);
  assert.ok(autoResolved.length >= 3);
  assert.ok(autoResolved.every((f) => f.id.startsWith('faq-auto-')));

  const customData = {
    ...INITIAL_SITE_DATA,
    author: {
      ...INITIAL_SITE_DATA.author,
      publishersNote: 'Published globally by Indie Press & Academic Books.',
      knowledgeFaqs: [
        {
          id: 'faq-custom-1',
          question: 'What awards has the author won?',
          answer: 'National Book Honor 2026.',
        },
        {
          id: 'faq-blank-ignored',
          question: '   ',
          answer: 'Should be ignored by SEO outputs',
        },
      ],
    },
  };

  const resolvedCustom = resolveAuthorFaqs(customData);
  assert.equal(resolvedCustom.length, 2);
  assert.equal(resolvedCustom[0].id, 'faq-custom-1');

  const schema = generateSchemaGraph(customData, 'https://example.com', 'about') as {
    '@graph': Array<any>;
  };
  const faqPage = schema['@graph'].find((item) => item['@type'] === 'FAQPage');
  assert.ok(faqPage);
  assert.equal(faqPage.mainEntity.length, 1);
  assert.equal(faqPage.mainEntity[0].name, 'What awards has the author won?');
  assert.equal(faqPage.mainEntity[0].acceptedAnswer.text, 'National Book Honor 2026.');

  const llms = generateLlmsTxt(customData, 'https://example.com');
  assert.ok(llms.includes('Published globally by Indie Press & Academic Books.'));
  assert.ok(llms.includes('What awards has the author won?'));
  assert.ok(llms.includes('National Book Honor 2026.'));

  const noscript = generateCrawlerNoscriptHtml(customData, 'about', 'https://example.com');
  assert.ok(noscript.includes('Published globally by Indie Press &amp; Academic Books.'));
  assert.ok(noscript.includes('What awards has the author won?'));

  const emptyFaqsData = {
    ...customData,
    author: { ...customData.author, knowledgeFaqs: [] },
  };
  assert.deepEqual(resolveAuthorFaqs(emptyFaqsData), []);
  const emptyHealth = analyzeSeoHealth(emptyFaqsData);
  const faqCheck = emptyHealth.checks.find((c) => c.name.includes('FAQ'));
  assert.equal(faqCheck?.passed, false);
});

test('per-book /books/<slug> URLs, custom/calculated AggregateRating, ISO dates, heroImage, and homeLocation emit cleanly for Google Rich Snippets', () => {
  const targetBook = INITIAL_SITE_DATA.books[0];
  assert.equal(getBookSlug(targetBook), 'the-love-hypothesis');
  assert.equal(getBookPath(targetBook), '/books/the-love-hypothesis');
  assert.equal(parsePathnamePage('/books/the-love-hypothesis'), 'books');
  assert.equal(
    parseBookSlugFromPath('/books/the-love-hypothesis', INITIAL_SITE_DATA.books)?.id,
    targetBook.id
  );
  assert.equal(toIsoDateString('September 14, 2021'), '2021-09-14');
  assert.equal(toIsoDateString('Coming Soon'), undefined);

  const enrichedData = {
    ...INITIAL_SITE_DATA,
    hero: {
      ...INITIAL_SITE_DATA.hero,
      heroImage: '/uploads/custom-hero.jpg',
    },
    books: INITIAL_SITE_DATA.books.map((b, idx) =>
      idx === 0 ? { ...b, customRating: 4.8, customReviewCount: 312 } : b
    ),
    reviews: [
      {
        id: 'rev-test-1',
        bookId: targetBook.id,
        bookTitle: targetBook.title,
        authorName: 'Aarav Mehta',
        rating: 5,
        reviewTitle: 'Must-read novel',
        content: 'Sharp writing and unforgettable characters.',
        date: 'November 12, 2025',
        verifiedReader: true,
      },
    ],
  };

  const meta = getSeoMetadata(enrichedData, 'books', 'https://example.com', targetBook.id);
  assert.equal(meta.canonicalUrl, 'https://example.com/books/the-love-hypothesis');
  assert.equal(meta.ogType, 'book');
  assert.ok(meta.title.includes(targetBook.title));
  assert.ok(meta.title.includes('4.8'));
  assert.ok(meta.description.includes('312 reader reviews'));

  const schema = generateSchemaGraph(
    enrichedData,
    'https://example.com',
    'books',
    targetBook.id
  ) as { '@graph': Array<any> };

  const person = schema['@graph'].find((item) => item['@type'] === 'Person');
  assert.ok(
    person.image.some((img: any) => img['@id'] === 'https://example.com/#author-hero'),
    'Distinct heroImage must be linked on Person.image'
  );
  assert.equal(person.homeLocation?.name, 'Italy');

  const webPage = schema['@graph'].find(
    (item) => item['@id'] === 'https://example.com/books/the-love-hypothesis#webpage'
  );
  assert.ok(webPage);
  assert.equal(webPage.mainEntity?.['@id'], `https://example.com/#book-${targetBook.id}`);

  const bookNode = schema['@graph'].find(
    (item) => item['@id'] === `https://example.com/#book-${targetBook.id}`
  );
  assert.equal(bookNode.url, 'https://example.com/books/the-love-hypothesis');
  assert.equal(bookNode.aggregateRating.ratingValue, 4.8);
  assert.equal(bookNode.aggregateRating.ratingCount, 312);
  assert.equal(bookNode.aggregateRating.reviewCount, 312);
  assert.equal(bookNode.review[0].datePublished, '2025-11-12');
  assert.equal(bookNode.review[0].reviewRating.ratingValue, 5);

  const sitemap = generateSitemapXml(enrichedData, 'https://example.com');
  assert.ok(sitemap.includes('<loc>https://example.com/books/the-love-hypothesis</loc>'));

  const llms = generateLlmsTxt(enrichedData, 'https://example.com');
  assert.ok(llms.includes('Rating: 4.8/5 (312 reviews)'));
  assert.ok(llms.includes('## Reader Reviews'));

  const noscriptBook = generateCrawlerNoscriptHtml(
    enrichedData,
    'books',
    'https://example.com',
    targetBook.id
  );
  assert.ok(noscriptBook.includes('itemprop="aggregateRating"'));
  assert.ok(noscriptBook.includes('<span itemprop="ratingCount">312</span>'));
  assert.ok(noscriptBook.includes('Aarav Mehta'));
});

test('selectRepresentativeReviews samples balanced star tiers and caps large Schema/noscript payloads while keeping exact AggregateRating totals', () => {
  const targetBook = INITIAL_SITE_DATA.books[0];
  const largeReviews = Array.from({ length: 120 }, (_, i) => {
    const rating = i < 80 ? 5 : i < 100 ? 4 : i < 110 ? 3 : i < 116 ? 2 : 1;
    return {
      id: `rev-bulk-${i}`,
      bookId: targetBook.id,
      bookTitle: targetBook.title,
      authorName: `Reader ${i + 1}`,
      rating,
      reviewTitle: `Headline ${i + 1}`,
      content: `Unique review body ${i + 1} with ${rating} stars.`,
      date: 'November 10, 2026',
      verifiedReader: true,
    };
  });

  const bulkData = {
    ...INITIAL_SITE_DATA,
    books: INITIAL_SITE_DATA.books.map((b, idx) =>
      idx === 0 ? { ...b, customRating: 4.5, customReviewCount: 120 } : b
    ),
    reviews: largeReviews,
  };

  const schema = generateSchemaGraph(
    bulkData,
    'https://example.com',
    'books',
    targetBook.id
  ) as { '@graph': Array<any> };

  const bookNode = schema['@graph'].find(
    (item) => item['@id'] === `https://example.com/#book-${targetBook.id}`
  );
  assert.equal(bookNode.aggregateRating.ratingValue, 4.5);
  assert.equal(bookNode.aggregateRating.ratingCount, 120);
  assert.equal(bookNode.aggregateRating.reviewCount, 120);
  assert.equal(bookNode.review.length, 25);

  const sampledRatings = new Set(bookNode.review.map((r: any) => r.reviewRating.ratingValue));
  assert.ok(sampledRatings.has(5));
  assert.ok(sampledRatings.has(4));
  assert.ok(sampledRatings.has(3));
  assert.ok(sampledRatings.has(2));
  assert.ok(sampledRatings.has(1));

  const noscriptBook = generateCrawlerNoscriptHtml(
    bulkData,
    'books',
    'https://example.com',
    targetBook.id
  );
  assert.ok(noscriptBook.includes('ratingCount">120</span>'));
  assert.ok(noscriptBook.includes('<span itemprop="ratingValue">1</span>/5'));
});

test('getCleanBookDescription, meta clamping, non-duplicated author titles, ogImageAlt, and empty ISBN omission behave cleanly', () => {
  const baseBook = INITIAL_SITE_DATA.books[0];
  const abhishekData = {
    ...INITIAL_SITE_DATA,
    author: {
      ...INITIAL_SITE_DATA.author,
      name: 'Abhishek Morkhade',
    },
    books: [
      {
        ...baseBook,
        id: 'book-dup-author',
        title: "  Penguin's - Murder Muse by Abhishek Morkhade  ",
        tagline: 'No synopsis provided.',
        synopsis: ['No synopsis provided.'],
        genre: 'Mystery Thriller',
        releaseDate: '2025',
        isbn: '   ',
        customRating: 4.7,
        customReviewCount: 24,
        publisherInfo: {
          name: 'Indiancafe24',
          isbn13: '',
        },
      },
      {
        ...baseBook,
        id: 'book-normal',
        title: '  Whisper Of The Vanishing  ',
        synopsis: ['A gripping paranormal mystery unraveling hidden secrets.'],
        genre: 'Paranormal Mystery',
        isbn: '9789363557482',
      },
    ],
  };

  // No synopsis placeholder is stripped & replaced with clean fallback
  const cleanedFallback = getCleanBookDescription(abhishekData.books[0], 'Abhishek Morkhade');
  assert.equal(/no synopsis provided/i.test(cleanedFallback), false);
  assert.ok(cleanedFallback.includes("Penguin's - Murder Muse by Abhishek Morkhade"));
  assert.ok(cleanedFallback.includes('Indiancafe24'));

  // Meta title must not duplicate author name, description <= 160 chars & starts with rating snippet, ogImageAlt present
  const bookMeta = getSeoMetadata(
    abhishekData,
    'books',
    'https://example.com',
    'book-dup-author'
  );
  const authorOccurrences = bookMeta.title.match(/Abhishek Morkhade/gi) || [];
  assert.equal(authorOccurrences.length, 1, `Title should mention author only once: ${bookMeta.title}`);
  assert.equal(bookMeta.title.includes('by Abhishek Morkhade by Abhishek Morkhade'), false);
  assert.ok(bookMeta.description.length <= 160);
  assert.ok(bookMeta.description.startsWith('Rated 4.7/5 across 24 reader reviews.'));
  assert.equal(/no synopsis provided/i.test(bookMeta.description), false);
  assert.ok(bookMeta.ogImageAlt.includes("Penguin's - Murder Muse by Abhishek Morkhade"));
  assert.equal((bookMeta.ogImageAlt.match(/Abhishek Morkhade/gi) || []).length, 1);

  // All 5 standard routes stay <= 160 chars and emit ogImageAlt
  for (const route of ALL_SITE_ROUTES) {
    const routeMeta = getSeoMetadata(abhishekData, route.id, 'https://example.com');
    assert.ok(routeMeta.description.length <= 160, `${route.id} description exceeded 160 chars`);
    assert.ok(routeMeta.ogImageAlt.trim().length > 10, `${route.id} missing ogImageAlt`);
  }

  // Schema trims book titles, strips empty ISBN, and replaces "No synopsis provided."
  const schema = generateSchemaGraph(abhishekData, 'https://example.com', 'books', 'book-dup-author') as {
    '@graph': Array<any>;
  };
  const dupBookNode = schema['@graph'].find((n) => n['@id'] === 'https://example.com/#book-book-dup-author');
  assert.equal(dupBookNode.name, "Penguin's - Murder Muse by Abhishek Morkhade");
  assert.equal('isbn' in dupBookNode, false, 'Blank ISBN must be omitted from Schema Book');
  assert.equal(/no synopsis provided/i.test(dupBookNode.description), false);

  const normalBookNode = schema['@graph'].find((n) => n['@id'] === 'https://example.com/#book-book-normal');
  assert.equal(normalBookNode.name, 'Whisper Of The Vanishing');
  assert.equal(normalBookNode.isbn, '9789363557482');

  // Noscript omits duplicate author in cover alt and uses clean book description
  const noscript = generateCrawlerNoscriptHtml(
    abhishekData,
    'books',
    'https://example.com',
    'book-dup-author'
  );
  assert.equal(noscript.includes('by Abhishek Morkhade by Abhishek Morkhade'), false);
  assert.equal(/no synopsis provided/i.test(noscript), false);
  assert.ok(noscript.includes("Penguin&#39;s - Murder Muse by Abhishek Morkhade (Mystery Thriller) book cover"));
});

test('trailing-slash root canonical, legal routes (/privacy, /terms), tracking-param stripping, Blog schema, Person email/contactPoint, Content-Signal, and htmlSeo idempotency', () => {
  assert.deepEqual(
    LEGAL_ROUTES.map((r) => r.id),
    ['privacy', 'terms']
  );
  assert.equal(parsePathnamePage('/privacy'), 'privacy');
  assert.equal(parsePathnamePage('/terms'), 'terms');

  // Tracking parameters stripped cleanly without breaking search query
  assert.equal(
    normalizeProfileUrl('https://www.imdb.com/name/nm18938917/?ref_=ext_shr_lnk'),
    'https://www.imdb.com/name/nm18938917/'
  );
  assert.equal(
    normalizeProfileUrl('https://www.amazon.in/stores/Mr-Abhishek-Nitin-Morkhade/author/B0G24ZQV9G?ref=ap_rdr&shoppingPortalEnabled=true'),
    'https://www.amazon.in/stores/Mr-Abhishek-Nitin-Morkhade/author/B0G24ZQV9G'
  );
  const cleanedGoogleBooks = normalizeProfileUrl(
    'https://www.google.com/search?client=firefox-b-d&hs=6gQW&sa=X&sca_esv=123&udm=books&q=inauthor:%22Abhishek+Morkhade%22&ved=abc'
  );
  assert.equal(cleanedGoogleBooks.includes('client='), false);
  assert.equal(cleanedGoogleBooks.includes('ved='), false);
  assert.ok(cleanedGoogleBooks.includes('q=inauthor'));

  // Trailing slash on homepage canonical, none on subpages
  const homeMeta = getSeoMetadata(INITIAL_SITE_DATA, 'home', 'https://www.abhishekmorkhade.in');
  assert.equal(homeMeta.canonicalUrl, 'https://www.abhishekmorkhade.in/');
  const privacyMeta = getSeoMetadata(INITIAL_SITE_DATA, 'privacy', 'https://www.abhishekmorkhade.in');
  assert.equal(privacyMeta.canonicalUrl, 'https://www.abhishekmorkhade.in/privacy');
  assert.ok(privacyMeta.title.includes('Privacy Policy'));

  const enrichedData = {
    ...INITIAL_SITE_DATA,
    contactSettings: {
      ...INITIAL_SITE_DATA.contactSettings,
      email: 'studio@abhishekmorkhade.com',
    },
  };

  // Schema includes Person.email, ContactPoint, and Blog node
  const blogsSchema = generateSchemaGraph(
    enrichedData,
    'https://www.abhishekmorkhade.in',
    'blogs'
  ) as { '@graph': Array<any> };
  const person = blogsSchema['@graph'].find((n) => n['@type'] === 'Person');
  assert.equal(person.url, 'https://www.abhishekmorkhade.in/');
  assert.equal(person.email, 'mailto:studio@abhishekmorkhade.com');
  assert.equal(person.contactPoint?.email, 'studio@abhishekmorkhade.com');

  const blogNode = blogsSchema['@graph'].find((n) => n['@type'] === 'Blog' && n['@id'].endsWith('/blogs#blog'));
  assert.ok(blogNode, 'Blog Schema node must exist');
  assert.ok(Array.isArray(blogNode.blogPost) && blogNode.blogPost.length > 0);

  // robots.txt includes Content-Signal and canonical sitemap
  const robots = generateRobotsTxt('https://www.abhishekmorkhade.in');
  assert.ok(robots.includes('Content-Signal: search=yes, ai-input=yes, ai-train=no'));
  assert.ok(robots.includes('Sitemap: https://www.abhishekmorkhade.in/sitemap.xml'));

  // sitemap.xml & llms.txt include homepage with trailing slash + privacy & terms
  const sitemap = generateSitemapXml(enrichedData, 'https://www.abhishekmorkhade.in');
  assert.ok(sitemap.includes('<loc>https://www.abhishekmorkhade.in/</loc>'));
  assert.ok(sitemap.includes('<loc>https://www.abhishekmorkhade.in/privacy</loc>'));
  assert.ok(sitemap.includes('<loc>https://www.abhishekmorkhade.in/terms</loc>'));

  const llms = generateLlmsTxt(enrichedData, 'https://www.abhishekmorkhade.in');
  assert.ok(llms.includes('mailto:studio@abhishekmorkhade.com'));
  assert.ok(llms.includes('https://www.abhishekmorkhade.in/privacy'));
  assert.ok(llms.includes('https://www.abhishekmorkhade.in/terms'));

  // Static fallback HTML exposes visible /privacy, /terms, and mailto footer links inside #root
  const staticHome = generateStaticFallbackHtml(enrichedData, 'home', 'https://www.abhishekmorkhade.in');
  assert.ok(staticHome.includes('<a href="/privacy">Privacy Policy</a>'));
  assert.ok(staticHome.includes('<a href="/terms">Terms of Use</a>'));
  assert.ok(staticHome.includes('<a href="mailto:studio@abhishekmorkhade.com">'));

  // injectRouteSeoIntoHtml is clean and idempotent across repeated invocations
  const baseTemplate = `<!doctype html><html><head><title>X</title><meta name="description" content="d" /><meta name="keywords" content="k" /><meta name="author" content="a" /><meta name="robots" content="index" /><link rel="canonical" href="https://www.abhishekmorkhade.in/" /><meta property="og:site_name" content="s" /><meta property="og:type" content="website" /><meta property="og:title" content="t" /><meta property="og:description" content="d" /><meta property="og:image" content="i" /><meta property="og:url" content="u" /><meta name="twitter:title" content="t" /><meta name="twitter:description" content="d" /><meta name="twitter:image" content="i" /><script type="application/ld+json" id="schema-ld-json">{}</script></head><body><div id="root"><!--SSR_START--><!--SSR_END--></div></body></html>`;
  const firstPass = injectRouteSeoIntoHtml(
    baseTemplate,
    enrichedData,
    'home',
    'https://www.abhishekmorkhade.in',
    undefined,
    { embedSiteData: false }
  );
  const secondPass = injectRouteSeoIntoHtml(
    firstPass,
    enrichedData,
    'privacy',
    'https://www.abhishekmorkhade.in',
    undefined,
    { embedSiteData: true }
  );
  assert.equal((secondPass.match(/<!--SSR_START-->/g) || []).length, 1);
  assert.equal((secondPass.match(/id="studio-site-data"/g) || []).length, 1);
  assert.ok(secondPass.includes('<link rel="canonical" href="https://www.abhishekmorkhade.in/privacy" />'));
  assert.ok(secondPass.includes('<h1>Privacy Policy — '));
});




