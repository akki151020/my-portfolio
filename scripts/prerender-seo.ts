import fs from 'node:fs';
import path from 'node:path';
import { INITIAL_SITE_DATA } from '../src/data/initialData.ts';
import { normalizeAuthorKnowledgeFields } from '../src/utils/authorData.ts';
import {
  DEFAULT_SITE_URL,
  ALL_SITE_ROUTES,
  LEGAL_ROUTES,
  getBookSlug,
  getBlogPostSlug,
  generateRobotsTxt,
  generateSitemapXml,
  generateLlmsTxt,
} from '../src/utils/seoData.ts';
import { injectRouteSeoIntoHtml } from '../src/utils/htmlSeo.ts';
import type { SiteData } from '../src/types/index.ts';

const ROOT_DIR = process.cwd();
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const SITE_CONTENT_PATH = path.join(ROOT_DIR, 'src', 'data', 'siteContent.json');
const ASSETS_IMAGES_SRC = path.join(ROOT_DIR, 'src', 'assets', 'images');
const ASSETS_IMAGES_DIST = path.join(DIST_DIR, 'src', 'assets', 'images');

function resolvePrerenderBaseUrl(): string {
  const explicit = (process.env.PRERENDER_SITE_URL || process.env.SITE_URL || '').trim();
  if (explicit) return explicit.replace(/\/+$/, '');
  const appUrl = (process.env.APP_URL || '').trim();
  if (
    appUrl &&
    /^https?:\/\//i.test(appUrl) &&
    !/localhost|127\.0\.0\.1|0\.0\.0\.0|aistudio|run\.app|MY_APP_URL/i.test(appUrl)
  ) {
    return appUrl.replace(/\/+$/, '');
  }
  return DEFAULT_SITE_URL;
}

function loadSiteDataForPrerender(): SiteData {
  try {
    if (fs.existsSync(SITE_CONTENT_PATH)) {
      const raw = fs.readFileSync(SITE_CONTENT_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<SiteData>;
      if (parsed && parsed.author && Array.isArray(parsed.books)) {
        return {
          ...INITIAL_SITE_DATA,
          ...parsed,
          author: normalizeAuthorKnowledgeFields(parsed.author),
          contactSettings: parsed.contactSettings
            ? { ...INITIAL_SITE_DATA.contactSettings, ...parsed.contactSettings }
            : INITIAL_SITE_DATA.contactSettings,
          pageCopy: {
            ...(INITIAL_SITE_DATA.pageCopy || {}),
            ...(parsed.pageCopy && typeof parsed.pageCopy === 'object' ? parsed.pageCopy : {}),
          },
          updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : undefined,
        };
      }
    }
  } catch (err) {
    console.warn('[prerender-seo] Falling back to INITIAL_SITE_DATA:', err);
  }
  return INITIAL_SITE_DATA;
}

function copyDirRecursive(srcDir: string, destDir: string): void {
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function run(): void {
  const baseUrl = resolvePrerenderBaseUrl();
  const siteData = loadSiteDataForPrerender();

  // 1. Always emit static SEO discovery files into both public/ and dist/
  const robotsTxt = generateRobotsTxt(baseUrl);
  const sitemapXml = generateSitemapXml(siteData, baseUrl);
  const llmsTxt = generateLlmsTxt(siteData, baseUrl);

  for (const targetDir of [PUBLIC_DIR, DIST_DIR]) {
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }
    fs.writeFileSync(path.join(targetDir, 'robots.txt'), robotsTxt, 'utf-8');
    fs.writeFileSync(path.join(targetDir, 'sitemap.xml'), sitemapXml, 'utf-8');
    fs.writeFileSync(path.join(targetDir, 'llms.txt'), llmsTxt, 'utf-8');
  }

  // 2. Ensure static /src/assets/images files referenced in JSON exist in dist/
  copyDirRecursive(ASSETS_IMAGES_SRC, ASSETS_IMAGES_DIST);

  // 3. Pre-render clean HTML files for every canonical route and book detail URL
  const distIndexPath = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(distIndexPath)) {
    throw new Error(`Cannot prerender: missing Vite output at ${distIndexPath}`);
  }
  const baseHtmlTemplate = fs.readFileSync(distIndexPath, 'utf-8');

  let renderedCount = 0;

  for (const route of [...ALL_SITE_ROUTES, ...LEGAL_ROUTES]) {
    const rendered = injectRouteSeoIntoHtml(baseHtmlTemplate, siteData, route.id, baseUrl, undefined, {
      embedSiteData: false,
    });
    const outPath =
      route.path === '/'
        ? distIndexPath
        : path.join(DIST_DIR, route.path.replace(/^\/+/, ''), 'index.html');
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, rendered, 'utf-8');
    renderedCount += 1;
  }

  for (const book of siteData.books) {
    const slug = getBookSlug(book);
    const rendered = injectRouteSeoIntoHtml(baseHtmlTemplate, siteData, 'books', baseUrl, book.id, {
      embedSiteData: false,
    });
    const outPath = path.join(DIST_DIR, 'books', slug, 'index.html');
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, rendered, 'utf-8');
    renderedCount += 1;
  }

  for (const post of siteData.blogPosts || []) {
    const slug = getBlogPostSlug(post);
    const rendered = injectRouteSeoIntoHtml(baseHtmlTemplate, siteData, 'blogs', baseUrl, undefined, {
      embedSiteData: false,
      focusedPostId: post.id,
    });
    const outPath = path.join(DIST_DIR, 'blogs', slug, 'index.html');
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, rendered, 'utf-8');
    renderedCount += 1;
  }

  console.log(
    `[prerender-seo] Generated robots.txt, sitemap.xml, llms.txt & ${renderedCount} pre-rendered routes for ${baseUrl}`
  );
}

run();
