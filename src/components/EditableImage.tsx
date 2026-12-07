import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Camera, Link2, Upload, X, Check } from 'lucide-react';
import {
  validateAndNormalizeImageUrl,
  resolveImageSrc,
  optimizeImageDeliveryUrl,
  buildResponsiveImageSrcSet,
} from '../utils/imageUpload';

export interface ImageSaveMetadata {
  url: string;
  fileName?: string;
  mimeType?: string;
  lastModified?: number;
}

interface EditableImageProps {
  src: string;
  fallbackSrc: string;
  alt: string;
  isEditMode: boolean;
  onSave: (nextUrl: string) => void;
  onSaveMetadata?: (meta: ImageSaveMetadata) => void;
  onReaderClick?: () => void;
  className?: string;
  containerClassName?: string;
  referrerPolicy?: React.HTMLAttributeReferrerPolicy;
  itemProp?: string;
  label?: string;
  loading?: 'eager' | 'lazy';
  decoding?: 'sync' | 'async' | 'auto';
  fetchPriority?: 'high' | 'low' | 'auto';
  targetWidth?: number;
  responsiveWidths?: number[];
  sizes?: string;
  width?: number;
  height?: number;
  imageQuality?: number;
}

export const EditableImage: React.FC<EditableImageProps> = ({
  src,
  fallbackSrc,
  alt,
  isEditMode,
  onSave,
  onSaveMetadata,
  onReaderClick,
  className = 'w-full h-full object-cover',
  containerClassName = 'w-full h-full',
  referrerPolicy = 'no-referrer',
  itemProp,
  label = 'Image',
  loading = 'lazy',
  decoding = 'async',
  fetchPriority,
  targetWidth,
  responsiveWidths,
  sizes,
  width,
  height,
  imageQuality,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [urlDraft, setUrlDraft] = useState(src);
  const [errorMsg, setErrorMsg] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setUrlDraft(src);
  }, [src]);

  useEffect(() => {
    if (!isEditMode && isModalOpen) {
      setIsModalOpen(false);
    }
  }, [isEditMode, isModalOpen]);

  const activeSrc = resolveImageSrc(src, fallbackSrc);
  const safeFallback = resolveImageSrc(fallbackSrc);
  const previewSrc = resolveImageSrc(urlDraft, activeSrc);
  const deliveredSrc =
    activeSrc && targetWidth
      ? optimizeImageDeliveryUrl(activeSrc, targetWidth, { quality: imageQuality })
      : activeSrc;
  const deliveredSrcSet =
    activeSrc && responsiveWidths
      ? buildResponsiveImageSrcSet(activeSrc, responsiveWidths, { quality: imageQuality })
      : undefined;

  if (!isEditMode) {
    return (
      <div onClick={onReaderClick} className={containerClassName}>
        {deliveredSrc && (
          <img
            itemProp={itemProp}
            src={deliveredSrc}
            srcSet={deliveredSrcSet}
            sizes={deliveredSrcSet ? sizes : undefined}
            width={width}
            height={height}
            alt={alt}
            loading={loading}
            decoding={decoding}
            fetchPriority={fetchPriority}
            referrerPolicy={referrerPolicy}
            onError={(e) => {
              e.currentTarget.removeAttribute('srcset');
              if (safeFallback && e.currentTarget.getAttribute('src') !== safeFallback) {
                e.currentTarget.src = safeFallback;
              }
            }}
            className={className}
          />
        )}
      </div>
    );
  }

  const openEditor = (e: React.MouseEvent | React.KeyboardEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setUrlDraft(src || '');
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'].includes(file.type)) {
      setErrorMsg('Please select a PNG, JPG, WEBP, or GIF image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Please choose an image smaller than 5 MB.');
      return;
    }

    setErrorMsg('');
    setIsUploading(true);

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/upload-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      });

      if (res.ok) {
        const json = (await res.json()) as { url?: string };
        if (json.url) {
          setUrlDraft(json.url);
          onSave(json.url);
          onSaveMetadata?.({
            url: json.url,
            fileName: file.name,
            mimeType: file.type,
            lastModified: file.lastModified,
          });
          setIsModalOpen(false);
          return;
        }
      }

      // Fallback if upload endpoint unavailable: persist directly if reasonably sized
      const check = validateAndNormalizeImageUrl(dataUrl);
      if (check.valid) {
        setUrlDraft(check.url);
        onSave(check.url);
        onSaveMetadata?.({
          url: check.url,
          fileName: file.name,
          mimeType: file.type,
          lastModified: file.lastModified,
        });
        setIsModalOpen(false);
      } else {
        setErrorMsg(check.error || 'Could not upload image.');
      }
    } catch {
      setErrorMsg('Could not process selected image file.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSaveUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateAndNormalizeImageUrl(urlDraft);
    if (!check.valid) {
      setErrorMsg(check.error || 'Invalid image URL.');
      return;
    }
    setErrorMsg('');
    onSave(check.url);
    onSaveMetadata?.({ url: check.url });
    setIsModalOpen(false);
  };

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onClick={openEditor}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            openEditor(e);
          }
        }}
        data-editable-image="true"
        aria-label={`Change ${label}`}
        title="Click to upload an image or paste an image link"
        className={`${containerClassName} relative group/img cursor-pointer outline-1 outline-dashed outline-stone-300/90 hover:outline-amber-600`}
      >
        {deliveredSrc && (
          <img
            itemProp={itemProp}
            src={deliveredSrc}
            srcSet={deliveredSrcSet}
            sizes={deliveredSrcSet ? sizes : undefined}
            width={width}
            height={height}
            alt={alt}
            loading={loading}
            decoding={decoding}
            fetchPriority={fetchPriority}
            referrerPolicy={referrerPolicy}
            onError={(e) => {
              e.currentTarget.removeAttribute('srcset');
              if (safeFallback && e.currentTarget.getAttribute('src') !== safeFallback) {
                e.currentTarget.src = safeFallback;
              }
            }}
            className={className}
          />
        )}
        <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-2 py-1 bg-stone-900/85 group-hover/img:bg-stone-900 text-white text-[10px] font-medium tracking-wide shadow-xs pointer-events-none">
          <Camera className="w-3 h-3" />
          <span>Edit Image</span>
        </span>
      </div>

      {isModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={(e) => {
              e.stopPropagation();
              setIsModalOpen(false);
            }}
            role="dialog"
            aria-modal="true"
            aria-label={`Edit ${label}`}
          >
            <div
              className="bg-white w-full max-w-md border border-stone-200 shadow-2xl p-6 space-y-5 text-left"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <h3 className="font-editorial text-lg text-stone-900">Change {label}</h3>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 text-stone-600 hover:text-stone-900 cursor-pointer"
                  aria-label="Close image editor"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Live Image Preview */}
              <div className="aspect-16/10 w-full bg-stone-100 border border-stone-200 overflow-hidden flex items-center justify-center">
                {previewSrc && (
                  <img
                    src={previewSrc}
                    alt="Preview"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      if (safeFallback && e.currentTarget.getAttribute('src') !== safeFallback) {
                        e.currentTarget.src = safeFallback;
                      }
                    }}
                    className="max-h-full max-w-full object-contain"
                  />
                )}
              </div>

              {/* Option 1: Upload from Device */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-stone-700">
                  Upload Image File (PNG, JPG, WEBP, GIF)
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleFileSelected}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-2.5 px-3 border border-dashed border-stone-300 hover:border-stone-900 bg-stone-50 hover:bg-stone-100 text-stone-800 text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isUploading ? 'Uploading image...' : 'Choose Image From Device'}</span>
                </button>
              </div>

              {/* Option 2: Paste Image Link */}
              <form onSubmit={handleSaveUrl} className="space-y-3 pt-2 border-t border-stone-100">
                <div>
                  <label
                    htmlFor="editable-image-url-input"
                    className="block text-xs font-medium text-stone-700 mb-1"
                  >
                    Or Paste Image Link (URL)
                  </label>
                  <div className="relative">
                    <Link2 className="w-3.5 h-3.5 text-stone-600 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="editable-image-url-input"
                      type="text"
                      value={urlDraft}
                      onChange={(e) => {
                        setUrlDraft(e.target.value);
                        if (errorMsg) setErrorMsg('');
                      }}
                      placeholder="https://example.com/photo.jpg"
                      className="w-full pl-8 pr-3 py-2 bg-stone-50 border border-stone-200 text-stone-900 text-xs font-mono focus:outline-hidden focus:border-stone-900"
                    />
                  </div>
                  {errorMsg && <p className="text-xs text-red-600 mt-1">{errorMsg}</p>}
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-1.5 border border-stone-200 text-stone-600 hover:text-stone-900 text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-stone-900 text-white hover:bg-stone-800 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save Image</span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
