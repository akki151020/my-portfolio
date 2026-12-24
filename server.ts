import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import express from 'express';
import { INITIAL_SITE_DATA } from './src/data/initialData.ts';
import type { SiteData } from './src/types/index.ts';
import {
  DEFAULT_SITE_URL,
  parsePathnamePage,
  parseBookSlugFromPath,
  parseBlogPostSlugFromPath,
  generateRobotsTxt,
  generateSitemapXml,
  generateLlmsTxt,
} from './src/utils/seoData.ts';
import { injectRouteSeoIntoHtml } from './src/utils/htmlSeo.ts';
import { isStudioWriteRequestAllowed } from './src/utils/editorAccess.ts';
import { parseRasterImageDataUrl } from './src/utils/imageUpload.ts';
import { normalizeAuthorKnowledgeFields } from './src/utils/authorData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);

function resolveProjectPath(...segments: string[]): string {
  const fromDir = path.join(__dirname, ...segments);
  if (fs.existsSync(fromDir)) return fromDir;
  return path.join(process.cwd(), ...segments);
}

const PROJECT_DATA_PATH = resolveProjectPath('src', 'data', 'siteContent.json');
const UPLOADS_DIR = resolveProjectPath('public', 'uploads');
const DATA_CACHE_PATH = '/tmp/author_site_data_v1.json';

function normalizeServerSiteData(parsed: Partial<SiteData>): SiteData {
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

function readSiteDataFile(filePath: string): SiteData | null {
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<SiteData>;
      if (parsed && parsed.author && Array.isArray(parsed.books)) {
        return normalizeServerSiteData(parsed);
      }
    }
  } catch {
    // ignore corrupt cache read
  }
  return null;
}

const PUBLIC_DIR = resolveProjectPath('public');
const INDEX_HTML_PATH = resolveProjectPath('index.html');

function writeFileIfChanged(filePath: string, nextContent: string): void {
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    if (fs.existsSync(filePath)) {
      const prevContent = fs.readFileSync(filePath, 'utf-8');
      if (prevContent === nextContent) return;
    }
    fs.writeFileSync(filePath, nextContent, 'utf-8');
  } catch {
    // ignore non-fatal / read-only filesystem errors
  }
}

function syncWorkspaceSeoFiles(data: SiteData): void {
  writeFileIfChanged(path.join(PUBLIC_DIR, 'robots.txt'), generateRobotsTxt(DEFAULT_SITE_URL));
  writeFileIfChanged(path.join(PUBLIC_DIR, 'sitemap.xml'), generateSitemapXml(data, DEFAULT_SITE_URL));
  writeFileIfChanged(path.join(PUBLIC_DIR, 'llms.txt'), generateLlmsTxt(data, DEFAULT_SITE_URL));

  try {
    if (fs.existsSync(INDEX_HTML_PATH)) {
      const rawIndex = fs.readFileSync(INDEX_HTML_PATH, 'utf-8');
      const syncedIndex = injectRouteSeoIntoHtml(
        rawIndex,
        data,
        'home',
        DEFAULT_SITE_URL,
        undefined,
        { embedSiteData: false }
      );
      if (syncedIndex !== rawIndex) {
        fs.writeFileSync(INDEX_HTML_PATH, syncedIndex, 'utf-8');
      }
    }
  } catch {
    // ignore non-fatal index sync errors
  }
}

function loadServerSiteData(): { data: SiteData; needsProjectSync: boolean } {
  const projectData = readSiteDataFile(PROJECT_DATA_PATH);
  const tmpData = readSiteDataFile(DATA_CACHE_PATH);

  if (projectData && tmpData) {
    if ((tmpData.updatedAt ?? 0) > (projectData.updatedAt ?? 0)) {
      return { data: tmpData, needsProjectSync: true };
    }
    return { data: projectData, needsProjectSync: false };
  }
  if (projectData) {
    return { data: projectData, needsProjectSync: false };
  }
  if (tmpData) {
    return { data: tmpData, needsProjectSync: true };
  }
  return { data: INITIAL_SITE_DATA, needsProjectSync: false };
}

function saveServerSiteData(data: SiteData): void {
  const serialized = JSON.stringify(data, null, 2);
  writeFileIfChanged(PROJECT_DATA_PATH, serialized);
  writeFileIfChanged(DATA_CACHE_PATH, serialized);
  syncWorkspaceSeoFiles(data);
}

function resolveBaseUrl(req: express.Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  const forwardedProto = req.get('x-forwarded-proto')?.split(',')[0]?.trim();
  const proto = forwardedProto || req.protocol || 'http';
  const host = req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`.replace(/\/+$/, '');
}

function sendCompressed(
  req: express.Request,
  res: express.Response,
  statusCode: number,
  contentType: string,
  body: string,
  cacheControl?: string
): void {
  res.status(statusCode);
  res.setHeader('Content-Type', contentType);
  if (cacheControl) {
    res.setHeader('Cache-Control', cacheControl);
  }
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  if (body.length > 1024 && /\bgzip\b/i.test(acceptEncoding)) {
    res.setHeader('Content-Encoding', 'gzip');
    res.setHeader('Vary', 'Accept-Encoding');
    res.send(gzipSync(Buffer.from(body, 'utf-8')));
    return;
  }
  res.send(body);
}

export async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);
  app.use((req, res, next) => {
    const reqHost = (req.get('x-forwarded-host') || req.get('host') || '')
      .split(',')[0]
      .trim()
      .toLowerCase()
      .replace(/:\d+$/, '');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    const isProdEnv = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
    const fwdProto = req.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
    if (isProdEnv || fwdProto === 'https') {
      res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
    }
    const isStudioPreviewHost =
      !reqHost ||
      reqHost === 'localhost' ||
      reqHost === '127.0.0.1' ||
      reqHost.endsWith('.run.app') ||
      reqHost.endsWith('.google.com') ||
      reqHost.endsWith('.googleusercontent.com');
    if (isProdEnv) {
      if (!isStudioPreviewHost) {
        res.setHeader('X-Frame-Options', 'SAMEORIGIN');
      }
      const frameAncestors = isStudioPreviewHost
        ? "frame-ancestors 'self' https://aistudio.google.com https://*.google.com;"
        : "frame-ancestors 'self';";
      res.setHeader(
        'Content-Security-Policy',
        `default-src 'self'; base-uri 'none'; object-src 'none'; ${frameAncestors} script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' https: data: blob:; connect-src 'self' https:; require-trusted-types-for 'script'; trusted-types schema-ld-json;`
      );
    }
    if (reqHost === 'abhishekmorkhade.in') {
      const rawUrl = req.originalUrl || '/';
      const qIndex = rawUrl.indexOf('?');
      const rawPath = qIndex >= 0 ? rawUrl.slice(0, qIndex) : rawUrl;
      const rawQs = qIndex >= 0 ? rawUrl.slice(qIndex) : '';
      const normalizedPath = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath;
      const cleanAlias = normalizedPath.replace(/^\/+|\/+$/g, '').toLowerCase();
      let target = `${normalizedPath || '/'}${rawQs}`;
      if (['contact', 'faq', 'education', 'parents', 'principles'].includes(cleanAlias)) {
        target = '/about';
      } else if (['press', 'media', 'media-kit', 'press-kit'].includes(cleanAlias)) {
        target = '/about#press-kit';
      } else if (cleanAlias === 'campaigns') {
        target = '/';
      } else if (['novellas', 'reviews', 'testimonials', 'extras'].includes(cleanAlias)) {
        target = '/books';
      } else if (['photos', 'activities'].includes(cleanAlias)) {
        target = '/gallery';
      } else if (cleanAlias === 'news') {
        target = '/blogs';
      }
      res.redirect(301, `${DEFAULT_SITE_URL}${target}`);
      return;
    }
    next();
  });
  app.use(express.json({ limit: '8mb' }));
  app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '30d' }));
  app.use('/src/assets', express.static(resolveProjectPath('src', 'assets'), { maxAge: '30d' }));

  app.get('/favicon.ico', (_req, res) => {
    const publicIco = resolveProjectPath('public', 'favicon.ico');
    if (fs.existsSync(publicIco)) {
      res.setHeader('Cache-Control', 'public, max-age=604800');
      res.sendFile(publicIco);
      return;
    }
    res.status(204).end();
  });

  const initialLoad = loadServerSiteData();
  let activeSiteData = initialLoad.data;
  if (initialLoad.needsProjectSync) {
    saveServerSiteData(activeSiteData);
  } else {
    syncWorkspaceSeoFiles(activeSiteData);
  }

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', author: activeSiteData.author.name });
  });

  app.get('/api/site-data', (req, res) => {
    sendCompressed(
      req,
      res,
      200,
      'application/json; charset=utf-8',
      JSON.stringify(activeSiteData),
      'no-cache'
    );
  });

  const distDir = resolveProjectPath('dist');
  const distHtmlPath = path.join(distDir, 'index.html');
  const isProd =
    (process.env.NODE_ENV === 'production' || process.env.VERCEL === '1') &&
    fs.existsSync(distHtmlPath);

  app.post('/api/upload-image', (req, res) => {
    const allowed = isStudioWriteRequestAllowed({
      host: req.get('x-forwarded-host') || req.get('host'),
      origin: req.get('origin'),
      referer: req.get('referer'),
      isProd,
    });
    if (!allowed) {
      res.status(403).json({ error: 'Image upload is only enabled inside AI Studio workspace.' });
      return;
    }

    const body = req.body as { dataUrl?: string } | null;
    const parsed = parseRasterImageDataUrl(body?.dataUrl || '');
    if (!parsed) {
      res.status(400).json({ error: 'Invalid or unsupported raster image file (max 5 MB PNG/JPG/WEBP/GIF).' });
      return;
    }

    try {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      const filename = `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${parsed.ext}`;
      fs.writeFileSync(path.join(UPLOADS_DIR, filename), parsed.buffer);
      res.json({ ok: true, url: `/uploads/${filename}` });
    } catch {
      res.status(500).json({ error: 'Failed to store uploaded image.' });
    }
  });

  app.post('/api/site-data', (req, res) => {
    const allowed = isStudioWriteRequestAllowed({
      host: req.get('x-forwarded-host') || req.get('host'),
      origin: req.get('origin'),
      referer: req.get('referer'),
      isProd,
    });
    if (!allowed) {
      res.status(403).json({ error: 'Site editing is only enabled inside AI Studio workspace.' });
      return;
    }

    const incoming = req.body as Partial<SiteData> | null;
    if (!incoming || !incoming.author || typeof incoming.author.name !== 'string' || !Array.isArray(incoming.books)) {
      res.status(400).json({ error: 'Invalid site data payload' });
      return;
    }
    const nextUpdatedAt = Math.max(
      Date.now(),
      typeof incoming.updatedAt === 'number' ? incoming.updatedAt : 0,
      (activeSiteData.updatedAt ?? 0) + 1
    );
    activeSiteData = normalizeServerSiteData({
      ...incoming,
      updatedAt: nextUpdatedAt,
    });
    saveServerSiteData(activeSiteData);
    res.json({ ok: true, updatedAt: activeSiteData.updatedAt });
  });

  app.post('/api/reviews', (req, res) => {
    const body = req.body as {
      bookId?: string;
      bookTitle?: string;
      authorName?: string;
      rating?: number;
      reviewTitle?: string;
      content?: string;
    } | null;

    if (!body || !body.bookId || !body.content || typeof body.rating !== 'number') {
      res.status(400).json({ error: 'Invalid review payload' });
      return;
    }

    const newReview = {
      id: 'rev-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
      bookId: String(body.bookId),
      bookTitle: String(body.bookTitle || ''),
      authorName: String(body.authorName || 'Anonymous Reader').trim() || 'Anonymous Reader',
      rating: Math.min(5, Math.max(1, Math.round(body.rating))),
      reviewTitle: body.reviewTitle ? String(body.reviewTitle).trim() : undefined,
      content: String(body.content).trim(),
      date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
      verifiedReader: true,
    };

    activeSiteData = {
      ...activeSiteData,
      reviews: [newReview, ...(activeSiteData.reviews || [])],
      updatedAt: Date.now(),
    };
    saveServerSiteData(activeSiteData);
    res.json({ ok: true, review: newReview, updatedAt: activeSiteData.updatedAt });
  });

  app.post('/api/newsletter', (req, res) => {
    const body = req.body as { email?: string } | null;
    const rawEmail = String(body?.email || '').trim().toLowerCase();
    if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }

    const subscribersPath = '/tmp/author_newsletter_v1.json';
    let list: Array<{ email: string; subscribedAt: string }> = [];
    try {
      if (fs.existsSync(subscribersPath)) {
        const parsed = JSON.parse(fs.readFileSync(subscribersPath, 'utf-8'));
        if (Array.isArray(parsed)) list = parsed;
      }
    } catch {
      list = [];
    }

    const alreadyExists = list.some((entry) => entry.email === rawEmail);
    if (!alreadyExists) {
      list.unshift({ email: rawEmail, subscribedAt: new Date().toISOString() });
      writeFileIfChanged(subscribersPath, JSON.stringify(list.slice(0, 5000), null, 2));
    }

    res.json({ ok: true, alreadySubscribed: alreadyExists });
  });

  app.post('/api/contact', (req, res) => {
    const body = req.body as {
      name?: string;
      email?: string;
      subject?: string;
      message?: string;
    } | null;

    const name = String(body?.name || '').trim();
    const email = String(body?.email || '').trim();
    const subject = String(body?.subject || 'general').trim();
    const message = String(body?.message || '').trim();

    if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message) {
      res.status(400).json({ error: 'Please complete your name, valid email, and message.' });
      return;
    }

    const inquiriesPath = '/tmp/author_inquiries_v1.json';
    let list: Array<{
      id: string;
      name: string;
      email: string;
      subject: string;
      message: string;
      submittedAt: string;
    }> = [];
    try {
      if (fs.existsSync(inquiriesPath)) {
        const parsed = JSON.parse(fs.readFileSync(inquiriesPath, 'utf-8'));
        if (Array.isArray(parsed)) list = parsed;
      }
    } catch {
      list = [];
    }

    const entry = {
      id: 'inq-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
      name: name.slice(0, 120),
      email: email.slice(0, 180),
      subject: subject.slice(0, 60),
      message: message.slice(0, 4000),
      submittedAt: new Date().toISOString(),
    };
    list.unshift(entry);
    writeFileIfChanged(inquiriesPath, JSON.stringify(list.slice(0, 1000), null, 2));

    res.json({ ok: true, id: entry.id });
  });

  app.get('/robots.txt', (req, res) => {
    const baseUrl = resolveBaseUrl(req);
    sendCompressed(req, res, 200, 'text/plain; charset=utf-8', generateRobotsTxt(baseUrl), 'public, max-age=3600');
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = resolveBaseUrl(req);
    sendCompressed(
      req,
      res,
      200,
      'application/xml; charset=utf-8',
      generateSitemapXml(activeSiteData, baseUrl),
      'public, max-age=3600'
    );
  });

  app.get('/llms.txt', (req, res) => {
    const baseUrl = resolveBaseUrl(req);
    sendCompressed(
      req,
      res,
      200,
      'text/plain; charset=utf-8',
      generateLlmsTxt(activeSiteData, baseUrl),
      'public, max-age=3600'
    );
  });

  const publicDir = resolveProjectPath('public');
  if (fs.existsSync(publicDir)) {
    app.use(express.static(publicDir, { index: false, redirect: false, maxAge: '7d' }));
  }

  let viteServer: Awaited<ReturnType<typeof import('vite')['createServer']>> | null = null;

  if (isProd) {
    app.use(
      express.static(distDir, {
        index: false,
        redirect: false,
        maxAge: '1y',
        immutable: true,
      })
    );
  } else {
    // Serve a clean WebSocket-free @vite/client implementation so style injection
    // works without attempting external HMR WebSocket connections when HMR is disabled.
    app.get('/@vite/client', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.send(`
export class ErrorOverlay extends HTMLElement {}
const noop = () => {};
export function createHotContext() {
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    invalidate: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export function injectQuery(id) {
  return id;
}
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
  } else {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
`);
    });

    const { createServer: createViteServer } = await import('vite');
    viteServer = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'custom',
    });
    app.use(viteServer.middlewares);
  }

  app.get('*', async (req, res, next) => {
    try {
      const reqPath = req.path || '/';
      if (reqPath.startsWith('/api/')) {
        next();
        return;
      }

      // Skip missing asset extensions instead of returning HTML
      if (/\.(js|css|map|png|jpg|jpeg|webp|gif|svg|ico|woff|woff2|ttf|json)$/i.test(reqPath)) {
        res.status(404).end();
        return;
      }

      // Normalize non-root trailing slashes via permanent 301 redirect
      if (reqPath.length > 1 && reqPath.endsWith('/')) {
        const qs = req.originalUrl.includes('?')
          ? req.originalUrl.slice(req.originalUrl.indexOf('?'))
          : '';
        res.redirect(301, `${reqPath.replace(/\/+$/, '')}${qs}`);
        return;
      }

      // Permanent 301 redirects for retired/legacy routes so search engines consolidate cleanly
      const cleanReqPath = reqPath.replace(/^\/+|\/+$/g, '').toLowerCase();
      if (['contact', 'faq', 'education', 'parents', 'principles'].includes(cleanReqPath)) {
        res.redirect(301, '/about');
        return;
      }
      if (['press', 'media', 'media-kit', 'press-kit'].includes(cleanReqPath)) {
        res.redirect(301, '/about#press-kit');
        return;
      }
      if (cleanReqPath === 'campaigns') {
        res.redirect(301, '/');
        return;
      }
      if (['novellas', 'reviews', 'testimonials', 'extras'].includes(cleanReqPath)) {
        res.redirect(301, '/books');
        return;
      }
      if (['photos', 'activities'].includes(cleanReqPath)) {
        res.redirect(301, '/gallery');
        return;
      }
      if (cleanReqPath === 'news') {
        res.redirect(301, '/blogs');
        return;
      }

      const templatePath = isProd ? distHtmlPath : resolveProjectPath('index.html');
      let template = fs.readFileSync(templatePath, 'utf-8');

      if (!isProd && viteServer) {
        template = await viteServer.transformIndexHtml(req.originalUrl, template);
      }

      const baseUrl = resolveBaseUrl(req);
      const activePage = parsePathnamePage(reqPath);
      const focusedBook = parseBookSlugFromPath(reqPath, activeSiteData.books);
      const focusedPost =
        activePage === 'blogs'
          ? parseBlogPostSlugFromPath(reqPath, activeSiteData.blogPosts || [])
          : undefined;
      const isKnownRoute =
        cleanReqPath === '' ||
        cleanReqPath === 'about' ||
        cleanReqPath === 'books' ||
        cleanReqPath === 'gallery' ||
        cleanReqPath === 'blogs' ||
        cleanReqPath === 'privacy' ||
        cleanReqPath === 'terms' ||
        Boolean(focusedBook) ||
        Boolean(focusedPost);

      const rawSearchQuery = typeof req.query?.q === 'string' ? req.query.q.trim() : undefined;
      if (
        rawSearchQuery !== undefined &&
        (rawSearchQuery === '' || /^\{?search_term_string\}?$/i.test(rawSearchQuery))
      ) {
        res.redirect(301, reqPath || '/');
        return;
      }

      const hasSearchQueryParam = Boolean(rawSearchQuery && rawSearchQuery.length > 0);

      const hasRuntimeOverrides = activeSiteData.updatedAt !== INITIAL_SITE_DATA.updatedAt;
      const renderedHtml = injectRouteSeoIntoHtml(
        template,
        activeSiteData,
        activePage,
        baseUrl,
        focusedBook?.id,
        {
          isNotFound: !isKnownRoute,
          noIndex: hasSearchQueryParam,
          embedSiteData: !isProd || hasRuntimeOverrides,
          focusedPostId: focusedPost?.id,
        }
      );

      if (!isKnownRoute) {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      } else if (hasSearchQueryParam) {
        res.setHeader('X-Robots-Tag', 'noindex, follow');
      }

      sendCompressed(
        req,
        res,
        isKnownRoute ? 200 : 404,
        'text/html; charset=utf-8',
        renderedHtml,
        isProd ? 'public, max-age=300, must-revalidate' : 'no-cache'
      );
    } catch (err) {
      if (viteServer && err instanceof Error) {
        viteServer.ssrFixStacktrace(err);
      }
      next(err);
    }
  });

  return app;
}

if (!process.env.VERCEL) {
  createApp().then((app) => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server listening on http://0.0.0.0:${PORT}`);
    });
  });
}
