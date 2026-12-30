import fs from 'node:fs';
import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

function splitReviewsDataPlugin(): Plugin {
  const rootDir = import.meta.dirname;
  const siteContentPath = path.resolve(rootDir, 'src/data/siteContent.json');

  return {
    name: 'split-reviews-data',
    enforce: 'pre',
    transform(_code, id, options) {
      if (options?.ssr) return null;
      const cleanId = id.split('?')[0].replace(/\\/g, '/');

      if (cleanId.endsWith('/src/data/initialData.ts')) {
        this.addWatchFile(siteContentPath);
        const parsed = JSON.parse(fs.readFileSync(siteContentPath, 'utf-8')) as Record<
          string,
          unknown
        >;
        const stripped = { ...parsed, reviews: [] };
        return {
          code: `export const INITIAL_SITE_DATA = ${JSON.stringify(stripped)};\n`,
          map: null,
        };
      }

      if (cleanId.endsWith('/src/data/reviewsChunk.ts')) {
        this.addWatchFile(siteContentPath);
        const parsed = JSON.parse(fs.readFileSync(siteContentPath, 'utf-8')) as {
          reviews?: unknown[];
        };
        const reviews = Array.isArray(parsed.reviews) ? parsed.reviews : [];
        return {
          code: `export const BUNDLED_REVIEWS = ${JSON.stringify(reviews)};\n`,
          map: null,
        };
      }

      return null;
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [splitReviewsDataPlugin(), react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
      dedupe: ['react', 'react-dom'],
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'lucide-react',
      ],
    },
    build: {
      sourcemap: true,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('react-dom') || id.includes('react/')) {
                return 'vendor-react';
              }
              if (id.includes('motion')) {
                return 'vendor-motion';
              }
              if (id.includes('lucide-react')) {
                return 'vendor-icons';
              }
            }
            return undefined;
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
