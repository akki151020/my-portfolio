import React, { useState, useMemo } from 'react';
import { Book, Category, PageId, ReaderReview } from '../types';
import {
  filterBooks,
  groupBooksByCategory,
  syncBookEditionFields,
  getBookRatingSummary,
  DEFAULT_BOOK_COVER_URL,
} from '../utils/authorData';
import {
  getBookPath,
  getCleanBookDescription,
  getPagePath,
  normalizeProfileUrl,
} from '../utils/seoData';
import {
  Search,
  Plus,
  Edit,
  Trash2,
  ExternalLink,
  LayoutGrid,
  ListFilter,
  Star,
  MessageSquarePlus,
} from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';
import { EditableText } from './EditableText';
import { EditableImage } from './EditableImage';

interface BookCatalogProps {
  categories: Category[];
  books: Book[];
  authorName?: string;
  onSelectBook: (book: Book, initialTab?: 'synopsis' | 'excerpt' | 'reviews') => void;
  isEditMode: boolean;
  onAddBook: (categoryId: string) => void;
  onEditBook: (book: Book) => void;
  onDeleteBook: (bookId: string) => void;
  onSaveBook?: (book: Book) => void;
  onWriteReview?: (bookId: string) => void;
  onRenameCategory?: (categoryId: string, name: string) => void;
  onNavigate?: (page: PageId) => void;
  activeFilter?: string;
  reviews?: ReaderReview[];
  pageCopy?: Record<string, string>;
  onUpdatePageCopy?: (key: string, value: string) => void;
  isStandalonePage?: boolean;
}

const FALLBACK_COVER = DEFAULT_BOOK_COVER_URL;

function buildBookCoverAlt(book: Book, authorName?: string): string {
  const cleanTitle = book.title.trim();
  const cleanAuthor = (authorName || '').trim();
  const hasAuthorInTitle =
    Boolean(cleanAuthor) && cleanTitle.toLowerCase().includes(cleanAuthor.toLowerCase());
  const byLine = cleanAuthor && !hasAuthorInTitle ? ` by ${cleanAuthor}` : '';
  const genrePart = book.genre?.trim() ? ` — ${book.genre.trim()} book cover` : ' book cover';
  return `${cleanTitle}${byLine}${genrePart}`;
}

export const BookCatalog: React.FC<BookCatalogProps> = ({
  categories,
  books,
  authorName,
  onSelectBook,
  isEditMode,
  onAddBook,
  onEditBook,
  onDeleteBook,
  onSaveBook,
  onWriteReview,
  onRenameCategory,
  onNavigate,
  activeFilter = 'all',
  reviews = [],
  pageCopy = {},
  onUpdatePageCopy,
  isStandalonePage = false,
}) => {
  const [searchQuery, setSearchQuery] = useState(() => {
    if (typeof window === 'undefined') return '';
    const q = (new URLSearchParams(window.location.search).get('q') || '').trim();
    return /^\{?search_term_string\}?$/i.test(q) ? '' : q;
  });
  const [selectedFormat, setSelectedFormat] = useState<string>(activeFilter);
  const [viewStyle, setViewStyle] = useState<'cards' | 'covers'>('cards');
  const [deletingBook, setDeletingBook] = useState<Book | null>(null);

  const filteredBooks = useMemo(() => {
    return filterBooks(books, {
      query: searchQuery,
      format: selectedFormat === 'all' ? undefined : selectedFormat,
    });
  }, [books, searchQuery, selectedFormat]);

  const groupedCategories = useMemo(() => {
    return groupBooksByCategory(categories, filteredBooks);
  }, [categories, filteredBooks]);

  return (
    <section id="books-section" className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
      <div className="text-center max-w-2xl mx-auto mb-14 space-y-4">
        <EditableText
          value={pageCopy.booksKicker || 'Bibliography'}
          onSave={(next) => onUpdatePageCopy?.('booksKicker', next)}
          isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
          as="span"
          className="text-xs uppercase tracking-[0.2em] font-medium text-stone-600 inline-block"
          ariaLabel="Books section kicker"
        />
        <EditableText
          value={pageCopy.booksHeading || 'Books & Stories'}
          onSave={(next) => onUpdatePageCopy?.('booksHeading', next)}
          isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
          as={isStandalonePage ? 'h1' : 'h2'}
          className="font-editorial text-3xl sm:text-4xl text-stone-900 font-normal tracking-tight"
          ariaLabel="Books section heading"
        />
        <EditableText
          value={
            pageCopy.booksSubtext ||
            'Contemporary romantic comedies, gripping crime thrillers, and sweeping dark fantasy stories by Abhishek Morkhade.'
          }
          onSave={(next) => onUpdatePageCopy?.('booksSubtext', next)}
          isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
          multiline
          as="p"
          className="text-sm text-stone-600 leading-relaxed font-normal"
          ariaLabel="Books section subtitle"
        />
        {onNavigate && (
          <div className="pt-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-stone-600">
            <a
              href={getPagePath('blogs')}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                onNavigate('blogs');
              }}
              className="py-1.5 inline-flex items-center text-stone-800 underline underline-offset-4 hover:text-stone-600"
            >
              Read Book Guides &amp; Blog Articles
            </a>
            <span className="text-stone-300" aria-hidden="true">·</span>
            <a
              href={getPagePath('about')}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                onNavigate('about');
              }}
              className="py-1.5 inline-flex items-center text-stone-800 underline underline-offset-4 hover:text-stone-600"
            >
              Author Biography &amp; Credentials
            </a>
          </div>
        )}
      </div>

      {/* Search & Format Filter Bar */}
      <div className="mb-12 pb-4 border-b border-stone-200/60 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-6 text-xs uppercase tracking-wider font-medium text-stone-600">
          {isEditMode && onUpdatePageCopy ? (
            <>
              <div
                className={`py-1 transition-colors border-b inline-flex items-center gap-1 ${
                  selectedFormat === 'all'
                    ? 'border-stone-900 text-stone-900 font-semibold'
                    : 'border-transparent'
                }`}
              >
                <EditableText
                  value={pageCopy.booksFilterAll || 'All Works'}
                  onSave={(next) => onUpdatePageCopy('booksFilterAll', next)}
                  isEditMode={true}
                  as="span"
                  ariaLabel="All works filter label"
                />
                <button
                  type="button"
                  onClick={() => setSelectedFormat('all')}
                  aria-label="Filter all works"
                  className="hover:text-stone-900 cursor-pointer"
                >
                  ({books.length})
                </button>
              </div>
              <div
                className={`py-1 transition-colors border-b inline-flex items-center gap-1 ${
                  selectedFormat === 'novel'
                    ? 'border-stone-900 text-stone-900 font-semibold'
                    : 'border-transparent'
                }`}
              >
                <EditableText
                  value={pageCopy.booksFilterNovels || 'Novels'}
                  onSave={(next) => onUpdatePageCopy('booksFilterNovels', next)}
                  isEditMode={true}
                  as="span"
                  ariaLabel="Novels filter label"
                />
                <button
                  type="button"
                  onClick={() => setSelectedFormat('novel')}
                  aria-label="Filter novels"
                  className="text-[10px] hover:text-stone-900 cursor-pointer"
                >
                  ({books.filter((b) => b.format === 'novel').length})
                </button>
              </div>
              <div
                className={`py-1 transition-colors border-b inline-flex items-center gap-1 ${
                  selectedFormat === 'novella'
                    ? 'border-stone-900 text-stone-900 font-semibold'
                    : 'border-transparent'
                }`}
              >
                <EditableText
                  value={pageCopy.booksFilterNovellas || 'Novellas'}
                  onSave={(next) => onUpdatePageCopy('booksFilterNovellas', next)}
                  isEditMode={true}
                  as="span"
                  ariaLabel="Novellas filter label"
                />
                <button
                  type="button"
                  onClick={() => setSelectedFormat('novella')}
                  aria-label="Filter novellas"
                  className="text-[10px] hover:text-stone-900 cursor-pointer"
                >
                  ({books.filter((b) => b.format === 'novella').length})
                </button>
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setSelectedFormat('all')}
                className={`py-2 px-1 transition-colors cursor-pointer border-b inline-flex items-center gap-1 ${
                  selectedFormat === 'all'
                    ? 'border-stone-900 text-stone-900 font-semibold'
                    : 'border-transparent hover:text-stone-900'
                }`}
              >
                <span>{pageCopy.booksFilterAll || 'All Works'}</span>
                <span>({books.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedFormat('novel')}
                className={`py-2 px-1 transition-colors cursor-pointer border-b ${
                  selectedFormat === 'novel'
                    ? 'border-stone-900 text-stone-900 font-semibold'
                    : 'border-transparent hover:text-stone-900'
                }`}
              >
                {pageCopy.booksFilterNovels || 'Novels'}
              </button>
              <button
                type="button"
                onClick={() => setSelectedFormat('novella')}
                className={`py-2 px-1 transition-colors cursor-pointer border-b ${
                  selectedFormat === 'novella'
                    ? 'border-stone-900 text-stone-900 font-semibold'
                    : 'border-transparent hover:text-stone-900'
                }`}
              >
                {pageCopy.booksFilterNovellas || 'Novellas'}
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-4 w-full sm:w-auto">
          {isEditMode && categories[0] && (
            <button
              type="button"
              onClick={() => onAddBook(categories[0].id)}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Book</span>
            </button>
          )}

          <div className="flex items-center gap-1 text-stone-600">
            <button
              type="button"
              onClick={() => setViewStyle('cards')}
              className={`min-h-[36px] min-w-[36px] p-2 inline-flex items-center justify-center transition-colors cursor-pointer ${
                viewStyle === 'cards' ? 'text-stone-900' : 'hover:text-stone-900'
              }`}
              title="Editorial Showcase View"
              aria-label="Editorial Showcase View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewStyle('covers')}
              className={`min-h-[36px] min-w-[36px] p-2 inline-flex items-center justify-center transition-colors cursor-pointer ${
                viewStyle === 'covers' ? 'text-stone-900' : 'hover:text-stone-900'
              }`}
              title="Covers Only"
              aria-label="Covers Only View"
            >
              <ListFilter className="w-4 h-4" />
            </button>
          </div>

          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-stone-600 absolute left-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search catalog..."
              aria-label="Search book catalog"
              className="w-full pl-8 pr-8 py-2 text-xs bg-transparent border-b border-stone-200 text-stone-900 placeholder:text-stone-600 focus:outline-hidden focus:border-stone-900 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear catalog search"
                className="absolute right-0 top-1/2 -translate-y-1/2 min-h-[32px] min-w-[32px] inline-flex items-center justify-center text-xs text-stone-600 hover:text-stone-900 cursor-pointer"
              >
                ×
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Empty State */}
      {groupedCategories.length === 0 && (
        <div className="text-center py-16 text-stone-600 space-y-3">
          <p className="text-sm">No books found matching your criteria.</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedFormat('all');
            }}
            className="px-3 py-2 text-xs text-stone-900 underline underline-offset-4 font-medium cursor-pointer"
          >
            Clear all filters
          </button>
        </div>
      )}

      {/* Book Categories & Grid */}
      <div className="space-y-16">
        {groupedCategories.map(({ category, books: catBooks }) => (
          <div key={category.id} className="space-y-8">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 border-b border-stone-100 pb-2">
              <EditableText
                value={category.name}
                onSave={(next) => onRenameCategory?.(category.id, next)}
                isEditMode={isEditMode && Boolean(onRenameCategory)}
                as={isStandalonePage ? 'h2' : 'h3'}
                className="text-xs uppercase tracking-[0.2em] font-medium text-stone-600"
                ariaLabel={`Category ${category.name}`}
              />

              {isEditMode && (
                <button
                  type="button"
                  onClick={() => onAddBook(category.id)}
                  className="inline-flex items-center gap-1 text-xs text-stone-700 hover:text-stone-950 font-medium cursor-pointer shrink-0"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Book to {category.name}</span>
                </button>
              )}
            </div>

            {viewStyle === 'cards' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-14">
                {catBooks.map((book) => {
                  const firstRealPara = (book.synopsis || []).find(
                    (p) => p?.trim() && !/^no\s+synopsis\s+provided\.?$/i.test(p.trim())
                  );
                  const briefSynopsis = firstRealPara || getCleanBookDescription(book, authorName || '');
                  const ratingSummary = getBookRatingSummary(book, reviews);
                  const bookUrl = getBookPath(book);
                  return (
                    <article
                      key={book.id}
                      className="group relative flex flex-col justify-between"
                    >
                      {isEditMode && (
                        <div className="absolute top-0 right-0 flex items-center gap-1.5 z-20">
                          <button
                            type="button"
                            onClick={() => onEditBook(book)}
                            className="p-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs transition-colors cursor-pointer"
                            title="Edit book details & reviews"
                            aria-label={`Edit ${book.title}`}
                          >
                            <Edit className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingBook(book)}
                            className="p-1.5 bg-stone-100 hover:bg-red-100 text-stone-700 hover:text-red-700 text-xs transition-colors cursor-pointer"
                            title="Delete book"
                            aria-label={`Delete ${book.title}`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}

                      <div className="flex gap-6 items-start">
                        <div className="w-28 sm:w-32 aspect-2/3 overflow-hidden bg-stone-100 shrink-0 shadow-xs group-hover:opacity-90 transition-opacity">
                          <EditableImage
                            src={book.coverImage || FALLBACK_COVER}
                            fallbackSrc={FALLBACK_COVER}
                            alt={buildBookCoverAlt(book, authorName)}
                            loading="lazy"
                            targetWidth={320}
                            responsiveWidths={[240, 320, 450]}
                            sizes="(max-width: 639px) 112px, 128px"
                            width={320}
                            height={480}
                            isEditMode={isEditMode && Boolean(onSaveBook)}
                            onSave={(nextUrl) => onSaveBook?.({ ...book, coverImage: nextUrl })}
                            onReaderClick={() => onSelectBook(book)}
                            label={`${book.title.trim()} Cover`}
                          />
                        </div>

                        <div className="flex-1 min-w-0 space-y-2">
                          <div className={`flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-zinc-600 ${isEditMode ? 'pr-14' : ''}`}>
                            <EditableText
                              value={book.genre}
                              onSave={(next) => onSaveBook?.({ ...book, genre: next })}
                              isEditMode={isEditMode && Boolean(onSaveBook)}
                              as="span"
                              className="uppercase tracking-wider"
                              ariaLabel="Book genre"
                            />
                            <span className="text-zinc-300" aria-hidden="true">·</span>
                            <EditableText
                              value={book.publisherInfo?.name || 'HarperCollins India'}
                              onSave={(next) =>
                                onSaveBook?.(syncBookEditionFields(book, {}, { name: next }))
                              }
                              isEditMode={isEditMode && Boolean(onSaveBook)}
                              as="span"
                              className="text-zinc-700 font-semibold"
                              ariaLabel="Publisher name"
                            />
                          </div>

                          {isEditMode && onSaveBook ? (
                            <span className="block">
                              <EditableText
                                value={book.title}
                                onSave={(next) => onSaveBook({ ...book, title: next })}
                                isEditMode={isEditMode}
                                as={isStandalonePage ? 'h3' : 'h4'}
                                className="font-serif text-xl sm:text-2xl text-zinc-900 leading-snug pr-12"
                                ariaLabel="Book title"
                              />
                            </span>
                          ) : isStandalonePage ? (
                            <h3 className="font-serif text-xl sm:text-2xl text-zinc-900 leading-snug pr-12">
                              <a
                                href={bookUrl}
                                onClick={(e) => {
                                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                                  e.preventDefault();
                                  onSelectBook(book);
                                }}
                                className="hover:text-zinc-600 transition-colors cursor-pointer"
                              >
                                {book.title}
                              </a>
                            </h3>
                          ) : (
                            <h4 className="font-serif text-xl sm:text-2xl text-zinc-900 leading-snug pr-12">
                              <a
                                href={bookUrl}
                                onClick={(e) => {
                                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                                  e.preventDefault();
                                  onSelectBook(book);
                                }}
                                className="hover:text-zinc-600 transition-colors cursor-pointer"
                              >
                                {book.title}
                              </a>
                            </h4>
                          )}

                          {(book.series || isEditMode) && (
                            <EditableText
                              value={book.series || ''}
                              onSave={(next) => onSaveBook?.({ ...book, series: next })}
                              isEditMode={isEditMode && Boolean(onSaveBook)}
                              as="p"
                              placeholder="Add series label"
                              className="text-xs text-zinc-600 font-mono"
                              ariaLabel="Book series"
                            />
                          )}

                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-zinc-600 pt-0.5">
                            {ratingSummary.count > 0 && ratingSummary.average > 0 ? (
                              <button
                                type="button"
                                onClick={() => onSelectBook(book, 'reviews')}
                                className="py-1.5 inline-flex items-center gap-1.5 hover:text-zinc-900 cursor-pointer"
                                title="View reader reviews"
                              >
                                <span className="flex items-center text-amber-500" aria-hidden="true">
                                  {[1, 2, 3, 4, 5].map((s) => (
                                    <Star
                                      key={s}
                                      className={`w-3.5 h-3.5 ${
                                        ratingSummary.average >= s
                                          ? 'fill-amber-500 text-amber-500'
                                          : ratingSummary.average >= s - 0.5
                                          ? 'fill-amber-500/50 text-amber-500'
                                          : 'text-zinc-200'
                                      }`}
                                    />
                                  ))}
                                </span>
                                <span className="font-semibold text-zinc-800">
                                  {ratingSummary.average.toFixed(1)}
                                </span>
                                <span className="text-zinc-600 underline underline-offset-2">
                                  (<span>{ratingSummary.count}</span>{' '}
                                  {ratingSummary.count === 1 ? 'review' : 'reviews'})
                                </span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onSelectBook(book, 'reviews')}
                                className="py-1.5 inline-flex items-center gap-1.5 text-zinc-600 hover:text-zinc-900 cursor-pointer"
                              >
                                <span className="flex items-center text-zinc-300" aria-hidden="true">
                                  {[1, 2, 3, 4, 5].map((s) => (
                                    <Star key={s} className="w-3.5 h-3.5 text-zinc-300" />
                                  ))}
                                </span>
                                <span>No reviews yet</span>
                              </button>
                            )}

                            {onWriteReview && (
                              <button
                                type="button"
                                onClick={() => onWriteReview(book.id)}
                                className="py-1.5 inline-flex items-center gap-1 text-[11px] text-zinc-700 hover:text-zinc-950 underline underline-offset-2 cursor-pointer"
                              >
                                <MessageSquarePlus className="w-3 h-3" />
                                <span>Add Review</span>
                              </button>
                            )}

                            {isEditMode && (
                              <button
                                type="button"
                                onClick={() => onEditBook(book)}
                                className="text-[11px] px-1.5 py-0.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 cursor-pointer"
                              >
                                Edit Rating / Reviews
                              </button>
                            )}
                          </div>

                          <EditableText
                            value={briefSynopsis}
                            onSave={(next) => {
                              const nextSynopsis =
                                book.synopsis.length > 0
                                  ? [next, ...book.synopsis.slice(1)]
                                  : [next];
                              onSaveBook?.({ ...book, synopsis: nextSynopsis });
                            }}
                            isEditMode={isEditMode && Boolean(onSaveBook)}
                            multiline
                            as="p"
                            className="text-xs text-zinc-600 leading-relaxed line-clamp-2 pt-1 font-sans"
                            ariaLabel="Book brief synopsis"
                          />

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1">
                            {isEditMode && onUpdatePageCopy ? (
                              <div className="text-xs text-zinc-900 font-mono uppercase tracking-wider inline-flex items-center gap-1.5 whitespace-nowrap shrink-0">
                                <EditableText
                                  value={pageCopy.booksDetailsCta || 'Book & Publisher Details'}
                                  onSave={(next) => onUpdatePageCopy('booksDetailsCta', next)}
                                  isEditMode={true}
                                  as="span"
                                  ariaLabel="Book details CTA label"
                                />
                                <button
                                  type="button"
                                  onClick={() => onSelectBook(book)}
                                  aria-label={`Open ${book.title} details`}
                                  className="p-0.5 text-zinc-600 hover:text-zinc-950 cursor-pointer"
                                >
                                  <ExternalLink className="w-3 h-3 shrink-0" />
                                </button>
                              </div>
                            ) : (
                              <a
                                href={bookUrl}
                                onClick={(e) => {
                                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                                  e.preventDefault();
                                  onSelectBook(book);
                                }}
                                aria-label={`${pageCopy.booksDetailsCta || 'Book & Publisher Details'} — ${book.title.trim()}`}
                                className="py-2 min-h-[36px] text-xs text-zinc-900 hover:text-zinc-600 font-mono uppercase tracking-wider underline underline-offset-4 cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                              >
                                <span>{pageCopy.booksDetailsCta || 'Book & Publisher Details'}</span>
                                <ExternalLink className="w-3 h-3 opacity-60 shrink-0" aria-hidden="true" />
                              </a>
                            )}
                            {(book.isbn || book.publisherInfo?.imprint || (isEditMode && onSaveBook)) && (
                              <span className="text-[10px] font-mono text-zinc-600 inline-flex flex-wrap items-center gap-1.5">
                                {(book.publisherInfo?.imprint || (isEditMode && onSaveBook)) && (
                                  <EditableText
                                    value={book.publisherInfo?.imprint || ''}
                                    onSave={(next) =>
                                      onSaveBook?.(syncBookEditionFields(book, {}, { imprint: next }))
                                    }
                                    isEditMode={isEditMode && Boolean(onSaveBook)}
                                    as="span"
                                    placeholder="Add imprint"
                                    ariaLabel="Book imprint"
                                  />
                                )}
                                {(book.publisherInfo?.imprint || isEditMode) && (book.isbn || isEditMode) && (
                                  <span aria-hidden="true">·</span>
                                )}
                                <span>ISBN:</span>
                                <EditableText
                                  value={book.isbn || ''}
                                  onSave={(next) =>
                                    onSaveBook?.(syncBookEditionFields(book, { isbn: next }))
                                  }
                                  isEditMode={isEditMode && Boolean(onSaveBook)}
                                  as="span"
                                  placeholder="Add ISBN"
                                  ariaLabel="Book ISBN"
                                />
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 pt-3 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-zinc-600 font-mono">
                          <EditableText
                            value={pageCopy.booksRetailersLabel || 'Retailers:'}
                            onSave={(next) => onUpdatePageCopy?.('booksRetailersLabel', next)}
                            isEditMode={isEditMode && Boolean(onUpdatePageCopy)}
                            as="span"
                            className="text-[11px] uppercase tracking-wider text-zinc-600"
                            ariaLabel="Retailers label"
                          />
                          {book.buyLinks.map((link, idx) => {
                            const cleanBuyUrl = normalizeProfileUrl(link.url) || link.url;
                            return (
                            <React.Fragment key={idx}>
                              {isEditMode && onSaveBook ? (
                                <EditableText
                                  value={link.retailer}
                                  onSave={(next) => {
                                    const updatedLinks = book.buyLinks.map((l, i) =>
                                      i === idx ? { ...l, retailer: next } : l
                                    );
                                    onSaveBook({ ...book, buyLinks: updatedLinks });
                                  }}
                                  isEditMode={isEditMode}
                                  as="span"
                                  className="text-zinc-800"
                                  ariaLabel={`Retailer ${idx + 1} name`}
                                />
                              ) : (
                                <a
                                  href={cleanBuyUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`${link.retailer.trim()} — ${book.title.trim()}`}
                                  className="py-2 px-1.5 min-h-[36px] inline-flex items-center text-zinc-800 hover:text-zinc-600 transition-colors"
                                >
                                  {link.retailer}
                                </a>
                              )}
                              {idx < book.buyLinks.length - 1 && (
                                <span className="text-zinc-300" aria-hidden="true">·</span>
                              )}
                            </React.Fragment>
                            );
                          })}
                        </div>
                        <span className="text-[11px] font-mono text-zinc-600 inline-flex items-center gap-1">
                          {isEditMode || !normalizeProfileUrl(book.publisherInfo?.url) ? (
                            <EditableText
                              value={book.publisherInfo?.name || 'Official Publisher'}
                              onSave={(next) =>
                                onSaveBook?.(syncBookEditionFields(book, {}, { name: next }))
                              }
                              isEditMode={isEditMode && Boolean(onSaveBook)}
                              as="span"
                              ariaLabel="Footer publisher name"
                            />
                          ) : (
                            <a
                              href={normalizeProfileUrl(book.publisherInfo?.url)}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`${book.publisherInfo?.name?.trim() || 'Official Publisher'} — ${book.title.trim()}`}
                              className="py-2 px-1.5 min-h-[36px] inline-flex items-center hover:text-zinc-900 underline underline-offset-2"
                            >
                              {book.publisherInfo?.name?.trim() || 'Official Publisher'}
                            </a>
                          )}
                          <span aria-hidden="true">·</span>
                          <EditableText
                            value={book.releaseDate}
                            onSave={(next) =>
                              onSaveBook?.(syncBookEditionFields(book, { releaseDate: next }))
                            }
                            isEditMode={isEditMode && Boolean(onSaveBook)}
                            as="span"
                            ariaLabel="Release date"
                          />
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-10">
                {catBooks.map((book) => (
                  <div key={book.id} className="group relative flex flex-col">
                    <div className="w-full aspect-2/3 overflow-hidden bg-stone-100 shadow-xs group-hover:opacity-90 transition-opacity">
                      <EditableImage
                        src={book.coverImage || FALLBACK_COVER}
                        fallbackSrc={FALLBACK_COVER}
                        alt={buildBookCoverAlt(book, authorName)}
                        loading="lazy"
                        targetWidth={450}
                        responsiveWidths={[320, 450, 600]}
                        sizes="(max-width: 639px) 44vw, 270px"
                        width={450}
                        height={675}
                        isEditMode={isEditMode && Boolean(onSaveBook)}
                        onSave={(nextUrl) => onSaveBook?.({ ...book, coverImage: nextUrl })}
                        onReaderClick={() => onSelectBook(book)}
                        label={`${book.title.trim()} Cover`}
                      />
                    </div>

                    {isEditMode && (
                      <div className="absolute top-2 right-2 flex items-center gap-1 z-20">
                        <button
                          type="button"
                          onClick={() => onEditBook(book)}
                          className="p-1 bg-white/90 text-stone-800 shadow-xs hover:bg-white text-xs cursor-pointer"
                        >
                          <Edit className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingBook(book)}
                          className="p-1 bg-white/90 text-stone-800 shadow-xs hover:bg-red-50 text-xs cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    <div className="mt-3 space-y-1">
                      {isEditMode && onSaveBook ? (
                        <EditableText
                          value={book.title}
                          onSave={(next) => onSaveBook({ ...book, title: next })}
                          isEditMode={isEditMode}
                          as={isStandalonePage ? 'h3' : 'h4'}
                          className="font-editorial text-sm sm:text-base text-stone-900 font-normal"
                          ariaLabel="Book title"
                        />
                      ) : isStandalonePage ? (
                        <h3 className="font-editorial text-sm sm:text-base text-stone-900 font-normal">
                          <a
                            href={getBookPath(book)}
                            onClick={(e) => {
                              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                              e.preventDefault();
                              onSelectBook(book);
                            }}
                            className="py-1 hover:text-stone-600 transition-colors text-left line-clamp-2 cursor-pointer block w-full"
                          >
                            {book.title}
                          </a>
                        </h3>
                      ) : (
                        <h4 className="font-editorial text-sm sm:text-base text-stone-900 font-normal">
                          <a
                            href={getBookPath(book)}
                            onClick={(e) => {
                              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                              e.preventDefault();
                              onSelectBook(book);
                            }}
                            className="py-1 hover:text-stone-600 transition-colors text-left line-clamp-2 cursor-pointer block w-full"
                          >
                            {book.title}
                          </a>
                        </h4>
                      )}
                      <EditableText
                        value={book.genre}
                        onSave={(next) => onSaveBook?.({ ...book, genre: next })}
                        isEditMode={isEditMode && Boolean(onSaveBook)}
                        as="div"
                        className="text-[11px] text-stone-600"
                        ariaLabel="Book genre"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <ConfirmModal
        isOpen={Boolean(deletingBook)}
        title="Delete Book"
        message={`Are you sure you want to remove "${deletingBook?.title}" from your catalog?`}
        confirmLabel="Delete Book"
        onConfirm={() => {
          if (deletingBook) onDeleteBook(deletingBook.id);
        }}
        onCancel={() => setDeletingBook(null)}
      />
    </section>
  );
};
