import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpToLine,
  Image as ImageIcon,
  LayoutGrid,
  Move,
  Plus,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type { VisionCard } from '../types';

interface VisionBoardViewProps {
  cards: VisionCard[];
  onAddCard: (card: Omit<VisionCard, 'id'>) => void;
  onUpdateCard: (id: string, patch: Partial<VisionCard>) => void;
  onDeleteCard: (id: string) => void;
}

type BoardSurface = 'linen' | 'grid' | 'cork' | 'plum';

const BOARD_SURFACES: Record<
  BoardSurface,
  { label: string; bg: string; bgImage?: string; border: string }
> = {
  linen: {
    label: 'Warm Linen',
    bg: 'var(--bg-card-soft)',
    bgImage:
      'radial-gradient(rgba(166, 124, 108, 0.14) 1px, transparent 1px)',
    border: 'var(--border-subtle)',
  },
  grid: {
    label: 'Canva Grid',
    bg: 'var(--bg-card)',
    bgImage:
      'linear-gradient(to right, rgba(166, 124, 108, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(166, 124, 108, 0.08) 1px, transparent 1px)',
    border: 'var(--border-subtle)',
  },
  cork: {
    label: 'Cozy Cork',
    bg: '#E8D5BE',
    bgImage:
      'radial-gradient(rgba(130, 88, 52, 0.14) 1.2px, transparent 1.2px)',
    border: '#D6BEA2',
  },
  plum: {
    label: 'Plum Studio',
    bg: '#231A2B',
    bgImage:
      'radial-gradient(rgba(222, 128, 147, 0.16) 1px, transparent 1px)',
    border: '#3C2D47',
  },
};

// Fetch real, free, keyless high-res photographs matched to ANY dream topic via Wikimedia Commons API
const topicPhotoCache = new Map<string, string[]>();

function refineDreamQuery(raw: string): string {
  const lower = raw.trim().toLowerCase();
  if (/^(money|wealth|rich|cash|dollar|finance)$/.test(lower)) {
    return 'gold coins banknotes luxury wealth';
  }
  if (/caf|coffee|write from/.test(lower)) {
    return 'coffee cup croissant Parisian cafe table sunlight';
  }
  if (/unplug|cabin|autumn/.test(lower)) {
    return 'autumn forest wooden cabin cozy landscape';
  }
  return raw.trim();
}

async function searchDreamPhotos(topic: string): Promise<string[]> {
  const key = topic.trim().toLowerCase();
  if (!key) return [];
  if (topicPhotoCache.has(key)) return topicPhotoCache.get(key)!;

  try {
    const refined = refineDreamQuery(topic);
    const query = encodeURIComponent(`${refined} filetype:bitmap`);
    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${query}&gsrlimit=18&prop=imageinfo&iiprop=url|mime&iiurlwidth=640&format=json&origin=*`;
    const res = await fetch(url);
    if (!res.ok) return [];
    const data = await res.json();
    const pages = Object.values(
      (data?.query?.pages || {}) as Record<
        string,
        {
          title?: string;
          imageinfo?: { thumburl?: string; url?: string; mime?: string }[];
        }
      >
    );

    const urls = pages
      .map((p) => {
        const info = p.imageinfo?.[0];
        if (!info) return null;
        if (info.mime && !/^image\/(jpeg|jpg|png|webp)$/i.test(info.mime)) return null;
        const title = (p.title || '').toLowerCase();
        if (
          /(logo|icon|flag|map|diagram|chart|coat of arms|seal|signature|museum|artifact|catalog|concert|band|policeman|scale|ruler|portrait|gravestone)/.test(
            title
          )
        ) {
          return null;
        }
        return info.thumburl || info.url || null;
      })
      .filter((u): u is string => Boolean(u));

    topicPhotoCache.set(key, urls);
    return urls;
  } catch {
    return [];
  }
}

const TopicFallbackArtwork: React.FC<{ topic: string }> = ({ topic }) => {
  const lower = topic.toLowerCase();
  const hash = Array.from(lower).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const palettes = [
    ['#F4D7DC', '#E6B2C0', '#8F4D63'],
    ['#DCE9F5', '#AAC9E4', '#4B6F94'],
    ['#E4EFE4', '#B5D2B8', '#4F7A56'],
    ['#F7E7CF', '#E3C296', '#8C6239'],
    ['#E9E1F5', '#C2B0E0', '#67538C'],
  ];
  const [c1, c2, c3] = palettes[hash % palettes.length];
  return (
    <svg viewBox="0 0 220 175" className="w-full h-full pointer-events-none">
      <defs>
        <linearGradient id={`dreamGrad-${hash}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={c1} />
          <stop offset="100%" stopColor={c2} />
        </linearGradient>
      </defs>
      <rect width="220" height="175" fill={`url(#dreamGrad-${hash})`} />
      <circle cx="110" cy="86" r="46" fill="#FFFFFF" opacity="0.28" />
      <path d="M110 48 L116 78 L146 84 L116 90 L110 120 L104 90 L74 84 L104 78 Z" fill={c3} opacity="0.72" />
    </svg>
  );
};

const DreamPhotoFrame: React.FC<{
  card: VisionCard;
  onUpdateUrl: (url: string, nextSeed: number) => void;
}> = ({ card, onUpdateUrl }) => {
  const topic = card.prompt || card.caption || 'aesthetic dream';
  const seed = card.seed || 0;
  const isCustomUpload = Boolean(card.imageUrl?.startsWith('data:'));
  const hasStoredUrl = Boolean(
    card.imageUrl &&
      !card.imageUrl.includes('pollinations.ai') &&
      (card.imageUrl.startsWith('data:') || card.imageUrl.startsWith('https://upload.wikimedia.org'))
  );

  const [resolvedUrl, setResolvedUrl] = useState<string | null>(hasStoredUrl ? card.imageUrl! : null);
  const [loading, setLoading] = useState(!hasStoredUrl);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (isCustomUpload) {
      setResolvedUrl(card.imageUrl || null);
      setLoading(false);
      setFailed(false);
      return;
    }

    let cancelled = false;
    searchDreamPhotos(topic).then((urls) => {
      if (cancelled) return;
      if (urls.length > 0) {
        const picked = urls[seed % urls.length];
        setResolvedUrl(picked);
        setLoading(false);
        setFailed(false);
      } else {
        setResolvedUrl(null);
        setLoading(false);
        setFailed(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [topic, seed, isCustomUpload, card.imageUrl]);

  const handleRegenerate = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextSeed = seed + 1;
    const urls = await searchDreamPhotos(topic);
    if (urls.length > 0) {
      const picked = urls[nextSeed % urls.length];
      setResolvedUrl(picked);
      setFailed(false);
      onUpdateUrl(picked, nextSeed);
    } else {
      onUpdateUrl('', nextSeed);
    }
  };

  return (
    <div className="relative aspect-[220/175] rounded-lg overflow-hidden bg-[#F3ECE6] group/img select-none">
      {loading ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 animate-pulse bg-gradient-to-br from-[#F4ECE4] to-[#E9DDD3]">
          <Sparkles size={15} className="text-[#C96A7A]" />
          <span className="text-[10px] font-semibold text-[#8C7A6E]">
            Finding photo...
          </span>
        </div>
      ) : resolvedUrl && !failed ? (
        <img
          key={resolvedUrl}
          src={resolvedUrl}
          alt={card.caption || topic}
          draggable={false}
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover pointer-events-none select-none"
        />
      ) : (
        <TopicFallbackArtwork topic={topic} />
      )}

      {!isCustomUpload && (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={handleRegenerate}
          title="Load another photo matching this dream"
          className="absolute top-2 right-2 px-2 py-1 rounded-full text-[10px] font-semibold bg-black/55 hover:bg-black/75 text-white backdrop-blur-xs flex items-center gap-1 opacity-0 group-hover/img:opacity-100 transition-opacity cursor-pointer"
        >
          <RefreshCw size={10} />
          <span>New photo</span>
        </button>
      )}
    </div>
  );
};

function getDefaultSlot(idx: number) {
  const col = idx % 3;
  const row = Math.floor(idx / 3);
  return {
    x: 34 + col * 320 + (row % 2 === 1 ? 18 : 0),
    y: 34 + row * 288 + (col === 1 ? 16 : 0),
    width: 268,
    zIndex: idx + 1,
  };
}

type CanvasDrag = {
  id: string;
  mode: 'move' | 'resize';
  startClientX: number;
  startClientY: number;
  originX: number;
  originY: number;
  originWidth: number;
  liveX: number;
  liveY: number;
  liveWidth: number;
};

export const VisionBoardView: React.FC<VisionBoardViewProps> = ({
  cards,
  onAddCard,
  onUpdateCard,
  onDeleteCard,
}) => {
  const [surface, setSurface] = useState<BoardSurface>('linen');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drag, setDrag] = useState<CanvasDrag | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);

  // Add Card panel
  const [showAdd, setShowAdd] = useState(false);
  const [mode, setMode] = useState<'art' | 'quote'>('art');
  const [text, setText] = useState('');
  const [customPrompt, setCustomPrompt] = useState('');
  const [uploadedDataUrl, setUploadedDataUrl] = useState<string | null>(null);

  const maxZ = Math.max(1, ...cards.map((c, i) => c.zIndex ?? i + 1));
  const selectedCard = cards.find((c) => c.id === selectedId) || null;

  // Dynamic canvas height so users can drag cards downward infinitely
  const canvasHeight = Math.max(
    720,
    ...cards.map((c, idx) => {
      const slot = getDefaultSlot(idx);
      const y = drag?.id === c.id ? drag.liveY : c.y ?? slot.y;
      return y + 340;
    })
  );

  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleReplaceCardPhoto = (cardId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateCard(cardId, { imageUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const topic = customPrompt.trim() || text.trim();
    const slot = getDefaultSlot(cards.length);

    onAddCard(
      mode === 'quote'
        ? {
            type: 'quote',
            quoteText: text.trim(),
            tilt: Number(((Math.random() - 0.5) * 4).toFixed(1)),
            x: slot.x,
            y: slot.y,
            width: 268,
            zIndex: maxZ + 1,
          }
        : {
            type: 'art',
            caption: text.trim(),
            prompt: topic,
            seed: 0,
            imageUrl: uploadedDataUrl || undefined,
            tilt: Number(((Math.random() - 0.5) * 4).toFixed(1)),
            x: slot.x,
            y: slot.y,
            width: 268,
            zIndex: maxZ + 1,
          }
    );
    setText('');
    setCustomPrompt('');
    setUploadedDataUrl(null);
    setShowAdd(false);
  };

  const startCardDrag = (
    e: React.PointerEvent,
    card: VisionCard,
    idx: number,
    dragMode: 'move' | 'resize'
  ) => {
    e.stopPropagation();
    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture?.(e.pointerId);

    const slot = getDefaultSlot(idx);
    const originX = card.x ?? slot.x;
    const originY = card.y ?? slot.y;
    const originWidth = card.width ?? slot.width;

    setSelectedId(card.id);
    if ((card.zIndex ?? idx + 1) < maxZ) {
      onUpdateCard(card.id, { zIndex: maxZ + 1 });
    }

    setDrag({
      id: card.id,
      mode: dragMode,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX,
      originY,
      originWidth,
      liveX: originX,
      liveY: originY,
      liveWidth: originWidth,
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;
    const boardW = canvasRef.current?.clientWidth || 1080;

    if (drag.mode === 'move') {
      const nextX = Math.max(8, Math.min(boardW - drag.originWidth - 8, Math.round(drag.originX + dx)));
      const nextY = Math.max(8, Math.round(drag.originY + dy));
      setDrag((prev) => (prev ? { ...prev, liveX: nextX, liveY: nextY } : null));
    } else {
      const nextW = Math.max(165, Math.min(440, Math.round(drag.originWidth + dx)));
      setDrag((prev) => (prev ? { ...prev, liveWidth: nextW } : null));
    }
  };

  const handlePointerUp = () => {
    if (!drag) return;
    if (drag.mode === 'move') {
      onUpdateCard(drag.id, { x: drag.liveX, y: drag.liveY });
    } else {
      onUpdateCard(drag.id, { width: drag.liveWidth });
    }
    setDrag(null);
  };

  const handleTidyArrange = () => {
    cards.forEach((c, idx) => {
      const slot = getDefaultSlot(idx);
      onUpdateCard(c.id, {
        x: slot.x,
        y: slot.y,
        width: 268,
        zIndex: idx + 1,
      });
    });
  };

  const activeSurface = BOARD_SURFACES[surface];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11.5px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
            Canva-Style Freeform Vision Board
          </p>
          <h1 className="font-serif-display text-[38px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
            The life you&apos;re building
          </h1>
          <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
            Drag any photo or quote freely anywhere, resize from the corner, rotate, or customize your board backdrop.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleTidyArrange}
            className="h-9 px-3.5 rounded-full flex items-center gap-1.5 text-[12px] font-semibold hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-subtle)', color: 'var(--ink-primary)' }}
          >
            <LayoutGrid size={13} />
            <span>Tidy arrange</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="h-9 px-4 rounded-full flex items-center gap-1.5 text-[12.5px] font-semibold text-white shadow-sm hover:brightness-105 active:scale-[0.97] transition-transform cursor-pointer"
            style={{ backgroundColor: 'var(--accent-rose)' }}
          >
            <Plus size={14} />
            <span>Add dream card</span>
          </button>
        </div>
      </div>

      {/* Canva-Style Studio Toolbar (Backdrop Picker + Selected Card Controls) */}
      <div className="soft-card p-3 flex flex-wrap items-center justify-between gap-3">
        {/* Board Surface Themes */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-bold uppercase tracking-wider px-1.5" style={{ color: 'var(--ink-muted)' }}>
            Board:
          </span>
          {(Object.keys(BOARD_SURFACES) as BoardSurface[]).map((key) => {
            const active = surface === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSurface(key)}
                className="px-3 py-1 rounded-full text-[11.5px] font-semibold cursor-pointer transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent-rose)' : 'var(--bg-card-soft)',
                  color: active ? '#FFFFFF' : 'var(--ink-secondary)',
                }}
              >
                {BOARD_SURFACES[key].label}
              </button>
            );
          })}
        </div>

        {/* Selected Card Canva Controls */}
        {selectedCard ? (
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full max-w-[140px] truncate" style={{ backgroundColor: 'var(--accent-rose-soft)', color: 'var(--accent-rose)' }}>
              {selectedCard.type === 'quote' ? selectedCard.quoteText : selectedCard.caption}
            </span>
            <button
              type="button"
              onClick={() => onUpdateCard(selectedCard.id, { tilt: Math.max(-22, (selectedCard.tilt || 0) - 4) })}
              title="Tilt left"
              className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)' }}
            >
              <RotateCcw size={12} />
            </button>
            <button
              type="button"
              onClick={() => onUpdateCard(selectedCard.id, { tilt: 0 })}
              title="Straighten (0°)"
              className="px-2 h-7 rounded-full text-[10.5px] font-semibold hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)' }}
            >
              0°
            </button>
            <button
              type="button"
              onClick={() => onUpdateCard(selectedCard.id, { tilt: Math.min(22, (selectedCard.tilt || 0) + 4) })}
              title="Tilt right"
              className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)' }}
            >
              <RotateCw size={12} />
            </button>
            <button
              type="button"
              onClick={() => onUpdateCard(selectedCard.id, { zIndex: maxZ + 1 })}
              title="Bring to front"
              className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)' }}
            >
              <ArrowUpToLine size={12} />
            </button>
            <button
              type="button"
              onClick={() => onUpdateCard(selectedCard.id, { zIndex: 1 })}
              title="Send to back"
              className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)' }}
            >
              <ArrowDownToLine size={12} />
            </button>
            {selectedCard.type === 'art' && (
              <label
                title="Replace with your own photo"
                className="px-2.5 h-7 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-[var(--bg-hover)] cursor-pointer"
                style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)' }}
              >
                <Upload size={11} />
                <span>Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleReplaceCardPhoto(selectedCard.id, e)}
                  className="hidden"
                />
              </label>
            )}
            <button
              type="button"
              onClick={() => {
                const id = selectedCard.id;
                setSelectedId(null);
                onDeleteCard(id);
              }}
              title="Delete selected card"
              className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-red-500/15 text-red-500 cursor-pointer"
            >
              <Trash2 size={12} />
            </button>
          </div>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium" style={{ color: 'var(--ink-muted)' }}>
            <Move size={12} /> Drag any card to move · click a card to rotate, resize, or layer
          </span>
        )}
      </div>

      {/* Add Card Form */}
      {showAdd && (
        <form onSubmit={handleAdd} className="soft-card p-5 space-y-3 animate-modal-pop">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex rounded-full p-1" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
              {(['art', 'quote'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className="px-3.5 py-1 rounded-full text-[12px] font-semibold cursor-pointer flex items-center gap-1.5"
                  style={{
                    backgroundColor: mode === m ? 'var(--bg-card)' : 'transparent',
                    color: mode === m ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                  }}
                >
                  {m === 'art' ? <ImageIcon size={12} /> : <Sparkles size={12} />}
                  <span>{m === 'art' ? 'Dream photo' : 'Quote card'}</span>
                </button>
              ))}
            </div>

            {mode === 'art' && (
              <label
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11.5px] font-semibold cursor-pointer transition-colors hover:brightness-95"
                style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)' }}
              >
                <Upload size={12} />
                <span>{uploadedDataUrl ? 'Custom photo ready ✓' : 'Or upload photo'}</span>
                <input type="file" accept="image/*" onChange={handleUploadFile} className="hidden" />
              </label>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              autoFocus
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={
                mode === 'quote'
                  ? 'e.g., Soft mornings, bold work.'
                  : 'Dream title (e.g., Money, Paris apartment, Beach villa...)'
              }
              className="px-3.5 py-2.5 rounded-xl text-[13px] outline-none"
              style={{
                backgroundColor: 'var(--bg-card-soft)',
                color: 'var(--ink-primary)',
                border: '1px solid var(--border-subtle)',
              }}
            />

            {mode === 'art' && (
              <input
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder="Optional photo search keywords (e.g., gold coins wealth, Paris Eiffel...)"
                className="px-3.5 py-2.5 rounded-xl text-[13px] outline-none"
                style={{
                  backgroundColor: 'var(--bg-card-soft)',
                  color: 'var(--ink-primary)',
                  border: '1px solid var(--border-subtle)',
                }}
              />
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="submit"
              className="px-5 py-2 rounded-full text-[12px] font-semibold text-white cursor-pointer active:scale-[0.97] transition-transform"
              style={{ backgroundColor: 'var(--accent-rose)' }}
            >
              Pin to canvas
            </button>
          </div>
        </form>
      )}

      {/* MOBILE FULL-WIDTH POLAROID BOARD (100% Complete, Zero Off-Screen Cropping on iPhone!) */}
      <div
        className="md:hidden grid grid-cols-1 gap-4 p-4 rounded-[26px]"
        style={{
          backgroundColor: activeSurface.bg,
          backgroundImage: activeSurface.bgImage,
          backgroundSize: surface === 'grid' ? '28px 28px' : '18px 18px',
          border: `1px solid ${activeSurface.border}`,
        }}
      >
        {cards.map((card) => (
          <div
            key={card.id}
            className="relative bg-[#FFFDFB] p-3.5 rounded-2xl shadow-md"
            style={{ border: '1px solid #EFE7E2' }}
          >
            {card.type === 'quote' ? (
              <div className="py-5 px-3 text-center flex flex-col items-center">
                <span className="w-2.5 h-2.5 rounded-full bg-[#D9B6A3] mb-3" />
                <textarea
                  rows={2}
                  value={card.quoteText || ''}
                  onChange={(e) => onUpdateCard(card.id, { quoteText: e.target.value })}
                  aria-label="Edit quote text"
                  className="w-full bg-transparent text-center font-serif-display text-[21px] leading-snug text-[#3B2F2A] outline-none resize-none"
                />
              </div>
            ) : (
              <>
                <DreamPhotoFrame
                  card={card}
                  onUpdateUrl={(url, nextSeed) =>
                    onUpdateCard(card.id, {
                      seed: nextSeed,
                      imageUrl: url || undefined,
                    })
                  }
                />
                <div className="mt-2.5 flex items-center gap-2">
                  <input
                    value={card.caption || ''}
                    onChange={(e) => onUpdateCard(card.id, { caption: e.target.value })}
                    aria-label="Edit dream caption"
                    className="flex-1 bg-transparent font-serif-display text-[16px] text-[#4A3D37] outline-none"
                  />
                  <label
                    title="Replace photo"
                    className="w-8 h-8 rounded-full flex items-center justify-center bg-[#F6ECE7] text-[#4A3D37] cursor-pointer shrink-0"
                  >
                    <Upload size={13} />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleReplaceCardPhoto(card.id, e)}
                      className="hidden"
                    />
                  </label>
                </div>
              </>
            )}
            <button
              type="button"
              onClick={() => onDeleteCard(card.id)}
              aria-label="Delete card"
              className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full flex items-center justify-center bg-white/90 text-red-500 shadow-xs cursor-pointer"
            >
              <Trash2 size={13} />
            </button>
          </div>
        ))}
      </div>

      {/* DESKTOP FREEFORM CANVA-STYLE INTERACTIVE CANVAS */}
      <div
        ref={canvasRef}
        onClick={() => setSelectedId(null)}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="hidden md:block relative w-full rounded-[26px] overflow-hidden select-none touch-none transition-colors duration-300"
        style={{
          height: canvasHeight,
          backgroundColor: activeSurface.bg,
          backgroundImage: activeSurface.bgImage,
          backgroundSize: surface === 'grid' ? '28px 28px' : '18px 18px',
          border: `1px solid ${activeSurface.border}`,
        }}
      >
        {cards.map((card, idx) => {
          const slot = getDefaultSlot(idx);
          const isDragging = drag?.id === card.id;
          const x = isDragging ? drag.liveX : card.x ?? slot.x;
          const y = isDragging ? drag.liveY : card.y ?? slot.y;
          const w = isDragging ? drag.liveWidth : card.width ?? slot.width;
          const z = isDragging ? maxZ + 10 : card.zIndex ?? slot.zIndex;
          const isSelected = selectedId === card.id;

          return (
            <div
              key={card.id}
              onClick={(e) => {
                e.stopPropagation();
                setSelectedId(card.id);
              }}
              onPointerDown={(e) => startCardDrag(e, card, idx, 'move')}
              className={`group absolute ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
              style={{
                left: x,
                top: y,
                width: w,
                zIndex: z,
                transform: `rotate(${card.tilt || 0}deg) scale(${isDragging ? 1.02 : 1})`,
                transition: isDragging ? 'none' : 'transform 180ms cubic-bezier(0.23, 1, 0.32, 1)',
              }}
            >
              {card.type === 'quote' ? (
                <div
                  className="relative bg-[#FFFDFB] p-7 rounded-2xl flex flex-col items-center justify-center text-center min-h-[190px]"
                  style={{
                    border: isSelected ? '2px solid var(--accent-rose)' : '1px solid #EFE7E2',
                    boxShadow: isDragging
                      ? '0 22px 44px -10px rgba(45, 30, 28, 0.28)'
                      : '0 8px 24px -8px rgba(45, 30, 28, 0.16)',
                  }}
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-[#D9B6A3] mb-3.5 shadow-inner" />
                  <textarea
                    rows={2}
                    value={card.quoteText || ''}
                    onPointerDown={(e) => e.stopPropagation()}
                    onChange={(e) => onUpdateCard(card.id, { quoteText: e.target.value })}
                    aria-label="Edit quote text"
                    className="w-full bg-transparent text-center font-serif-display text-[22px] leading-snug text-[#3B2F2A] outline-none resize-none overflow-hidden"
                  />
                </div>
              ) : (
                <div
                  className="relative bg-[#FFFDFB] p-3 pb-4 rounded-xl"
                  style={{
                    border: isSelected ? '2px solid var(--accent-rose)' : '1px solid #EFE7E2',
                    boxShadow: isDragging
                      ? '0 22px 44px -10px rgba(45, 30, 28, 0.28)'
                      : '0 8px 24px -8px rgba(45, 30, 28, 0.16)',
                  }}
                >
                  <DreamPhotoFrame
                    card={card}
                    onUpdateUrl={(url, nextSeed) =>
                      onUpdateCard(card.id, {
                        seed: nextSeed,
                        imageUrl: url || undefined,
                      })
                    }
                  />
                  <div className="mt-2.5 px-1">
                    <input
                      value={card.caption || ''}
                      onPointerDown={(e) => e.stopPropagation()}
                      onChange={(e) => onUpdateCard(card.id, { caption: e.target.value })}
                      aria-label="Edit dream caption"
                      className="w-full bg-transparent font-serif-display text-[16.5px] text-[#4A3D37] text-center outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Bottom-Right Canva-Style Corner Resize Handle */}
              <div
                onPointerDown={(e) => startCardDrag(e, card, idx, 'resize')}
                title="Drag to resize card"
                className={`absolute -bottom-2 -right-2 w-5 h-5 rounded-full flex items-center justify-center cursor-nwse-resize shadow-sm transition-opacity ${
                  isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                }`}
                style={{
                  backgroundColor: 'var(--accent-rose)',
                  border: '2px solid #FFFFFF',
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
