import React, { useState } from 'react';
import { SiteData, AuthorProfile } from '../types';
import {
  ALL_SITE_ROUTES,
  analyzeSeoHealth,
  generateSchemaGraph,
  getSeoMetadata,
} from '../utils/seoData';
import {
  CheckCircle2,
  AlertCircle,
  Globe,
  Search,
  Smartphone,
  Monitor,
  Copy,
  Check,
  Sparkles,
  FileCode2,
} from 'lucide-react';
import { KnowledgePanelWorkbench } from './KnowledgePanelWorkbench';

interface SEOInspectorProps {
  siteData: SiteData;
  onUpdateAuthor: (updates: Partial<AuthorProfile>) => void;
}

export const SEOInspector: React.FC<SEOInspectorProps> = ({
  siteData,
  onUpdateAuthor,
}) => {
  const [devicePreview, setDevicePreview] = useState<'desktop' | 'mobile'>('desktop');
  const [copiedSchema, setCopiedSchema] = useState(false);
  const health = analyzeSeoHealth(siteData);
  const meta = getSeoMetadata(siteData, 'home');
  const currentTheme = siteData.author.themePreset || 'editorial';

  const themeOptions = [
    {
      id: 'editorial' as const,
      name: 'Editorial Monograph',
      tag: 'Recommended for Google & SEO',
      isRecommended: true,
      contrast: '15.8:1 (WCAG AAA)',
      bgPreview: 'bg-[#FAF9F5]',
      borderPreview: 'border-amber-900/30',
      description:
        'Warm archival paper with soot black typography and warm umber accents. Highest reading retention, zero visual clutter, and maximum Google accessibility score.',
    },
    {
      id: 'contemporary' as const,
      name: 'Modern Minimalist',
      tag: 'Clean & Stark',
      isRecommended: false,
      contrast: '14.2:1 (WCAG AAA)',
      bgPreview: 'bg-white',
      borderPreview: 'border-stone-300',
      description:
        'Crisp pure white canvas with neutral charcoal text. Minimal, direct, and distraction-free layout.',
    },
    {
      id: 'parchment' as const,
      name: 'Warm Parchment & Espresso',
      tag: 'Classic Bookish',
      isRecommended: false,
      contrast: '13.9:1 (WCAG AAA)',
      bgPreview: 'bg-[#FDFBF7]',
      borderPreview: 'border-amber-200',
      description:
        'Soft cream tones inspired by traditional printed trade paperbacks with deep espresso ink.',
    },
  ];

  const handleCopySchema = () => {
    const json = JSON.stringify(generateSchemaGraph(siteData), null, 2);
    navigator.clipboard.writeText(json);
    setCopiedSchema(true);
    setTimeout(() => setCopiedSchema(false), 2000);
  };

  return (
    <div className="space-y-6 text-xs text-stone-700">
      {/* Interactive Knowledge Panel Claim & Free Catalog Workbench */}
      <KnowledgePanelWorkbench siteData={siteData} onUpdateAuthor={onUpdateAuthor} />

      {/* Theme Analysis & Selection Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-bold text-stone-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-800" />
            <span>Theme Analysis for Google &amp; SEO</span>
          </h4>
          <span className="text-[10px] text-stone-500 font-medium">3 Analyzed Presets</span>
        </div>
        <p className="text-stone-500 text-[11px] leading-relaxed">
          Search engine crawlers and users reward high contrast ratios, semantic readability, and
          fast-loading layouts. Choose from our tested themes:
        </p>

        <div className="space-y-2.5">
          {themeOptions.map((opt) => {
            const isSelected = currentTheme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateAuthor({ themePreset: opt.id })}
                className={`w-full text-left p-3.5 border cursor-pointer transition-colors ${
                  isSelected
                    ? 'border-stone-900 bg-stone-50/90'
                    : 'border-stone-200 bg-white hover:border-stone-400'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5 gap-2">
                  <span className="font-semibold text-stone-900">
                    {opt.name}
                    {opt.isRecommended && (
                      <span className="font-normal text-amber-900"> · Best for Google</span>
                    )}
                  </span>
                  <span className="text-[10px] font-mono tabular-nums text-stone-500">
                    {opt.contrast}
                  </span>
                </div>
                <p className="text-[11px] text-stone-600 leading-relaxed mb-2">{opt.description}</p>
                <div className="flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-block w-4 h-4 border ${opt.bgPreview} ${opt.borderPreview}`}
                    />
                    <span className="text-stone-500">{opt.tag}</span>
                  </div>
                  <span className={`font-semibold ${isSelected ? 'text-stone-900' : 'text-stone-500'}`}>
                    {isSelected ? '✓ Active Theme' : 'Click to Apply'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Google SEO & Crawler Readiness Score */}
      <div className="p-4 bg-stone-50 border border-stone-200 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-stone-900" />
            <span className="font-bold uppercase tracking-wider text-[11px] text-stone-900">
              Crawler &amp; Knowledge Panel Score
            </span>
          </div>
          <span className="font-mono tabular-nums font-bold text-sm text-stone-900">
            {health.score}%
          </span>
        </div>

        <div className="w-full bg-stone-200 h-1.5 overflow-hidden">
          <div
            className="bg-stone-900 h-1.5 transition-all duration-500"
            style={{ width: `${health.score}%` }}
          />
        </div>

        <div className="space-y-1.5 pt-1">
          {health.checks.map((chk, i) => (
            <div key={i} className="flex items-start gap-2 text-[11px]">
              {chk.passed ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
              )}
              <div>
                <span className="font-medium text-stone-800">{chk.name}: </span>
                <span className="text-stone-500">{chk.impact}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Crawlable Pages & Endpoints */}
      <div className="p-4 bg-white border border-stone-200 space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-bold uppercase tracking-wider text-[11px] text-stone-900 flex items-center gap-1.5">
            <FileCode2 className="w-3.5 h-3.5 text-stone-600" />
            <span>Crawler Endpoints &amp; Indexed URLs ({ALL_SITE_ROUTES.length})</span>
          </span>
        </div>
        <div className="flex flex-wrap gap-2 text-[11px]">
          <a
            href="/sitemap.xml"
            className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-900 font-mono"
          >
            /sitemap.xml
          </a>
          <a
            href="/robots.txt"
            className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-900 font-mono"
          >
            /robots.txt
          </a>
          <a
            href="/llms.txt"
            className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-900 font-mono"
          >
            /llms.txt
          </a>
        </div>
        <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px]">
          {ALL_SITE_ROUTES.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between px-2 py-1 bg-stone-50 border border-stone-100"
            >
              <span className="font-mono text-stone-800">{r.path}</span>
              <span className="text-[10px] font-mono tabular-nums text-stone-500">p:{r.priority}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Google Search Result (SERP) Preview Simulator */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-bold uppercase tracking-wider text-[11px] text-stone-900 flex items-center gap-1.5">
            <Search className="w-3.5 h-3.5 text-stone-500" />
            <span>Google Search Snippet Simulator</span>
          </span>

          <div className="flex items-center gap-1 bg-stone-100 p-0.5 text-[10px]">
            <button
              type="button"
              onClick={() => setDevicePreview('desktop')}
              className={`px-2 py-0.5 flex items-center gap-1 cursor-pointer ${
                devicePreview === 'desktop'
                  ? 'bg-white text-stone-900 font-semibold'
                  : 'text-stone-500'
              }`}
            >
              <Monitor className="w-3 h-3" />
              <span>Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setDevicePreview('mobile')}
              className={`px-2 py-0.5 flex items-center gap-1 cursor-pointer ${
                devicePreview === 'mobile'
                  ? 'bg-white text-stone-900 font-semibold'
                  : 'text-stone-500'
              }`}
            >
              <Smartphone className="w-3 h-3" />
              <span>Mobile</span>
            </button>
          </div>
        </div>

        <div className="p-4 bg-white border border-stone-200 space-y-1 font-sans">
          <div className="flex items-center gap-1.5 text-[11px] text-stone-600">
            <span className="w-4 h-4 border border-stone-200 bg-stone-100 text-[9px] flex items-center justify-center font-bold">
              {siteData.author.name[0]}
            </span>
            <span className="text-stone-800 font-medium">www.abhishekmorkhade.in</span>
            <span className="text-stone-400">› books › about</span>
          </div>

          <p className="text-blue-700 hover:underline cursor-pointer text-sm font-normal line-clamp-1">
            {meta.title}
          </p>

          <p className="text-stone-600 text-[11px] leading-relaxed line-clamp-2">
            {meta.description}
          </p>

          <div className="pt-2 flex items-center gap-3 text-[10px] text-stone-400 border-t border-stone-100">
            <span>Title: {meta.title.length} chars</span>
            <span>·</span>
            <span>Description: {meta.description.length} chars</span>
          </div>
        </div>
      </div>

      {/* Structured Schema.org Action */}
      <div className="pt-2 flex items-center justify-between border-t border-stone-100">
        <div>
          <p className="font-semibold text-stone-800 text-[11px]">Schema.org JSON-LD Graph</p>
          <p className="text-stone-400 text-[10px]">
            Person (Education, Parents &amp; Photos), ProfilePage, ImageGallery, WebSite, Books, Publisher &amp; Reviews
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopySchema}
          className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          {copiedSchema ? (
            <Check className="w-3.5 h-3.5 text-stone-900" />
          ) : (
            <Copy className="w-3.5 h-3.5 text-stone-500" />
          )}
          <span>{copiedSchema ? 'Copied' : 'Copy Schema'}</span>
        </button>
      </div>
    </div>
  );
};
