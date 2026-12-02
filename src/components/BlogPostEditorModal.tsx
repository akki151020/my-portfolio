import React, { useState } from 'react';
import { BlogPost } from '../types';
import { X, Save } from 'lucide-react';

interface BlogPostEditorModalProps {
  post: BlogPost;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updated: BlogPost) => void;
}

const CATEGORY_PRESETS = ['Cover Reveal', 'Release News', 'Writing Diary', 'Tour & Events', 'Book Clubs', 'General'];

export const BlogPostEditorModal: React.FC<BlogPostEditorModalProps> = ({
  post: initialPost,
  isOpen,
  onClose,
  onSave
}) => {
  const [formData, setFormData] = useState<BlogPost>({ ...initialPost });
  const [contentText, setContentText] = useState(initialPost.content.join('\n\n'));

  if (!isOpen) return null;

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
              Write author news, announcements, writing diaries, or tour dates.
            </p>
          </div>
          <button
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
                placeholder="e.g. Ali Hazelwood"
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
              rows={8}
              required
              value={contentText}
              onChange={(e) => setContentText(e.target.value)}
              placeholder="Draft your complete article here..."
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 font-sans leading-relaxed"
            />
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
