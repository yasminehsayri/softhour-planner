import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Flame,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Sprout,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { Book, ChoreItem, FocusFlower } from '../types';
import {
  fetchCoverCandidates,
  searchRealBooks,
  type BookSearchResult,
} from '../utils/bookCovers';

interface LibraryViewProps {
  books: Book[];
  focusFlowers: FocusFlower[];
  wheelItems: ChoreItem[];
  onAdvancePage: (id: string, delta: number) => void;
  onAddBook: (book: Omit<Book, 'id'>) => void;
  onUpdateBook: (id: string, patch: Partial<Book>) => void;
  onDeleteBook: (id: string) => void;
  onPlantFlower: () => void;
  onAddWheelItem: (label: string) => void;
  onDeleteWheelItem: (id: string) => void;
}

const STATUS_META: Record<
  Book['status'],
  { label: string; short: string; color: string }
> = {
  want: { label: 'Want to read', short: 'Want', color: '#6E95B8' },
  reading: { label: 'Reading now', short: 'Reading', color: '#C96A7A' },
  finished: { label: 'Finished', short: 'Finished', color: '#6F9B78' },
};

// Reusable Real Book Cover Component with automatic Open Library + Google Books lookup
const BookCoverImage: React.FC<{
  book: Book;
  width?: number;
  height?: number;
  className?: string;
  onAutoResolveCover?: (url: string) => void;
}> = ({ book, width = 88, height = 132, className = '', onAutoResolveCover }) => {
  const [candidates, setCandidates] = useState<string[]>(book.coverUrl ? [book.coverUrl] : []);
  const [candIdx, setCandIdx] = useState(0);
  const [failedAll, setFailedAll] = useState(false);

  useEffect(() => {
    if (book.coverUrl) {
      setCandidates([book.coverUrl]);
      setCandIdx(0);
      setFailedAll(false);
      return;
    }

    let cancelled = false;
    fetchCoverCandidates(book.title, book.author).then((urls) => {
      if (cancelled) return;
      if (urls.length > 0) {
        setCandidates(urls);
        setCandIdx(0);
        setFailedAll(false);
        onAutoResolveCover?.(urls[0]);
      } else {
        setFailedAll(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [book.title, book.author, book.coverUrl, onAutoResolveCover]);

  const activeUrl = !failedAll ? candidates[candIdx] : undefined;

  const handleImgError = () => {
    if (candIdx + 1 < candidates.length) {
      const next = candIdx + 1;
      setCandIdx(next);
      onAutoResolveCover?.(candidates[next]);
    } else {
      setFailedAll(true);
    }
  };

  return (
    <div
      className={`rounded-r-md rounded-l-[2px] relative overflow-hidden shrink-0 ${className}`}
      style={{
        width,
        height,
        backgroundColor: book.spineColor,
        boxShadow: '4px 6px 14px rgba(0,0,0,0.42), inset 5px 0 8px rgba(0,0,0,0.22)',
      }}
    >
      {activeUrl ? (
        <img
          key={activeUrl}
          src={activeUrl}
          alt={`${book.title} cover`}
          loading="lazy"
          onError={handleImgError}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full p-2.5 flex flex-col justify-between" style={{ color: book.accentColor }}>
          <div className="font-serif-display text-[13px] leading-tight line-clamp-4">
            {book.title}
          </div>
          <div className="text-[8.5px] opacity-80 truncate">{book.author}</div>
        </div>
      )}
      {/* Subtle 3D book spine crease highlight */}
      <div
        className="pointer-events-none absolute inset-y-0 left-0 w-2"
        style={{
          background:
            'linear-gradient(90deg, rgba(255,255,255,0.28) 0%, rgba(0,0,0,0.22) 55%, rgba(255,255,255,0) 100%)',
        }}
      />
    </div>
  );
};

export const LibraryView: React.FC<LibraryViewProps> = ({
  books,
  focusFlowers,
  wheelItems,
  onAdvancePage,
  onAddBook,
  onUpdateBook,
  onDeleteBook,
  onPlantFlower,
  onAddWheelItem,
  onDeleteWheelItem,
}) => {
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [pages, setPages] = useState('320');
  const [status, setStatus] = useState<Book['status']>('want');
  const [chosenCoverUrl, setChosenCoverUrl] = useState<string>('');

  // Focus Garden toast
  const [flowerToast, setFlowerToast] = useState(false);

  // Hobby Spin Wheel state
  const [wheelDeg, setWheelDeg] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [spinResult, setSpinResult] = useState<string | null>(null);
  const [newWheelLabel, setNewWheelLabel] = useState('');

  const sliceAngle = wheelItems.length > 0 ? 360 / wheelItems.length : 360;

  const handleSpinWheel = () => {
    if (spinning || wheelItems.length === 0) return;
    setSpinning(true);
    const chosenIdx = Math.floor(Math.random() * wheelItems.length);
    const targetSliceCenter = chosenIdx * sliceAngle + sliceAngle / 2;
    const extraSpins = 360 * (5 + Math.floor(Math.random() * 2));
    const currentMod = wheelDeg % 360;
    const nextDeg = wheelDeg + extraSpins + (360 - targetSliceCenter - currentMod);

    setWheelDeg(nextDeg);
    window.setTimeout(() => {
      setSpinning(false);
      setSpinResult(wheelItems[chosenIdx].label);
    }, 3400);
  };

  const handleCreateWheelItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWheelLabel.trim()) return;
    onAddWheelItem(newWheelLabel.trim());
    setNewWheelLabel('');
  };

  // Live Real Book Search (Open Library + Google Books)
  const [searching, setSearching] = useState(false);
  const [searchHits, setSearchHits] = useState<BookSearchResult[]>([]);

  // Book Detail & Shelf Switcher Modal
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [altCovers, setAltCovers] = useState<string[]>([]);
  const [loadingAltCovers, setLoadingAltCovers] = useState(false);

  const [hoveredBook, setHoveredBook] = useState<Book | null>(null);
  const [hoveredCell, setHoveredCell] = useState<{ label: string; pages: number } | null>(null);

  const reading = books.filter((b) => b.status === 'reading');
  const finished = books.filter((b) => b.status === 'finished');
  const want = books.filter((b) => b.status === 'want');
  const selectedBook = books.find((b) => b.id === selectedBookId) || null;

  const totalPagesRead =
    finished.reduce((acc, b) => acc + b.totalPages, 0) +
    reading.reduce((acc, b) => acc + (b.currentPage || 0), 0);

  // Debounced live book search while typing in "Add your next book"
  useEffect(() => {
    if (!showAdd) return;
    const q = title.trim();
    if (q.length < 3) {
      setSearchHits([]);
      return;
    }
    let active = true;
    setSearching(true);
    const t = window.setTimeout(() => {
      searchRealBooks(q, author).then((hits) => {
        if (!active) return;
        setSearchHits(hits.slice(0, 5));
        setSearching(false);
      });
    }, 360);

    return () => {
      active = false;
      window.clearTimeout(t);
    };
  }, [title, author, showAdd]);

  // 12-week reading heatmap
  const readingHeatmap = useMemo(() => {
    const today = new Date();
    const cols: { dateLabel: string; pages: number; level: number }[][] = [];
    let best = 0;
    let daysRead = 0;
    let sum = 0;
    for (let w = 11; w >= 0; w--) {
      const col: { dateLabel: string; pages: number; level: number }[] = [];
      for (let d = 6; d >= 0; d--) {
        const offset = w * 7 + d;
        const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
        const seed = (w * 17 + d * 11 + 5) % 19;
        const pgs = seed < 4 ? 0 : seed < 8 ? 14 : seed < 13 ? 26 : seed < 17 ? 38 : 51;
        if (pgs > 0) {
          daysRead++;
          sum += pgs;
        }
        if (pgs > best) best = pgs;
        const level = pgs === 0 ? 0 : pgs < 18 ? 1 : pgs < 30 ? 2 : pgs < 45 ? 3 : 4;
        col.push({
          dateLabel: dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
          pages: pgs,
          level,
        });
      }
      cols.push(col);
    }
    return {
      cols,
      best,
      daysRead,
      avg: daysRead > 0 ? Math.round(sum / daysRead) : 0,
    };
  }, []);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const palette = ['#5C7D99', '#9E5866', '#67896E', '#C99B53', '#7A6B94'];
    const totalP = Math.max(20, Number(pages) || 300);
    onAddBook({
      title: title.trim(),
      author: author.trim() || 'Unknown Author',
      status,
      totalPages: totalP,
      currentPage: status === 'reading' ? 0 : status === 'finished' ? totalP : undefined,
      spineColor: palette[books.length % palette.length],
      accentColor: '#FAF5F0',
      coverUrl: chosenCoverUrl || undefined,
      coverStyle: 'minimal',
    });
    setTitle('');
    setAuthor('');
    setPages('320');
    setChosenCoverUrl('');
    setSearchHits([]);
    setShowAdd(false);
  };

  const changeBookStatus = (book: Book, nextStatus: Book['status']) => {
    const patch: Partial<Book> = { status: nextStatus };
    if (nextStatus === 'reading') {
      patch.currentPage =
        book.currentPage && book.currentPage < book.totalPages ? book.currentPage : 1;
    } else if (nextStatus === 'finished') {
      patch.currentPage = book.totalPages;
    }
    onUpdateBook(book.id, patch);
  };

  const openBookModal = (book: Book) => {
    setSelectedBookId(book.id);
    setAltCovers([]);
  };

  const loadAlternateCovers = async (book: Book) => {
    setLoadingAltCovers(true);
    const urls = await fetchCoverCandidates(book.title, book.author);
    setAltCovers(urls.slice(0, 6));
    setLoadingAltCovers(false);
  };

  const handleUploadCustomCover = (bookId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateBook(bookId, { coverUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11.5px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
            Library · Focus Garden · Activity Wheel
          </p>
          <h1 className="font-serif-display text-[38px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
            Hobbies
          </h1>
          <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
            {finished.length} books finished · {reading.length} reading now · {totalPagesRead.toLocaleString()} pages · {focusFlowers.length} flowers in bloom · spin the wheel for a cozy idea.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="h-9 px-4 rounded-full flex items-center gap-1.5 text-[12.5px] font-semibold text-white shadow-sm hover:brightness-105 active:scale-[0.97] transition-transform cursor-pointer"
          style={{ backgroundColor: 'var(--accent-rose)' }}
        >
          <Plus size={14} />
          <span>Add a book</span>
        </button>
      </div>

      {/* Add Book Panel with Live Real Cover & Metadata Search */}
      {showAdd && (
        <div className="soft-card p-5 space-y-4 animate-modal-pop">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif-display text-[24px] leading-none" style={{ color: 'var(--ink-primary)' }}>
                Add to your shelves
              </h2>
              <p className="text-[11.5px] mt-1" style={{ color: 'var(--ink-secondary)' }}>
                Type a book title to auto-find its real publisher cover, author, and page count.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>

          <form onSubmit={handleCreate} className="flex flex-wrap gap-3 items-end">
            <div className="flex-1 min-w-[220px]">
              <label className="text-[11px] font-semibold block mb-1" style={{ color: 'var(--ink-secondary)' }}>
                Book title
              </label>
              <div
                className="flex items-center gap-2 px-3 py-2 rounded-xl"
                style={{ backgroundColor: 'var(--bg-card-soft)', border: '1px solid var(--border-subtle)' }}
              >
                <Search size={13} style={{ color: 'var(--ink-muted)' }} />
                <input
                  autoFocus
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setChosenCoverUrl('');
                  }}
                  placeholder="e.g., The Secret History, Atomic Habits..."
                  className="flex-1 bg-transparent text-[13px] outline-none"
                  style={{ color: 'var(--ink-primary)' }}
                />
              </div>
            </div>

            <div className="w-48">
              <label className="text-[11px] font-semibold block mb-1" style={{ color: 'var(--ink-secondary)' }}>
                Author
              </label>
              <input
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Author name"
                className="w-full px-3 py-2 rounded-xl text-[13px] outline-none"
                style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)', border: '1px solid var(--border-subtle)' }}
              />
            </div>

            <div className="w-36">
              <label className="text-[11px] font-semibold block mb-1" style={{ color: 'var(--ink-secondary)' }}>
                Shelf status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as Book['status'])}
                className="w-full px-2.5 py-2 rounded-xl text-[12.5px] outline-none whitespace-nowrap"
                style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)', border: '1px solid var(--border-subtle)' }}
              >
                <option value="want">Want to read</option>
                <option value="reading">Reading now</option>
                <option value="finished">Finished</option>
              </select>
            </div>

            <div className="w-24">
              <label className="text-[11px] font-semibold block mb-1" style={{ color: 'var(--ink-secondary)' }}>
                Pages
              </label>
              <input
                type="number"
                value={pages}
                onChange={(e) => setPages(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-[12.5px] outline-none tabular-nums"
                style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)', border: '1px solid var(--border-subtle)' }}
              />
            </div>

            <div>
              <button
                type="submit"
                className="px-5 h-9 rounded-full text-[12.5px] font-semibold text-white cursor-pointer active:scale-95 transition-transform whitespace-nowrap"
                style={{ backgroundColor: 'var(--accent-rose)' }}
              >
                Place on shelf
              </button>
            </div>
          </form>

          {/* Live Matching Editions Strip (Click to Auto-Fill Real Cover + Metadata!) */}
          {(searching || searchHits.length > 0) && (
            <div className="space-y-2 pt-1">
              <div className="text-[11px] font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                {searching
                  ? 'Searching Open Library & Google Books for real covers...'
                  : 'Click a matching edition to use its official cover & details:'}
              </div>
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {searchHits.map((hit) => {
                  const selected = chosenCoverUrl === hit.coverUrl;
                  return (
                    <button
                      key={hit.key}
                      type="button"
                      onClick={() => {
                        setTitle(hit.title);
                        setAuthor(hit.author);
                        setPages(String(hit.pages));
                        setChosenCoverUrl(hit.coverUrl);
                      }}
                      className="flex items-center gap-2.5 p-2 rounded-2xl text-left shrink-0 transition-all cursor-pointer max-w-[240px]"
                      style={{
                        backgroundColor: selected ? 'var(--accent-rose-soft)' : 'var(--bg-card-soft)',
                        border: selected ? '1.5px solid var(--accent-rose)' : '1px solid var(--border-subtle)',
                      }}
                    >
                      <img
                        src={hit.coverUrl}
                        alt={hit.title}
                        className="w-10 h-14 object-cover rounded-md shrink-0 shadow-xs"
                      />
                      <div className="min-w-0">
                        <div className="text-[12px] font-semibold truncate" style={{ color: 'var(--ink-primary)' }}>
                          {hit.title}
                        </div>
                        <div className="text-[10.5px] truncate" style={{ color: 'var(--ink-secondary)' }}>
                          {hit.author}
                        </div>
                        <div className="text-[10px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                          {hit.pages}p {hit.year ? `· ${hit.year}` : ''}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3D Warm Wooden Bookcase */}
      <div
        className="rounded-[24px] overflow-hidden select-none"
        style={{
          background: 'linear-gradient(180deg, #6A4B37 0%, #5D402E 52%, #533827 100%)',
          boxShadow: 'inset 0 8px 24px rgba(0,0,0,0.32), var(--shadow-card)',
          border: '8px solid #7C5840',
        }}
      >
        {/* TOP SHELF: Reading now (Real Publisher Covers + +15p + Finish ✓) */}
        <div className="p-6 pb-4 relative">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#E8D5C4]/80 mb-4">
            Reading now ({reading.length})
          </div>

          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="flex flex-wrap items-end gap-7">
              {reading.length === 0 ? (
                <p className="text-[13px] text-[#E8D5C4]/75 py-6">
                  Nothing on the Reading Now shelf yet — click “Start reading” on any book below!
                </p>
              ) : (
                reading.map((book) => {
                  const cur = book.currentPage || 0;
                  const pct = Math.min(100, Math.round((cur / Math.max(1, book.totalPages)) * 100));
                  return (
                    <div key={book.id} className="flex items-end gap-4">
                      <button
                        type="button"
                        onClick={() => openBookModal(book)}
                        title="Click to edit shelf status, pages, or cover"
                        className="cursor-pointer transition-transform hover:-translate-y-1.5 text-left"
                      >
                        <BookCoverImage
                          book={book}
                          width={88}
                          height={130}
                          onAutoResolveCover={(url) => onUpdateBook(book.id, { coverUrl: url })}
                        />
                      </button>

                      <div className="pb-1 max-w-[190px]">
                        <button
                          type="button"
                          onClick={() => openBookModal(book)}
                          className="font-serif-display text-[20px] leading-snug text-[#FAF2EA] hover:underline text-left cursor-pointer"
                        >
                          {book.title}
                        </button>
                        <div className="text-[11px] text-[#DEC9B7]/85 mt-0.5 truncate">
                          {book.author}
                        </div>
                        <div className="mt-2.5 h-1.5 rounded-full bg-black/25 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#F2D3A8] transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-2">
                          <span className="text-[11px] font-medium text-[#EFE0D2] tabular-nums mr-1">
                            {cur}/{book.totalPages}p
                          </span>
                          <button
                            type="button"
                            onClick={() => onAdvancePage(book.id, 15)}
                            className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/15 hover:bg-white/25 text-[#FAF2EA] transition-colors cursor-pointer"
                          >
                            +15p
                          </button>
                          <button
                            type="button"
                            onClick={() => changeBookStatus(book, 'finished')}
                            title="Move to Finished shelf"
                            className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#74A77D]/85 hover:bg-[#74A77D] text-white inline-flex items-center gap-0.5 transition-colors cursor-pointer"
                          >
                            <Check size={10} strokeWidth={3} /> Finish
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Potted Plant on Right End */}
            <svg width="52" height="72" viewBox="0 0 52 72" className="shrink-0">
              <path d="M26 42 Q12 24 14 10 Q24 20 26 42 Z" fill="#77A777" />
              <path d="M26 42 Q40 22 38 8 Q28 20 26 42 Z" fill="#5D8E62" />
              <path d="M26 42 Q26 18 26 4 Q32 22 26 42 Z" fill="#8CC18D" />
              <path d="M13 42 L39 42 L35 68 L17 68 Z" fill="#C47458" />
              <rect x="11" y="39" width="30" height="6" rx="2" fill="#D58669" />
            </svg>
          </div>
        </div>

        <div
          className="h-3.5 w-full"
          style={{
            background: 'linear-gradient(180deg, #916B4E 0%, #6D4D36 100%)',
            boxShadow: '0 4px 10px rgba(0,0,0,0.35)',
          }}
        />

        {/* MIDDLE SHELF: Finished (Click any spine to see real cover & change status!) */}
        <div className="p-6 pb-4 relative">
          <div className="flex items-center justify-between mb-4">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#E8D5C4]/80">
              Finished ({finished.length}) · click any spine to view cover or change shelf
            </span>
            {hoveredBook && (
              <span className="text-[11.5px] font-medium text-[#F7E9DB] bg-black/25 px-3 py-0.5 rounded-full">
                {hoveredBook.title} · {hoveredBook.author} ({hoveredBook.totalPages}p)
              </span>
            )}
          </div>

          <div className="flex items-end justify-between gap-4">
            <div className="flex items-end gap-1.5 overflow-x-auto pb-0.5">
              {finished.map((book, idx) => {
                const heights = [108, 122, 102, 126, 114, 118, 106, 124, 110, 116, 112];
                const widths = [30, 34, 26, 32, 30, 35, 28, 30, 32, 29, 32];
                return (
                  <button
                    key={book.id}
                    type="button"
                    onClick={() => openBookModal(book)}
                    onMouseEnter={() => setHoveredBook(book)}
                    onMouseLeave={() => setHoveredBook(null)}
                    className="rounded-t-[4px] flex items-center justify-center shrink-0 transition-transform duration-200 hover:-translate-y-3 hover:-rotate-2 cursor-pointer"
                    style={{
                      width: widths[idx % widths.length],
                      height: heights[idx % heights.length],
                      backgroundColor: book.spineColor,
                      boxShadow: 'inset -4px 0 8px rgba(0,0,0,0.24), 2px 0 5px rgba(0,0,0,0.3)',
                    }}
                  >
                    <span
                      className="text-[10px] font-semibold tracking-tight truncate px-1"
                      style={{
                        color: book.accentColor,
                        writingMode: 'vertical-rl',
                        transform: 'rotate(180deg)',
                        maxHeight: '86%',
                      }}
                    >
                      {book.title}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-end gap-5 shrink-0">
              <div
                className="w-[82px] h-[94px] rounded-xl flex flex-col items-center justify-center"
                style={{
                  backgroundColor: '#FAF4EC',
                  border: '4px solid #D9C1A3',
                  boxShadow: '0 6px 14px rgba(0,0,0,0.38)',
                }}
              >
                <span className="font-serif-display text-[36px] leading-none text-[#3B2F2A]">
                  {finished.length}
                </span>
                <span className="text-[9.5px] font-semibold text-[#8C7A6B] mt-1">
                  {finished.length} of 24 in 2026
                </span>
              </div>

              <svg width="46" height="44" viewBox="0 0 46 44" className="shrink-0">
                <path d="M10 44 C10 24 14 14 23 14 C32 14 36 24 36 44 Z" fill="#231D29" />
                <polygon points="13,18 15,6 22,15" fill="#231D29" />
                <polygon points="33,18 31,6 24,15" fill="#231D29" />
                <circle cx="19" cy="25" r="2.2" fill="#FBE9A6" />
                <circle cx="27" cy="25" r="2.2" fill="#FBE9A6" />
                <circle cx="19.3" cy="24.6" r="0.8" fill="#1E1722" />
                <circle cx="27.3" cy="24.6" r="0.8" fill="#1E1722" />
              </svg>
            </div>
          </div>
        </div>

        <div
          className="h-3.5 w-full"
          style={{ background: 'linear-gradient(180deg, #916B4E 0%, #6D4D36 100%)' }}
        />

        {/* BOTTOM SHELF: Want to Read — Real Miniature Covers + 1-Click "Start reading →" */}
        <div className="px-6 py-5 bg-black/15 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#E8D5C4]/85">
              Want to read ({want.length})
            </span>
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="px-3.5 py-1.5 rounded-full bg-[#FAF4EE] hover:bg-white text-[#3B2F2A] text-[12px] font-semibold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Plus size={13} />
              <span>Add your next book</span>
            </button>
          </div>

          {want.length === 0 ? (
            <p className="text-[12px] text-[#E8D5C4]/70">
              Your wishlist shelf is empty — add a book above!
            </p>
          ) : (
            <div className="flex flex-wrap gap-3">
              {want.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center gap-3 p-2.5 pr-3 rounded-2xl bg-white/10 hover:bg-white/15 transition-colors max-w-[290px]"
                >
                  <button
                    type="button"
                    onClick={() => openBookModal(b)}
                    className="cursor-pointer shrink-0"
                    title="Inspect book"
                  >
                    <BookCoverImage
                      book={b}
                      width={42}
                      height={62}
                      onAutoResolveCover={(url) => onUpdateBook(b.id, { coverUrl: url })}
                    />
                  </button>
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => openBookModal(b)}
                      className="text-[12.5px] font-semibold text-[#FAF2EA] truncate block w-full text-left hover:underline cursor-pointer"
                    >
                      {b.title}
                    </button>
                    <div className="text-[10.5px] text-[#DEC9B7]/80 truncate">{b.author}</div>
                    <button
                      type="button"
                      onClick={() => changeBookStatus(b, 'reading')}
                      className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold bg-[#FAF4EE] hover:bg-white text-[#3B2F2A] transition-transform active:scale-95 cursor-pointer"
                    >
                      <BookOpen size={10} />
                      <span>Start reading</span>
                      <ArrowRight size={10} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Focus Garden + Hobby Spin Wheel Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Hobby & Activity Spin Wheel (7 cols) */}
        <div className="soft-card p-6 lg:col-span-7 flex flex-col items-center gap-4">
          <div className="w-full flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif-display text-[26px] leading-none" style={{ color: 'var(--ink-primary)' }}>
                Spin for a hobby
              </h2>
              <p className="text-[12px] mt-1" style={{ color: 'var(--ink-secondary)' }}>
                Not sure how to spend your free hour? Let the wheel pick your next cozy activity.
              </p>
            </div>
            <span
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold"
              style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-secondary)' }}
            >
              {wheelItems.length} ideas
            </span>
          </div>

          <div className="relative flex items-center justify-center my-2">
            <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20">
              <svg width="24" height="22" viewBox="0 0 24 22">
                <polygon points="12,21 2,2 22,2" fill="#3B2F2A" stroke="#FFFFFF" strokeWidth="2" />
              </svg>
            </div>

            <div
              className="w-[276px] h-[276px] sm:w-[300px] sm:h-[300px] relative"
              style={{
                transform: `rotate(${wheelDeg}deg)`,
                transition: spinning ? 'transform 3.4s cubic-bezier(0.14, 0.88, 0.22, 1)' : 'none',
              }}
            >
              <svg viewBox="0 0 300 300" className="w-full h-full drop-shadow-md">
                {wheelItems.map((item, idx) => {
                  const startRad = ((idx * sliceAngle - 90) * Math.PI) / 180;
                  const endRad = (((idx + 1) * sliceAngle - 90) * Math.PI) / 180;
                  const x1 = 150 + 138 * Math.cos(startRad);
                  const y1 = 150 + 138 * Math.sin(startRad);
                  const x2 = 150 + 138 * Math.cos(endRad);
                  const y2 = 150 + 138 * Math.sin(endRad);
                  const largeArc = sliceAngle > 180 ? 1 : 0;
                  const midAngle = idx * sliceAngle + sliceAngle / 2 - 90;

                  return (
                    <g key={item.id}>
                      <path
                        d={`M150 150 L${x1} ${y1} A138 138 0 ${largeArc} 1 ${x2} ${y2} Z`}
                        fill={item.color}
                        stroke="#FFFFFF"
                        strokeWidth="2.2"
                      />
                      <text
                        x="150"
                        y="150"
                        fill="#FFFFFF"
                        fontSize="9.6"
                        fontWeight="700"
                        textAnchor="middle"
                        transform={`rotate(${midAngle} 150 150) translate(82, 3.5)`}
                      >
                        {item.label.length > 13 ? `${item.label.slice(0, 12)}…` : item.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <button
              type="button"
              onClick={handleSpinWheel}
              disabled={spinning || wheelItems.length === 0}
              className="absolute z-20 w-16 h-16 rounded-full font-bold text-[13px] text-white shadow-lg transition-transform hover:scale-105 active:scale-95 disabled:opacity-75 cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-rose)',
                border: '4px solid #FFFFFF',
              }}
            >
              {spinning ? '...' : 'Spin'}
            </button>
          </div>

          {spinResult && (
            <div
              className="animate-modal-pop w-full p-3.5 rounded-2xl flex items-center justify-center gap-2 text-[13.5px] font-semibold"
              style={{ backgroundColor: 'var(--accent-rose-soft)', color: 'var(--ink-primary)' }}
            >
              <Sparkles size={15} style={{ color: 'var(--accent-rose)' }} />
              <span>
                Time for: <strong>{spinResult}</strong>!
              </span>
            </div>
          )}

          <div className="w-full space-y-2.5 pt-2" style={{ borderTop: '1px solid var(--border-subtle)' }}>
            <form onSubmit={handleCreateWheelItem} className="flex gap-2">
              <input
                value={newWheelLabel}
                onChange={(e) => setNewWheelLabel(e.target.value)}
                placeholder="Add a hobby or activity to the wheel..."
                className="flex-1 px-3.5 py-2 rounded-xl text-[12.5px] outline-none"
                style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)', border: '1px solid var(--border-subtle)' }}
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-[12px] font-semibold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--accent-rose)' }}
              >
                + Add
              </button>
            </form>

            <div className="flex flex-wrap gap-1.5">
              {wheelItems.map((item) => (
                <span
                  key={item.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold"
                  style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)' }}
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                  {item.label}
                  {wheelItems.length > 2 && (
                    <button
                      type="button"
                      onClick={() => onDeleteWheelItem(item.id)}
                      aria-label={`Remove ${item.label}`}
                      className="opacity-50 hover:opacity-100 cursor-pointer"
                    >
                      <Trash2 size={10} />
                    </button>
                  )}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Focus Garden (5 cols — moved cleanly from Journal!) */}
        <div className="soft-card p-6 lg:col-span-5 flex flex-col justify-between gap-4 relative">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-serif-display text-[26px] leading-none" style={{ color: 'var(--ink-primary)' }}>
                Focus garden
              </h2>
              <p className="text-[11.5px] mt-1" style={{ color: 'var(--ink-secondary)' }}>
                Plant a bloom whenever you finish a reading or creative session · {focusFlowers.length} in bloom
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onPlantFlower();
                setFlowerToast(true);
                window.setTimeout(() => setFlowerToast(false), 1800);
              }}
              className="px-3 py-1.5 rounded-full text-[11.5px] font-semibold text-white inline-flex items-center gap-1 active:scale-95 transition-transform cursor-pointer shadow-xs shrink-0"
              style={{ backgroundColor: 'var(--accent-sage)' }}
            >
              <Sprout size={12} /> Plant a seed
            </button>
          </div>

          {flowerToast && (
            <div
              className="animate-modal-pop px-3 py-1.5 rounded-full text-[11px] font-semibold text-white self-start"
              style={{ backgroundColor: 'var(--accent-sage)' }}
            >
              New flower bloomed in your garden! (+25 XP)
            </div>
          )}

          <div
            className="rounded-2xl overflow-hidden"
            style={{ background: 'linear-gradient(180deg, #D9ECF8 0%, #EFF7FA 62%, #86B383 62%, #689469 100%)' }}
          >
            <svg viewBox="0 0 320 156" className="w-full h-[176px]">
              <circle cx="272" cy="32" r="15" fill="#FFF1B5" />
              {focusFlowers.slice(-14).map((fl) => {
                const fx = 22 + (fl.xPct / 100) * 276;
                return (
                  <g key={fl.id} transform={`translate(${fx}, 130)`}>
                    <g className="animate-bloom">
                      <line x1="0" y1="0" x2="0" y2="-42" stroke="#3D6E46" strokeWidth="2.4" strokeLinecap="round" />
                      <ellipse cx="-6" cy="-16" rx="6" ry="2.5" fill="#52885A" transform="rotate(-24 -6 -16)" />
                      <ellipse cx="6" cy="-20" rx="6" ry="2.5" fill="#52885A" transform="rotate(24 6 -20)" />
                      <circle cx="0" cy="-44" r="8.5" fill={fl.color} />
                      <circle cx="0" cy="-44" r="3.2" fill="#FFF1B5" />
                    </g>
                  </g>
                );
              })}
            </svg>
          </div>

          <p className="text-[11.5px]" style={{ color: 'var(--ink-secondary)' }}>
            Every flower represents focused creative time — keep planting seeds as you read, craft, and explore your hobbies.
          </p>
        </div>
      </div>

      {/* 12-Week Reading Heatmap */}
      <div className="soft-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-serif-display text-[26px] leading-none" style={{ color: 'var(--ink-primary)' }}>
              Last 12 weeks
            </h2>
            <p className="text-[12px] mt-1" style={{ color: 'var(--ink-secondary)' }}>
              {hoveredCell
                ? `${hoveredCell.label}: ${hoveredCell.pages} pages read`
                : 'One square a day, darker means more pages'}
            </p>
          </div>
          <span
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11.5px] font-semibold"
            style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--accent-blue)' }}
          >
            <Flame size={12} /> 5-day run
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          <div className="md:col-span-8 overflow-x-auto pb-1">
            <div className="grid grid-flow-col gap-1.5 w-max">
              {readingHeatmap.cols.map((col, cIdx) => (
                <div key={cIdx} className="grid grid-rows-7 gap-1.5">
                  {col.map((cell, rIdx) => {
                    const blues = ['var(--bg-card-soft)', '#CEE2F3', '#99C2E6', '#659ED2', '#3B75B0'];
                    return (
                      <div
                        key={rIdx}
                        onMouseEnter={() => setHoveredCell({ label: cell.dateLabel, pages: cell.pages })}
                        onMouseLeave={() => setHoveredCell(null)}
                        title={`${cell.dateLabel}: ${cell.pages} pages`}
                        className="w-4 h-4 rounded-[4px] transition-transform hover:scale-125 cursor-pointer"
                        style={{ backgroundColor: blues[cell.level] }}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="flex items-center gap-1.5 text-[10px] mt-3" style={{ color: 'var(--ink-muted)' }}>
              <span>Less</span>
              {['var(--bg-card-soft)', '#CEE2F3', '#99C2E6', '#659ED2', '#3B75B0'].map((c, i) => (
                <span key={i} className="w-3 h-3 rounded-[3px] inline-block" style={{ backgroundColor: c }} />
              ))}
              <span>More</span>
            </div>
          </div>

          <div className="md:col-span-4 grid grid-cols-3 md:grid-cols-1 gap-2">
            <div className="p-3 rounded-2xl flex items-center justify-between" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
              <span className="text-[11.5px]" style={{ color: 'var(--ink-secondary)' }}>Best day</span>
              <span className="font-serif-display text-[24px] leading-none tabular-nums" style={{ color: 'var(--ink-primary)' }}>
                {readingHeatmap.best}p
              </span>
            </div>
            <div className="p-3 rounded-2xl flex items-center justify-between" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
              <span className="text-[11.5px]" style={{ color: 'var(--ink-secondary)' }}>Days read</span>
              <span className="font-serif-display text-[24px] leading-none tabular-nums" style={{ color: 'var(--ink-primary)' }}>
                {readingHeatmap.daysRead}
              </span>
            </div>
            <div className="p-3 rounded-2xl flex items-center justify-between" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
              <span className="text-[11.5px]" style={{ color: 'var(--ink-secondary)' }}>Average</span>
              <span className="font-serif-display text-[24px] leading-none tabular-nums" style={{ color: 'var(--ink-primary)' }}>
                {readingHeatmap.avg}p
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Book Detail, Shelf Status Switcher & Real Cover Selector Modal */}
      {selectedBook && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
          onClick={() => setSelectedBookId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="soft-card animate-modal-pop w-full max-w-lg max-h-[88vh] overflow-y-auto p-6 space-y-5"
            style={{ boxShadow: 'var(--shadow-float)' }}
          >
            <div className="flex items-start gap-4">
              <BookCoverImage
                book={selectedBook}
                width={102}
                height={152}
                onAutoResolveCover={(url) => onUpdateBook(selectedBook.id, { coverUrl: url })}
              />

              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="font-serif-display text-[28px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
                      {selectedBook.title}
                    </h2>
                    <p className="text-[12.5px]" style={{ color: 'var(--ink-secondary)' }}>
                      {selectedBook.author}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedBookId(null)}
                    className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer shrink-0"
                  >
                    <X size={15} />
                  </button>
                </div>

                {/* Star Rating */}
                <div className="flex items-center gap-1 pt-1">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const filled = (selectedBook.rating || 0) >= star;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => onUpdateBook(selectedBook.id, { rating: star })}
                        aria-label={`Rate ${star} stars`}
                        className="cursor-pointer transition-transform hover:scale-110"
                        style={{ color: filled ? '#E0A83B' : 'var(--border-strong)' }}
                      >
                        <Star size={16} fill={filled ? 'currentColor' : 'none'} />
                      </button>
                    );
                  })}
                </div>

                {/* Cover Actions: Find Real Covers / Upload Custom Cover */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => loadAlternateCovers(selectedBook)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer hover:bg-[var(--bg-hover)]"
                    style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)', border: '1px solid var(--border-subtle)' }}
                  >
                    <RefreshCw size={11} className={loadingAltCovers ? 'animate-spin' : ''} />
                    <span>Find edition covers</span>
                  </button>
                  <label
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer hover:bg-[var(--bg-hover)]"
                    style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)', border: '1px solid var(--border-subtle)' }}
                  >
                    <Upload size={11} />
                    <span>Upload cover</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleUploadCustomCover(selectedBook.id, e)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Alternate Real Cover Picker */}
            {altCovers.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                  Choose an official edition cover:
                </p>
                <div className="flex gap-2.5 overflow-x-auto pb-1">
                  {altCovers.map((url) => (
                    <button
                      key={url}
                      type="button"
                      onClick={() => onUpdateBook(selectedBook.id, { coverUrl: url })}
                      className="shrink-0 rounded-lg overflow-hidden cursor-pointer transition-transform hover:scale-105"
                      style={{
                        outline:
                          selectedBook.coverUrl === url
                            ? '2.5px solid var(--accent-rose)'
                            : '1px solid var(--border-subtle)',
                        outlineOffset: 2,
                      }}
                    >
                      <img src={url} alt="Edition cover" className="w-14 h-20 object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 3-Way Shelf Status Switcher */}
            <div>
              <label className="text-[11.5px] font-semibold block mb-2" style={{ color: 'var(--ink-secondary)' }}>
                Shelf status
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['want', 'reading', 'finished'] as const).map((st) => {
                  const active = selectedBook.status === st;
                  const meta = STATUS_META[st];
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => changeBookStatus(selectedBook, st)}
                      className="py-2.5 px-3 rounded-2xl text-[12px] font-semibold transition-all cursor-pointer active:scale-95"
                      style={{
                        backgroundColor: active ? meta.color : 'var(--bg-card-soft)',
                        color: active ? '#FFFFFF' : 'var(--ink-primary)',
                        border: active ? '1px solid transparent' : '1px solid var(--border-subtle)',
                      }}
                    >
                      {meta.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Reading Progress Page Editor */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11.5px] font-semibold block mb-1" style={{ color: 'var(--ink-secondary)' }}>
                  Current page
                </label>
                <input
                  type="number"
                  min={0}
                  max={selectedBook.totalPages}
                  value={selectedBook.currentPage || 0}
                  onChange={(e) => {
                    const nextP = Math.max(
                      0,
                      Math.min(selectedBook.totalPages, Number(e.target.value) || 0)
                    );
                    onUpdateBook(selectedBook.id, {
                      currentPage: nextP,
                      status:
                        nextP >= selectedBook.totalPages
                          ? 'finished'
                          : nextP > 0 && selectedBook.status === 'want'
                          ? 'reading'
                          : selectedBook.status,
                    });
                  }}
                  className="w-full px-3 py-2 rounded-xl text-[13px] outline-none tabular-nums"
                  style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)', border: '1px solid var(--border-subtle)' }}
                />
              </div>
              <div>
                <label className="text-[11.5px] font-semibold block mb-1" style={{ color: 'var(--ink-secondary)' }}>
                  Total pages
                </label>
                <input
                  type="number"
                  min={1}
                  value={selectedBook.totalPages}
                  onChange={(e) =>
                    onUpdateBook(selectedBook.id, {
                      totalPages: Math.max(1, Number(e.target.value) || 100),
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl text-[13px] outline-none tabular-nums"
                  style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)', border: '1px solid var(--border-subtle)' }}
                />
              </div>
            </div>

            {/* Footer Delete & Done */}
            <div className="flex items-center justify-between pt-2" style={{ borderTop: '1px solid var(--border-subtle)' }}>
              <button
                type="button"
                onClick={() => {
                  const id = selectedBook.id;
                  setSelectedBookId(null);
                  onDeleteBook(id);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold hover:bg-red-500/10 cursor-pointer"
                style={{ color: '#C84B5B' }}
              >
                <Trash2 size={13} /> Delete book
              </button>
              <button
                type="button"
                onClick={() => setSelectedBookId(null)}
                className="px-5 py-2 rounded-full text-[12.5px] font-semibold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--accent-rose)' }}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
