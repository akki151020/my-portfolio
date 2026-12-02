import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateSiteData,
  filterBooks,
  groupBooksByCategory,
  createNewBook,
  updateBookInList,
  deleteBookFromList,
  updateAuthorProfile,
  upsertItemInList,
  deleteItemFromList,
  repairImagePath,
  updateHeroConfig,
  updateContactSettings,
} from './authorData';
import { INITIAL_SITE_DATA } from '../data/initialData';
import { Book, CampaignItem } from '../types';

test('validateSiteData validates correct SiteData structure', () => {
  assert.equal(validateSiteData(INITIAL_SITE_DATA), true);
  assert.equal(validateSiteData(null), false);
  assert.equal(validateSiteData({}), false);
  assert.equal(validateSiteData({ author: { name: 'Test' }, categories: [] }), false);
});

test('filterBooks filters by query, category and format', () => {
  const books = INITIAL_SITE_DATA.books;

  const queryResult = filterBooks(books, { query: 'Murder Muse' });
  assert.equal(queryResult.length, 1);
  assert.equal(queryResult[0].id, 'book-1796020888455');

  const catResult = filterBooks(books, { categoryId: 'contemporary-novels' });
  assert.equal(catResult.length, 3);
  assert.ok(catResult.some((b) => b.title === 'No More Lies'));

  const novelResult = filterBooks(books, { format: 'novel' });
  assert.equal(novelResult.length, 6);

  const emptyResult = filterBooks(books, { query: 'NonexistentKeywordXYZ' });
  assert.equal(emptyResult.length, 0);
});

test('groupBooksByCategory groups books correctly', () => {
  const groups = groupBooksByCategory(INITIAL_SITE_DATA.categories, INITIAL_SITE_DATA.books);
  assert.ok(groups.length >= 2);
  const contemporary = groups.find((g) => g.category.id === 'contemporary-novels');
  assert.ok(contemporary);
  assert.equal(contemporary.books.length, 3);
});

test('createNewBook, updateBookInList, and deleteBookFromList work correctly', () => {
  const newBook = createNewBook('contemporary-novels');
  assert.ok(newBook.id.startsWith('book-'));
  assert.equal(newBook.categoryId, 'contemporary-novels');

  const listWithNew = updateBookInList(INITIAL_SITE_DATA.books, newBook);
  assert.equal(listWithNew.length, INITIAL_SITE_DATA.books.length + 1);

  const modified: Book = { ...newBook, title: 'Updated Title' };
  const updatedList = updateBookInList(listWithNew, modified);
  const found = updatedList.find((b) => b.id === newBook.id);
  assert.equal(found?.title, 'Updated Title');

  const deletedList = deleteBookFromList(updatedList, newBook.id);
  assert.equal(deletedList.length, INITIAL_SITE_DATA.books.length);
  assert.equal(deletedList.some((b) => b.id === newBook.id), false);
});

test('createNewBlogPost, updateBlogPostInList, addCommentToBlogPost work correctly', async () => {
  const { createNewBlogPost, updateBlogPostInList, addCommentToBlogPost, deleteBlogPostFromList } = await import('./authorData');
  const post = createNewBlogPost('Abhishek Morkhade');
  assert.equal(post.authorByline, 'Abhishek Morkhade');
  assert.equal(post.comments.length, 0);

  const list = updateBlogPostInList([], post);
  assert.equal(list.length, 1);

  const withComment = addCommentToBlogPost(list, post.id, {
    author: 'Reader 1',
    content: 'Love this book announcement!'
  });
  assert.equal(withComment[0].comments.length, 1);
  assert.equal(withComment[0].comments[0].author, 'Reader 1');

  const afterDelete = deleteBlogPostFromList(withComment, post.id);
  assert.equal(afterDelete.length, 0);
});

test('updateAuthorProfile immutably updates author attributes', () => {
  const updated = updateAuthorProfile(INITIAL_SITE_DATA, {
    name: 'Jane Doe',
    brushColor: '#E0929F',
    shortBio: 'Short bio preview test',
  });
  assert.equal(updated.author.name, 'Jane Doe');
  assert.equal(updated.author.brushColor, '#E0929F');
  assert.equal(updated.author.shortBio, 'Short bio preview test');
  assert.equal(INITIAL_SITE_DATA.author.name, 'Abhishek Morkhade');
});

test('addReaderReview, deleteReaderReview, and calculateBookRating work without requiring login', async () => {
  const { addReaderReview, deleteReaderReview, calculateBookRating } = await import('./authorData');

  const baseData = { ...INITIAL_SITE_DATA, reviews: [] };
  const updatedData = addReaderReview(baseData, {
    bookId: 'the-love-hypothesis',
    bookTitle: 'The Love Hypothesis',
    authorName: 'Unauthenticated Reader',
    rating: 5,
    reviewTitle: 'Loved this novel!',
    content: 'Brilliant STEM banter and slow burn chemistry.'
  });

  assert.equal(updatedData.reviews.length, 1);
  const rev = updatedData.reviews[0];
  assert.equal(rev.bookId, 'the-love-hypothesis');
  assert.equal(rev.authorName, 'Unauthenticated Reader');
  assert.equal(rev.rating, 5);
  assert.equal(rev.reviewTitle, 'Loved this novel!');
  assert.equal(rev.verifiedReader, true);

  const rating1 = calculateBookRating(updatedData.reviews, 'the-love-hypothesis');
  assert.equal(rating1.count, 1);
  assert.equal(rating1.average, 5.0);

  const withSecondReview = addReaderReview(updatedData, {
    bookId: 'the-love-hypothesis',
    bookTitle: 'The Love Hypothesis',
    authorName: 'Reader 2',
    rating: 4,
    content: 'Very good romance book.'
  });
  assert.equal(withSecondReview.reviews.length, 2);

  const rating2 = calculateBookRating(withSecondReview.reviews, 'the-love-hypothesis');
  assert.equal(rating2.count, 2);
  assert.equal(rating2.average, 4.5);

  const afterDelete = deleteReaderReview(withSecondReview, rev.id);
  assert.equal(afterDelete.reviews.length, 1);
  assert.equal(afterDelete.reviews[0].authorName, 'Reader 2');
});

test('upsertItemInList and deleteItemFromList manage campaigns, gallery, activities, and principles', () => {
  const newCampaign: CampaignItem = {
    id: 'camp-custom-1',
    title: 'Library Reading Week',
    category: 'Literacy',
    year: '2026',
    status: 'Active',
    summary: 'Free paperbacks for schools.',
    description: 'Full description.',
    imageUrl: '/src/assets/images/campaign_stem_literacy_1795781239631.jpg',
  };

  const added = upsertItemInList(INITIAL_SITE_DATA.campaigns, newCampaign);
  assert.equal(added.length, INITIAL_SITE_DATA.campaigns.length + 1);
  assert.equal(added[0].id, 'camp-custom-1');

  const edited = upsertItemInList(added, { ...newCampaign, title: 'Updated Reading Week' });
  assert.equal(edited.length, added.length);
  assert.equal(edited.find((c) => c.id === 'camp-custom-1')?.title, 'Updated Reading Week');

  const removed = deleteItemFromList(edited, 'camp-custom-1');
  assert.equal(removed.length, INITIAL_SITE_DATA.campaigns.length);
});

test('repairImagePath heals legacy broken book cover and portrait filenames', async () => {
  const { DEFAULT_AUTHOR_PORTRAIT_URL } = await import('./authorData');
  assert.equal(
    repairImagePath('/src/assets/images/book_cover_brain_1793976661339.jpg', '/fallback.jpg'),
    '/src/assets/images/book_cover_brain_1793976662195.jpg'
  );
  assert.equal(
    repairImagePath('/src/assets/images/book_cover_belowzero_1793976661912.jpg', '/fallback.jpg'),
    '/src/assets/images/book_cover_novella_1793976662222.jpg'
  );
  assert.equal(
    repairImagePath('/src/assets/images/author_portrait_1793976661045.jpg', '/fallback.jpg'),
    DEFAULT_AUTHOR_PORTRAIT_URL
  );
});

test('updateHeroConfig and updateContactSettings immutably update nested state', () => {
  const heroUpdated = updateHeroConfig(INITIAL_SITE_DATA, { headline: 'New Author Headline' });
  assert.equal(heroUpdated.hero.headline, 'New Author Headline');
  assert.equal(INITIAL_SITE_DATA.hero.headline, 'Stories of Love, Crime & Fantasy');

  const beforeEmail = INITIAL_SITE_DATA.contactSettings.email;
  const contactUpdated = updateContactSettings(heroUpdated, { email: 'press@example.com' });
  assert.equal(contactUpdated.contactSettings.email, 'press@example.com');
  assert.equal(INITIAL_SITE_DATA.contactSettings.email, beforeEmail);
});

test('mergeServerAndLocalData syncs studio timestamps, prioritizes server/default for visitors, and discards stale Ali Hazelwood caches', async () => {
  const { mergeServerAndLocalData } = await import('./authorData');

  const serverOld = { ...INITIAL_SITE_DATA, hero: { ...INITIAL_SITE_DATA.hero, headline: 'Server Old' }, updatedAt: 100 };
  const localNew = { ...INITIAL_SITE_DATA, hero: { ...INITIAL_SITE_DATA.hero, headline: 'Local New' }, updatedAt: 200 };
  const serverNew = { ...INITIAL_SITE_DATA, hero: { ...INITIAL_SITE_DATA.hero, headline: 'Server New' }, updatedAt: 300 };

  assert.equal(mergeServerAndLocalData(serverOld, localNew, true).hero.headline, 'Local New');
  assert.equal(mergeServerAndLocalData(serverNew, localNew, true).hero.headline, 'Server New');
  // Non-studio visitors never inherit localStorage overrides
  assert.equal(mergeServerAndLocalData(serverOld, localNew, false).hero.headline, 'Server Old');
  assert.equal(mergeServerAndLocalData(null, localNew, false).author.name, 'Abhishek Morkhade');
  assert.equal(mergeServerAndLocalData(null, localNew, false).hero.headline, INITIAL_SITE_DATA.hero.headline);

  // Stale Ali Hazelwood / legacy portrait localStorage or server cache is rejected
  const staleAliCache = {
    ...INITIAL_SITE_DATA,
    author: {
      ...INITIAL_SITE_DATA.author,
      name: 'Ali Hazelwood',
      photoUrl: '/src/assets/images/author_portrait_1793976661045.jpg',
    },
    updatedAt: 9999999999999,
  };
  const resolvedFromStale = mergeServerAndLocalData(null, staleAliCache, true);
  assert.equal(resolvedFromStale.author.name, 'Abhishek Morkhade');
  assert.equal(resolvedFromStale.author.photoUrl.includes('author_portrait_1793976661045'), false);
});

test('syncBookEditionFields updates publisher, imprint, releaseDate and keeps isbn and isbn13 synced', async () => {
  const { syncBookEditionFields } = await import('./authorData');
  const book = INITIAL_SITE_DATA.books[0];

  const syncedByIsbn = syncBookEditionFields(
    book,
    { isbn: '978-1-2345-6789-0', releaseDate: 'October 1, 2026' },
    { name: 'Ace Press', imprint: 'Ace Romance', parentCompany: 'Penguin Group', publicationCity: 'London' }
  );

  assert.equal(syncedByIsbn.isbn, '978-1-2345-6789-0');
  assert.equal(syncedByIsbn.publisherInfo?.isbn13, '978-1-2345-6789-0');
  assert.equal(syncedByIsbn.publisherInfo?.name, 'Ace Press');
  assert.equal(syncedByIsbn.publisherInfo?.imprint, 'Ace Romance');
  assert.equal(syncedByIsbn.publisherInfo?.parentCompany, 'Penguin Group');
  assert.equal(syncedByIsbn.publisherInfo?.publicationCity, 'London');
  assert.equal(syncedByIsbn.releaseDate, 'October 1, 2026');

  const syncedByIsbn13 = syncBookEditionFields(syncedByIsbn, {}, { isbn13: '978-9-8765-4321-0' });
  assert.equal(syncedByIsbn13.isbn, '978-9-8765-4321-0');
  assert.equal(syncedByIsbn13.publisherInfo?.isbn13, '978-9-8765-4321-0');
  assert.equal(syncedByIsbn13.publisherInfo?.imprint, 'Ace Romance');
});

test('createNewReaderReview and updateReaderReviewInList edit ratings, fields, and linked book titles', async () => {
  const { createNewReaderReview, updateReaderReviewInList } = await import('./authorData');
  const books = INITIAL_SITE_DATA.books;
  const created = createNewReaderReview(books, books[0].id);

  assert.equal(created.bookId, books[0].id);
  assert.equal(created.bookTitle, books[0].title);

  // Upsert created review
  const listWithNew = updateReaderReviewInList([], created.id, created, books);
  assert.equal(listWithNew.length, 1);

  // Update rating clamped to 1..5 and switch bookId -> syncs bookTitle
  const targetBook = books[1];
  const updatedList = updateReaderReviewInList(
    listWithNew,
    created.id,
    { rating: 8, bookId: targetBook.id, authorName: 'Edited Reader', reviewTitle: 'Updated Headline' },
    books
  );

  assert.equal(updatedList[0].rating, 5);
  assert.equal(updatedList[0].bookId, targetBook.id);
  assert.equal(updatedList[0].bookTitle, targetBook.title);
  assert.equal(updatedList[0].authorName, 'Edited Reader');
  assert.equal(updatedList[0].reviewTitle, 'Updated Headline');
});

test('normalizeAuthorKnowledgeFields keeps defaults for default author and isolates custom authors', async () => {
  const { normalizeAuthorKnowledgeFields } = await import('./authorData');

  const defaultNormalized = normalizeAuthorKnowledgeFields({
    name: INITIAL_SITE_DATA.author.name,
  });
  assert.equal(defaultNormalized.birthPlace, INITIAL_SITE_DATA.author.birthPlace);
  assert.equal(defaultNormalized.nationality, INITIAL_SITE_DATA.author.nationality);
  assert.equal(defaultNormalized.education?.length, INITIAL_SITE_DATA.author.education?.length);

  const customNormalized = normalizeAuthorKnowledgeFields({
    name: 'Sample Custom Author',
    fastFacts: [{ id: 'ff-2', label: 'Education', value: 'MBA in Marketing' }],
  });
  assert.equal(customNormalized.birthPlace, '');
  assert.equal(customNormalized.nationality, '');
  assert.equal(customNormalized.parents?.fatherName, '');
  assert.equal(customNormalized.parents?.motherName, '');
  assert.equal(customNormalized.education?.length, 1);
  assert.equal(customNormalized.education?.[0].degree, 'MBA in Marketing');

  const withCustomFaqAndNote = normalizeAuthorKnowledgeFields({
    name: 'Sample Custom Author',
    publishersNote: 'Published by Oxford India.',
    knowledgeFaqs: [{ id: 'faq-1', question: 'Custom Q?', answer: 'Custom A.' }],
  });
  assert.equal(withCustomFaqAndNote.publishersNote, 'Published by Oxford India.');
  assert.deepEqual(withCustomFaqAndNote.knowledgeFaqs, [
    { id: 'faq-1', question: 'Custom Q?', answer: 'Custom A.' },
  ]);
});

test('deleteCommentFromBlogPost removes only the specified comment from the target post', async () => {
  const { createNewBlogPost, addCommentToBlogPost, deleteCommentFromBlogPost } = await import('./authorData');
  const post = createNewBlogPost('Author');
  const withTwo = addCommentToBlogPost(
    addCommentToBlogPost([post], post.id, { author: 'Reader A', content: 'First!' }),
    post.id,
    { author: 'Reader B', content: 'Second!' }
  );
  assert.equal(withTwo[0].comments.length, 2);
  const latestId = withTwo[0].comments[0].id;
  const afterDelete = deleteCommentFromBlogPost(withTwo, post.id, latestId);
  assert.equal(afterDelete[0].comments.length, 1);
  assert.equal(afterDelete[0].comments[0].author, 'Reader A');
});

test('getBookRatingSummary handles 0 reviews, auto-calculation, and customRating/customReviewCount overrides', async () => {
  const { getBookRatingSummary, mergeSiteDataFields } = await import('./authorData');
  const baseBook = INITIAL_SITE_DATA.books[0];

  const emptySummary = getBookRatingSummary({ id: baseBook.id }, []);
  assert.equal(emptySummary.count, 0);
  assert.equal(emptySummary.average, 0);
  assert.equal(emptySummary.writtenCount, 0);
  assert.equal(emptySummary.isOverridden, false);

  const twoReviews = [
    {
      id: 'r1',
      bookId: baseBook.id,
      bookTitle: baseBook.title,
      authorName: 'A',
      rating: 5,
      content: 'Great',
      date: 'May 1, 2026',
    },
    {
      id: 'r2',
      bookId: baseBook.id,
      bookTitle: baseBook.title,
      authorName: 'B',
      rating: 4,
      content: 'Nice',
      date: 'May 2, 2026',
    },
  ];
  const autoSummary = getBookRatingSummary({ id: baseBook.id }, twoReviews);
  assert.equal(autoSummary.count, 2);
  assert.equal(autoSummary.average, 4.5);
  assert.equal(autoSummary.writtenCount, 2);
  assert.equal(autoSummary.isOverridden, false);

  const overridden = getBookRatingSummary(
    { id: baseBook.id, customRating: 4.8, customReviewCount: 142 },
    twoReviews
  );
  assert.equal(overridden.count, 142);
  assert.equal(overridden.average, 4.8);
  assert.equal(overridden.writtenCount, 2);
  assert.equal(overridden.isOverridden, true);

  const normalized = mergeSiteDataFields({
    ...INITIAL_SITE_DATA,
    books: [{ ...baseBook, customRating: 4.9, customReviewCount: 250 }],
  });
  assert.equal(normalized.books[0].customRating, 4.9);
  assert.equal(normalized.books[0].customReviewCount, 250);
});



