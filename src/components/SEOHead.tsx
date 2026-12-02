import React, { useEffect } from 'react';
import { SiteData, PageId } from '../types';
import {
  generateSchemaGraph,
  getSeoMetadata,
  parseBookSlugFromPath,
} from '../utils/seoData';

interface SEOHeadProps {
  siteData: SiteData;
  activeSection: string;
  selectedBookId?: string;
}

export const SEOHead: React.FC<SEOHeadProps> = ({
  siteData,
  activeSection,
  selectedBookId,
}) => {
  useEffect(() => {
    const baseUrl = window.location.origin;
    const bookFromPath = parseBookSlugFromPath(window.location.pathname, siteData.books);
    const focusedBookId =
      activeSection === 'books'
        ? selectedBookId || bookFromPath?.id
        : selectedBookId || undefined;
    const effectivePage: PageId = focusedBookId
      ? 'books'
      : ((activeSection as PageId) || 'home');
    const meta = getSeoMetadata(siteData, effectivePage, baseUrl, focusedBookId);
    const cleanCanonicalUrl = meta.canonicalUrl.startsWith('http')
      ? meta.canonicalUrl
      : `${baseUrl}${meta.canonicalUrl === '/' ? '/' : meta.canonicalUrl}`;

    const fallbackPortrait = siteData.author.photoUrl
      ? siteData.author.photoUrl.startsWith('http')
        ? siteData.author.photoUrl
        : `${baseUrl}${siteData.author.photoUrl}`
      : `${baseUrl}/src/assets/images/author_portrait_1793976661045.jpg`;
    const routeImage = meta.ogImage || fallbackPortrait;

    // 1. Update Document Title
    document.title = meta.title;

    // 2. Helper to set or update meta tag
    const updateMetaTag = (selector: string, attr: string, value: string) => {
      let el = document.querySelector(selector) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        if (selector.startsWith('meta[name=')) {
          const name = selector.match(/name="([^"]+)"/)?.[1];
          if (name) el.name = name;
        } else if (selector.startsWith('meta[property=')) {
          const prop = selector.match(/property="([^"]+)"/)?.[1];
          if (prop) el.setAttribute('property', prop);
        }
        document.head.appendChild(el);
      }
      el.setAttribute(attr, value);
    };

    updateMetaTag('meta[name="description"]', 'content', meta.description);
    updateMetaTag('meta[name="keywords"]', 'content', meta.keywords);
    updateMetaTag('meta[name="author"]', 'content', meta.author);
    updateMetaTag(
      'meta[name="robots"]',
      'content',
      'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    );
    updateMetaTag('meta[property="og:site_name"]', 'content', `${siteData.author.name} Official Website`);
    updateMetaTag('meta[property="og:type"]', 'content', meta.ogType || 'website');
    updateMetaTag('meta[property="og:title"]', 'content', meta.title);
    updateMetaTag('meta[property="og:description"]', 'content', meta.description);
    updateMetaTag('meta[property="og:image"]', 'content', routeImage);
    updateMetaTag('meta[property="og:image:alt"]', 'content', meta.ogImageAlt || meta.title);
    updateMetaTag('meta[property="og:url"]', 'content', cleanCanonicalUrl);
    updateMetaTag('meta[name="twitter:card"]', 'content', 'summary_large_image');
    updateMetaTag('meta[name="twitter:title"]', 'content', meta.title);
    updateMetaTag('meta[name="twitter:description"]', 'content', meta.description);
    updateMetaTag('meta[name="twitter:image"]', 'content', routeImage);
    updateMetaTag('meta[name="twitter:image:alt"]', 'content', meta.ogImageAlt || meta.title);

    // 3. Update canonical link (always clean path without hash or query params)
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = cleanCanonicalUrl;

    // 4. Update Schema.org JSON-LD structured data graph
    let scriptTag = document.getElementById('schema-ld-json') as HTMLScriptElement | null;
    if (!scriptTag) {
      scriptTag = document.createElement('script');
      scriptTag.id = 'schema-ld-json';
      scriptTag.type = 'application/ld+json';
      document.head.appendChild(scriptTag);
    }
    const schemaGraph = generateSchemaGraph(
      siteData,
      baseUrl,
      effectivePage,
      focusedBookId
    );
    scriptTag.textContent = JSON.stringify(schemaGraph);
  }, [siteData, activeSection, selectedBookId]);

  return null;
};
