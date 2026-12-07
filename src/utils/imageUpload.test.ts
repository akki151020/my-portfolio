import assert from 'node:assert/strict';
import test from 'node:test';
import { optimizeImageDeliveryUrl, buildResponsiveImageSrcSet } from './imageUpload.ts';

test('optimizeImageDeliveryUrl rewrites Blogger slash directive for compressed JPEG & 30d cache', () => {
  const heroUrl =
    'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgvc-moz1owyon1iHCDWjopSvMGTaO51ZNPOculTr92KbmBfEZ5P46VSCwdRuYPhCtgVm3zTVd82p05pE_57CdoCMGcdwSXtmpB14zr1Zt0-FaxLYI5_i0X3S79EACoredUwZ9cVKrWG1iIYNB4tm3yAYIsyREMKYrBqeHpH75QQ_PQmBCA7tykNsz_DvE8/w1684-h1069-p-k-no-nu/44.png';

  const optimized = optimizeImageDeliveryUrl(heroUrl, 640);
  assert.ok(optimized.includes('/w640-l80-e30-rj/44.png'));
  assert.ok(!optimized.includes('w1684-h1069'));

  const galleryUrl =
    'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhhHH3NdfA-H1VuoGJ6SjciuIBKXSQb9uIrj8k-bbNsB2e_LHqd5PArEpcUn83ukejqdmoI9NWzgTY5RCs84hERK3RFHs8gGJ9BPiSDMMdEZIW1v0kKaccOBFCUoyaJlLGKQGg1kq6PcxPNTqyut-VngeEw7VtR797EeLsddt1z_r7yIdtuBDyPPqzxMlwU/s1196/abhishek%20morkhade-%20author%20in%20school.png';
  assert.ok(optimizeImageDeliveryUrl(galleryUrl, 480, { quality: 82 }).includes('/w480-l82-e30-rj/'));
});

test('optimizeImageDeliveryUrl rewrites Google =s suffix URLs cleanly', () => {
  const lhUrl = 'https://lh3.googleusercontent.com/a/ACg8ocSamplePhoto=s1200-c';
  const optimized = optimizeImageDeliveryUrl(lhUrl, 480);
  assert.equal(optimized, 'https://lh3.googleusercontent.com/a/ACg8ocSamplePhoto=w480-l80-e30-rj');
});

test('optimizeImageDeliveryUrl downsizes Amazon media CDN URLs', () => {
  const amazonSl =
    'https://m.media-amazon.com/images/W/BW_MEDIAX_AVIF_MEASUREMENT_1306696-T4/images/I/711AZlgMywL._SL1500_.jpg';
  const amazonSy =
    'https://m.media-amazon.com/images/W/BW_MEDIAX_AVIF_MEASUREMENT_1306696-T4/images/I/81KGYU--YTL._SY522_.jpg';

  assert.ok(optimizeImageDeliveryUrl(amazonSl, 320).endsWith('/711AZlgMywL._SL320_.jpg'));
  assert.ok(optimizeImageDeliveryUrl(amazonSy, 320).endsWith('/81KGYU--YTL._SL320_.jpg'));
});

test('optimizeImageDeliveryUrl leaves local, data, blob, and non-CDN URLs unchanged', () => {
  assert.equal(optimizeImageDeliveryUrl('/uploads/photo.jpg', 480), '/uploads/photo.jpg');
  assert.equal(optimizeImageDeliveryUrl('data:image/png;base64,AAAA', 480), 'data:image/png;base64,AAAA');
  assert.equal(optimizeImageDeliveryUrl('https://example.com/photo.jpg', 480), 'https://example.com/photo.jpg');
});

test('buildResponsiveImageSrcSet generates responsive width descriptors only when CDN supports scaling', () => {
  const bloggerUrl =
    'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgvc-moz1owyon1iHCDWjopSvMGTaO51ZNPOculTr92KbmBfEZ5P46VSCwdRuYPhCtgVm3zTVd82p05pE_57CdoCMGcdwSXtmpB14zr1Zt0-FaxLYI5_i0X3S79EACoredUwZ9cVKrWG1iIYNB4tm3yAYIsyREMKYrBqeHpH75QQ_PQmBCA7tykNsz_DvE8/w1684-h1069-p-k-no-nu/44.png';
  const srcSet = buildResponsiveImageSrcSet(bloggerUrl, [480, 640, 800]);
  assert.ok(srcSet);
  assert.ok(srcSet.includes('/w480-l80-e30-rj/44.png 480w'));
  assert.ok(srcSet.includes('/w640-l80-e30-rj/44.png 640w'));
  assert.ok(srcSet.includes('/w800-l80-e30-rj/44.png 800w'));

  assert.equal(buildResponsiveImageSrcSet('/uploads/photo.jpg', [320, 640]), undefined);
  assert.equal(buildResponsiveImageSrcSet('https://example.com/photo.jpg', [320, 640]), undefined);
});
