import test from 'node:test';
import assert from 'node:assert/strict';
import type { PageId } from '../types/index.ts';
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
  getBlogPostSlug,
  getBlogPostPath,
  parseBlogPostSlugFromPath,
  resolveBlogConnectedBooks,
  resolveBookConnectedPosts,
  resolveBlogBacklinks,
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

  // Gallery photos connected to Person.image alongside headshot & distinct hero image (deduplicated by asset URL)
  const expectedImageKeys = new Set<string>([
    enrichedData.author.photoUrl,
    ...(enrichedData.hero?.heroImage ? [enrichedData.hero.heroImage] : []),
    ...enrichedData.gallery.map((g) => g.imageUrl).filter(Boolean),
  ]);
  assert.ok(Array.isArray(person.image), 'Person.image must be an array of ImageObjects');
  assert.equal(person.image.length, expectedImageKeys.size);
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
    assert.ok(meta.title.includes('Abhishek Morkhade'));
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
  assert.ok(dataUriMeta.ogImage.startsWith('https://'));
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
  const withoutParents = analyzeSeoHealth({
    ...INITIAL_SITE_DATA,
    author: {
      ...INITIAL_SITE_DATA.author,
      parents: { fatherName: '', motherName: '' },
    },
  });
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
  assert.ok(noscriptHome.includes('<nav aria-label="Official Profiles"'));
  assert.ok(noscriptHome.includes('href="https://linkedin.com/in/abhishek-morkhade" rel="me noopener noreferrer" itemprop="sameAs"'));
  assert.ok(noscriptHome.includes('href="https://www.imdb.com/name/nm1234567/" rel="me noopener noreferrer" itemprop="sameAs"'));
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
  const autoResolved = resolveAuthorFaqs({
    ...INITIAL_SITE_DATA,
    author: { ...INITIAL_SITE_DATA.author, knowledgeFaqs: undefined },
  });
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
  const targetBook = INITIAL_SITE_DATA.books.find((b) => b.title === 'No More Lies') || INITIAL_SITE_DATA.books[0];
  assert.equal(getBookSlug(targetBook), 'no-more-lies');
  assert.equal(getBookPath(targetBook), '/books/no-more-lies');
  assert.equal(parsePathnamePage('/books/no-more-lies'), 'books');
  assert.equal(
    parseBookSlugFromPath('/books/no-more-lies', INITIAL_SITE_DATA.books)?.id,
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
    books: INITIAL_SITE_DATA.books.map((b) =>
      b.id === targetBook.id ? { ...b, customRating: 4.8, customReviewCount: 312 } : b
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
  assert.equal(meta.canonicalUrl, 'https://example.com/books/no-more-lies');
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
  assert.equal(person.sibling?.[0]?.name, 'Yash Morkhade');
  assert.equal(person.birthPlace?.name, INITIAL_SITE_DATA.author.birthPlace);
  assert.equal(person.homeLocation?.name, INITIAL_SITE_DATA.contactSettings.location);
  assert.deepEqual(person.homeLocation?.address, {
    '@type': 'PostalAddress',
    addressLocality: 'Pune',
    addressRegion: 'Maharashtra',
    addressCountry: 'IN',
  });

  const webPage = schema['@graph'].find(
    (item) => item['@id'] === 'https://example.com/books/no-more-lies#webpage'
  );
  assert.ok(webPage);
  assert.equal(webPage.mainEntity?.['@id'], `https://example.com/#book-${targetBook.id}`);

  const bookNode = schema['@graph'].find(
    (item) => item['@id'] === `https://example.com/#book-${targetBook.id}`
  );
  assert.equal(bookNode.url, 'https://example.com/books/no-more-lies');
  assert.equal(bookNode.aggregateRating.ratingValue, 4.8);
  assert.equal(bookNode.aggregateRating.ratingCount, 312);
  assert.equal(bookNode.aggregateRating.reviewCount, 312);
  assert.equal(bookNode.review[0].datePublished, '2025-11-12');
  assert.equal(bookNode.review[0].reviewRating.ratingValue, 5);

  const sitemap = generateSitemapXml(enrichedData, 'https://example.com');
  assert.ok(sitemap.includes('<loc>https://example.com/books/no-more-lies</loc>'));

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

  // <link rel="me"> tags, route-scoped LCP preload, and idempotent non-duplication
  const expectedProfiles = buildAuthorProfileLinks(enrichedData.author);
  assert.equal((secondPass.match(/<link\s+rel="me"/g) || []).length, expectedProfiles.length);
  assert.ok(firstPass.includes('id="lcp-image-preload"'));
  assert.ok(!secondPass.includes('id="lcp-image-preload"'));
  const thirdPass = injectRouteSeoIntoHtml(
    secondPass,
    enrichedData,
    'about',
    'https://www.abhishekmorkhade.in',
    undefined,
    { embedSiteData: true }
  );
  assert.ok(thirdPass.includes('id="lcp-image-preload"'));
  assert.equal((thirdPass.match(/id="lcp-image-preload"/g) || []).length, 1);
});

test('homepage ProfilePage schema, sibling separation, clean Flipkart/GoogleBooks normalization, robots AI-train alignment, and About crawlable social profiles', () => {
  const baseUrl = 'https://www.abhishekmorkhade.in';

  // Google Books trailing space inside quotes and Flipkart share tracking stripped cleanly
  const cleanedGoogleBooks = normalizeProfileUrl(
    'https://www.google.com/search?client=firefox-b-d&udm=books&q=inauthor:%22Abhishek+Morkhade+%22&ved=abc'
  );
  assert.equal(cleanedGoogleBooks, 'https://www.google.com/search?udm=books&q=inauthor%3A%22Abhishek+Morkhade%22');

  const cleanedFlipkart = normalizeProfileUrl(
    'https://www.flipkart.com/whisper-of-the-vanishing/p/itmf28bce38c4dd2?pid=9789355454942&lid=LST123&marketplace=FLIPKART&otracker=search&fm=organic&iid=123&ppt=None&ppn=None&ssid=abc&qH=def&ov_redirect=true'
  );
  assert.equal(
    cleanedFlipkart,
    'https://www.flipkart.com/whisper-of-the-vanishing/p/itmf28bce38c4dd2?pid=9789355454942'
  );

  // Homepage emits ProfilePage + WebPage with mainEntity pointing to #author
  const homeSchema = generateSchemaGraph(INITIAL_SITE_DATA, baseUrl, 'home') as {
    '@graph': Array<any>;
  };
  const homePageNode = homeSchema['@graph'].find((n) => n['@id'] === `${baseUrl}/#webpage`);
  assert.ok(homePageNode);
  assert.deepEqual(homePageNode['@type'], ['WebPage', 'ProfilePage']);
  assert.equal(homePageNode.mainEntity?.['@id'], `${baseUrl}/#author`);

  // Person separates sibling Yash Morkhade, birthPlace (Shegaon, Maharashtra), and homeLocation (Pune, Maharashtra)
  const personNode = homeSchema['@graph'].find((n) => n['@id'] === `${baseUrl}/#author`);
  assert.equal(personNode.birthPlace?.name, 'Shegaon, Maharashtra');
  assert.deepEqual(personNode.birthPlace?.address, {
    '@type': 'PostalAddress',
    addressLocality: 'Shegaon',
    addressRegion: 'Maharashtra',
    addressCountry: 'IN',
  });
  assert.equal(personNode.homeLocation?.name, 'Pune, Maharashtra');
  assert.deepEqual(personNode.homeLocation?.address, {
    '@type': 'PostalAddress',
    addressLocality: 'Pune',
    addressRegion: 'Maharashtra',
    addressCountry: 'IN',
  });
  assert.equal(personNode.sibling?.[0]?.name, 'Yash Morkhade');
  assert.equal(personNode.alumniOf?.[0]?.url, 'https://www.suryadatta.org/');
  assert.deepEqual(personNode.alumniOf?.[0]?.address, {
    '@type': 'PostalAddress',
    addressLocality: 'Pune',
    addressRegion: 'Maharashtra',
    addressCountry: 'IN',
  });
  assert.equal(personNode.alumniOf?.[1]?.url, 'http://www.rgbiper.rgbgi.org/');
  assert.deepEqual(personNode.alumniOf?.[1]?.address, {
    '@type': 'PostalAddress',
    addressLocality: 'Wardha',
    addressRegion: 'Maharashtra',
    addressCountry: 'IN',
  });
  assert.ok(personNode.sameAs.some((u: string) => u.includes('instagram.com/abhishek_morkhade')));
  assert.ok(personNode.sameAs.some((u: string) => u.includes('goodreads.com/author/show/71218883')));
  assert.ok(personNode.sameAs.some((u: string) => u.includes('imdb.com/name/nm18938917')));
  assert.ok(personNode.sameAs.some((u: string) => u.includes('amazon.in/stores/Abhishek-Morkhade')));

  // Publisher URL points to official HarperCollins India website rather than Amazon product listing
  const noMoreLies = homeSchema['@graph'].find((n) => n['@id'] === `${baseUrl}/#book-the-love-hypothesis`);
  assert.equal(noMoreLies.publisher?.url, 'https://harpercollins.co.in/');

  // robots.txt honors Content-Signal: allow search/AI-input bots, disallow AI-training bots
  const robots = generateRobotsTxt(baseUrl);
  assert.ok(robots.includes('User-agent: OAI-SearchBot\nAllow: /'));
  assert.ok(robots.includes('User-agent: PerplexityBot\nAllow: /'));
  assert.ok(robots.includes('User-agent: GPTBot\nDisallow: /'));
  assert.ok(robots.includes('User-agent: Google-Extended\nDisallow: /'));
  assert.ok(robots.includes('User-agent: ClaudeBot\nDisallow: /'));

  // About static fallback exposes Official Author Profiles with itemprop="sameAs"
  const staticAbout = generateStaticFallbackHtml(INITIAL_SITE_DATA, 'about', baseUrl);
  assert.ok(staticAbout.includes('<h2>Official Author Profiles</h2>'));
  assert.ok(staticAbout.includes('rel="me noopener noreferrer" itemprop="sameAs"'));
  assert.ok(staticAbout.includes('Sibling: Yash Morkhade'));
});

test('bidirectional Blog <-> 3 Books <-> Reader Reviews <-> Backlinks SEO architecture', () => {
  const baseUrl = 'https://www.abhishekmorkhade.in';
  const guidePost = INITIAL_SITE_DATA.blogPosts[0];
  assert.ok(guidePost, 'Primary guide blog post must exist');

  // Slug & routing for /blogs/<slug>
  const postSlug = getBlogPostSlug(guidePost);
  const postPath = getBlogPostPath(guidePost);
  assert.equal(postPath, `/blogs/${postSlug}`);
  assert.equal(parsePathnamePage(postPath), 'blogs');
  assert.equal(parseBlogPostSlugFromPath(postPath, INITIAL_SITE_DATA.blogPosts)?.id, guidePost.id);

  // Connected 3 flagship books + reviews + backlinks
  const connectedBooks = resolveBlogConnectedBooks(guidePost, INITIAL_SITE_DATA.books, 3);
  assert.equal(connectedBooks.length, 3);
  const connectedTitles = connectedBooks.map((b) => b.title.trim());
  assert.ok(connectedTitles.includes('No More Lies'));
  assert.ok(connectedTitles.includes('What Are We Now'));
  assert.ok(connectedTitles.some((t) => t.includes('Murder Muse')));

  // Bidirectional Book -> Blog posts resolution
  for (const book of connectedBooks) {
    const linkedPosts = resolveBookConnectedPosts(
      book,
      INITIAL_SITE_DATA.blogPosts,
      INITIAL_SITE_DATA.books
    );
    assert.ok(
      linkedPosts.some((p) => p.id === guidePost.id),
      `Book ${book.title} must link back to ${guidePost.id}`
    );
  }

  // Resolved backlinks include internal /books/<slug>, retailers, publisher, and authority profiles
  const backlinks = resolveBlogBacklinks(guidePost, connectedBooks, INITIAL_SITE_DATA.author, baseUrl);
  assert.ok(backlinks.some((l) => l.kind === 'internal' && l.url === `${baseUrl}/books/no-more-lies`));
  assert.ok(backlinks.some((l) => l.kind === 'retailer' && l.url.includes('amzn.in')));
  assert.ok(backlinks.some((l) => l.kind === 'retailer' && l.url.includes('play.google.com')));
  assert.ok(backlinks.some((l) => l.kind === 'authority' && l.url.includes('goodreads.com')));

  // Metadata for /blogs/<slug>
  const postMeta = getSeoMetadata(
    INITIAL_SITE_DATA,
    'blogs',
    baseUrl,
    undefined,
    guidePost.id
  );
  assert.equal(postMeta.ogType, 'article');
  assert.equal(postMeta.canonicalUrl, `${baseUrl}${postPath}`);
  assert.ok(postMeta.description.length <= 160);
  assert.ok(postMeta.title.includes('Abhishek Morkhade'));

  // JSON-LD cross-links BlogPosting <-> Book + AggregateRating + Review
  const schema = generateSchemaGraph(
    INITIAL_SITE_DATA,
    baseUrl,
    'blogs',
    undefined,
    guidePost.id
  ) as { '@graph': Array<any> };

  const webPage = schema['@graph'].find((n) => n['@id'] === `${baseUrl}${postPath}#webpage`);
  assert.ok(webPage);
  assert.equal(webPage.mainEntity?.['@id'], `${baseUrl}/#post-${guidePost.id}`);

  const blogPosting = schema['@graph'].find((n) => n['@id'] === `${baseUrl}/#post-${guidePost.id}`);
  assert.ok(blogPosting);
  assert.equal(blogPosting.url, `${baseUrl}${postPath}`);
  assert.equal(blogPosting.about.length, 3);
  assert.equal(blogPosting.mentions.length, 3);
  assert.ok(Array.isArray(blogPosting.relatedLink) && blogPosting.relatedLink.includes(`${baseUrl}/books/no-more-lies`));
  assert.ok(Array.isArray(blogPosting.citation) && blogPosting.citation.some((u: string) => u.includes('goodreads.com')));

  for (const book of connectedBooks) {
    const bookNode = schema['@graph'].find((n) => n['@id'] === `${baseUrl}/#book-${book.id}`);
    assert.ok(bookNode);
    assert.ok(bookNode.aggregateRating?.ratingCount > 0, `${book.title} missing AggregateRating`);
    assert.ok(Array.isArray(bookNode.review) && bookNode.review.length > 0, `${book.title} missing Reviews`);
    assert.ok(
      Array.isArray(bookNode.subjectOf) &&
        bookNode.subjectOf.some((s: any) => s['@id'] === `${baseUrl}/#post-${guidePost.id}`),
      `${book.title} missing Book.subjectOf link to BlogPosting`
    );
  }

  // Sitemap & llms.txt include /blogs/<slug>
  const sitemap = generateSitemapXml(INITIAL_SITE_DATA, baseUrl);
  assert.ok(sitemap.includes(`<loc>${baseUrl}${postPath}</loc>`));
  const llms = generateLlmsTxt(INITIAL_SITE_DATA, baseUrl);
  assert.ok(llms.includes(`${baseUrl}${postPath}`));

  // Static HTML fallback on /blogs/<slug> exposes all 3 connected books, reviews, internal links & external backlinks
  const staticPostHtml = generateStaticFallbackHtml(
    INITIAL_SITE_DATA,
    'blogs',
    baseUrl,
    undefined,
    guidePost.id
  );
  assert.ok(staticPostHtml.includes('Featured Books &amp; Verified Reader Reviews (3)'));
  assert.ok(staticPostHtml.includes('href="/books/no-more-lies"'));
  assert.ok(staticPostHtml.includes('href="/books/what-are-we-now"'));
  assert.ok(staticPostHtml.includes('itemprop="aggregateRating"'));
  assert.ok(staticPostHtml.includes('itemprop="reviewBody"'));
  assert.ok(staticPostHtml.includes('Official Backlinks &amp; External References'));
  assert.ok(staticPostHtml.includes('https://amzn.in/d/01s69eE0'));
});

test('1-to-1 specific book linking on No More Lies, What Are We Now, and Murder Muse blog posts', () => {
  const baseUrl = 'https://www.abhishekmorkhade.in';
  const expectedMappings: Array<{
    postId: string;
    expectedBookId: string;
    expectedBookPath: string;
    forbiddenBookPaths: string[];
  }> = [
    {
      postId: 'post-cover-reveal-2027', // No More Lies
      expectedBookId: 'the-love-hypothesis',
      expectedBookPath: '/books/no-more-lies',
      forbiddenBookPaths: ['/books/what-are-we-now', '/books/penguin-s-murder-muse-by-abhishek-morkhade'],
    },
    {
      postId: 'post-tour-announcement', // What Are We Now- A Novel
      expectedBookId: 'love-on-the-brain',
      expectedBookPath: '/books/what-are-we-now',
      forbiddenBookPaths: ['/books/no-more-lies', '/books/penguin-s-murder-muse-by-abhishek-morkhade'],
    },
    {
      postId: 'post-1796203621839', // Muder Muse
      expectedBookId: 'book-1796020888455',
      expectedBookPath: '/books/penguin-s-murder-muse-by-abhishek-morkhade',
      forbiddenBookPaths: ['/books/no-more-lies', '/books/what-are-we-now'],
    },
  ];

  for (const spec of expectedMappings) {
    const post = INITIAL_SITE_DATA.blogPosts.find((p) => p.id === spec.postId);
    assert.ok(post, `Post ${spec.postId} must exist`);

    const connected = resolveBlogConnectedBooks(post, INITIAL_SITE_DATA.books, 3);
    assert.equal(connected.length, 1, `${post.title} must resolve to exactly 1 specific book`);
    assert.equal(connected[0].id, spec.expectedBookId);

    const schema = generateSchemaGraph(
      INITIAL_SITE_DATA,
      baseUrl,
      'blogs',
      undefined,
      post.id
    ) as { '@graph': Array<any> };
    const postingNode = schema['@graph'].find((n) => n['@id'] === `${baseUrl}/#post-${post.id}`);
    assert.ok(postingNode);
    assert.equal(postingNode.about.length, 1, `${post.title} Schema about must reference 1 book`);
    assert.equal(postingNode.about[0]['@id'], `${baseUrl}/#book-${spec.expectedBookId}`);
    assert.equal(postingNode.mentions.length, 1);

    const staticHtml = generateStaticFallbackHtml(
      INITIAL_SITE_DATA,
      'blogs',
      baseUrl,
      undefined,
      post.id
    );
    assert.ok(staticHtml.includes('Featured Books &amp; Verified Reader Reviews (1)'));
    assert.ok(staticHtml.includes(`href="${spec.expectedBookPath}"`));

    // Featured books section strictly renders only the connected book (before "More Journal Articles")
    const featuredSection = staticHtml.split('<h2>Official Backlinks')[0];
    for (const forbidden of spec.forbiddenBookPaths) {
      assert.equal(
        featuredSection.includes(forbidden),
        false,
        `${post.title} must NOT feature ${forbidden}`
      );
    }
  }
});

test('whole-site SEO audit across every route, book page, blog post, sitemap, and link hygiene', () => {
  const baseUrl = 'https://www.abhishekmorkhade.in';
  const seenTitles = new Set<string>();
  const seenCanonicals = new Set<string>();

  const targets: Array<{
    label: string;
    page: any;
    expectedCanonical: string;
    bookId?: string;
    postId?: string;
  }> = [
    ...[...ALL_SITE_ROUTES, ...LEGAL_ROUTES].map((r) => ({
      label: `route:${r.path}`,
      page: r.id,
      expectedCanonical: `${baseUrl}${r.path === '/' ? '/' : r.path}`,
    })),
    ...INITIAL_SITE_DATA.books.map((b) => ({
      label: `book:${b.id}`,
      page: 'books',
      bookId: b.id,
      expectedCanonical: `${baseUrl}${getBookPath(b)}`,
    })),
    ...INITIAL_SITE_DATA.blogPosts.map((p) => ({
      label: `blog:${p.id}`,
      page: 'blogs',
      postId: p.id,
      expectedCanonical: `${baseUrl}${getBlogPostPath(p)}`,
    })),
  ];

  for (const target of targets) {
    const meta = getSeoMetadata(
      INITIAL_SITE_DATA,
      target.page,
      baseUrl,
      target.bookId,
      target.postId
    );
    assert.ok(meta.title.trim().length > 10, `${target.label} missing title`);
    assert.equal(seenTitles.has(meta.title), false, `Duplicate title on ${target.label}: ${meta.title}`);
    seenTitles.add(meta.title);

    assert.ok(meta.description.trim().length >= 30, `${target.label} description too short`);
    assert.ok(
      meta.description.length <= 160,
      `${target.label} description > 160 chars (${meta.description.length})`
    );

    assert.equal(meta.canonicalUrl, target.expectedCanonical, `${target.label} canonical mismatch`);
    assert.equal(seenCanonicals.has(meta.canonicalUrl), false, `Duplicate canonical: ${meta.canonicalUrl}`);
    seenCanonicals.add(meta.canonicalUrl);

    const schema = generateSchemaGraph(
      INITIAL_SITE_DATA,
      baseUrl,
      target.page,
      target.bookId,
      target.postId
    ) as { '@context': string; '@graph': Array<any> };
    assert.equal(schema['@context'], 'https://schema.org');
    assert.ok(Array.isArray(schema['@graph']) && schema['@graph'].length >= 5);

    const staticHtml = generateStaticFallbackHtml(
      INITIAL_SITE_DATA,
      target.page,
      baseUrl,
      target.bookId,
      target.postId
    );
    const h1Count = (staticHtml.match(/<h1[\s>]/g) || []).length;
    assert.equal(h1Count, 1, `${target.label} must contain exactly 1 <h1>, found ${h1Count}`);
    assert.equal(/ov_redirect|dijkstraagency|ali hazelwood/i.test(staticHtml), false, `Stale link/copy on ${target.label}`);
  }

  // Sitemap lists all targets cleanly without tracking query strings
  const sitemap = generateSitemapXml(INITIAL_SITE_DATA, baseUrl);
  for (const target of targets) {
    assert.ok(sitemap.includes(`<loc>${target.expectedCanonical}</loc>`), `Sitemap missing ${target.expectedCanonical}`);
  }
  assert.equal(/ov_redirect|ref_=|utm_source/.test(sitemap), false);

  // SEO health telemetry audit
  const health = analyzeSeoHealth(INITIAL_SITE_DATA);
  assert.equal(health.score, 100, `Expected 100 SEO score, got ${health.score}`);
  assert.equal(
    health.checks.filter((c) => !c.passed).length,
    0,
    `Expected zero failed SEO checks, found: ${health.checks
      .filter((c) => !c.passed)
      .map((c) => c.name)
      .join(', ')}`
  );
});

test('self-hosted portrait gal-1796207290647 and all 10 social profiles are synced into Person schema, sitemap.xml, and llms.txt', () => {
  const baseUrl = 'https://www.abhishekmorkhade.in';
  const expectedLocalPath = '/images/abhishek-morkhade-side-profile.jpg';
  const expectedPortraitUrl = `${baseUrl}${expectedLocalPath}`;

  assert.ok(
    INITIAL_SITE_DATA.gallery.some(
      (g) => g.id === 'gal-1796207290647' && g.imageUrl === expectedLocalPath
    ),
    'Gallery must include self-hosted profile photo gal-1796207290647'
  );
  assert.ok(
    typeof INITIAL_SITE_DATA.updatedAt === 'number' && INITIAL_SITE_DATA.updatedAt <= Date.now(),
    'Bundled updatedAt must not exceed current wall clock so live edits are never shadowed'
  );

  const schema = generateSchemaGraph(INITIAL_SITE_DATA, baseUrl, 'gallery') as {
    '@graph': Array<any>;
  };
  const person = schema['@graph'].find((n) => n['@id'] === `${baseUrl}/#author`);
  assert.ok(
    person.image.some((img: any) => img.contentUrl === expectedPortraitUrl),
    'Latest self-hosted gallery portrait must be linked on Person.image'
  );

  const profiles = buildAuthorProfileLinks(INITIAL_SITE_DATA.author);
  assert.equal(profiles.length, 10);
  assert.ok(
    profiles.some(
      (p) => p.url === 'https://openlibrary.org/authors/OL17055424A/Abhishek_Morkhade'
    )
  );
  assert.ok(
    profiles.some(
      (p) => p.url === 'https://www.librarything.com/a/33336912/Abhishek-Morkhade'
    )
  );
  assert.ok(
    profiles.some((p) => p.url === 'https://www.youtube.com/@abhishek-morkhade')
  );
  for (const profile of profiles) {
    assert.ok(person.sameAs.includes(profile.url), `Person.sameAs missing ${profile.label}`);
  }

  const sitemap = generateSitemapXml(INITIAL_SITE_DATA, baseUrl);
  assert.ok(sitemap.includes(`<image:loc>${expectedPortraitUrl}</image:loc>`));

  const llms = generateLlmsTxt(INITIAL_SITE_DATA, baseUrl);
  for (const profile of profiles) {
    assert.ok(llms.includes(profile.url), `llms.txt missing ${profile.label}`);
  }
});

test('Search Console Review Snippets compliance: zero nested itemReviewed conflicts, non-empty author/book names, and complete ratings on all routes', () => {
  const baseUrl = 'https://www.abhishekmorkhade.in';
  const routeTargets: Array<{ page: any; bookId?: string; postId?: string; label: string }> = [
    ...[...ALL_SITE_ROUTES, ...LEGAL_ROUTES].map((r) => ({ page: r.id, label: r.path })),
    ...INITIAL_SITE_DATA.books.map((b) => ({ page: 'books', bookId: b.id, label: getBookPath(b) })),
    ...INITIAL_SITE_DATA.blogPosts.map((p) => ({
      page: 'blogs',
      postId: p.id,
      label: getBlogPostPath(p),
    })),
  ];

  for (const target of routeTargets) {
    const schema = generateSchemaGraph(
      INITIAL_SITE_DATA,
      baseUrl,
      target.page,
      target.bookId,
      target.postId
    ) as { '@graph': Array<any> };

    const bookNodes = schema['@graph'].filter((n) => n['@type'] === 'Book');
    assert.ok(bookNodes.length > 0, `${target.label} must emit Book nodes`);

    for (const bookNode of bookNodes) {
      assert.ok(
        typeof bookNode.name === 'string' && bookNode.name.trim().length > 0,
        `${target.label} Book missing non-empty name`
      );
      assert.ok(
        typeof bookNode.author?.name === 'string' && bookNode.author.name.trim().length > 0,
        `${target.label} Book missing inline author.name`
      );
      if (target.page !== 'books' && target.page !== 'blogs') {
        assert.equal(bookNode.aggregateRating, undefined, `${target.label} non-review route should omit aggregateRating`);
        assert.equal(bookNode.review, undefined, `${target.label} non-review route should omit review`);
      }
      if (bookNode.aggregateRating) {
        assert.equal(bookNode.aggregateRating.bestRating, 5);
        assert.equal(bookNode.aggregateRating.worstRating, 1);
        assert.ok(bookNode.aggregateRating.ratingValue > 0);
      }
      if (Array.isArray(bookNode.review)) {
        for (const rev of bookNode.review) {
          assert.equal(
            'itemReviewed' in rev,
            false,
            `${target.label} nested Review inside Book must NOT contain itemReviewed`
          );
          assert.ok(
            typeof rev.author?.name === 'string' && rev.author.name.trim().length > 0,
            `${target.label} Review missing author.name`
          );
          assert.ok(
            typeof rev.name === 'string' && rev.name.trim().length > 0,
            `${target.label} Review missing name`
          );
          assert.ok(
            typeof rev.reviewBody === 'string' && rev.reviewBody.trim().length > 0,
            `${target.label} Review missing reviewBody`
          );
          assert.ok(rev.reviewRating?.ratingValue >= 1 && rev.reviewRating?.ratingValue <= 5);
          assert.equal(rev.reviewRating?.bestRating, 5);
          assert.equal(rev.reviewRating?.worstRating, 1);
        }
      }
    }

    const staticHtml = generateStaticFallbackHtml(
      INITIAL_SITE_DATA,
      target.page,
      baseUrl,
      target.bookId,
      target.postId
    );
    assert.equal(
      staticHtml.includes('itemprop="itemReviewed"'),
      false,
      `${target.label} static fallback must not emit nested itemReviewed`
    );
    if (staticHtml.includes('https://schema.org/Book')) {
      assert.ok(
        staticHtml.includes('itemprop="author" itemscope itemtype="https://schema.org/Person"'),
        `${target.label} fallback Book should declare itemprop="author"`
      );
      assert.equal(
        /<a\b[^>]*itemprop="name"/.test(staticHtml),
        false,
        `${target.label} fallback Book must not place itemprop="name" on an <a> tag`
      );
    }
  }
});

test('WebSite and Person schemas link reviewed Book entities via about and workExample without invalid itemReviewed on Person or WebSite', () => {
  const baseUrl = 'https://www.abhishekmorkhade.in';
  const schema = generateSchemaGraph(INITIAL_SITE_DATA, baseUrl, 'home') as {
    '@graph': Array<any>;
  };

  const webSite = schema['@graph'].find((n) => n['@id'] === `${baseUrl}/#website`);
  const person = schema['@graph'].find((n) => n['@id'] === `${baseUrl}/#author`);
  assert.ok(webSite && person);

  assert.equal(webSite.publisher?.['@id'], `${baseUrl}/#author`);
  assert.equal(webSite.mainEntity?.['@id'], `${baseUrl}/#author`);
  assert.equal('itemReviewed' in webSite, false);
  assert.equal('itemReviewed' in person, false);

  assert.equal(webSite.about.length, INITIAL_SITE_DATA.books.length);
  assert.equal(person.workExample.length, INITIAL_SITE_DATA.books.length);
  for (const book of INITIAL_SITE_DATA.books) {
    const expectedId = `${baseUrl}/#book-${book.id}`;
    assert.ok(webSite.about.some((ref: any) => ref['@id'] === expectedId));
    assert.ok(person.workExample.some((ref: any) => ref['@id'] === expectedId));
  }
});

test('Full Search Console forensic audit: valid 10/13-digit ISBNs, trimmed data, unique JSON-LD @ids, non-empty entity names, and complete SSR BlogPosting/Book Microdata', () => {
  const baseUrl = 'https://www.abhishekmorkhade.in';

  // 1. Validate every book & review record for whitespace and valid 10/13-digit ISBN
  for (const book of INITIAL_SITE_DATA.books) {
    assert.equal(book.title, book.title.trim(), `Untrimmed book title: ${book.id}`);
    assert.equal(book.releaseDate, book.releaseDate.trim(), `Untrimmed releaseDate: ${book.id}`);
    assert.equal(book.tagline, book.tagline.trim(), `Untrimmed tagline: ${book.id}`);
    if (book.publisherInfo?.name) {
      assert.equal(book.publisherInfo.name, book.publisherInfo.name.trim(), `Untrimmed publisher name: ${book.id}`);
    }
    const rawIsbn = (book.isbn || book.publisherInfo?.isbn13 || '').trim();
    assert.ok(rawIsbn.length > 0, `Missing ISBN on ${book.title}`);
    const compactIsbn = rawIsbn.replace(/[-\s]/g, '');
    assert.match(
      compactIsbn,
      /^(?:\d{9}[\dX]|\d{13})$/,
      `Book "${book.title}" has invalid ISBN "${rawIsbn}" (${compactIsbn.length} chars)`
    );
    assert.ok(toIsoDateString(book.releaseDate), `Invalid releaseDate on ${book.title}: ${book.releaseDate}`);
  }

  for (const rev of INITIAL_SITE_DATA.reviews) {
    assert.equal(rev.bookTitle, rev.bookTitle.trim(), `Untrimmed review bookTitle on ${rev.id}`);
    assert.ok(rev.authorName.trim().length > 0, `Empty review authorName on ${rev.id}`);
    assert.ok(rev.content.trim().length > 0, `Empty review content on ${rev.id}`);
    assert.ok(toIsoDateString(rev.date), `Invalid review date on ${rev.id}: ${rev.date}`);
  }

  // 2. Validate every route target across JSON-LD @graph and SSR static HTML
  const routeTargets: Array<{ page: any; bookId?: string; postId?: string; label: string }> = [
    ...[...ALL_SITE_ROUTES, ...LEGAL_ROUTES].map((r) => ({ page: r.id, label: r.path })),
    ...INITIAL_SITE_DATA.books.map((b) => ({ page: 'books', bookId: b.id, label: getBookPath(b) })),
    ...INITIAL_SITE_DATA.blogPosts.map((p) => ({
      page: 'blogs',
      postId: p.id,
      label: getBlogPostPath(p),
    })),
  ];

  const assertNoBrokenEntities = (node: any, contextLabel: string) => {
    if (Array.isArray(node)) {
      node.forEach((child, idx) => assertNoBrokenEntities(child, `${contextLabel}[${idx}]`));
      return;
    }
    if (!node || typeof node !== 'object') return;

    const rawType = node['@type'];
    const types = Array.isArray(rawType) ? rawType : rawType ? [rawType] : [];
    assert.equal('itemReviewed' in node, false, `Unexpected itemReviewed at ${contextLabel}`);

    if (types.includes('Person') || types.includes('Organization') || types.includes('Book') || types.includes('EducationalOrganization') || types.includes('Place')) {
      assert.ok(
        typeof node.name === 'string' && node.name.trim().length > 0,
        `Missing non-empty name on ${types.join('/')} at ${contextLabel}`
      );
    }
    if (types.includes('Review')) {
      assert.ok(typeof node.name === 'string' && node.name.trim().length > 0, `Review missing name at ${contextLabel}`);
      assert.ok(typeof node.author?.name === 'string' && node.author.name.trim().length > 0, `Review missing author.name at ${contextLabel}`);
      assert.ok(node.reviewRating?.ratingValue >= 1 && node.reviewRating?.ratingValue <= 5);
    }
    if (types.includes('BlogPosting') && typeof node.headline === 'string') {
      assert.ok(node.headline.trim().length > 0, `BlogPosting missing headline at ${contextLabel}`);
      assert.ok(/^https?:\/\//.test(node.url || ''), `BlogPosting missing absolute url at ${contextLabel}`);
      if (typeof node.articleBody === 'string') {
        assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(node.datePublished || ''), `BlogPosting missing ISO datePublished at ${contextLabel}`);
        assert.ok(/^https?:\/\//.test(node.image || ''), `BlogPosting missing image at ${contextLabel}`);
        assert.ok(node.author?.['@id'], `BlogPosting missing author ref at ${contextLabel}`);
        assert.ok(node.publisher?.['@id'], `BlogPosting missing publisher ref at ${contextLabel}`);
      }
    }
    if (types.includes('FAQPage')) {
      assert.ok(Array.isArray(node.mainEntity) && node.mainEntity.length > 0);
      for (const q of node.mainEntity) {
        assert.ok(typeof q.name === 'string' && q.name.trim().length > 0);
        assert.ok(typeof q.acceptedAnswer?.text === 'string' && q.acceptedAnswer.text.trim().length > 0);
      }
    }

    for (const [k, v] of Object.entries(node)) {
      if (v && typeof v === 'object') {
        assertNoBrokenEntities(v, `${contextLabel}.${k}`);
      }
    }
  };

  for (const target of routeTargets) {
    const schema = generateSchemaGraph(
      INITIAL_SITE_DATA,
      baseUrl,
      target.page,
      target.bookId,
      target.postId
    ) as { '@graph': Array<any> };

    const seenIds = new Set<string>();
    for (const node of schema['@graph']) {
      if (node['@id']) {
        assert.equal(seenIds.has(node['@id']), false, `Duplicate @id ${node['@id']} on ${target.label}`);
        seenIds.add(node['@id']);
      }
    }
    assertNoBrokenEntities(schema['@graph'], target.label);

    const staticHtml = generateStaticFallbackHtml(
      INITIAL_SITE_DATA,
      target.page,
      baseUrl,
      target.bookId,
      target.postId
    );
    if (staticHtml.includes('https://schema.org/BlogPosting')) {
      assert.ok(staticHtml.includes('itemprop="headline"'), `${target.label} BlogPosting SSR missing headline`);
      assert.ok(staticHtml.includes('itemprop="datePublished"'), `${target.label} BlogPosting SSR missing datePublished`);
      assert.ok(staticHtml.includes('itemprop="image"'), `${target.label} BlogPosting SSR missing image`);
      assert.ok(staticHtml.includes('itemprop="author" itemscope itemtype="https://schema.org/Person"'), `${target.label} BlogPosting SSR missing author`);
      assert.ok(staticHtml.includes('itemprop="publisher"'), `${target.label} BlogPosting SSR missing publisher`);
    }
    if (staticHtml.includes('https://schema.org/Book')) {
      assert.equal(/<a\b[^>]*itemprop="url"/.test(staticHtml), false, `${target.label} Book SSR should emit canonical <meta itemprop="url"> rather than relative <a>`);
      assert.ok(staticHtml.includes(`<meta itemprop="url" content="${baseUrl}/books/`), `${target.label} Book SSR missing canonical Book url`);
      assert.ok(staticHtml.includes('itemprop="publisher" itemscope itemtype="https://schema.org/Organization"'), `${target.label} Book SSR missing Organization publisher`);
    }
  }
});

test('Search Console indexing fixes: ?q= noindex/robots block, deep unique book pages, and rich /blogs/muder-muse article', () => {
  const baseUrl = 'https://www.abhishekmorkhade.in';

  // 1. robots.txt keeps /api/ blocked but does NOT block /*?q= so crawlers can read the 301 redirect and X-Robots-Tag: noindex, follow; JSON-LD omits {search_term_string}
  const robots = generateRobotsTxt(baseUrl);
  assert.ok(robots.includes('Disallow: /api/'));
  assert.equal(robots.includes('Disallow: /*?q='), false);
  const homeSchemaStr = JSON.stringify(generateSchemaGraph(INITIAL_SITE_DATA, baseUrl, 'home'));
  assert.equal(homeSchemaStr.includes('{search_term_string}'), false);

  // 2. Query-parameter search requests emit noindex, follow while keeping canonical /books
  const baseTemplate = `<!doctype html><html><head><title>x</title><meta name="description" content="x" /><meta name="keywords" content="x" /><meta name="author" content="x" /><meta name="robots" content="index, follow" /><meta property="og:site_name" content="x" /><meta property="og:type" content="website" /><meta property="og:title" content="x" /><meta property="og:description" content="x" /><meta property="og:image" content="x" /><meta name="twitter:title" content="x" /><meta name="twitter:description" content="x" /><meta name="twitter:image" content="x" /><script type="application/ld+json" id="schema-ld-json">{}</script></head><body><div id="root"></div></body></html>`;
  const searchQueryHtml = injectRouteSeoIntoHtml(baseTemplate, INITIAL_SITE_DATA, 'books', baseUrl, undefined, {
    noIndex: true,
    embedSiteData: false,
  });
  assert.ok(searchQueryHtml.includes('<meta name="robots" content="noindex, follow" />'));
  assert.ok(searchQueryHtml.includes(`<link rel="canonical" href="${baseUrl}/books" />`));

  // 3. Individual unindexed book pages emit deep, unique sections distinct from the /books directory
  const catalogHtml = generateStaticFallbackHtml(INITIAL_SITE_DATA, 'books', baseUrl);
  assert.equal(catalogHtml.includes('<h2>Edition &amp; Publication Details</h2>'), false);

  for (const bookId of ['the-love-hypothesis', 'love-on-the-brain', 'bride']) {
    const book = INITIAL_SITE_DATA.books.find((b) => b.id === bookId);
    assert.ok(book, `Missing book ${bookId}`);
    const bookPageHtml = generateStaticFallbackHtml(INITIAL_SITE_DATA, 'books', baseUrl, book.id);
    assert.ok(bookPageHtml.includes('<h2>Book Synopsis</h2>'), `${book.title} missing Book Synopsis heading`);
    assert.ok(bookPageHtml.includes('<h2>Edition &amp; Publication Details</h2>'), `${book.title} missing Edition details`);
    assert.ok(bookPageHtml.includes('<h2>Verified Reader Reviews'), `${book.title} missing Verified Reader Reviews heading`);
  }

  // 4. /blogs/muder-muse keeps exact indexed slug while providing typo-free, rich original editorial content
  const murderBlog = INITIAL_SITE_DATA.blogPosts.find((p) => p.id === 'post-1796203621839');
  assert.ok(murderBlog);
  assert.equal(getBlogPostPath(murderBlog), '/blogs/muder-muse');
  assert.ok(murderBlog.title.includes('Murder Muse'));
  assert.ok(murderBlog.excerpt.length >= 100);
  assert.ok(murderBlog.content.length >= 4);
});

test('Google Image Metadata compliance: every ImageObject includes license, acquireLicensePage, creditText, copyrightNotice, contentUrl, and creator name', () => {
  const baseUrl = 'https://www.abhishekmorkhade.in';
  const routes: Array<{ page: PageId; bookId?: string; postId?: string }> = [
    { page: 'home' },
    { page: 'about' },
    { page: 'gallery' },
    { page: 'books', bookId: 'the-love-hypothesis' },
    { page: 'blogs', postId: 'post-1796203621839' },
  ];

  const collectImageObjects = (node: unknown, out: Array<Record<string, any>>) => {
    if (Array.isArray(node)) {
      node.forEach((item) => collectImageObjects(item, out));
      return;
    }
    if (!node || typeof node !== 'object') return;
    const obj = node as Record<string, any>;
    if (obj['@type'] === 'ImageObject') {
      out.push(obj);
    }
    for (const val of Object.values(obj)) {
      if (val && typeof val === 'object') collectImageObjects(val, out);
    }
  };

  for (const r of routes) {
    const schema = generateSchemaGraph(
      INITIAL_SITE_DATA,
      baseUrl,
      r.page,
      r.bookId,
      r.postId
    ) as { '@graph': Array<Record<string, any>> };
    const imageObjects: Array<Record<string, any>> = [];
    collectImageObjects(schema['@graph'], imageObjects);
    const expectedMinImages = new Set([
      INITIAL_SITE_DATA.author.photoUrl,
      ...(INITIAL_SITE_DATA.gallery || []).map((g) => g.imageUrl).filter(Boolean),
    ]).size;
    assert.ok(
      imageObjects.length >= expectedMinImages,
      `Expected at least ${expectedMinImages} ImageObjects on ${r.page}`
    );
    for (const img of imageObjects) {
      assert.ok(typeof img.contentUrl === 'string' && img.contentUrl.startsWith('https://'), 'Missing contentUrl');
      assert.equal(img.license, `${baseUrl}/terms`, 'Missing or incorrect license URL');
      assert.equal(img.acquireLicensePage, `${baseUrl}/terms`, 'Missing or incorrect acquireLicensePage URL');
      assert.ok(typeof img.creditText === 'string' && img.creditText.trim().length > 0, 'Missing creditText');
      assert.ok(typeof img.copyrightNotice === 'string' && img.copyrightNotice.trim().length > 0, 'Missing copyrightNotice');
      assert.equal(img.creator?.['@type'], 'Person', 'creator missing @type Person');
      assert.equal(img.creator?.name, INITIAL_SITE_DATA.author.name, 'creator missing author name');
      assert.equal(img.author?.['@type'], 'Person', 'author missing @type Person');
      assert.equal(img.author?.name, INITIAL_SITE_DATA.author.name, 'author missing author name');
    }

    const galleryNode = schema['@graph'].find((n) => n['@id'] === `${baseUrl}/gallery#gallery`);
    assert.ok(galleryNode, `ImageGallery node missing on ${r.page}`);
    const imageObjectIds = new Set(imageObjects.map((img) => img['@id']).filter(Boolean));
    for (const ref of [...galleryNode.image, ...galleryNode.associatedMedia]) {
      assert.equal(typeof ref['@id'], 'string', 'ImageGallery entry should reference ImageObject @id');
      assert.equal('@type' in ref, false, 'ImageGallery should not duplicate full inline ImageObject blocks');
      assert.ok(imageObjectIds.has(ref['@id']), `Dangling ImageObject @id reference ${ref['@id']}`);
    }
  }

  const termsHtml = generateStaticFallbackHtml(INITIAL_SITE_DATA, 'terms', baseUrl);
  assert.ok(termsHtml.includes('Official Photograph, Cover Art &amp; Press Image License'));
  assert.ok(termsHtml.includes(INITIAL_SITE_DATA.contactSettings.email));
});

test('Knowledge Panel audit: deduplicated portrait/hero Blogger crop, clean author bio & education, and authentic extras/contact data', () => {
  const baseUrl = 'https://www.abhishekmorkhade.in';

  // Author bio & education should have zero leftover placeholder template text
  const bioCombined = [
    INITIAL_SITE_DATA.author.shortBio,
    ...(INITIAL_SITE_DATA.author.bioParagraphs || []),
    ...(INITIAL_SITE_DATA.author.education || []).map((e) => `${e.degree} ${e.field} ${e.institution}`),
    ...(INITIAL_SITE_DATA.author.knowledgeFaqs || []).map((f) => `${f.question} ${f.answer}`),
  ].join(' ');

  assert.equal(/Ali Hazelwood|University of Texas|San Antonio|Berkley|Women in STEM/i.test(bioCombined), false);
  assert.equal(INITIAL_SITE_DATA.author.languages, 'English, Hindi, Marathi');

  // Default INITIAL_SITE_DATA uses same self-hosted official portrait for author and hero -> #author-hero must not duplicate portrait
  const homeSchema = generateSchemaGraph(INITIAL_SITE_DATA, baseUrl, 'home') as {
    '@graph': Array<any>;
  };
  const person = homeSchema['@graph'].find((n) => n['@id'] === `${baseUrl}/#author`);
  assert.ok(person);
  assert.equal(
    person.image.some((img: any) => img['@id'] === `${baseUrl}/#author-hero`),
    false,
    'Same self-hosted official portrait must not emit duplicate #author-hero ImageObject'
  );
  assert.deepEqual(person.knowsLanguage, ['English', 'Hindi', 'Marathi']);
  assert.equal(person.parents, undefined);
  assert.equal(person.parent?.length, 2);
});

test('ReviewsSection emits zero itemReviewed or competing Microdata Review markup', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const reviewsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/ReviewsSection.tsx'),
    'utf8'
  );
  const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');

  assert.equal(/itemReviewed/i.test(reviewsSrc), false, 'ReviewsSection must not emit itemReviewed');
  assert.equal(/schema\.org\/Review/i.test(reviewsSrc), false, 'ReviewsSection must not emit standalone Review Microdata');
  assert.equal(/itemReviewed/i.test(indexHtml), false, 'index.html must not emit itemReviewed');

  const heroSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/HeroShowcase.tsx'),
    'utf8'
  );
  const gallerySrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/GalleryPage.tsx'),
    'utf8'
  );
  assert.equal(/schema\.org\/ImageObject/i.test(heroSrc), false, 'HeroShowcase must not duplicate JSON-LD ImageObject via Microdata');
  assert.equal(/schema\.org\/ImageObject/i.test(gallerySrc), false, 'GalleryPage must not duplicate JSON-LD ImageObject via Microdata');
  assert.ok(/loading=\{idx\s*<\s*6\s*\?\s*'eager'\s*:\s*'lazy'\}/.test(gallerySrc), 'GalleryPage must eagerly load primary author photos');

  const homeSchema = generateSchemaGraph(INITIAL_SITE_DATA, 'https://www.abhishekmorkhade.in', 'home') as {
    '@graph': Array<any>;
  };
  const person = homeSchema['@graph'].find((n) => n['@id'] === 'https://www.abhishekmorkhade.in/#author');
  const expectedPersonImages = new Set([
    INITIAL_SITE_DATA.author.photoUrl,
    ...(INITIAL_SITE_DATA.gallery || []).map((g) => g.imageUrl).filter(Boolean),
  ]).size;
  assert.equal(person?.image?.length, expectedPersonImages);
  for (const img of person.image) {
    assert.equal(
      (img.name.match(/Abhishek Morkhade/gi) || []).length,
      1,
      `ImageObject.name should not repeat author name: ${img.name}`
    );
    if (String(img.contentUrl || '').includes('googleusercontent.com')) {
      assert.ok(typeof img.thumbnailUrl === 'string' && img.thumbnailUrl.includes('w'), `Missing thumbnailUrl on ${img['@id']}`);
    } else {
      assert.ok(
        /^https:\/\/www\.abhishekmorkhade\.in\/images\/[a-z0-9-]+\.jpg$/i.test(String(img.contentUrl || '')),
        `Expected clean self-hosted JPEG contentUrl on ${img['@id']}, got: ${img.contentUrl}`
      );
    }
  }

  const sitemap = generateSitemapXml(INITIAL_SITE_DATA, 'https://www.abhishekmorkhade.in');
  const homeUrlBlock = sitemap.match(/<url>\s*<loc>https:\/\/www\.abhishekmorkhade\.in\/<\/loc>[\s\S]*?<\/url>/)?.[0] || '';
  const homeImageLocs = [...homeUrlBlock.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)].map((m) => m[1]);
  assert.equal(new Set(homeImageLocs).size, homeImageLocs.length, 'Homepage sitemap <image:loc> entries must be deduplicated');
  assert.equal(sitemap.includes('— Abhishek Morkhade — Abhishek Morkhade'), false, 'Sitemap image titles must not duplicate author name');
});


test('Tier-1 Knowledge Panel schema: deduplicated images with JPEG metadata, PropertyValue identifiers, hasCredential, clean knowsAbout, publisher URLs, and OpenGraph profile meta', () => {
  const baseUrl = 'https://www.abhishekmorkhade.in';
  const schema = generateSchemaGraph(INITIAL_SITE_DATA, baseUrl, 'about') as {
    '@graph': Array<any>;
  };
  const person = schema['@graph'].find((n) => n['@id'] === `${baseUrl}/#author`);
  const profilePage = schema['@graph'].find((n) => n['@id'] === `${baseUrl}/about#profile`);
  const noMoreLies = schema['@graph'].find((n) => n['@id'] === `${baseUrl}/#book-the-love-hypothesis`);

  assert.ok(person, 'Person node must exist');
  assert.equal(person.alternateName.includes(person.name), false, 'alternateName must not duplicate canonical name');

  // Deduplicated Person.image with verified JPEG dimensions & encodingFormat
  const contentUrls = person.image.map((img: any) => img.contentUrl);
  assert.equal(new Set(contentUrls).size, contentUrls.length, 'Person.image must not contain duplicate asset URLs');
  assert.equal(person.image[0].width, 928);
  assert.equal(person.image[0].height, 1152);
  assert.equal(person.image[0].encodingFormat, 'image/jpeg');

  // Verified external entity identifiers extracted from real profile URLs
  assert.ok(Array.isArray(person.identifier) && person.identifier.length >= 5);
  assert.ok(person.identifier.some((i: any) => i.propertyID === 'IMDb' && i.value === 'nm18938917'));
  assert.ok(person.identifier.some((i: any) => i.propertyID === 'Open Library' && i.value === 'OL17055424A'));
  assert.ok(person.identifier.some((i: any) => i.propertyID === 'Goodreads' && i.value === '71218883'));
  assert.ok(person.identifier.some((i: any) => i.propertyID === 'Amazon Author' && i.value === 'B0G24ZQV9G'));
  assert.ok(person.identifier.some((i: any) => i.propertyID === 'LibraryThing' && i.value === '33336912'));

  // Structured EducationalOccupationalCredential linking degrees to official organizations
  assert.ok(Array.isArray(person.hasCredential) && person.hasCredential.length === 2);
  assert.equal(person.hasCredential[0]['@type'], 'EducationalOccupationalCredential');
  assert.equal(person.hasCredential[0].recognizedBy.url, 'https://www.suryadatta.org/');
  assert.equal(person.hasCredential[1].recognizedBy.url, 'http://www.rgbiper.rgbgi.org/');

  // Normalized knowsAbout topics & clean publisher URLs
  assert.ok(!person.knowsAbout.some((t: string) => t.includes('/')), 'knowsAbout should not contain raw slash separators');
  assert.equal(noMoreLies.publisher.url, 'https://harpercollins.co.in/');
  const namyaBooks = schema['@graph'].filter(
    (n) => n['@type'] === 'Book' && /namya/i.test(n.publisher?.name || '')
  );
  assert.ok(namyaBooks.length === 2);
  for (const nb of namyaBooks) {
    assert.equal(nb.publisher.name, 'Namya Press');
    assert.equal(nb.publisher.legalName, 'Namya Press');
  }

  // Freshness dateModified on ProfilePage
  assert.match(profilePage.dateModified || '', /^\d{4}-\d{2}-\d{2}$/);

  // Non-truncated homepage description & OpenGraph dimensions + profile names
  const homeMeta = getSeoMetadata(INITIAL_SITE_DATA, 'home', baseUrl);
  assert.ok(homeMeta.description.length <= 160 && !homeMeta.description.includes('…'), `Home description must not truncate: ${homeMeta.description}`);
  assert.equal(homeMeta.ogImageWidth, 928);
  assert.equal(homeMeta.ogImageHeight, 1152);
  assert.equal(homeMeta.ogImageType, 'image/jpeg');

  const aboutMeta = getSeoMetadata(INITIAL_SITE_DATA, 'about', baseUrl);
  assert.equal(aboutMeta.ogType, 'profile');
  assert.equal(aboutMeta.profileFirstName, 'Abhishek');
  assert.equal(aboutMeta.profileLastName, 'Morkhade');

  // HTML injection emits extra OG & profile tags cleanly without duplicates
  const baseTemplate = `<!doctype html><html><head><title>x</title><meta name="description" content="x" /><meta name="keywords" content="x" /><meta name="author" content="x" /><meta name="robots" content="index, follow" /><meta property="og:site_name" content="x" /><meta property="og:type" content="website" /><meta property="og:title" content="x" /><meta property="og:description" content="x" /><meta property="og:image" content="x" /><meta name="twitter:title" content="x" /><meta name="twitter:description" content="x" /><meta name="twitter:image" content="x" /><script type="application/ld+json" id="schema-ld-json">{}</script></head><body><div id="root"></div></body></html>`;
  const renderedAbout = injectRouteSeoIntoHtml(baseTemplate, INITIAL_SITE_DATA, 'about', baseUrl);
  assert.ok(renderedAbout.includes('property="og:image:width" content="928"'));
  assert.ok(renderedAbout.includes('property="og:image:height" content="1152"'));
  assert.ok(renderedAbout.includes('property="og:image:type" content="image/jpeg"'));
  assert.ok(renderedAbout.includes('property="profile:first_name" content="Abhishek"'));
  assert.ok(renderedAbout.includes('property="profile:last_name" content="Morkhade"'));
});
