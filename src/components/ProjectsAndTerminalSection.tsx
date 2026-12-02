import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ExternalLink, Terminal as TerminalIcon, X, Sparkles, ArrowUpRight } from 'lucide-react';
import { PROJECTS, ProjectItem } from '../data/deepData';
import { PeelTapeStrip } from './PeelTapeStrip';
import { splitChars, shuffle, initPoke } from '../utils/sweetAnimations';
import { soundEngine } from '../utils/sound';

gsap.registerPlugin(ScrollTrigger);

interface TerminalLine {
  type: 'output' | 'command' | 'error' | 'accent';
  text: string;
}

const QUICK_COMMANDS = [
  'help',
  'about',
  'projects',
  'guitar',
  'anime',
  'onepiece',
  'soundlab',
  'gear5',
  'contact',
  'clear',
];

const COMMANDS: Record<string, () => TerminalLine[]> = {
  help: () => [
    { type: 'accent', text: 'AVAILABLE COMMANDS:' },
    { type: 'output', text: '  help      - Show this help message' },
    { type: 'output', text: '  about     - About Deep Mane' },
    { type: 'output', text: '  projects  - List archived projects' },
    { type: 'output', text: '  guitar    - Gear specifications' },
    { type: 'output', text: '  anime     - Top 6 anime rankings' },
    { type: 'output', text: '  onepiece  - Why One Piece matters' },
    { type: 'output', text: '  contact   - Contact links' },
    { type: 'output', text: '  clear     - Clear terminal' },
  ],
  about: () => [
    { type: 'accent', text: 'DEEP MANE — DEVELOPER · GUITARIST · ANIME ENTHUSIAST' },
    { type: 'output', text: 'Building digital artifacts that feel alive.' },
    { type: 'output', text: '15+ years coding. 100+ anime completed.' },
    { type: 'output', text: 'Currently: Nero AI (7-brain multi-provider platform),' },
    { type: 'output', text: '           Cybertron OS (Transformers web desktop),' },
    { type: 'output', text: '           Thread Crawler (Reddit roguelike dungeon).' },
  ],
  projects: () => [
    { type: 'accent', text: 'ARCHIVED PROJECTS:' },
    { type: 'output', text: '  [01] NERO AI — Multi-provider AI platform with 7 specialized brains.' },
    { type: 'output', text: '       GitHub: github.com/DeepMane33/nero-ai' },
    { type: 'output', text: '  [02] CYBERTRON OS — Transformers-themed web desktop OS.' },
    { type: 'output', text: '       GitHub: github.com/DeepMane33/nero-os' },
    { type: 'output', text: '  [03] THREAD CRAWLER — Reddit-powered roguelike dungeon crawler.' },
    { type: 'output', text: '       GitHub: github.com/DeepMane33/threadcrawler' },
  ],
  guitar: () => [
    { type: 'accent', text: 'SIGNAL CHAIN:' },
    { type: 'output', text: '  MAIN AXE : Fender Player Plus Stratocaster HSS' },
    { type: 'output', text: '  MODELER  : Boss GT-1000 Core' },
    { type: 'output', text: '  AMP      : Fender Blues Junior IV' },
    { type: 'output', text: '  GOAL     : Using guitar as a liberation instrument.' },
  ],
  anime: () => [
    { type: 'accent', text: 'TOP 6 ANIME (ARCHIVIST RANKING):' },
    { type: 'output', text: '  [01] Frieren: Beyond Journey’s End — Time, memory, life well-lived.' },
    { type: 'output', text: '  [02] Attack on Titan — Freedom, cycles of hatred, cost of liberation.' },
    { type: 'output', text: '  [03] One Piece — The dream is the voyage. Freedom > treasure.' },
    { type: 'output', text: '  [04] Mushishi — Quiet wonder. Nature as mystery.' },
    { type: 'output', text: '  [05] Violet Evergarden — Words as bridges.' },
    { type: 'output', text: '  [06] Cyberpunk: Edgerunners — Burning bright, burning fast.' },
  ],
  onepiece: () => [
    { type: 'accent', text: 'WHY ONE PIECE MATTERS:' },
    { type: 'output', text: '  Luffy doesn’t want the One Piece because it’s a treasure.' },
    { type: 'output', text: '  He wants it because it represents ABSOLUTE FREEDOM.' },
    { type: 'output', text: '  They fail. They get separated. They lose. AND THEY KEEP SAILING.' },
    { type: 'output', text: '  The dream isn’t the destination. The dream IS the voyage.' },
  ],
  contact: () => [
    { type: 'accent', text: 'CONTACT LINKS:' },
    { type: 'output', text: '  Email    : deepmmane222@gmail.com' },
    { type: 'output', text: '  GitHub   : github.com/DeepMane33' },
    { type: 'output', text: '  Twitter  : twitter.com/DeepMane33' },
    { type: 'output', text: '  LinkedIn : linkedin.com/in/deepmane' },
  ],
  exit: () => [
    { type: 'accent', text: 'TERMINAL LOCKED. ARCHIVE REMAINS OPEN.' },
    { type: 'output', text: 'TYPE "help" TO CONTINUE EXPLORING.' },
  ],
};

export const ProjectsAndTerminalSection: React.FC = () => {
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const cardsRef = useRef<(HTMLElement | null)[]>([]);
  const terminalEndRef = useRef<HTMLDivElement>(null);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [inputVal, setInputVal] = useState('');
  const [lines, setLines] = useState<TerminalLine[]>([
    { type: 'accent', text: 'DEEP_MANE.ARCHIVE // TERMINAL v1.0' },
    { type: 'output', text: 'Heyy welcome! Type "help" or tap a chip below to explore.' },
  ]);

  // SweetTape headline reveal + letter poke
  useEffect(() => {
    const head = headlineRef.current;
    if (!head) return;

    const chars = splitChars(head);
    gsap.set(chars, { yPercent: 130 });

    let cleanupPoke = () => {};
    const st = ScrollTrigger.create({
      trigger: head,
      start: 'top 80%',
      once: true,
      onEnter: () => {
        gsap.to(shuffle(chars), {
          yPercent: 0,
          duration: 0.6,
          stagger: 0.02,
          ease: 'power3.out',
          onComplete: () => {
            cleanupPoke = initPoke(head, chars);
          },
        });
      },
    });

    return () => {
      st.kill();
      cleanupPoke();
    };
  }, []);

  // 3D Tilt on project cards
  useEffect(() => {
    if (!window.matchMedia('(hover: hover)').matches) return;

    const cleanups: (() => void)[] = [];
    cardsRef.current.forEach((card) => {
      if (!card) return;
      const onMove = (e: MouseEvent) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(card, {
          rotateX: y * -7,
          rotateY: x * 7,
          scale: 1.015,
          duration: 0.35,
          ease: 'power2.out',
          transformPerspective: 1000,
        });
      };
      const onLeave = () => {
        gsap.to(card, {
          rotateX: 0,
          rotateY: 0,
          scale: 1,
          duration: 0.65,
          ease: 'elastic.out(1, 0.5)',
        });
      };
      card.addEventListener('mousemove', onMove);
      card.addEventListener('mouseleave', onLeave);
      cleanups.push(() => {
        card.removeEventListener('mousemove', onMove);
        card.removeEventListener('mouseleave', onLeave);
      });
    });

    return () => cleanups.forEach((fn) => fn());
  }, []);

  const runCommand = (raw: string) => {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;
    soundEngine.playClick();

    if (cmd === 'clear') {
      setLines([]);
      return;
    }

    const headerLine: TerminalLine = { type: 'command', text: `deep@archive:~$ ${raw}` };
    if (cmd === 'gear5') {
      window.dispatchEvent(new Event('deep33m:gear5'));
    }
    if (cmd === 'soundlab') {
      document.getElementById('soundlab')?.scrollIntoView({ behavior: 'smooth' });
    }
    if (COMMANDS[cmd]) {
      setLines((prev) => [...prev, headerLine, ...COMMANDS[cmd]()]);
    } else {
      setLines((prev) => [
        ...prev,
        headerLine,
        { type: 'error', text: `COMMAND NOT FOUND: "${raw}". TYPE "help" FOR COMMANDS.` },
      ]);
    }
  };

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [lines]);

  return (
    <section
      id="projects"
      className="relative bg-[#50CBFF] text-[#013900] paper-overlay arc-cut -mt-[6vw] pt-[12vw] pb-32 sm:pb-44 overflow-hidden"
    >
      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14 sm:mb-20">
          <div>
            <p className="font-mono-code text-xs sm:text-sm tracking-[0.22em] uppercase text-[#004666] mb-3">
              ARCHIVED ARTIFACTS // BUILT FROM SCRATCH
            </p>
            <h2
              ref={headlineRef}
              className="font-display font-bold text-6xl sm:text-8xl lg:text-[6.8rem] leading-[0.86] tracking-tight text-[#013900]"
            >
              MAKE IT STICK
            </h2>
          </div>
          <p className="font-note text-2xl sm:text-3xl text-[#004666] max-w-sm">
            three builds i refused to let feel lifeless.
          </p>
        </div>

        {/* 3 Taped Project Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 sm:gap-10 mb-24 sm:mb-32">
          {PROJECTS.map((proj, idx) => (
            <article
              key={proj.num}
              ref={(el) => {
                cardsRef.current[idx] = el;
              }}
              data-cursor="TILT"
              style={{ transformStyle: 'preserve-3d' }}
              className="relative bg-[#f4f3ef] rounded-2xl p-6 sm:p-7 border-2 border-[#013900] shadow-[0_20px_45px_rgba(1,57,0,0.22)] flex flex-col justify-between"
            >
              {/* Peeling Tape Strip on top of each card */}
              <PeelTapeStrip
                kind={proj.tapeKind}
                mode="scroll"
                dir={90}
                from={0.58}
                className="absolute -top-5 left-1/2 -translate-x-1/2 w-32 h-10 -rotate-2 z-20"
              />

              <div>
                {/* Card Top Meta */}
                <div className="flex items-center justify-between gap-2 mb-4 pt-2">
                  <span
                    className="px-3 py-1 rounded-full font-display font-bold text-lg tracking-wider border border-[#013900]"
                    style={{ backgroundColor: proj.color, color: '#013900' }}
                  >
                    {proj.num}
                  </span>
                  <span className="font-mono-code text-[11px] uppercase tracking-widest opacity-70">
                    {proj.shortTag}
                  </span>
                </div>

                {/* Preview Image */}
                <div className="aspect-[16/10] rounded-xl overflow-hidden border-2 border-[#013900]/15 mb-5 bg-[#034102]">
                  <img
                    src={proj.img}
                    alt={proj.title}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                  />
                </div>

                <h3 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-[#013900] mb-3">
                  {proj.title}
                </h3>

                <p className="text-sm sm:text-base text-[#013900]/85 leading-relaxed mb-5">
                  {proj.description}
                </p>
              </div>

              <div className="pt-4 border-t border-dashed border-[#013900]/20 space-y-4">
                <div className="font-mono-code text-xs font-semibold text-[#034102]">
                  {proj.stack}
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    data-cursor="INSPECT"
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedProject(proj);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#013900] text-[#b6fe00] font-display font-bold text-base tracking-wider hover:bg-[#034102] transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>INSPECT BUILD</span>
                  </button>

                  <a
                    href={proj.github}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${proj.title} on GitHub`}
                    className="w-11 h-11 rounded-xl border-2 border-[#013900] flex items-center justify-center hover:bg-[#b6fe00] transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Interactive Archive Terminal */}
        <div id="terminal" className="relative max-w-4xl mx-auto">
          <PeelTapeStrip
            kind="masking"
            mode="scroll"
            dir={88}
            from={0.52}
            className="absolute -top-5 left-12 w-36 h-10 -rotate-3 z-20"
          />
          <PeelTapeStrip
            kind="kraft"
            mode="scroll"
            dir={94}
            from={0.55}
            className="absolute -top-5 right-12 w-36 h-10 rotate-3 z-20"
          />

          <div className="terminal-glow relative rounded-2xl bg-[#031f02] text-[#b6fe00] border-4 border-[#013900] overflow-hidden">
            {/* Terminal Chrome Bar */}
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#013900] border-b border-[#b6fe00]/20">
              <div className="flex items-center gap-2.5">
                <span className="w-3 h-3 rounded-full bg-[#FF7B5F]" />
                <span className="w-3 h-3 rounded-full bg-[#F7D000]" />
                <span className="w-3 h-3 rounded-full bg-[#b6fe00]" />
                <span className="ml-2 font-mono-code text-xs tracking-wider text-[#f4f3ef]/80 flex items-center gap-1.5">
                  <TerminalIcon className="w-3.5 h-3.5 text-[#b6fe00]" />
                  DEEP_MANE.ARCHIVE // TERMINAL v1.0
                </span>
              </div>
              <span className="hidden sm:inline font-mono-code text-[11px] text-[#b6fe00]/60">
                INTERACTIVE SHELL
              </span>
            </div>

            {/* Output */}
            <div className="p-5 sm:p-6 h-64 sm:h-72 overflow-y-auto font-mono-code text-xs sm:text-sm space-y-1.5">
              {lines.map((line, i) => (
                <div
                  key={i}
                  className={
                    line.type === 'command'
                      ? 'text-[#50CBFF] font-semibold'
                      : line.type === 'error'
                      ? 'text-[#FF7B5F]'
                      : line.type === 'accent'
                      ? 'text-[#b6fe00] font-bold pt-1'
                      : 'text-[#f4f3ef]/90 whitespace-pre-wrap'
                  }
                >
                  {line.text}
                </div>
              ))}
              <div ref={terminalEndRef} />
            </div>

            {/* Quick Command Chips */}
            <div className="px-5 py-2.5 bg-[#022a01] border-t border-[#b6fe00]/15 flex flex-wrap gap-1.5">
              {QUICK_COMMANDS.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => runCommand(cmd)}
                  className="px-2.5 py-1 rounded-md bg-[#034102] hover:bg-[#b6fe00] hover:text-[#013900] text-[#b6fe00] font-mono-code text-xs transition-colors cursor-pointer"
                >
                  {cmd}
                </button>
              ))}
            </div>

            {/* Prompt Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runCommand(inputVal);
                setInputVal('');
              }}
              className="flex items-center gap-2 px-5 py-3.5 bg-[#012900] border-t border-[#b6fe00]/20 font-mono-code text-sm"
            >
              <span className="text-[#50CBFF] shrink-0">deep@archive:~$</span>
              <input
                type="text"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                placeholder='type "help", "onepiece", "projects"...'
                aria-label="Terminal command input"
                className="w-full bg-transparent text-[#b6fe00] placeholder:text-[#b6fe00]/40 focus:outline-none"
              />
            </form>
          </div>
        </div>
      </div>

      {/* Inspect Project Modal */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedProject(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-xl w-full bg-[#f4f3ef] text-[#013900] rounded-2xl border-4 border-[#013900] p-6 sm:p-8 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setSelectedProject(null)}
              aria-label="Close modal"
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#013900] text-[#b6fe00] flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <span
                className="px-3 py-1 rounded-full font-display font-bold text-base border border-[#013900]"
                style={{ backgroundColor: selectedProject.color }}
              >
                {selectedProject.num}
              </span>
              <span className="font-mono-code text-xs uppercase tracking-widest opacity-70">
                {selectedProject.stack}
              </span>
            </div>

            <h3 className="font-display font-bold text-4xl sm:text-5xl text-[#013900] mb-3">
              {selectedProject.title}
            </h3>

            <p className="text-base text-[#013900]/90 leading-relaxed mb-5">
              {selectedProject.description}
            </p>

            <div className="bg-white rounded-xl p-4 border-2 border-[#013900]/10 mb-6">
              <div className="font-mono-code text-xs font-bold uppercase tracking-wider mb-2 text-[#034102]">
                KEY ARCHITECTURE HIGHLIGHTS
              </div>
              <ul className="space-y-1.5 text-sm font-medium">
                {selectedProject.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2">
                    <span className="text-[#034102] font-bold">✓</span>
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>

            <a
              href={selectedProject.github}
              target="_blank"
              rel="noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#013900] text-[#b6fe00] font-display font-bold text-lg tracking-wider hover:bg-[#034102] transition-colors"
            >
              <span>VIEW SOURCE ON GITHUB</span>
              <ArrowUpRight className="w-5 h-5" />
            </a>
          </div>
        </div>
      )}
    </section>
  );
};
