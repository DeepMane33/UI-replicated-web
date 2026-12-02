import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Pin, RotateCcw, Send, Trash2 } from 'lucide-react';
import { PeelTapeStrip } from './PeelTapeStrip';
import { Magnetic } from './Magnetic';
import { soundEngine } from '../utils/sound';
import { fireTapeConfetti } from '../utils/tapeConfetti';
import { TapeKind } from '../utils/tapeAssets';

interface StickyNote {
  id: string;
  name: string;
  message: string;
  color: string;
  x: number;
  y: number;
  rot: number;
  z: number;
}

const NOTE_COLORS: { id: string; bg: string; ink: string; tape: TapeKind; label: string }[] = [
  { id: 'yellow', bg: '#fff09a', ink: '#4a3b00', tape: 'masking', label: 'CLASSIC' },
  { id: 'lime', bg: '#d5ff7a', ink: '#173500', tape: 'lime', label: 'LIME' },
  { id: 'orange', bg: '#ffc49a', ink: '#5a2300', tape: 'kraft', label: 'KRAFT' },
  { id: 'cyan', bg: '#b8ecff', ink: '#033b52', tape: 'clear', label: 'SKY' },
  { id: 'pink', bg: '#ffc4dd', ink: '#5b0a2c', tape: 'masking', label: 'PINK' },
];

const DEFAULT_NOTES: StickyNote[] = [
  {
    id: 'seed-1',
    name: 'DEEP MANE',
    message: 'leave a note, peel a sticker, make the archive yours. — d33m',
    color: 'yellow',
    x: 5,
    y: 8,
    rot: -4,
    z: 1,
  },
  {
    id: 'seed-2',
    name: 'LUFFY',
    message: 'the dream isn’t the destination. the dream IS the voyage. ☠️',
    color: 'orange',
    x: 38,
    y: 6,
    rot: 3,
    z: 2,
  },
  {
    id: 'seed-3',
    name: 'NIGHT OWL',
    message: 'came for the tape physics, stayed for the guitar synth. 10/10',
    color: 'cyan',
    x: 66,
    y: 14,
    rot: -2,
    z: 3,
  },
  {
    id: 'seed-4',
    name: 'ZORO',
    message: 'i got lost looking for the contact section. send help.',
    color: 'lime',
    x: 20,
    y: 53,
    rot: 5,
    z: 4,
  },
];

const STORAGE_KEY = 'deep33m-sticky-wall-v1';

function loadNotes(): StickyNote[] {
  if (typeof window === 'undefined') return DEFAULT_NOTES;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_NOTES;
    const parsed = JSON.parse(raw);
    if (
      Array.isArray(parsed) &&
      parsed.every(
        (n) => n && typeof n.id === 'string' && typeof n.message === 'string'
      )
    ) {
      return parsed as StickyNote[];
    }
  } catch {
    // ignore malformed storage
  }
  return DEFAULT_NOTES;
}

export const StickyWallSection: React.FC = () => {
  const boardRef = useRef<HTMLDivElement>(null);
  const noteElsRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const prevIdsRef = useRef<Set<string>>(new Set());
  const zCounterRef = useRef(10);
  const dragRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  const [notes, setNotes] = useState<StickyNote[]>(loadNotes);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [colorId, setColorId] = useState('yellow');
  const [error, setError] = useState('');

  // Persist on change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    } catch {
      // ignore quota errors
    }
  }, [notes]);

  // Animate newly stuck notes
  useLayoutEffect(() => {
    const currentIds = new Set(notes.map((n) => n.id));
    const newIds = [...currentIds].filter((id) => !prevIdsRef.current.has(id));
    newIds.forEach((id) => {
      const el = noteElsRef.current.get(id);
      if (el) {
        gsap.fromTo(
          el,
          { scale: 0.2, y: -120, rotation: -24, opacity: 0 },
          {
            scale: 1,
            y: 0,
            rotation: 0,
            opacity: 1,
            duration: 0.72,
            ease: 'back.out(1.8)',
          }
        );
      }
    });
    prevIdsRef.current = currentIds;
  }, [notes]);

  const activeColor = NOTE_COLORS.find((c) => c.id === colorId) ?? NOTE_COLORS[0];

  const handleStick = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedMsg = message.trim();
    if (!trimmedMsg) {
      setError('write something first, even “keep sailing”.');
      return;
    }
    setError('');

    const note: StickyNote = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: (trimmedName || 'ANONYMOUS').slice(0, 16).toUpperCase(),
      message: trimmedMsg.slice(0, 140),
      color: colorId,
      x: 6 + Math.random() * 60,
      y: 6 + Math.random() * 55,
      rot: Math.round((Math.random() - 0.5) * 14),
      z: ++zCounterRef.current,
    };

    soundEngine.playSlideChange();
    setNotes((prev) => [...prev.slice(-29), note]);
    setMessage('');
    fireTapeConfetti(window.innerWidth * 0.7, window.innerHeight * 0.55);
  };

  const removeNote = (id: string) => {
    soundEngine.playClick();
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const resetWall = () => {
    soundEngine.playClick();
    setNotes(DEFAULT_NOTES);
  };

  const shakeBoard = () => {
    soundEngine.playPop(0.7);
    setNotes((prev) =>
      prev.map((n) => ({
        ...n,
        rot: Math.round((Math.random() - 0.5) * 18),
        x: Math.min(76, Math.max(2, n.x + (Math.random() - 0.5) * 8)),
        y: Math.min(72, Math.max(2, n.y + (Math.random() - 0.5) * 8)),
      }))
    );
    if (boardRef.current) {
      gsap.fromTo(
        boardRef.current,
        { x: -7, rotate: -0.4 },
        { x: 0, rotate: 0, duration: 0.6, ease: 'elastic.out(1, 0.3)' }
      );
    }
  };

  const onNotePointerDown = (e: React.PointerEvent, note: StickyNote) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      id: note.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: note.x,
      origY: note.y,
      moved: false,
    };
    setNotes((prev) =>
      prev.map((n) => (n.id === note.id ? { ...n, z: ++zCounterRef.current } : n))
    );
  };

  const onNotePointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    const board = boardRef.current;
    if (!drag || !board) return;
    const r = board.getBoundingClientRect();
    const dxPct = ((e.clientX - drag.startX) / r.width) * 100;
    const dyPct = ((e.clientY - drag.startY) / r.height) * 100;
    if (Math.abs(e.clientX - drag.startX) + Math.abs(e.clientY - drag.startY) > 4) {
      drag.moved = true;
    }
    const nx = Math.min(78, Math.max(1, drag.origX + dxPct));
    const ny = Math.min(74, Math.max(1, drag.origY + dyPct));
    setNotes((prev) =>
      prev.map((n) => (n.id === drag.id ? { ...n, x: nx, y: ny } : n))
    );
  };

  const onNotePointerUp = () => {
    dragRef.current = null;
  };

  return (
    <section
      id="guestbook"
      className="relative bg-[#b6fe00] text-[#013900] paper-overlay arc-cut -mt-[6vw] pt-[12vw] pb-28 sm:pb-36 overflow-hidden"
    >
      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 sm:mb-16">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#034102] text-[#b6fe00] text-xs font-mono-code tracking-widest uppercase mb-3">
              <Pin className="w-3.5 h-3.5" />
              <span>COMMUNITY CORKBOARD // SAVED LOCALLY</span>
            </div>
            <h2 className="font-display font-bold text-5xl sm:text-7xl lg:text-8xl leading-[0.88] tracking-tight">
              LEAVE YOUR
              <br />
              MARK
            </h2>
          </div>
          <p className="font-note text-2xl sm:text-3xl text-[#034102] max-w-sm">
            {notes.length} notes stuck on the wall — drag them, peel yours off.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Composer sheet */}
          <div className="lg:col-span-4 relative bg-[#f4f3ef] border-2 border-[#013900] rounded-2xl p-6 shadow-[0_20px_45px_rgba(1,57,0,0.2)] -rotate-1">
            <PeelTapeStrip
              kind={activeColor.tape}
              mode="manual"
              progress={1}
              dir={90}
              from={0.55}
              className="absolute -top-4 left-1/2 -translate-x-1/2 w-28 h-9 rotate-2 z-20"
            />
            <h3 className="font-display text-2xl tracking-wide mb-1">WRITE A NOTE</h3>
            <p className="font-mono-code text-[11px] text-[#013900]/60 mb-4">
              IT STAYS ON THIS WALL AFTER YOU LEAVE.
            </p>

            <form onSubmit={handleStick} className="space-y-3.5">
              <div>
                <label className="font-mono-code text-[10px] font-bold tracking-widest block mb-1">
                  YOUR NAME / ALIAS
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value.slice(0, 16))}
                  placeholder="e.g. STRAW HAT"
                  maxLength={16}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border-2 border-[#013900]/20 focus:border-[#013900] focus:outline-none font-mono-code text-sm"
                />
              </div>

              <div>
                <label className="font-mono-code text-[10px] font-bold tracking-widest block mb-1">
                  MESSAGE · {message.length}/140
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value.slice(0, 140))}
                  placeholder="say something worth sticking…"
                  rows={3}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border-2 border-[#013900]/20 focus:border-[#013900] focus:outline-none text-sm resize-none"
                />
              </div>

              <div>
                <span className="font-mono-code text-[10px] font-bold tracking-widest block mb-1.5">
                  PAPER COLOR
                </span>
                <div className="flex flex-wrap gap-2">
                  {NOTE_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setColorId(c.id);
                      }}
                      aria-label={`${c.label} paper`}
                      style={{ backgroundColor: c.bg }}
                      className={`w-9 h-9 rounded-lg border-2 transition-transform cursor-pointer ${
                        colorId === c.id
                          ? 'border-[#013900] scale-110 rotate-3 shadow-md'
                          : 'border-[#013900]/20 hover:scale-105'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {error && <p className="font-mono-code text-xs text-[#a82712]">{error}</p>}

              <Magnetic strength={0.25} className="w-full">
                <button
                  type="submit"
                  data-cursor="STICK"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#013900] text-[#b6fe00] font-display font-bold text-xl tracking-wider hover:bg-[#034102] transition-colors cursor-pointer shadow-lg"
                >
                  <Send className="w-4 h-4" />
                  <span>STICK IT!</span>
                </button>
              </Magnetic>
            </form>
          </div>

          {/* Corkboard */}
          <div className="lg:col-span-8">
            <div className="flex items-center justify-between mb-3">
              <span className="font-mono-code text-xs tracking-widest font-bold">
                // DRAG NOTES ANYWHERE
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={shakeBoard}
                  data-cursor="SHAKE"
                  className="px-3 py-1.5 rounded-lg bg-[#013900] text-[#b6fe00] font-display text-sm tracking-wider hover:bg-[#034102] transition-colors cursor-pointer"
                >
                  SHAKE BOARD
                </button>
                <button
                  type="button"
                  onClick={resetWall}
                  data-cursor="RESET"
                  className="px-3 py-1.5 rounded-lg bg-[#013900]/10 hover:bg-[#013900] hover:text-[#b6fe00] font-display text-sm tracking-wider transition-colors cursor-pointer inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> RESET
                </button>
              </div>
            </div>

            <div
              ref={boardRef}
              className="sticky-board relative w-full h-[540px] sm:h-[600px] rounded-3xl border-4 border-[#013900] overflow-hidden shadow-[inset_0_10px_40px_rgba(0,0,0,0.45),0_24px_50px_rgba(1,57,0,0.28)]"
            >
              {/* Cork grain & pinned string */}
              <div className="absolute inset-0 opacity-40 pointer-events-none sticky-board-grain" />
              <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-30" aria-hidden="true">
                <path
                  d="M 30 40 Q 200 90 420 40 T 820 70"
                  stroke="#b6fe00"
                  strokeWidth="2"
                  strokeDasharray="5 7"
                  fill="none"
                />
                <path
                  d="M 60 520 Q 260 460 520 530 T 900 480"
                  stroke="#fa8005"
                  strokeWidth="2"
                  strokeDasharray="5 7"
                  fill="none"
                />
              </svg>

              {notes.map((note) => {
                const palette = NOTE_COLORS.find((c) => c.id === note.color) ?? NOTE_COLORS[0];
                return (
                  <div
                    key={note.id}
                    ref={(el) => {
                      if (el) noteElsRef.current.set(note.id, el);
                      else noteElsRef.current.delete(note.id);
                    }}
                    data-cursor="DRAG"
                    onPointerDown={(e) => onNotePointerDown(e, note)}
                    onPointerMove={onNotePointerMove}
                    onPointerUp={onNotePointerUp}
                    onPointerCancel={onNotePointerUp}
                    style={{
                      left: `${note.x}%`,
                      top: `${note.y}%`,
                      zIndex: note.z,
                      backgroundColor: palette.bg,
                      color: palette.ink,
                      transform: `rotate(${note.rot}deg)`,
                    }}
                    className="absolute w-[170px] sm:w-[200px] min-h-[150px] p-4 pt-6 rounded-sm shadow-[0_14px_26px_rgba(0,0,0,0.35)] cursor-grab active:cursor-grabbing select-none touch-none"
                  >
                    <PeelTapeStrip
                      kind={palette.tape}
                      mode="manual"
                      progress={1}
                      dir={90}
                      from={0.55}
                      className="absolute -top-3.5 left-1/2 -translate-x-1/2 w-20 h-7 rotate-2 z-20"
                    />

                    <button
                      type="button"
                      onClick={() => removeNote(note.id)}
                      data-cursor="PEEL OFF"
                      aria-label={`Peel off note by ${note.name}`}
                      className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/10 hover:bg-[#a82712] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>

                    <div className="font-mono-code text-[9px] font-bold tracking-widest opacity-60 mb-1.5">
                      {note.name}
                    </div>
                    <p className="font-note text-[17px] leading-snug font-bold break-words">
                      {note.message}
                    </p>
                    <div className="absolute bottom-2 right-2.5 font-mono-code text-[8px] opacity-45">
                      #{note.id.slice(-4).toUpperCase()}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
