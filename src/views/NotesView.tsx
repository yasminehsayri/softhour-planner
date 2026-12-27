import React, { useMemo, useRef, useState } from 'react';
import {
  Bold,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  Heading1,
  Heading2,
  Highlighter,
  Italic,
  LayoutGrid,
  List,
  ListOrdered,
  Plus,
  Search,
  Trash2,
  Underline,
  X,
} from 'lucide-react';
import type { NoteItem } from '../types';

interface NotesViewProps {
  notes: NoteItem[];
  onSaveNote: (note: NoteItem) => void;
  onCreateNote: (note: Omit<NoteItem, 'id'>) => void;
  onDeleteNote: (id: string) => void;
}

const CATEGORIES: ('All' | NoteItem['category'])[] = [
  'All',
  'Notes',
  'Work & Study',
  'Ideas & Projects',
  'Recipes',
];

const BOOK_FONTS = [
  { id: 'serif' as const, label: 'Editorial', family: '"Instrument Serif", Georgia, serif', size: '19px' },
  { id: 'sans' as const, label: 'Clean Sans', family: '"Plus Jakarta Sans", sans-serif', size: '14.5px' },
  { id: 'hand' as const, label: 'Script', family: 'Georgia, cursive', size: '16.5px' },
  { id: 'mono' as const, label: 'Typewriter', family: 'ui-monospace, monospace', size: '13.5px' },
];

function getSheets(note: NoteItem | null): string[] {
  if (!note) return [''];
  if (note.sheets && note.sheets.length > 0) return note.sheets;
  return [note.content.replace(/\n/g, '<br/>')];
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').trim();
}

export const NotesView: React.FC<NotesViewProps> = ({
  notes,
  onSaveNote,
  onCreateNote,
  onDeleteNote,
}) => {
  const [viewMode, setViewMode] = useState<'book' | 'cards'>('book');
  const [query, setQuery] = useState('');
  const [activeCat, setActiveCat] = useState<'All' | NoteItem['category']>('All');
  const [editing, setEditing] = useState<NoteItem | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Open-Book Rich-Text Notebook state
  const [activeBookId, setActiveBookId] = useState<string>(notes[0]?.id || '');
  const [sheetIdx, setSheetIdx] = useState(0);
  const editorRef = useRef<HTMLDivElement | null>(null);

  const filtered = notes.filter((n) => {
    const matchesCat = activeCat === 'All' || n.category === activeCat;
    const matchesQuery =
      !query.trim() ||
      n.title.toLowerCase().includes(query.toLowerCase()) ||
      n.content.toLowerCase().includes(query.toLowerCase());
    return matchesCat && matchesQuery;
  });

  const activeNote = notes.find((n) => n.id === activeBookId) || notes[0] || null;
  const sheets = getSheets(activeNote);
  const safeSheetIdx = Math.min(sheetIdx, Math.max(0, sheets.length - 1));
  const sheetKey = `${activeNote?.id || 'none'}-${safeSheetIdx}`;
  const currentFont = BOOK_FONTS.find((f) => f.id === (activeNote?.font || 'serif')) || BOOK_FONTS[0];

  const wordStats = useMemo(() => {
    const plain = stripHtml(sheets[safeSheetIdx] || '');
    const words = plain ? plain.split(/\s+/).filter(Boolean).length : 0;
    return { words, mins: Math.max(1, Math.ceil(words / 200)) };
  }, [sheets, safeSheetIdx]);

  // Hydrate contentEditable safely on sheet mount so writing NEVER disappears when flipping pages
  const attachEditorRef = (el: HTMLDivElement | null) => {
    editorRef.current = el;
    if (el && el.dataset.sheetKey !== sheetKey) {
      el.innerHTML = sheets[safeSheetIdx] || '';
      el.dataset.sheetKey = sheetKey;
    }
  };

  const persistSheetHtml = (html: string) => {
    if (!activeNote) return;
    const nextSheets = [...sheets];
    nextSheets[safeSheetIdx] = html;
    onSaveNote({
      ...activeNote,
      sheets: nextSheets,
      content: stripHtml(nextSheets[0] || ''),
      updatedAt: 'Just now',
    });
  };

  const runExec = (cmd: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, value);
    if (editorRef.current) persistSheetHtml(editorRef.current.innerHTML);
  };

  const handleAddSheet = () => {
    if (!activeNote) return;
    const nextSheets = [...sheets, ''];
    onSaveNote({ ...activeNote, sheets: nextSheets, updatedAt: 'Just now' });
    setSheetIdx(nextSheets.length - 1);
  };

  const handleExportHtml = () => {
    if (!activeNote) return;
    const blob = new Blob(
      [`<h1>${activeNote.title}</h1>\n${sheets.join('<hr/>')}`],
      { type: 'text/html;charset=utf-8' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeNote.title.toLowerCase().replace(/\s+/g, '-') || 'notebook'}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const openNew = () => {
    setIsCreating(true);
    setEditing({
      id: '',
      title: '',
      category: activeCat === 'All' ? 'Notes' : activeCat,
      updatedAt: 'Just now',
      content: '',
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) return;
    if (isCreating) {
      onCreateNote({
        title: editing.title.trim(),
        category: editing.category,
        updatedAt: 'Just now',
        content: editing.content,
        sheets: [editing.content.replace(/\n/g, '<br/>')],
        font: 'serif',
      });
    } else {
      onSaveNote({ ...editing, updatedAt: 'Just now' });
    }
    setEditing(null);
    setIsCreating(false);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11.5px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
            Notebook &amp; Index Cards
          </p>
          <h1 className="font-serif-display text-[38px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
            Things worth keeping
          </h1>
          <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
            Write in your lined open-book rich-text journal or browse quiet index cards.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-full p-1" style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}>
            <button
              type="button"
              onClick={() => setViewMode('book')}
              className="px-3 py-1 rounded-full text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: viewMode === 'book' ? 'var(--bg-pill-active)' : 'transparent',
                color: viewMode === 'book' ? 'var(--ink-primary)' : 'var(--ink-secondary)',
              }}
            >
              <BookOpen size={12} /> Open Book
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className="px-3 py-1 rounded-full text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: viewMode === 'cards' ? 'var(--bg-pill-active)' : 'transparent',
                color: viewMode === 'cards' ? 'var(--ink-primary)' : 'var(--ink-secondary)',
              }}
            >
              <LayoutGrid size={12} /> Index Cards
            </button>
          </div>

          <button
            type="button"
            onClick={openNew}
            className="h-9 px-4 rounded-full flex items-center gap-1.5 text-[12.5px] font-semibold text-white shadow-sm hover:brightness-105 cursor-pointer"
            style={{ backgroundColor: 'var(--accent-rose)' }}
          >
            <Plus size={14} />
            <span>New page</span>
          </button>
        </div>
      </div>

      {/* OPEN-BOOK RICH-TEXT NOTEBOOK SPREAD */}
      {viewMode === 'book' && activeNote && (
        <div
          className="rounded-[26px] p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-strong)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          {/* Left Book Page: Table of Contents / Chapters */}
          <div
            className="lg:col-span-4 rounded-2xl p-4 flex flex-col justify-between gap-3"
            style={{ backgroundColor: 'var(--bg-card-soft)', border: '1px solid var(--border-subtle)' }}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-rose)' }}>
                  Book Index ({notes.length})
                </span>
                <button
                  type="button"
                  onClick={openNew}
                  className="text-[11px] font-semibold hover:underline cursor-pointer"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  + Add chapter
                </button>
              </div>

              <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
                {notes.map((n, idx) => {
                  const selected = n.id === activeNote.id;
                  return (
                    <div
                      key={n.id}
                      onClick={() => {
                        setActiveBookId(n.id);
                        setSheetIdx(0);
                      }}
                      className="group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl cursor-pointer transition-colors"
                      style={{
                        backgroundColor: selected ? 'var(--bg-card)' : 'transparent',
                        border: selected ? '1px solid var(--border-strong)' : '1px solid transparent',
                      }}
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] font-semibold" style={{ color: 'var(--ink-muted)' }}>
                          Ch. {idx + 1} · {n.category}
                        </div>
                        <div className="font-serif-display text-[19px] leading-snug truncate" style={{ color: 'var(--ink-primary)' }}>
                          {n.title}
                        </div>
                      </div>
                      {notes.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteNote(n.id);
                          }}
                          aria-label={`Delete ${n.title}`}
                          className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-500 cursor-pointer"
                          style={{ color: 'var(--ink-muted)' }}
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between text-[11px]" style={{ borderTop: '1px solid var(--border-subtle)', color: 'var(--ink-secondary)' }}>
              <span>{wordStats.words} words · {wordStats.mins}m read</span>
              <button
                type="button"
                onClick={handleExportHtml}
                className="inline-flex items-center gap-1 font-semibold hover:underline cursor-pointer"
              >
                <Download size={12} /> Export
              </button>
            </div>
          </div>

          {/* Right Book Page: Rich-Text Formatting Toolbar + Fixed-Height Lined Sheet */}
          <div className="lg:col-span-8 flex flex-col gap-3">
            {/* Formatting Toolbar */}
            <div
              className="flex flex-wrap items-center gap-1 p-2 rounded-2xl"
              style={{ backgroundColor: 'var(--bg-card-soft)', border: '1px solid var(--border-subtle)' }}
            >
              <button type="button" onClick={() => runExec('formatBlock', 'H1')} title="Heading 1" className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"><Heading1 size={14} /></button>
              <button type="button" onClick={() => runExec('formatBlock', 'H2')} title="Heading 2" className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"><Heading2 size={14} /></button>
              <button type="button" onClick={() => runExec('bold')} title="Bold" className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"><Bold size={13} /></button>
              <button type="button" onClick={() => runExec('italic')} title="Italic" className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"><Italic size={13} /></button>
              <button type="button" onClick={() => runExec('underline')} title="Underline" className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"><Underline size={13} /></button>
              <button type="button" onClick={() => runExec('hiliteColor', '#FDE68A')} title="Highlight" className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"><Highlighter size={13} /></button>
              <button type="button" onClick={() => runExec('insertUnorderedList')} title="Bullet list" className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"><List size={14} /></button>
              <button type="button" onClick={() => runExec('insertOrderedList')} title="Numbered list" className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"><ListOrdered size={14} /></button>

              <span className="h-4 w-px mx-1" style={{ backgroundColor: 'var(--border-strong)' }} />

              {/* Font Family Selector */}
              {BOOK_FONTS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onSaveNote({ ...activeNote, font: f.id })}
                  className="px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer"
                  style={{
                    backgroundColor: (activeNote.font || 'serif') === f.id ? 'var(--bg-card)' : 'transparent',
                    color: 'var(--ink-primary)',
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Editable Title + Lined Book Sheet */}
            <div
              className="rounded-2xl p-5 flex flex-col justify-between"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <input
                value={activeNote.title}
                onChange={(e) => onSaveNote({ ...activeNote, title: e.target.value, updatedAt: 'Just now' })}
                className="font-serif-display text-[30px] bg-transparent outline-none mb-2"
                style={{ color: 'var(--ink-primary)' }}
              />

              <div
                key={sheetKey}
                ref={attachEditorRef}
                contentEditable
                suppressContentEditableWarning
                onInput={(e) => persistSheetHtml((e.currentTarget as HTMLDivElement).innerHTML)}
                className="notebook-lined-paper min-h-[340px] max-h-[384px] overflow-y-auto outline-none px-1"
                style={{
                  fontFamily: currentFont.family,
                  fontSize: currentFont.size,
                  color: 'var(--ink-primary)',
                }}
              />

              {/* Sheet Continuation Pagination */}
              <div className="mt-4 pt-3 flex items-center justify-between" style={{ borderTop: '1px solid var(--border-subtle)' }}>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safeSheetIdx <= 0}
                    onClick={() => setSheetIdx((i) => Math.max(0, i - 1))}
                    className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] disabled:opacity-35 cursor-pointer"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <span className="text-[11.5px] font-semibold tabular-nums" style={{ color: 'var(--ink-secondary)' }}>
                    Sheet {safeSheetIdx + 1} of {sheets.length}
                  </span>
                  <button
                    type="button"
                    disabled={safeSheetIdx >= sheets.length - 1}
                    onClick={() => setSheetIdx((i) => Math.min(sheets.length - 1, i + 1))}
                    className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] disabled:opacity-35 cursor-pointer"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAddSheet}
                  className="px-3 py-1 rounded-full text-[11.5px] font-semibold hover:bg-[var(--bg-hover)] cursor-pointer"
                  style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-subtle)', color: 'var(--ink-primary)' }}
                >
                  + Add continuation sheet
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* INDEX CARDS VIEW */}
      {viewMode === 'cards' && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <div
              className="flex items-center gap-2 px-3.5 py-2 rounded-full min-w-[220px] flex-1 max-w-[320px]"
              style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}
            >
              <Search size={14} style={{ color: 'var(--ink-muted)' }} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search notes..."
                className="flex-1 bg-transparent text-[12.5px] outline-none"
                style={{ color: 'var(--ink-primary)' }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORIES.map((cat) => {
                const active = activeCat === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCat(cat)}
                    className="px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition-all cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--ink-primary)' : 'var(--bg-card)',
                      color: active ? 'var(--bg-card)' : 'var(--ink-secondary)',
                      border: active ? '1px solid transparent' : '1px solid var(--border-subtle)',
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((note) => (
              <div
                key={note.id}
                onClick={() => {
                  setIsCreating(false);
                  setEditing(note);
                }}
                className="soft-card group p-5 text-left flex flex-col justify-between transition-all hover:-translate-y-0.5 cursor-pointer min-h-[168px]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[10.5px] font-medium mb-2" style={{ color: 'var(--ink-muted)' }}>
                    <span>{note.category}</span>
                    <div className="flex items-center gap-2">
                      <span>{note.updatedAt}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteNote(note.id);
                        }}
                        aria-label={`Delete ${note.title}`}
                        className="opacity-0 group-hover:opacity-100 hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                  <h2 className="font-serif-display text-[23px] leading-snug mb-2" style={{ color: 'var(--ink-primary)' }}>
                    {note.title}
                  </h2>
                  <p
                    className="text-[12.5px] leading-relaxed whitespace-pre-line line-clamp-4"
                    style={{ color: 'var(--ink-secondary)' }}
                  >
                    {note.content}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Index-Card Create/Edit Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="soft-card animate-modal-pop w-full max-w-lg p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <select
                value={editing.category}
                onChange={(e) =>
                  setEditing({ ...editing, category: e.target.value as NoteItem['category'] })
                }
                className="px-3 py-1 rounded-full text-[11.5px] font-semibold outline-none"
                style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-secondary)' }}
              >
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"
                style={{ color: 'var(--ink-secondary)' }}
              >
                <X size={15} />
              </button>
            </div>

            <input
              autoFocus
              value={editing.title}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              placeholder="Page title..."
              className="w-full font-serif-display text-[30px] bg-transparent outline-none"
              style={{ color: 'var(--ink-primary)' }}
            />

            <textarea
              rows={7}
              value={editing.content}
              onChange={(e) => setEditing({ ...editing, content: e.target.value })}
              placeholder="Write your thoughts here..."
              className="w-full p-3.5 rounded-2xl text-[13px] leading-relaxed outline-none resize-none"
              style={{
                backgroundColor: 'var(--bg-card-soft)',
                color: 'var(--ink-primary)',
                border: '1px solid var(--border-subtle)',
              }}
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-full text-[12px] font-semibold cursor-pointer"
                style={{ color: 'var(--ink-secondary)' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full text-[12.5px] font-semibold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--accent-rose)' }}
              >
                Save page
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
