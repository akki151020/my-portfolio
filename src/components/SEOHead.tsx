import React, { useEffect, useRef } from 'react';
import { SiteData, PageId } from '../types';
import {
  generateSchemaGraph,
  getSeoMetadata,
  parseBookSlugFromPath,
  parseBlogPostSlugFromPath,
  buildAuthorProfileLinks,
} from '../utils/seoData';
import { DEFAULT_AUTHOR_PORTRAIT_URL } from '../utils/authorData';
import { assignJsonLdScriptText } from '../utils/trustedTypes';

interface SEOHeadProps {
  siteData: SiteData;
  activeSection: string;
  selectedBookId?: string;
  selectedPostId?: string;
  reviewsReady?: boolean;
}

export const SEOHead: React.FC<SEOHeadProps> = ({
  siteData,
  activeSection,
  selectedBookId,
  selectedPostId,
  reviewsReady = true,
}) => {
  const initialSchemaPathRef = useRef<string | null>(
    typeof window !== 'undefined' ? window.location.pathname : null
  );

  useEffect(() => {
    const baseUrl = window.location.origin;
    const bookFromPath = parseBookSlugFromPath(window.location.pathname, siteData.books);
    const postFromPath = parseBlogPostSlugFromPath(
      window.location.pathname,
      siteData.blogPosts || []
    );
    const focusedBookId =
      activeSection === 'books'
        ? selectedBookId || bookFromPath?.id
        : selectedBookId || undefined;
    const focusedPostId = focusedBookId
      ? undefined
      : activeSection === 'blogs'
      ? selectedPostId || postFromPath?.id
      : selectedPostId || undefined;
    const effectivePage: PageId = focusedBookId
      ? 'books'
      : focusedPostId
      ? 'blogs'
      : ((activeSection as PageId) || 'home');
    const meta = getSeoMetadata(
      siteData,
      effectivePage,
      baseUrl,
      focusedBookId,
      focusedPostId
    );
    const cleanCanonicalUrl = meta.canonicalUrl.startsWith('http')
      ? meta.canonicalUrl
      : `${baseUrl}${meta.canonicalUrl === '/' ? '/' : meta.canonicalUrl}`;

    const fallbackPortrait = siteData.author.photoUrl
      ? siteData.author.photoUrl.startsWith('http')
        ? siteData.author.photoUrl
        : `${baseUrl}${siteData.author.photoUrl}`
      : DEFAULT_AUTHOR_PORTRAIT_URL;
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
    const hasSearchQuery = Boolean(new URLSearchParams(window.location.search).get('q')?.trim());
    updateMetaTag(
      'meta[name="robots"]',
      'content',
      hasSearchQuery
        ? 'noindex, follow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    );
    updateMetaTag('meta[property="og:site_name"]', 'content', `${siteData.author.name} Official Website`);
    updateMetaTag('meta[property="og:type"]', 'content', meta.ogType || 'website');
    updateMetaTag('meta[property="og:title"]', 'content', meta.title);
    updateMetaTag('meta[property="og:description"]', 'content', meta.description);
    updateMetaTag('meta[property="og:image"]', 'content', routeImage);
    updateMetaTag('meta[property="og:image:alt"]', 'content', meta.ogImageAlt || meta.title);
    const syncOptionalMeta = (selector: string, value?: string | number) => {
      if (value !== undefined && value !== '') {
        updateMetaTag(selector, 'content', String(value));
      } else {
        document.querySelector(selector)?.remove();
      }
    };
    syncOptionalMeta('meta[property="og:image:width"]', meta.ogImageWidth);
    syncOptionalMeta('meta[property="og:image:height"]', meta.ogImageHeight);
    syncOptionalMeta('meta[property="og:image:type"]', meta.ogImageType);
    syncOptionalMeta('meta[property="profile:first_name"]', meta.profileFirstName);
    syncOptionalMeta('meta[property="profile:last_name"]', meta.profileLastName);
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

    // 3b. Sync <link rel="me"> profile verification tags
    document.querySelectorAll('link[rel="me"]').forEach((el) => el.remove());
    for (const profileLink of buildAuthorProfileLinks(siteData.author)) {
      const meLink = document.createElement('link');
      meLink.rel = 'me';
      meLink.href = profileLink.url;
      document.head.appendChild(meLink);
    }

    // 4. Update Schema.org JSON-LD structured data graph via Trusted Types
    let scriptTag = document.getElementById('schema-ld-json') as HTMLScriptElement | null;
    const hasInitialSsrSchema =
      Boolean(scriptTag?.textContent && scriptTag.textContent.trim().length > 0) &&
      !reviewsReady &&
      (siteData.reviews?.length || 0) === 0 &&
      window.location.pathname === initialSchemaPathRef.current;

    if (!hasInitialSsrSchema) {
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
        focusedBookId,
        focusedPostId
      );
      assignJsonLdScriptText(scriptTag, JSON.stringify(schemaGraph));
      initialSchemaPathRef.current = null;
    }
  }, [siteData, activeSection, selectedBookId, selectedPostId, reviewsReady]);

  return null;
};
