import React, { useState } from 'react';
import { Heart, Plus, Sparkles, Star, X } from 'lucide-react';
import type { MemoryJar } from '../types';
import { AnimatedJarCard } from '../components/AnimatedJarCard';

interface JarsViewProps {
  jars: MemoryJar[];
  onCreateJar: (jar: Omit<MemoryJar, 'id' | 'notes' | 'baseCountOffset'>) => void;
  onAddNote: (jarId: string, text: string, unlockDate?: string) => void;
  onDeleteNote: (jarId: string, noteId: string) => void;
  onDeleteJar: (jarId: string) => void;
}

const THEME_SWATCHES: { id: MemoryJar['themeColor']; label: string; bg: string; accent: string }[] = [
  { id: 'plum', label: 'Velvet Plum', bg: '#2B1426', accent: '#D95D8F' },
  { id: 'amber', label: 'Honey Parchment', bg: '#312318', accent: '#D69449' },
  { id: 'sage', label: 'Botanical Sage', bg: '#1A2B22', accent: '#6FA982' },
  { id: 'sky', label: 'Midnight Sky', bg: '#182438', accent: '#6E9FD4' },
  { id: 'rose', label: 'Berry Rose', bg: '#381C26', accent: '#DE738C' },
];

export const JarsView: React.FC<JarsViewProps> = ({
  jars,
  onCreateJar,
  onAddNote,
  onDeleteNote,
  onDeleteJar,
}) => {
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [eyebrow, setEyebrow] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [placeholder, setPlaceholder] = useState('');
  const [themeColor, setThemeColor] = useState<MemoryJar['themeColor']>('plum');
  const [sealIcon, setSealIcon] = useState<MemoryJar['sealIcon']>('heart');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreateJar({
      name: name.trim(),
      eyebrow: (eyebrow.trim() || name.trim()).toUpperCase().slice(0, 24),
      subtitle: subtitle.trim() || 'Tuck quiet memories, wishes, and notes inside.',
      placeholder: placeholder.trim() || 'Write a note to fold inside this jar...',
      themeColor,
      sealIcon,
    });
    setName('');
    setEyebrow('');
    setSubtitle('');
    setPlaceholder('');
    setCreateOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11.5px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
            Memory &amp; Letter Jars
          </p>
          <h1 className="font-serif-display text-[38px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
            Keep what matters
          </h1>
          <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
            Create your own glass jars — gratitude notes, letters to your future self, dreams, or small wins.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="h-9 px-4 rounded-full flex items-center gap-1.5 text-[12.5px] font-semibold text-white shadow-sm transition-transform active:scale-[0.97] hover:brightness-105 cursor-pointer"
          style={{ backgroundColor: 'var(--accent-rose)' }}
        >
          <Plus size={14} strokeWidth={2.5} />
          <span>Create new jar</span>
        </button>
      </div>

      {/* Jars Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {jars.map((jar) => (
          <AnimatedJarCard
            key={jar.id}
            jar={jar}
            onAddNote={onAddNote}
            onDeleteNote={onDeleteNote}
            onDeleteJar={jars.length > 1 ? onDeleteJar : undefined}
          />
        ))}
      </div>

      {/* Create New Custom Jar Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs"
          onClick={() => setCreateOpen(false)}
        >
          <form
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
            className="soft-card animate-modal-pop w-full max-w-md p-6 space-y-4"
            style={{ boxShadow: 'var(--shadow-float)' }}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
                  Custom glass jar
                </p>
                <h2 className="font-serif-display text-[28px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
                  Create your own jar
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"
                style={{ color: 'var(--ink-secondary)' }}
              >
                <X size={15} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[11.5px] font-semibold block mb-1" style={{ color: 'var(--ink-secondary)' }}>
                  Jar title
                </label>
                <input
                  autoFocus
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Letters to 30-year-old me, Date ideas, Affirmations..."
                  className="w-full px-3.5 py-2.5 rounded-xl text-[13px] outline-none"
                  style={{
                    backgroundColor: 'var(--bg-card-soft)',
                    color: 'var(--ink-primary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11.5px] font-semibold block mb-1" style={{ color: 'var(--ink-secondary)' }}>
                    Envelope label
                  </label>
                  <input
                    value={eyebrow}
                    onChange={(e) => setEyebrow(e.target.value)}
                    placeholder="e.g., DEAR FUTURE ME"
                    className="w-full px-3 py-2 rounded-xl text-[12.5px] outline-none"
                    style={{
                      backgroundColor: 'var(--bg-card-soft)',
                      color: 'var(--ink-primary)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  />
                </div>

                <div>
                  <label className="text-[11.5px] font-semibold block mb-1" style={{ color: 'var(--ink-secondary)' }}>
                    Wax seal stamp
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'heart', icon: Heart, label: 'Heart' },
                        { id: 'star', icon: Star, label: 'Star' },
                        { id: 'sparkle', icon: Sparkles, label: 'Sparkle' },
                      ] as const
                    ).map(({ id, icon: Icon, label }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setSealIcon(id)}
                        title={label}
                        className="py-2 rounded-xl flex items-center justify-center cursor-pointer transition-colors"
                        style={{
                          backgroundColor: sealIcon === id ? 'var(--accent-rose)' : 'var(--bg-card-soft)',
                          color: sealIcon === id ? '#FFFFFF' : 'var(--ink-secondary)',
                        }}
                      >
                        <Icon size={14} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="text-[11.5px] font-semibold block mb-1" style={{ color: 'var(--ink-secondary)' }}>
                  Short description
                </label>
                <input
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="What will you collect inside this jar?"
                  className="w-full px-3 py-2 rounded-xl text-[12.5px] outline-none"
                  style={{
                    backgroundColor: 'var(--bg-card-soft)',
                    color: 'var(--ink-primary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                />
              </div>

              <div>
                <label className="text-[11.5px] font-semibold block mb-1.5" style={{ color: 'var(--ink-secondary)' }}>
                  Jar mood &amp; velvet tint
                </label>
                <div className="flex items-center gap-2.5">
                  {THEME_SWATCHES.map((sw) => {
                    const active = themeColor === sw.id;
                    return (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => setThemeColor(sw.id)}
                        title={sw.label}
                        className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                        style={{
                          backgroundColor: sw.bg,
                          outline: active ? `2.5px solid ${sw.accent}` : '1px solid var(--border-subtle)',
                          outlineOffset: 2,
                        }}
                      >
                        <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: sw.accent }} />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2" style={{ borderTop: '1px solid var(--border-subtle)' }}>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 rounded-full text-[12px] font-semibold cursor-pointer"
                style={{ color: 'var(--ink-secondary)' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full text-[12.5px] font-semibold text-white cursor-pointer active:scale-[0.97] transition-transform"
                style={{ backgroundColor: 'var(--accent-rose)' }}
              >
                Create jar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
