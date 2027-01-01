import type { SiteData, PageId } from '../types/index.ts';
import {
  getSeoMetadata,
  generateSchemaGraph,
  generateStaticFallbackHtml,
  buildAuthorProfileLinks,
} from './seoData.ts';
import { DEFAULT_AUTHOR_PORTRAIT_URL } from './authorData.ts';
import { optimizeImageDeliveryUrl, buildResponsiveImageSrcSet } from './imageUpload.ts';

function escapeAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export interface InjectSeoHtmlOptions {
  isNotFound?: boolean;
  noIndex?: boolean;
  embedSiteData?: boolean;
  focusedPostId?: string;
}

export function injectRouteSeoIntoHtml(
  html: string,
  siteData: SiteData,
  activePage: PageId,
  baseUrl: string,
  focusedBookId?: string,
  options: InjectSeoHtmlOptions = {}
): string {
  const { isNotFound = false, noIndex = false, embedSiteData = true, focusedPostId } = options;
  const meta = getSeoMetadata(siteData, activePage, baseUrl, focusedBookId, focusedPostId);
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const authorImage =
    meta.ogImage ||
    (siteData.author.photoUrl?.startsWith('http')
      ? siteData.author.photoUrl
      : siteData.author.photoUrl
        ? `${cleanBase}${siteData.author.photoUrl}`
        : DEFAULT_AUTHOR_PORTRAIT_URL);
  const rawHeroUrl = siteData.hero?.heroImage?.trim();
  const resolvedHeroImage =
    rawHeroUrl && !rawHeroUrl.startsWith('data:') && !rawHeroUrl.startsWith('blob:')
      ? rawHeroUrl.startsWith('http')
        ? rawHeroUrl
        : `${cleanBase}${rawHeroUrl.startsWith('/') ? rawHeroUrl : `/${rawHeroUrl}`}`
      : authorImage;
  const lcpImageUrl =
    activePage === 'home' && !focusedBookId && !focusedPostId ? resolvedHeroImage : authorImage;

  const imageAlt = meta.ogImageAlt || meta.title;
  const schemaGraph = generateSchemaGraph(
    siteData,
    cleanBase,
    activePage,
    focusedBookId,
    focusedPostId
  );
  const schemaJson = JSON.stringify(schemaGraph).replace(/<\//g, '<\\/');
  const staticRootHtml = generateStaticFallbackHtml(
    siteData,
    activePage,
    cleanBase,
    focusedBookId,
    focusedPostId
  );

  let out = html;

  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeAttr(meta.title)}</title>`);

  out = out.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeAttr(meta.description)}" />`
  );
  out = out.replace(
    /<meta\s+name="keywords"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="keywords" content="${escapeAttr(meta.keywords)}" />`
  );
  out = out.replace(
    /<meta\s+name="author"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="author" content="${escapeAttr(meta.author)}" />`
  );

  if (isNotFound) {
    out = out.replace(
      /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="robots" content="noindex, nofollow" />`
    );
  } else if (noIndex) {
    out = out.replace(
      /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="robots" content="noindex, follow" />`
    );
  }

  if (/<link\s+rel="canonical"/i.test(out)) {
    out = out.replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${escapeAttr(meta.canonicalUrl)}" />`
    );
  } else {
    out = out.replace(
      /<\/head>/i,
      `    <link rel="canonical" href="${escapeAttr(meta.canonicalUrl)}" />\n  </head>`
    );
  }

  if (/<link\s+rel="sitemap"/i.test(out)) {
    out = out.replace(
      /<link\s+rel="sitemap"[^>]*\/?>/i,
      `<link rel="sitemap" type="application/xml" title="Sitemap" href="${escapeAttr(cleanBase)}/sitemap.xml" />`
    );
  } else {
    out = out.replace(
      /<\/head>/i,
      `    <link rel="sitemap" type="application/xml" title="Sitemap" href="${escapeAttr(cleanBase)}/sitemap.xml" />\n  </head>`
    );
  }

  if (/<link\s+rel="alternate"\s+type="text\/plain"/i.test(out)) {
    out = out.replace(
      /<link\s+rel="alternate"\s+type="text\/plain"[^>]*\/?>/i,
      `<link rel="alternate" type="text/plain" title="LLMs Knowledge Profile" href="${escapeAttr(cleanBase)}/llms.txt" />`
    );
  } else {
    out = out.replace(
      /<\/head>/i,
      `    <link rel="alternate" type="text/plain" title="LLMs Knowledge Profile" href="${escapeAttr(cleanBase)}/llms.txt" />\n  </head>`
    );
  }

  // Strip & re-inject rel="me" social/authority verification links idempotently
  out = out.replace(/\s*<link\s+rel="me"[^>]*\/?>/gi, '');
  const relMeLinksHtml = buildAuthorProfileLinks(siteData.author)
    .map((link) => `    <link rel="me" href="${escapeAttr(link.url)}" />`)
    .join('\n');
  if (relMeLinksHtml) {
    out = out.replace(/<\/head>/i, `${relMeLinksHtml}\n  </head>`);
  }

  // Sync LCP hero/route image preload hint only for routes that immediately render that image
  const shouldPreloadLcp =
    activePage === 'home' ||
    activePage === 'about' ||
    Boolean(focusedBookId) ||
    Boolean(focusedPostId);
  if (shouldPreloadLcp) {
    const isBookRoute = Boolean(focusedBookId);
    const lcpWidths = isBookRoute ? [320, 450, 600] : [480, 640, 800];
    const lcpDefaultWidth = isBookRoute ? 450 : 640;
    const lcpSizes = isBookRoute
      ? '(max-width: 767px) 260px, 260px'
      : activePage === 'about'
        ? '(max-width: 767px) 92vw, 39vw'
        : '(max-width: 1023px) 92vw, 384px';
    const optimizedLcpHref = optimizeImageDeliveryUrl(lcpImageUrl, lcpDefaultWidth);
    const optimizedLcpSrcSet = buildResponsiveImageSrcSet(lcpImageUrl, lcpWidths);
    const lcpPreloadTag = optimizedLcpSrcSet
      ? `    <link rel="preload" id="lcp-image-preload" as="image" href="${escapeAttr(optimizedLcpHref)}" imagesrcset="${escapeAttr(optimizedLcpSrcSet)}" imagesizes="${escapeAttr(lcpSizes)}" fetchpriority="high" />`
      : `    <link rel="preload" id="lcp-image-preload" as="image" href="${escapeAttr(optimizedLcpHref)}" fetchpriority="high" />`;
    if (/<link\s+[^>]*id="lcp-image-preload"[^>]*\/?>/i.test(out)) {
      out = out.replace(/<link\s+[^>]*id="lcp-image-preload"[^>]*\/?>/i, lcpPreloadTag.trim());
    } else {
      out = out.replace(/<\/head>/i, `${lcpPreloadTag}\n  </head>`);
    }
  } else {
    out = out.replace(/\s*<link\s+[^>]*id="lcp-image-preload"[^>]*\/?>/gi, '');
  }

  out = out.replace(
    /<meta\s+property="og:site_name"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:site_name" content="${escapeAttr(`${siteData.author.name} Official Website`)}" />`
  );
  out = out.replace(
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:type" content="${escapeAttr(meta.ogType)}" />`
  );
  out = out.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeAttr(meta.title)}" />`
  );
  out = out.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeAttr(meta.description)}" />`
  );
  out = out.replace(
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image" content="${escapeAttr(authorImage)}" />`
  );
  if (/<meta\s+property="og:image:alt"/i.test(out)) {
    out = out.replace(
      /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image:alt" content="${escapeAttr(imageAlt)}" />`
    );
  } else {
    out = out.replace(
      /<\/head>/i,
      `    <meta property="og:image:alt" content="${escapeAttr(imageAlt)}" />\n  </head>`
    );
  }

  out = out.replace(/\s*<meta\s+property="og:image:(?:width|height|type)"\s+content="[^"]*"\s*\/?>/gi, '');
  out = out.replace(/\s*<meta\s+property="profile:(?:first_name|last_name)"\s+content="[^"]*"\s*\/?>/gi, '');
  const extraOgTags: string[] = [];
  if (meta.ogImageWidth && meta.ogImageHeight) {
    extraOgTags.push(`    <meta property="og:image:width" content="${meta.ogImageWidth}" />`);
    extraOgTags.push(`    <meta property="og:image:height" content="${meta.ogImageHeight}" />`);
  }
  if (meta.ogImageType) {
    extraOgTags.push(`    <meta property="og:image:type" content="${escapeAttr(meta.ogImageType)}" />`);
  }
  if (meta.profileFirstName) {
    extraOgTags.push(`    <meta property="profile:first_name" content="${escapeAttr(meta.profileFirstName)}" />`);
  }
  if (meta.profileLastName) {
    extraOgTags.push(`    <meta property="profile:last_name" content="${escapeAttr(meta.profileLastName)}" />`);
  }
  if (extraOgTags.length > 0) {
    out = out.replace(/<\/head>/i, `${extraOgTags.join('\n')}\n  </head>`);
  }

  if (/<meta\s+property="og:url"/i.test(out)) {
    out = out.replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${escapeAttr(meta.canonicalUrl)}" />`
    );
  } else {
    out = out.replace(
      /<\/head>/i,
      `    <meta property="og:url" content="${escapeAttr(meta.canonicalUrl)}" />\n  </head>`
    );
  }

  out = out.replace(/<meta\s+name="twitter:site"\s+content="[^"]*"\s*\/?>\s*/i, '');
  out = out.replace(/<meta\s+name="twitter:creator"\s+content="[^"]*"\s*\/?>\s*/i, '');

  out = out.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeAttr(meta.title)}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeAttr(meta.description)}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image" content="${escapeAttr(authorImage)}" />`
  );
  if (/<meta\s+name="twitter:image:alt"/i.test(out)) {
    out = out.replace(
      /<meta\s+name="twitter:image:alt"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:image:alt" content="${escapeAttr(imageAlt)}" />`
    );
  } else {
    out = out.replace(
      /<\/head>/i,
      `    <meta name="twitter:image:alt" content="${escapeAttr(imageAlt)}" />\n  </head>`
    );
  }

  // Strip any previously injected studio-site-data script before re-injecting cleanly
  out = out.replace(/<script\s+[^>]*id="studio-site-data"[^>]*>[\s\S]*?<\/script>\s*/gi, '');
  const siteDataScript = embedSiteData
    ? `\n    <script id="studio-site-data" type="application/json">${JSON.stringify(siteData).replace(/</g, '\\u003c')}</script>`
    : '';
  out = out.replace(
    /<script\s+type="application\/ld\+json"\s+id="schema-ld-json">[\s\S]*?<\/script>/i,
    `<script type="application/ld+json" id="schema-ld-json">\n${schemaJson}\n    </script>${siteDataScript}`
  );

  if (/<!--SSR_START-->[\s\S]*?<!--SSR_END-->/i.test(out)) {
    out = out.replace(
      /<!--SSR_START-->[\s\S]*?<!--SSR_END-->/i,
      `<!--SSR_START-->\n${staticRootHtml}\n    <!--SSR_END-->`
    );
  } else {
    out = out.replace(
      /<div\s+id=["']root["']\s*>\s*<\/div>/i,
      `<div id="root"><!--SSR_START-->\n${staticRootHtml}\n    <!--SSR_END--></div>`
    );
  }

  return out;
}
