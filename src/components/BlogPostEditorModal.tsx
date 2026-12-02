import React, { useState } from 'react';
import { BlogPost, BlogBacklink, Book } from '../types';
import { X, Save, Plus, Trash2 } from 'lucide-react';

interface BlogPostEditorModalProps {
  post: BlogPost;
  books?: Book[];
  isOpen: boolean;
  onClose: () => void;
  onSave: (updated: BlogPost) => void;
}

const CATEGORY_PRESETS = ['Book Guide', 'Synopsis', 'Cover Reveal', 'Release News', 'Writing Diary', 'Tour & Events', 'Book Clubs', 'General'];

export const BlogPostEditorModal: React.FC<BlogPostEditorModalProps> = ({
  post: initialPost,
  books = [],
  isOpen,
  onClose,
  onSave,
}) => {
  const [formData, setFormData] = useState<BlogPost>({
    ...initialPost,
    relatedBookIds: initialPost.relatedBookIds || [],
    backlinks: initialPost.backlinks || [],
  });
  const [contentText, setContentText] = useState(initialPost.content.join('\n\n'));
  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');

  if (!isOpen) return null;

  const toggleBookLink = (bookId: string) => {
    const current = formData.relatedBookIds || [];
    const next = current.includes(bookId)
      ? current.filter((id) => id !== bookId)
      : [...current, bookId];
    setFormData({ ...formData, relatedBookIds: next });
  };

  const handleAddBacklink = () => {
    if (!newLinkLabel.trim() || !newLinkUrl.trim()) return;
    const newItem: BlogBacklink = {
      id: `bl-${Date.now()}`,
      label: newLinkLabel.trim(),
      url: newLinkUrl.trim(),
      kind: 'authority',
    };
    setFormData({
      ...formData,
      backlinks: [...(formData.backlinks || []), newItem],
    });
    setNewLinkLabel('');
    setNewLinkUrl('');
  };

  const handleRemoveBacklink = (index: number) => {
    setFormData({
      ...formData,
      backlinks: (formData.backlinks || []).filter((_, i) => i !== index),
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanParagraphs = contentText
      .split('\n\n')
      .map((p) => p.trim())
      .filter(Boolean);

    const updated: BlogPost = {
      ...formData,
      content: cleanParagraphs.length > 0 ? cleanParagraphs : ['No content provided.'],
    };
    onSave(updated);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-white w-full max-w-2xl rounded-xl shadow-2xl overflow-hidden my-6 border border-stone-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 bg-stone-50">
          <div>
            <h3 className="text-base font-bold font-editorial text-stone-900">
              {formData.title ? `Edit Post: ${formData.title}` : 'Create New Blog Post'}
            </h3>
            <p className="text-xs text-stone-500">
              Connect books, reader reviews, and official SEO backlinks to this post.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 max-h-[75vh] overflow-y-auto space-y-4 text-xs">
          <div>
            <label className="block font-medium text-stone-700 mb-1">Post Title *</label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g. Title & Cover Reveal Announcement!"
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-stone-700 mb-1">Category *</label>
              <input
                type="text"
                list="category-suggestions"
                required
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400"
              />
              <datalist id="category-suggestions">
                {CATEGORY_PRESETS.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block font-medium text-stone-700 mb-1">Date</label>
              <input
                type="text"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                placeholder="e.g. November 6, 2026"
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400"
              />
            </div>
            <div>
              <label className="block font-medium text-stone-700 mb-1">Author Byline</label>
              <input
                type="text"
                value={formData.authorByline}
                onChange={(e) => setFormData({ ...formData, authorByline: e.target.value })}
                placeholder="e.g. Abhishek Morkhade"
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-stone-400"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-stone-700 mb-1">Estimated Read Time</label>
            <input
              type="text"
              value={formData.readTime}
              onChange={(e) => setFormData({ ...formData, readTime: e.target.value })}
              placeholder="e.g. 4 min read"
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900"
            />
          </div>

          <div>
            <label className="block font-medium text-stone-700 mb-1">Summary / Excerpt *</label>
            <textarea
              rows={2}
              required
              value={formData.excerpt}
              onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
              placeholder="A brief teaser appearing on the blog list cards..."
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900"
            />
          </div>

          <div>
            <label className="block font-medium text-stone-700 mb-1">
              Full Post Content (Separate paragraphs with double Enter) *
            </label>
            <textarea
              rows={6}
              required
              value={contentText}
              onChange={(e) => setContentText(e.target.value)}
              placeholder="Draft your complete article here..."
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 font-sans leading-relaxed"
            />
          </div>

          {/* Connected Books Selector */}
          {books.length > 0 && (
            <div className="pt-2 border-t border-stone-200 space-y-2">
              <label className="block font-medium text-stone-700">
                Connected Books &amp; Reviews Showcase (Select up to 3 featured books)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {books.map((book) => {
                  const checked = (formData.relatedBookIds || []).includes(book.id);
                  return (
                    <label
                      key={book.id}
                      className={`flex items-center gap-2 px-3 py-2 border rounded-lg cursor-pointer ${
                        checked
                          ? 'bg-stone-900 text-white border-stone-900'
                          : 'bg-stone-50 text-stone-800 border-stone-200'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleBookLink(book.id)}
                        className="accent-stone-900"
                      />
                      <span className="truncate font-medium">{book.title.trim()}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Custom Backlinks */}
          <div className="pt-2 border-t border-stone-200 space-y-2">
            <label className="block font-medium text-stone-700">
              Verified External Backlinks (Amazon, Goodreads, Publisher, Reviews)
            </label>
            <div className="space-y-1.5">
              {(formData.backlinks || []).map((bl, idx) => (
                <div
                  key={bl.id || idx}
                  className="flex items-center justify-between gap-2 px-3 py-1.5 bg-stone-50 border border-stone-200 rounded-lg"
                >
                  <div className="min-w-0 flex-1 truncate">
                    <span className="font-semibold text-stone-900">{bl.label}</span>
                    <span className="text-stone-400 mx-1.5">→</span>
                    <span className="text-stone-600">{bl.url}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveBacklink(idx)}
                    className="p-1 text-stone-400 hover:text-red-600 cursor-pointer"
                    title="Remove backlink"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              <input
                type="text"
                value={newLinkLabel}
                onChange={(e) => setNewLinkLabel(e.target.value)}
                placeholder="Link label (e.g. Amazon India)"
                className="sm:col-span-2 px-3 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-stone-900"
              />
              <input
                type="url"
                value={newLinkUrl}
                onChange={(e) => setNewLinkUrl(e.target.value)}
                placeholder="https://..."
                className="sm:col-span-2 px-3 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-stone-900"
              />
              <button
                type="button"
                onClick={handleAddBacklink}
                className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-stone-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-stone-200 text-stone-700 rounded-lg hover:bg-stone-50 font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-stone-900 text-white rounded-lg hover:bg-stone-800 font-semibold flex items-center gap-1.5 shadow-xs"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Post</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
