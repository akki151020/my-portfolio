import type { SiteData, PageId } from '../types/index.ts';
import {
  getSeoMetadata,
  generateSchemaGraph,
  generateStaticFallbackHtml,
} from './seoData.ts';

function escapeAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export interface InjectSeoHtmlOptions {
  isNotFound?: boolean;
  embedSiteData?: boolean;
}

export function injectRouteSeoIntoHtml(
  html: string,
  siteData: SiteData,
  activePage: PageId,
  baseUrl: string,
  focusedBookId?: string,
  options: InjectSeoHtmlOptions = {}
): string {
  const { isNotFound = false, embedSiteData = true } = options;
  const meta = getSeoMetadata(siteData, activePage, baseUrl, focusedBookId);
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const authorImage =
    meta.ogImage ||
    (siteData.author.photoUrl?.startsWith('http')
      ? siteData.author.photoUrl
      : `${cleanBase}${siteData.author.photoUrl || '/src/assets/images/author_portrait_1793976661045.jpg'}`);
  const imageAlt = meta.ogImageAlt || meta.title;
  const schemaGraph = generateSchemaGraph(siteData, cleanBase, activePage, focusedBookId);
  const schemaJson = JSON.stringify(schemaGraph).replace(/<\//g, '<\\/');
  const staticRootHtml = generateStaticFallbackHtml(
    siteData,
    activePage,
    cleanBase,
    focusedBookId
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
  out = out.replace(/<script\s+id="studio-site-data">[\s\S]*?<\/script>\s*/gi, '');
  const siteDataScript = embedSiteData
    ? `\n    <script id="studio-site-data">window.__SITE_DATA__=${JSON.stringify(siteData).replace(/</g, '\\u003c')};</script>`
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
