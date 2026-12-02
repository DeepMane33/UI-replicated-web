import { TapeKind } from '../utils/tapeAssets';

export interface HeroStat {
  count: number;
  suffix?: string;
  label: string;
}

export const HERO_STATS: HeroStat[] = [
  { count: 3, label: 'projects archived' },
  { count: 50, suffix: '+', label: 'videos edited' },
  { count: 100, suffix: '+', label: 'anime completed' },
  { count: 1, label: 'japanese learning' },
];

export interface InterestSlide {
  id: string;
  word: string;
  eyebrow: string;
  bg: string;
  wc: string;
  ring: string;
  tagBg: string;
  tagInk: string;
  ink: string;
  tapeKind: TapeKind;
  tags: string[];
  copy: string;
  badgeText: string;
  kanjiOrSymbol: string;
  centerImg: string;
  shot1: { img: string; caption: string };
  shot2: { img: string; caption: string };
}

export const INTEREST_SLIDES: InterestSlide[] = [
  {
    id: 'anime',
    word: 'ANIME',
    eyebrow: '01 / 07 — STORYTELLING',
    bg: '#fa8005',
    wc: '#fcd805',
    ring: '#fff1a2',
    tagBg: '#FFDC13',
    tagInk: '#9c4b00',
    ink: '#FFDC13',
    tapeKind: 'masking',
    tags: ['100+ SERIES', 'LONG-FORM PAYOFF', 'ONE PIECE'],
    copy: 'Honestly, i watch way too much anime but it genuinely shaped how i look at storytelling and life. nothing beats a story that takes its time and pays off 50 episodes later.',
    badgeText: 'JOURNEY > DESTINATION',
    kanjiOrSymbol: '自由',
    centerImg: '/images/anime-voyage.jpg',
    shot1: { img: '/images/anime-voyage.jpg', caption: '01 — Frieren / One Piece' },
    shot2: { img: '/images/crown-sticker.png', caption: 'Keep Sailing' },
  },
  {
    id: 'technology',
    word: 'TECH',
    eyebrow: '02 / 07 — UNDER THE HOOD',
    bg: '#50CBFF',
    wc: '#007db2',
    ring: '#a8dcf0',
    tagBg: '#1b87b8',
    tagInk: '#e3f7ff',
    ink: '#005175',
    tapeKind: 'clear',
    tags: ['MODERN GPUS', 'OS DESIGNS', 'SYSTEMS'],
    copy: 'I just love figuring out how things actually work under the hood. from modern gpus to old school tech, deep-diving into hardware and os designs.',
    badgeText: 'SILICON TO PIXELS',
    kanjiOrSymbol: '0x33',
    centerImg: '/images/arcade-retro.jpg',
    shot1: { img: '/images/arcade-retro.jpg', caption: 'Kernel & Hardware' },
    shot2: { img: '/images/dev-chrome.jpg', caption: 'Under the Hood' },
  },
  {
    id: 'ai',
    word: 'AI LAB',
    eyebrow: '03 / 07 — INTELLIGENCE',
    bg: '#b6fe00',
    wc: '#52AF16',
    ring: '#e4f7a8',
    tagBg: '#034102',
    tagInk: '#b6fe00',
    ink: '#034102',
    tapeKind: 'lime',
    tags: ['7 AI BRAINS', 'MEMORY SYSTEMS', 'VOICE MODE'],
    copy: 'Ai is moving crazy fast rn. i like building things with it — chatbots, memory systems, stuff that actually feels useful instead of just another wrapper.',
    badgeText: 'NO GENERIC WRAPPERS',
    kanjiOrSymbol: 'AI',
    centerImg: '/images/dev-chrome.jpg',
    shot1: { img: '/images/dev-chrome.jpg', caption: 'Nero AI Multi-Brain' },
    shot2: { img: '/images/arcade-retro.jpg', caption: 'Persistent Context' },
  },
  {
    id: 'design',
    word: 'UI / UX',
    eyebrow: '04 / 07 — TACTILE CRAFT',
    bg: '#FF7B5F',
    wc: '#a82712',
    ring: '#ffd9c2',
    tagBg: '#9e2a12',
    tagInk: '#ffe2da',
    ink: '#631305',
    tapeKind: 'kraft',
    tags: ['KINETIC TYPE', 'TACTILE MOTION', 'TYPOGRAPHY'],
    copy: 'I legit hate software that feels lifeless. a good design is about how a page moves and how the typography feels — every click should feel like something you want to touch.',
    badgeText: 'MAKE IT FEEL ALIVE',
    kanjiOrSymbol: 'UX',
    centerImg: '/images/crown-sticker.png',
    shot1: { img: '/images/dev-chrome.jpg', caption: 'Interactive Physics' },
    shot2: { img: '/images/anime-voyage.jpg', caption: 'Editorial Rhythm' },
  },
  {
    id: 'japanese',
    word: 'KANJI',
    eyebrow: '05 / 07 — LANGUAGE',
    bg: '#2E3EAC',
    wc: '#101E83',
    ring: '#d9d2f7',
    tagBg: '#172795',
    tagInk: '#d0d6ff',
    ink: '#e0e4ff',
    tapeKind: 'black',
    tags: ['RAW MANGA', 'ONE KANJI AT A TIME', 'NIHONGO'],
    copy: "Trying to learn japanese one kanji at a time because i want to read raw manga panels without subtitles. it's brutal but it's a different way of thinking.",
    badgeText: 'NO SUBTITLES',
    kanjiOrSymbol: '漢字',
    centerImg: '/images/anime-voyage.jpg',
    shot1: { img: '/images/anime-voyage.jpg', caption: 'Raw Manga Panels' },
    shot2: { img: '/images/guitar-strat.jpg', caption: 'Daily Kanji Reps' },
  },
  {
    id: 'video',
    word: 'EDITS',
    eyebrow: '06 / 07 — MOTION & SOUND',
    bg: '#F7D000',
    wc: '#a88700',
    ring: '#fff0b0',
    tagBg: '#7a6100',
    tagInk: '#fff4be',
    ink: '#4f3e00',
    tapeKind: 'masking',
    tags: ['50+ EDITS', 'COLOR GRADING', 'SOUND SYNC'],
    copy: 'Editing is perfect clips with the right sound. adding crazy shakes and grading colors until a random clip looks cinematic — one of the most satisfying feelings ever.',
    badgeText: 'FRAME ACCURATE',
    kanjiOrSymbol: '24FPS',
    centerImg: '/images/arcade-retro.jpg',
    shot1: { img: '/images/arcade-retro.jpg', caption: 'Color & Rhythm' },
    shot2: { img: '/images/guitar-strat.jpg', caption: 'Audio Synced Cuts' },
  },
  {
    id: 'football',
    word: 'FOOTBALL',
    eyebrow: '07 / 07 — PURE DEDICATION',
    bg: '#00C46A',
    wc: '#006837',
    ring: '#b8ffdc',
    tagBg: '#013900',
    tagInk: '#b6fe00',
    ink: '#013900',
    tapeKind: 'black',
    tags: ['LAST MINUTE GOALS', 'CR7 MENTALITY', 'OBSESSION'],
    copy: "There's something about football that no other sport captures — the raw emotion, the last minute goals, the way an entire stadium holds its breath at the same time. Ronaldo is my favourite player — pure dedication and obsession with being better every single day.",
    badgeText: 'CHAOS & BEAUTY',
    kanjiOrSymbol: '07',
    centerImg: '/images/guitar-strat.jpg',
    shot1: { img: '/images/crown-sticker.png', caption: 'Pure Dedication' },
    shot2: { img: '/images/anime-voyage.jpg', caption: '90+ Min Emotion' },
  },
];

export interface CraftChapter {
  index: string;
  verb: string;
  role: string;
  accent: string;
  tapeKind: TapeKind;
  img: string;
  imgAlt: string;
  paragraphs: string[];
  pills: string[];
  noteLines: string[];
  stickerLabel: string;
}

export const CRAFT_CHAPTERS: CraftChapter[] = [
  {
    index: '01',
    verb: 'THE',
    role: 'DEVELOPER',
    accent: '#b6fe00',
    tapeKind: 'kraft',
    img: '/images/dev-chrome.jpg',
    imgAlt: 'The Developer — Chrome hand and AI architecture',
    paragraphs: [
      'Built Nero AI — it’s an AI chat app with multiple specialized models, you pick what you want to do and it routes to the best one, took way longer than i expected but it works pretty well now.',
      'Also made the BMW Showcase — a 3D product page with scroll animations, spent too many hours making the lighting look right but i’m happy with how it turned out.',
    ],
    pills: ['Nero AI (7 Brains)', 'BMW 3D Showcase', 'Next.js · TypeScript'],
    noteLines: ['every masterpiece', 'starts held', 'in place.'],
    stickerLabel: 'CODE & 3D',
  },
  {
    index: '02',
    verb: 'THE',
    role: 'GUITARIST',
    accent: '#fa8005',
    tapeKind: 'black',
    img: '/images/guitar-strat.jpg',
    imgAlt: 'The Guitarist — Fender Stratocaster and tube amp',
    paragraphs: [
      'Have been learning the rhythm of guitar for more than 6 months and still way far away from achieving the rhythm that make a person the freest of them all.',
      'When a person masters an instrument they can produce what they feel, that’s what make someone liberated — that’s how i wanna be when i grow with the skill of using a guitar as my liberation instrument.',
    ],
    pills: [
      'Fender Player Plus Strat HSS',
      'Boss GT-1000 Core',
      'Fender Blues Junior IV',
    ],
    noteLines: ['using a guitar', 'as my liberation', 'instrument.'],
    stickerLabel: 'SIGNAL CHAIN',
  },
  {
    index: '03',
    verb: 'THE',
    role: 'ANIME FAN',
    accent: '#50CBFF',
    tapeKind: 'masking',
    img: '/images/anime-voyage.jpg',
    imgAlt: 'The Anime Enthusiast — Endless voyage across the ocean',
    paragraphs: [
      '100+ series completed, but numbers don’t capture it — anime taught me pacing, visual storytelling, and why "the journey matters more than the destination" applies to code as much as narrative.',
      'One Piece especially changed how i see things, Luffy doesn’t chase the One Piece for the treasure — he chases it because it represents absolute freedom, the Straw Hats each chase impossible dreams, they fail, they lose, they get separated, and they keep sailing, that’s the mindset i bring to everything i build.',
    ],
    pills: [
      '01 — Frieren',
      '02 — Attack on Titan',
      '03 — One Piece',
      '04 — Berserk',
      '05 — Mushishi',
      '06 — Violet Evergarden',
    ],
    noteLines: ['the dream isn’t', 'the destination.', 'it’s the voyage.'],
    stickerLabel: '100+ SERIES',
  },
];

export interface ProjectItem {
  num: string;
  title: string;
  shortTag: string;
  description: string;
  stack: string;
  github: string;
  color: string;
  tapeKind: TapeKind;
  img: string;
  highlights: string[];
}

export const PROJECTS: ProjectItem[] = [
  {
    num: '01',
    title: 'NERO AI',
    shortTag: 'MULTI-BRAIN AI ROUTER',
    description:
      'So basically i got tired of using chatgpt and wanted something that actually does what i need, built nero with 7 different ai brains — one for coding, one for research, one for creative stuff, etc, you tell it what you want and it picks the best brain for the job, it also has voice mode with different voices and remembers what you talked about before so you don’t have to repeat yourself, honestly took forever to build but it’s pretty sick now.',
    stack: 'Next.js / TypeScript / Vercel AI',
    github: 'https://github.com/DeepMane33/nero-ai',
    color: '#b6fe00',
    tapeKind: 'lime',
    img: '/images/dev-chrome.jpg',
    highlights: [
      '7 specialized AI brains with automatic intent routing',
      'Multi-voice real-time voice mode',
      'Persistent long-term memory & knowledge graph',
    ],
  },
  {
    num: '02',
    title: 'CYBERTRON OS',
    shortTag: 'TRANSFORMERS WEB DESKTOP',
    description:
      'Always wanted to build a desktop os and since i can’t make a real one, i made a web version inspired by transformers, it has actual window management, a dock with animations, and like 6 different apps you can open, there’s a boot animation that plays when you load it and honestly i spent way too many hours on that part, it looks pretty cool tho so worth it i guess.',
    stack: 'Vanilla JS / CSS',
    github: 'https://github.com/DeepMane33/nero-os',
    color: '#50CBFF',
    tapeKind: 'black',
    img: '/images/arcade-retro.jpg',
    highlights: [
      'Full draggable/resizable window manager',
      'Animated desktop dock with 6 interactive apps',
      'Custom Cybertron sequence boot animation',
    ],
  },
  {
    num: '03',
    title: 'THREAD CRAWLER',
    shortTag: 'REDDIT ROGUELIKE DUNGEON',
    description:
      'So the idea is pretty simple — every reddit thread becomes a dungeon in a roguelike game, the title and post become the layout, and the comments make it harder or give you loot, made this for a devvit hackathon in like a week, it’s actually playable and kinda addictive ngl, the more popular a thread is, the crazier the dungeon gets.',
    stack: 'Phaser.js / TypeScript / Devvit',
    github: 'https://github.com/DeepMane33/threadcrawler',
    color: '#FF7B5F',
    tapeKind: 'kraft',
    img: '/images/anime-voyage.jpg',
    highlights: [
      'Procedural dungeon generation from live Reddit threads',
      'Comments dynamically spawn enemies or loot drops',
      'Built with Phaser.js & Devvit in a 7-day sprint',
    ],
  },
];

export const SOCIAL_LINKS = [
  { label: 'GITHUB', href: 'https://github.com/DeepMane33', short: 'GH' },
  { label: 'TWITTER', href: 'https://twitter.com/DeepMane33', short: 'X' },
  { label: 'LINKEDIN', href: 'https://linkedin.com/in/deepmane', short: 'IN' },
  { label: 'EMAIL', href: 'mailto:deepmmane222@gmail.com', short: 'MAIL' },
];
