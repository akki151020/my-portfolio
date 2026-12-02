import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractFilenameLabel,
  deriveMetadataFromUpload,
  buildHeroImageAlt,
  buildGalleryImageAlt,
} from './imageAlt.ts';

test('extractFilenameLabel parses human-readable descriptions from filenames and URLs while ignoring random upload IDs', () => {
  assert.equal(
    extractFilenameLabel('abhishek-mumbai-book-launch-2026.jpg'),
    'Abhishek Mumbai Book Launch 2026'
  );
  assert.equal(
    extractFilenameLabel('/src/assets/images/gallery_bookstore_signing_1795781238514.jpg'),
    'Gallery Bookstore Signing'
  );
  assert.equal(
    extractFilenameLabel('https://cdn.example.com/photos/Abhishek%20Morkhade%20Headshot.webp?w=1200'),
    'Abhishek Morkhade Headshot'
  );
  // Random generated IDs and tiny numeric filenames return empty string
  assert.equal(extractFilenameLabel('/uploads/img-1796033284856-tks3u8.png'), '');
  assert.equal(extractFilenameLabel('https://blogger.googleusercontent.com/.../44.png'), '');
  assert.equal(extractFilenameLabel('data:image/png;base64,iVBORw0KGgo='), '');
});

test('deriveMetadataFromUpload builds clean title, caption, and date from uploaded file metadata', () => {
  const jan2026 = new Date('2026-01-15T12:00:00Z').getTime();
  const meta = deriveMetadataFromUpload(
    { name: 'jaipur_lit_fest_panel.jpg', lastModified: jan2026 },
    'Abhishek Morkhade'
  );

  assert.equal(meta.fileLabel, 'Jaipur Lit Fest Panel');
  assert.equal(meta.suggestedDate, 'January 2026');
  assert.equal(meta.suggestedTitle, 'Jaipur Lit Fest Panel');
  assert.equal(meta.suggestedCaption, 'Jaipur Lit Fest Panel — Abhishek Morkhade (January 2026).');
});

test('buildHeroImageAlt prioritizes author-provided captions, falls back to file metadata, and stays concise', () => {
  assert.equal(
    buildHeroImageAlt({
      authorName: 'Abhishek Morkhade',
      heroImageCaption: 'Official Author Portrait · Content Writer & Novelist',
      heroImage: 'https://example.com/44.png',
    }),
    'Abhishek Morkhade — Official Author Portrait · Content Writer & Novelist'
  );

  // Avoids duplicating author name if caption already includes it
  assert.equal(
    buildHeroImageAlt({
      authorName: 'Abhishek Morkhade',
      heroImageCaption: 'Abhishek Morkhade speaking at Mumbai Literary Festival',
    }),
    'Abhishek Morkhade speaking at Mumbai Literary Festival'
  );

  // Uses uploaded file metadata when no caption is provided
  assert.equal(
    buildHeroImageAlt({
      authorName: 'Abhishek Morkhade',
      heroImageCaption: '',
      heroImageFileName: 'studio_black_and_white_portrait.jpg',
      heroImage: '/uploads/img-1796033284856-tks3u8.png',
    }),
    'Abhishek Morkhade — Studio Black And White Portrait'
  );

  // Clean fallback with author subtitle when neither caption nor descriptive filename exists
  assert.equal(
    buildHeroImageAlt({
      authorName: 'Abhishek Morkhade',
      heroImage: '/uploads/img-1796033284856-tks3u8.png',
      subtitle: 'RomCom Author',
    }),
    'Abhishek Morkhade, RomCom Author — Official Author Portrait'
  );
});

test('buildGalleryImageAlt combines title, author caption, and file metadata without repeating author name unnecessarily', () => {
  const schoolAlt = buildGalleryImageAlt({
    title: 'Abhishek Morkhade- Author At School Visit',
    caption: 'Engaging in school writing activities with students.',
    authorName: 'Abhishek Morkhade',
    category: 'School Visits',
    date: 'November 2026',
    imageUrl: '/uploads/img-1796033284856-tks3u8.png',
  });
  assert.equal(
    schoolAlt,
    'Abhishek Morkhade- Author At School Visit: Engaging in school writing activities with students'
  );

  // Generic placeholder title + no caption automatically falls back to image filename metadata
  const fileMetaAlt = buildGalleryImageAlt({
    title: 'Untitled Photo',
    caption: '',
    authorName: 'Abhishek Morkhade',
    category: 'Book Tours',
    date: 'October 2026',
    imageFileName: 'pune_book_fair_signing_stage.jpg',
    imageUrl: '/uploads/img-1796033999-abc123.jpg',
  });
  assert.equal(
    fileMetaAlt,
    'Pune Book Fair Signing Stage — Abhishek Morkhade (Book Tours, October 2026)'
  );
});
