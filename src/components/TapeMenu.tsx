import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Volume2, VolumeX, ArrowUpRight, Moon, Sun } from 'lucide-react';
import { soundEngine } from '../utils/sound';
import { splitChars } from '../utils/sweetAnimations';

interface TapeMenuProps {
  onNavigate: (id: string) => void;
  midnight: boolean;
  onToggleMidnight: () => void;
}

const MENU_ITEMS = [
  { id: 'home', label: 'HOME', thumb: '/images/crown-sticker.png', tag: '00' },
  { id: 'interests', label: 'STUFF I LIKE', thumb: '/images/anime-voyage.jpg', tag: '01' },
  { id: 'craft', label: 'WHAT I DO', thumb: '/images/guitar-strat.jpg', tag: '02' },
  { id: 'projects', label: 'PROJECTS', thumb: '/images/dev-chrome.jpg', tag: '03' },
  { id: 'soundlab', label: 'SOUND LAB', thumb: '/images/guitar-strat.jpg', tag: '04' },
  { id: 'guestbook', label: 'STICKY WALL', thumb: '/images/crown-sticker.png', tag: '05' },
  { id: 'terminal', label: 'TERMINAL', thumb: '/images/arcade-retro.jpg', tag: '06' },
  { id: 'contact', label: 'CONTACT', thumb: '/images/crown-sticker.png', tag: '07' },
];

export const TapeMenu: React.FC<TapeMenuProps> = ({
  onNavigate,
  midnight,
  onToggleMidnight,
}) => {
  const [open, setOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const onRevealed = () => setRevealed(true);
    window.addEventListener('sweettape:revealed', onRevealed, { once: true });
    // Fallback if already revealed
    const t = setTimeout(() => setRevealed(true), 3200);
    return () => {
      window.removeEventListener('sweettape:revealed', onRevealed);
      clearTimeout(t);
    };
  }, []);

  useEffect(() => {
    if (!listRef.current) return;
    listRef.current.querySelectorAll<HTMLElement>('.menu-label').forEach((el) => {
      if (!el.dataset.split) {
        splitChars(el, { indexVar: true });
        el.dataset.split = '1';
      }
    });
  }, []);

  useEffect(() => {
    const panel = panelRef.current;
    const sheet = sheetRef.current;
    if (!panel || !sheet) return;

    if (open) {
      const h = sheet.offsetHeight;
      gsap.to(panel, {
        height: h,
        duration: 0.55,
        ease: 'power3.out',
      });
      gsap.fromTo(
        sheet.querySelectorAll('.menu-item'),
        { y: -14, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.42,
          stagger: 0.045,
          ease: 'power3.out',
          delay: 0.08,
        }
      );
    } else {
      gsap.to(panel, {
        height: 0,
        duration: 0.42,
        ease: 'power3.inOut',
      });
    }
  }, [open]);

  const handleToggleMenu = () => {
    soundEngine.playClick();
    setOpen((prev) => !prev);
  };

  const handleToggleSound = () => {
    const next = soundEngine.toggle();
    setSoundOn(next);
  };

  const handleLinkClick = (id: string) => {
    soundEngine.playClick();
    setOpen(false);
    onNavigate(id);
  };

  return (
    <nav className="site-menu" aria-label="Main navigation">
      {/* Top pull-down paper sheet */}
      <div ref={panelRef} className="menu-panel" style={{ height: 0 }}>
        <div ref={sheetRef} className="menu-sheet">
          <div className="flex items-center justify-between mb-3 text-xs font-mono-code tracking-widest opacity-60">
            <span>DEEP33M // ARCHIVE</span>
            <span>EST. CODE &amp; FREEDOM</span>
          </div>
          <ul ref={listRef} className="menu-list list-none p-0 m-0">
            {MENU_ITEMS.map((item) => (
              <li key={item.id} className="menu-item">
                <div className="menu-rule" />
                <button
                  type="button"
                  onClick={() => handleLinkClick(item.id)}
                  className="menu-link group"
                >
                  <span className="flex items-center">
                    <span className="menu-thumb bg-[#034102]/10">
                      <img
                        src={item.thumb}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    </span>
                    <span className="menu-label text-[#013900] group-hover:text-[#fa8005] transition-colors">
                      {item.label}
                    </span>
                  </span>
                  <span className="flex items-center gap-1.5 text-xs font-mono-code opacity-50 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                    <span>{item.tag}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-3 pt-2 border-t border-dashed border-[#013900]/20 font-mono-code text-[9px] tracking-widest opacity-50 text-center">
            SECRET CODE: ↑ ↑ ↓ ↓ ← → ← → B A
          </div>
        </div>
      </div>

      {/* Tactile Tape Tab & Sound Button */}
      <div
        className={`flex items-stretch justify-end gap-2 transition-all duration-500 ${
          revealed ? 'translate-y-0 opacity-100' : '-translate-y-12 opacity-0'
        }`}
      >
        <button
          type="button"
          onClick={handleToggleSound}
          aria-label={soundOn ? 'Mute sound effects' : 'Enable sound effects'}
          className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-b-xl font-display text-sm tracking-wider shadow-lg transition-all duration-300 cursor-pointer border-2 border-t-0 ${
            soundOn
              ? 'bg-[#b6fe00] text-[#013900] border-[#013900]'
              : 'bg-[#f4f3ef] text-[#013900] border-[#013900]/20 hover:bg-[#b6fe00]'
          }`}
        >
          {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          <span>{soundOn ? 'SFX ON' : 'SFX OFF'}</span>
        </button>

        <button
          type="button"
          data-cursor={midnight ? 'LIGHTS ON' : 'LIGHTS OUT'}
          onClick={() => {
            soundEngine.playClick();
            onToggleMidnight();
          }}
          aria-label={midnight ? 'Switch to day mode' : 'Switch to midnight mode'}
          className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-b-xl font-display text-sm tracking-wider shadow-lg transition-all duration-300 cursor-pointer border-2 border-t-0 ${
            midnight
              ? 'bg-[#132219] text-[#b6fe00] border-[#b6fe00]/50'
              : 'bg-[#f4f3ef] text-[#013900] border-[#013900]/20 hover:bg-[#013900] hover:text-[#b6fe00]'
          }`}
        >
          {midnight ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          <span className="hidden md:inline">{midnight ? 'DAY' : 'NIGHT'}</span>
        </button>

        <button
          type="button"
          onClick={handleToggleMenu}
          aria-expanded={open}
          data-cursor={open ? 'CLOSE' : 'MENU'}
          className="menu-tab relative flex items-center gap-2.5 px-5 py-2.5 rounded-b-xl bg-[#034102] text-[#b6fe00] font-display text-base tracking-widest shadow-lg hover:bg-[#013900] transition-colors cursor-pointer"
        >
          <span
            className={`inline-block w-2 h-2 rounded-full transition-colors ${
              open ? 'bg-[#ff7b5f]' : 'bg-[#b6fe00]'
            }`}
          />
          <span>{open ? 'CLOSE' : 'MENU'}</span>
        </button>
      </div>
    </nav>
  );
};
