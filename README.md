# DEEP33M — Digital Archive

A personal site I built after spending way too long on awwwards late at night.
I saw one site I really liked, closed the tab, and thought "i could do that."
So... this happened.

It's basically a digital scrapbook. Tape, sticky notes, a terminal you can
actually type into, and a footer where the letters fall over if you touch them.

## what it is

One long scrolling page, split into sections:

| Section | What's going on |
| --- | --- |
| **Hero** | Big type, counters that tick up, scroll cue |
| **Stuff I Like** | Horizontal drag slider — anime, tech, AI, UI/UX, kanji, edits, football |
| **Craft Journey** | The developer / guitarist / anime fan chapters |
| **Projects + Terminal** | 3 archived projects, plus a fake terminal that's not actually fake |
| **Sound Lab** | A real 16-step drum machine with an oscilloscope. Made with WebAudio |
| **Sticky Wall** | Guestbook of sticky notes you can peel off |
| **Physics Footer** | Matter.js. The letters are real bodies. Go on, push them |

Everything is written in lowercase on purpose. it's a personality thing.

## the fun stuff

- **Terminal commands**: `help`, `about`, `projects`, `guitar`, `anime`,
  `onepiece`, `soundlab`, `contact`, `clear`
- **Secret mode**: type `gear5` in the terminal, or do the Konami code
  (↑ ↑ ↓ ↓ ← → ← → B A). Confetti everywhere. you're welcome
- **Midnight toggle** in the tape menu, saved to localStorage

## tech

- **React 19 + Vite + TypeScript**
- **Tailwind CSS v4**
- **GSAP + ScrollTrigger** — scroll scenes and section reveals
- **Lenis** — smooth scrolling (wired into the GSAP ticker so they don't fight)
- **Matter.js** — the physics footer
- **WebAudio API** — the drum machine, no audio files needed
- **three** is in there for a couple of the 3D bits

`vite-plugin-singlefile` is enabled, so `npm run build` spits out one single
`dist/index.html` with everything inlined. easy to host anywhere.

## running it

```bash
npm install
npm run dev
```

then build for production:

```bash
npm run build
npm run preview
```

## notes on motion

If you've got `prefers-reduced-motion` turned on in your OS, the preloader,
Lenis smooth scroll and the physics footer all back off. the site still works,
it just doesn't dance.

## structure

```
src/
  App.tsx              — sets up Lenis + ScrollTrigger, wires the sections
  components/          — one file per section
  data/deepData.ts     — all the copy and content lives here
  utils/               — tape textures, confetti, sound helpers, animations
public/images/         — photos and stickers
```

Content is mostly pulled out into `deepData.ts`, so if you want to make this
your own site, that's the file to edit. the components just read from it.

---

built with too much coffee and not enough sleep.
