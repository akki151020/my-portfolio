import React, { useState } from 'react';
import { BlogPost, BlogComment } from '../types';
import { Plus, Edit, Trash2, ArrowRight, X, Send, CheckCircle2 } from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';
import { EditableText } from './EditableText';

interface BlogSectionProps {
  posts: BlogPost[];
  isEditMode: boolean;
  onAddPost: () => void;
  onEditPost: (post: BlogPost) => void;
  onSavePost?: (post: BlogPost) => void;
  onDeletePost: (postId: string) => void;
  onAddComment: (postId: string, comment: { author: string; content: string }) => void;
  onDeleteComment?: (postId: string, commentId: string) => void;
  pageCopy?: Record<string, string>;
  onUpdatePageCopy?: (key: string, value: string) => void;
  isStandalonePage?: boolean;
}

export const BlogSection: React.FC<BlogSectionProps> = ({
  posts,
  isEditMode,
  onAddPost,
  onEditPost,
  onSavePost,
  onDeletePost,
  onAddComment,
  onDeleteComment,
  pageCopy = {},
  onUpdatePageCopy,
  isStandalonePage = false,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeReadingPost, setActiveReadingPost] = useState<BlogPost | null>(null);
  const [deletingPost, setDeletingPost] = useState<BlogPost | null>(null);

  const [commentAuthor, setCommentAuthor] = useState('');
  const [commentContent, setCommentContent] = useState('');
  const [commentSuccess, setCommentSuccess] = useState(false);

  const categories = ['all', ...Array.from(new Set(posts.map((p) => p.category)))];

  const filteredPosts =
    selectedCategory === 'all' ? posts : posts.filter((p) => p.category === selectedCategory);

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReadingPost || !commentContent.trim()) return;

    onAddComment(activeReadingPost.id, {
      author: commentAuthor.trim() || 'Romance Reader',
      content: commentContent.trim(),
    });

    const newComment: BlogComment = {
      id: 'comment-' + Date.now(),
      author: commentAuthor.trim() || 'Romance Reader',
      date: 'Just now',
      content: commentContent.trim(),
    };
    setActiveReadingPost({
      ...activeReadingPost,
      comments: [newComment, ...activeReadingPost.comments],
    });

    setCommentAuthor('');
    setCommentContent('');
    setCommentSuccess(true);
    setTimeout(() => setCommentSuccess(false), 3000);
  };

  return (
    <section
      id="news"
      className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto"
    >
      <div className="space-y-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200/80 pb-6">
          <div>
            <EditableText
              value={pageCopy.blogsKicker || 'Journal & Blogs'}
              onSave={(next) => onUpdatePageCopy?.('blogsKicker', next)}
              isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
              as="span"
              className="text-xs uppercase tracking-[0.2em] font-medium text-stone-400 inline-block"
              ariaLabel="Blogs kicker"
            />
            <EditableText
              value={pageCopy.blogsHeading || 'From the Writing Desk'}
              onSave={(next) => onUpdatePageCopy?.('blogsHeading', next)}
              isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
              as={isStandalonePage ? 'h1' : 'h2'}
              className="font-editorial text-3xl sm:text-4xl text-stone-900 font-normal mt-1"
              ariaLabel="Blogs heading"
            />
          </div>

          {isEditMode && (
            <button
              type="button"
              onClick={onAddPost}
              className="self-start sm:self-auto px-4 py-2 bg-stone-900 text-white hover:bg-stone-800 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Blog Post</span>
            </button>
          )}
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-6 text-xs uppercase tracking-wider font-medium text-stone-400">
          {categories.map((cat) =>
            cat === 'all' && isEditMode && onUpdatePageCopy ? (
              <div
                key={cat}
                className={`py-1 transition-colors border-b inline-flex items-center gap-1.5 ${
                  selectedCategory === cat
                    ? 'border-stone-900 text-stone-900 font-semibold'
                    : 'border-transparent'
                }`}
              >
                <EditableText
                  value={pageCopy.blogsAllTabLabel || 'All Entries'}
                  onSave={(next) => onUpdatePageCopy('blogsAllTabLabel', next)}
                  isEditMode={true}
                  as="span"
                  ariaLabel="All blog entries tab label"
                />
                <button
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  aria-label="Filter all blog entries"
                  className="text-[10px] text-stone-400 hover:text-stone-900 cursor-pointer"
                >
                  ({posts.length})
                </button>
              </div>
            ) : (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`py-1 transition-colors cursor-pointer border-b ${
                  selectedCategory === cat
                    ? 'border-stone-900 text-stone-900 font-semibold'
                    : 'border-transparent hover:text-stone-700'
                }`}
              >
                {cat === 'all' ? pageCopy.blogsAllTabLabel || 'All Entries' : cat}
              </button>
            )
          )}
        </div>

        {/* Articles List */}
        <div className="divide-y divide-stone-200/70">
          {filteredPosts.map((post) => (
            <article
              key={post.id}
              className="py-8 group relative flex flex-col md:flex-row md:items-baseline justify-between gap-4"
            >
              <div className="space-y-2 max-w-2xl">
                <div className="text-[11px] uppercase tracking-wider text-stone-400 font-medium flex flex-wrap items-center gap-1.5">
                  <EditableText
                    value={post.date}
                    onSave={(next) => onSavePost?.({ ...post, date: next })}
                    isEditMode={isEditMode && Boolean(onSavePost)}
                    as="span"
                    ariaLabel="Blog post date"
                  />
                  <span className="text-stone-300" aria-hidden="true">·</span>
                  <EditableText
                    value={post.category}
                    onSave={(next) => onSavePost?.({ ...post, category: next })}
                    isEditMode={isEditMode && Boolean(onSavePost)}
                    as="span"
                    ariaLabel="Blog post category"
                  />
                  <span className="text-stone-300" aria-hidden="true">·</span>
                  <EditableText
                    value={post.readTime}
                    onSave={(next) => onSavePost?.({ ...post, readTime: next })}
                    isEditMode={isEditMode && Boolean(onSavePost)}
                    as="span"
                    ariaLabel="Blog post read time"
                  />
                </div>

                {isEditMode && onSavePost ? (
                  <EditableText
                    value={post.title}
                    onSave={(next) => onSavePost({ ...post, title: next })}
                    isEditMode={isEditMode}
                    as={isStandalonePage ? 'h2' : 'h3'}
                    className="font-editorial text-xl sm:text-2xl text-stone-900 leading-snug"
                    ariaLabel="Blog post title"
                  />
                ) : isStandalonePage ? (
                  <h2 className="font-editorial text-xl sm:text-2xl text-stone-900 leading-snug">
                    <button
                      type="button"
                      onClick={() => setActiveReadingPost(post)}
                      className="text-left group-hover:text-stone-600 transition-colors cursor-pointer"
                    >
                      {post.title}
                    </button>
                  </h2>
                ) : (
                  <h3 className="font-editorial text-xl sm:text-2xl text-stone-900 leading-snug">
                    <button
                      type="button"
                      onClick={() => setActiveReadingPost(post)}
                      className="text-left group-hover:text-stone-600 transition-colors cursor-pointer"
                    >
                      {post.title}
                    </button>
                  </h3>
                )}

                <EditableText
                  value={post.excerpt}
                  onSave={(next) => onSavePost?.({ ...post, excerpt: next })}
                  isEditMode={isEditMode && Boolean(onSavePost)}
                  multiline
                  as="p"
                  className="text-xs sm:text-sm text-stone-600 leading-relaxed pt-1"
                  ariaLabel="Blog post excerpt"
                />

                <div className="pt-2 flex items-center gap-4 text-xs">
                  {isEditMode && onUpdatePageCopy ? (
                    <div className="text-stone-900 font-medium inline-flex items-center gap-1.5">
                      <EditableText
                        value={pageCopy.blogsReadMoreLabel || 'Read entry'}
                        onSave={(next) => onUpdatePageCopy('blogsReadMoreLabel', next)}
                        isEditMode={true}
                        as="span"
                        ariaLabel="Read blog entry label"
                      />
                      <button
                        type="button"
                        onClick={() => setActiveReadingPost(post)}
                        aria-label={`Open ${post.title}`}
                        className="p-0.5 text-stone-600 hover:text-stone-950 cursor-pointer"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveReadingPost(post)}
                      className="text-stone-900 hover:text-stone-500 font-medium underline underline-offset-4 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>{pageCopy.blogsReadMoreLabel || 'Read entry'}</span>
                      <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  )}
                  <span className="text-stone-400 text-[11px]">
                    {post.comments?.length || 0} comments
                  </span>
                </div>
              </div>

              {isEditMode && (
                <div className="flex items-center gap-2 self-start pt-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEditPost(post)}
                    className="p-1.5 text-stone-500 hover:text-stone-900 border border-stone-200 text-xs cursor-pointer"
                    title="Edit entry"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingPost(post)}
                    className="p-1.5 text-stone-500 hover:text-red-600 border border-stone-200 text-xs cursor-pointer"
                    title="Delete entry"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      </div>

      {/* Reader Modal */}
      {activeReadingPost && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveReadingPost(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="blog-modal-title"
        >
          <div
            className="bg-white w-full max-w-2xl shadow-2xl p-6 sm:p-8 border border-stone-200 max-h-[90vh] overflow-y-auto space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-stone-100 pb-4">
              <div className="space-y-1 flex-1 pr-4">
                <div className="text-[11px] uppercase tracking-wider text-stone-400 font-medium flex flex-wrap items-center gap-1.5">
                  <EditableText
                    value={activeReadingPost.date}
                    onSave={(next) => {
                      const updated = { ...activeReadingPost, date: next };
                      setActiveReadingPost(updated);
                      onSavePost?.(updated);
                    }}
                    isEditMode={isEditMode && Boolean(onSavePost)}
                    as="span"
                    ariaLabel="Article modal date"
                  />
                  <span className="text-stone-300" aria-hidden="true">·</span>
                  <EditableText
                    value={activeReadingPost.category}
                    onSave={(next) => {
                      const updated = { ...activeReadingPost, category: next };
                      setActiveReadingPost(updated);
                      onSavePost?.(updated);
                    }}
                    isEditMode={isEditMode && Boolean(onSavePost)}
                    as="span"
                    ariaLabel="Article modal category"
                  />
                  <span className="text-stone-300" aria-hidden="true">·</span>
                  <EditableText
                    value={activeReadingPost.readTime}
                    onSave={(next) => {
                      const updated = { ...activeReadingPost, readTime: next };
                      setActiveReadingPost(updated);
                      onSavePost?.(updated);
                    }}
                    isEditMode={isEditMode && Boolean(onSavePost)}
                    as="span"
                    ariaLabel="Article modal read time"
                  />
                </div>
                <EditableText
                  id="blog-modal-title"
                  value={activeReadingPost.title}
                  onSave={(next) => {
                    const updated = { ...activeReadingPost, title: next };
                    setActiveReadingPost(updated);
                    onSavePost?.(updated);
                  }}
                  isEditMode={isEditMode && Boolean(onSavePost)}
                  as="h2"
                  className="font-editorial text-2xl sm:text-3xl text-stone-900 leading-tight"
                  ariaLabel="Blog article title"
                />
                <div className="text-xs text-stone-500 flex items-center gap-1">
                  <span>By</span>
                  <EditableText
                    value={activeReadingPost.authorByline}
                    onSave={(next) => {
                      const updated = { ...activeReadingPost, authorByline: next };
                      setActiveReadingPost(updated);
                      onSavePost?.(updated);
                    }}
                    isEditMode={isEditMode && Boolean(onSavePost)}
                    as="span"
                    ariaLabel="Article modal author"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveReadingPost(null)}
                className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-sm text-stone-700 leading-relaxed space-y-4 font-normal">
              {activeReadingPost.content.map((paragraph, idx) => (
                <div key={idx} className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <EditableText
                      value={paragraph}
                      onSave={(next) => {
                        const nextContent = [...activeReadingPost.content];
                        nextContent[idx] = next;
                        const updated = { ...activeReadingPost, content: nextContent };
                        setActiveReadingPost(updated);
                        onSavePost?.(updated);
                      }}
                      isEditMode={isEditMode && Boolean(onSavePost)}
                      multiline
                      as="p"
                      ariaLabel={`Article paragraph ${idx + 1}`}
                    />
                  </div>
                  {isEditMode && onSavePost && activeReadingPost.content.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const updated = {
                          ...activeReadingPost,
                          content: activeReadingPost.content.filter((_, i) => i !== idx),
                        };
                        setActiveReadingPost(updated);
                        onSavePost(updated);
                      }}
                      aria-label={`Remove article paragraph ${idx + 1}`}
                      className="p-1 text-stone-400 hover:text-red-600 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
              {isEditMode && onSavePost && (
                <button
                  type="button"
                  onClick={() => {
                    const updated = {
                      ...activeReadingPost,
                      content: [
                        ...activeReadingPost.content,
                        'Write an additional paragraph for this journal entry.',
                      ],
                    };
                    setActiveReadingPost(updated);
                    onSavePost(updated);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-medium cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Paragraph</span>
                </button>
              )}
            </div>

            <div className="pt-6 border-t border-stone-100 space-y-4">
              <h3 className="text-xs uppercase tracking-wider text-stone-400 font-medium">
                Comments ({activeReadingPost.comments?.length || 0})
              </h3>

              <form onSubmit={handleCommentSubmit} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={commentAuthor}
                    onChange={(e) => setCommentAuthor(e.target.value)}
                    placeholder="Your Name"
                    className="w-full px-3 py-1.5 text-xs bg-stone-50 border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-hidden focus:border-stone-900"
                  />
                </div>
                <textarea
                  rows={3}
                  value={commentContent}
                  onChange={(e) => setCommentContent(e.target.value)}
                  placeholder="Leave a friendly note or question..."
                  className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-hidden focus:border-stone-900"
                />
                <div className="flex items-center justify-between">
                  {commentSuccess && (
                    <span className="text-xs text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Comment posted</span>
                    </span>
                  )}
                  <button
                    type="submit"
                    className="ml-auto px-4 py-1.5 bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3 h-3" />
                    <span>Post Comment</span>
                  </button>
                </div>
              </form>

              <div className="space-y-3 pt-3">
                {(activeReadingPost.comments || []).map((cmt) => (
                  <div key={cmt.id} className="p-3 bg-stone-50 text-xs space-y-1 relative">
                    <div className="flex items-center justify-between text-stone-400 text-[10px]">
                      <span className="font-medium text-stone-800">{cmt.author}</span>
                      <div className="flex items-center gap-2">
                        <span>{cmt.date}</span>
                        {isEditMode && onDeleteComment && (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteComment(activeReadingPost.id, cmt.id);
                              setActiveReadingPost({
                                ...activeReadingPost,
                                comments: (activeReadingPost.comments || []).filter(
                                  (c) => c.id !== cmt.id
                                ),
                              });
                            }}
                            aria-label={`Delete comment by ${cmt.author}`}
                            className="p-0.5 text-stone-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-stone-600 leading-relaxed">{cmt.content}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deletingPost)}
        title="Delete Blog Entry"
        message={`Are you sure you want to delete "${deletingPost?.title}"?`}
        confirmLabel="Delete Post"
        onConfirm={() => {
          if (deletingPost) onDeletePost(deletingPost.id);
        }}
        onCancel={() => setDeletingPost(null)}
      />
    </section>
  );
};
