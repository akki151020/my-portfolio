import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateAndNormalizeImageUrl,
  parseRasterImageDataUrl,
  resolveImageSrc,
} from './imageUpload';

test('validateAndNormalizeImageUrl accepts valid https, http, relative paths, and raster data URLs', () => {
  const httpsRes = validateAndNormalizeImageUrl('  https://example.com/photo.jpg  ');
  assert.equal(httpsRes.valid, true);
  assert.equal(httpsRes.url, 'https://example.com/photo.jpg');

  const relRes = validateAndNormalizeImageUrl('/uploads/cover-1.png');
  assert.equal(relRes.valid, true);
  assert.equal(relRes.url, '/uploads/cover-1.png');

  const dataRes = validateAndNormalizeImageUrl('data:image/png;base64,iVBORw0KGgo=');
  assert.equal(dataRes.valid, true);
});

test('validateAndNormalizeImageUrl rejects unsafe or empty inputs', () => {
  assert.equal(validateAndNormalizeImageUrl('').valid, false);
  assert.equal(validateAndNormalizeImageUrl('javascript:alert(1)').valid, false);
  assert.equal(validateAndNormalizeImageUrl('data:image/svg+xml;base64,PHN2Zz4=').valid, false);
  assert.equal(validateAndNormalizeImageUrl('not a valid url').valid, false);
});

test('parseRasterImageDataUrl decodes valid PNG base64 payloads and rejects invalid ones', () => {
  const onePixelPng =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  const parsed = parseRasterImageDataUrl(onePixelPng);
  assert.ok(parsed);
  assert.equal(parsed.ext, 'png');
  assert.ok(parsed.buffer.length > 0);

  assert.equal(parseRasterImageDataUrl('data:image/svg+xml;base64,PHN2Zz4='), null);
  assert.equal(parseRasterImageDataUrl('not-a-data-url'), null);
});

test('resolveImageSrc never returns empty string or whitespace', () => {
  assert.equal(resolveImageSrc('  https://example.com/a.jpg ', '/fallback.jpg'), 'https://example.com/a.jpg');
  assert.equal(resolveImageSrc('', '/fallback.jpg'), '/fallback.jpg');
  assert.equal(resolveImageSrc('   ', '/fallback.jpg'), '/fallback.jpg');
  assert.equal(resolveImageSrc(null, '/fallback.jpg'), '/fallback.jpg');
  assert.equal(resolveImageSrc('', ''), undefined);
  assert.equal(resolveImageSrc('   ', undefined), undefined);
});

