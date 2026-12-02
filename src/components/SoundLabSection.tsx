import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Guitar, Keyboard, Play, Sparkles, Square, Volume2, Zap } from 'lucide-react';
import { PeelTapeStrip } from './PeelTapeStrip';
import { Magnetic } from './Magnetic';
import { HandwrittenNote } from './HandwrittenNote';

const STEPS = 16;
const STRING_TUNING = [
  { label: 'E2', freq: 82.41 },
  { label: 'A2', freq: 110.0 },
  { label: 'D3', freq: 146.83 },
  { label: 'G3', freq: 196.0 },
  { label: 'B3', freq: 246.94 },
  { label: 'E4', freq: 329.63 },
];

const KEY_MAP = ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k'];

interface Preset {
  id: string;
  name: string;
  tagline: string;
  bpm: number;
  color: string;
  filter: number;
  scale: number[];
  scaleNames: string[];
  bassLine: number[];
  kick: number[];
  snare: number[];
  hat: number[];
  bass: number[];
}

const PRESETS: Preset[] = [
  {
    id: 'neo-tokyo',
    name: 'NEO TOKYO',
    tagline: 'minor pentatonic · night drive',
    bpm: 96,
    color: '#FF7B5F',
    filter: 2600,
    scale: [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33],
    scaleNames: ['A4', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6'],
    bassLine: [0, 0, 3, 0, 4, 3, 0, 4],
    kick: [0, 7, 10],
    snare: [4, 12],
    hat: [0, 2, 4, 6, 8, 10, 12, 14],
    bass: [0, 3, 6, 8, 11, 14],
  },
  {
    id: 'grand-line',
    name: 'GRAND LINE',
    tagline: 'major pentatonic · open seas',
    bpm: 112,
    color: '#F7D000',
    filter: 3600,
    scale: [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25],
    scaleNames: ['C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6'],
    bassLine: [0, 2, 3, 4, 3, 2, 0, 2],
    kick: [0, 4, 8, 12],
    snare: [4, 12],
    hat: [0, 2, 4, 6, 8, 10, 12, 14],
    bass: [0, 4, 8, 12],
  },
  {
    id: 'cybertron',
    name: 'CYBERTRON',
    tagline: 'phrygian drive · robot funk',
    bpm: 124,
    color: '#50CBFF',
    filter: 2200,
    scale: [164.81, 174.61, 196, 220, 246.94, 261.63, 293.66, 329.63],
    scaleNames: ['E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5'],
    bassLine: [0, 0, 1, 0, 4, 3, 1, 0],
    kick: [0, 3, 6, 8, 11, 14],
    snare: [4, 12],
    hat: [0, 2, 3, 6, 8, 10, 11, 14],
    bass: [0, 3, 6, 8, 10, 14],
  },
];

function buildGrid(p: Preset): boolean[][] {
  const row = (active: number[]) =>
    Array.from({ length: STEPS }, (_, i) => active.includes(i));
  return [row(p.kick), row(p.snare), row(p.hat), row(p.bass)];
}

const TRACKS = [
  { id: 'KICK', color: '#b6fe00' },
  { id: 'SNARE', color: '#FF7B5F' },
  { id: 'HI-HAT', color: '#F7D000' },
  { id: 'BASS', color: '#50CBFF' },
];

interface AudioRig {
  ctx: AudioContext;
  master: GainNode;
  analyser: AnalyserNode;
  noiseBuffer: AudioBuffer;
}

export const SoundLabSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const scopeRef = useRef<HTMLCanvasElement>(null);

  const [presetIdx, setPresetIdx] = useState(0);
  const preset = PRESETS[presetIdx];
  const [bpm, setBpm] = useState(preset.bpm);
  const [volume, setVolume] = useState(0.8);
  const [grid, setGrid] = useState<boolean[][]>(() => buildGrid(PRESETS[0]));
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(-1);
  const [flashKeys, setFlashKeys] = useState<Record<string, boolean>>({});
  const [vibratingString, setVibratingString] = useState<number | null>(null);
  const [hasInteracted, setHasInteracted] = useState(false);

  const audioRef = useRef<AudioRig | null>(null);
  const gridRef = useRef(grid);
  const presetRef = useRef(preset);
  const bpmRef = useRef(bpm);
  const volumeRef = useRef(volume);
  const isPlayingRef = useRef(false);
  const stepCounterRef = useRef(0);
  const nextNoteTimeRef = useRef(0);
  const noteQueueRef = useRef<{ step: number; time: number }[]>([]);
  const pluckCacheRef = useRef<Map<number, AudioBuffer>>(new Map());
  const flashTimeoutsRef = useRef<number[]>([]);

  gridRef.current = grid;
  presetRef.current = preset;
  bpmRef.current = bpm;
  volumeRef.current = volume;

  // Create/resume the full audio graph only on explicit user gesture
  const ensureAudio = useCallback((): AudioRig | null => {
    if (audioRef.current) {
      if (audioRef.current.ctx.state === 'suspended') {
        audioRef.current.ctx.resume().catch(() => {});
      }
      return audioRef.current;
    }
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = volumeRef.current;

    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i / 128) * 1.4 - 1.4;
      curve[i] = Math.tanh(x * 1.15);
    }
    shaper.curve = curve;
    shaper.oversample = '2x';

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.82;

    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.27;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.24;
    const wet = ctx.createGain();
    wet.gain.value = 0.16;

    master.connect(shaper);
    shaper.connect(analyser);
    analyser.connect(ctx.destination);
    shaper.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wet);
    wet.connect(ctx.destination);

    const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const noiseData = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseData.length; i++) {
      noiseData[i] = Math.random() * 2 - 1;
    }

    const rig: AudioRig = { ctx, master, analyser, noiseBuffer };
    audioRef.current = rig;
    return rig;
  }, []);

  // Karplus-Strong plucked string synthesis
  const playFrequency = useCallback(
    (freq: number, velocity = 1) => {
      const rig = ensureAudio();
      if (!rig) return;
      setHasInteracted(true);
      const { ctx, master, noiseBuffer } = rig;
      const now = ctx.currentTime;
      const key = Math.round(freq * 10);
      let buffer = pluckCacheRef.current.get(key);

      if (!buffer) {
        const duration = 2.1;
        const sr = ctx.sampleRate;
        const length = Math.floor(sr * duration);
        buffer = ctx.createBuffer(1, length, sr);
        const out = buffer.getChannelData(0);
        const period = Math.max(2, Math.round(sr / freq));
        const ring = new Float32Array(period);
        for (let i = 0; i < period; i++) ring[i] = Math.random() * 2 - 1;
        let idx = 0;
        let prev = 0;
        const decay = 0.996;
        for (let i = 0; i < length; i++) {
          const cur = ring[idx];
          out[i] = cur;
          const next = 0.5 * (cur + prev) * decay;
          ring[idx] = next;
          prev = cur;
          idx = (idx + 1) % period;
        }
        pluckCacheRef.current.set(key, buffer);
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = presetRef.current.filter;
      filter.Q.value = 0.7;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.55 * velocity, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.0);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start(now);
      src.stop(now + 2.1);

      // Soft pick noise
      const pick = ctx.createBufferSource();
      pick.buffer = noiseBuffer;
      const pickFilter = ctx.createBiquadFilter();
      pickFilter.type = 'bandpass';
      pickFilter.frequency.value = Math.min(4200, freq * 5);
      pickFilter.Q.value = 0.9;
      const pickGain = ctx.createGain();
      pickGain.gain.setValueAtTime(0.12 * velocity, now);
      pickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      pick.connect(pickFilter);
      pickFilter.connect(pickGain);
      pickGain.connect(master);
      pick.start(now);
      pick.stop(now + 0.05);
    },
    [ensureAudio]
  );

  const flashKey = useCallback((key: string) => {
    setFlashKeys((prev) => ({ ...prev, [key]: true }));
    const t = window.setTimeout(() => {
      setFlashKeys((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }, 260);
    flashTimeoutsRef.current.push(t);
  }, []);

  const pluckString = useCallback(
    (stringIdx: number, fret: number) => {
      const open = STRING_TUNING[stringIdx].freq;
      const freq = open * Math.pow(2, fret / 12);
      playFrequency(freq, 1);
      flashKey(`g-${stringIdx}-${fret}`);
      setVibratingString(stringIdx);
      const t = window.setTimeout(
        () => setVibratingString((cur) => (cur === stringIdx ? null : cur)),
        320
      );
      flashTimeoutsRef.current.push(t);
    },
    [playFrequency, flashKey]
  );

  const playScaleNote = useCallback(
    (idx: number) => {
      playFrequency(presetRef.current.scale[idx], 0.95);
      flashKey(`s-${idx}`);
    },
    [playFrequency, flashKey]
  );

  // Drum synthesis
  const kick = useCallback((t: number) => {
    const rig = audioRef.current;
    if (!rig) return;
    const { ctx, master } = rig;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, t);
    osc.frequency.exponentialRampToValueAtTime(44, t + 0.13);
    gain.gain.setValueAtTime(0.9, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + 0.4);
  }, []);

  const snare = useCallback((t: number) => {
    const rig = audioRef.current;
    if (!rig) return;
    const { ctx, master, noiseBuffer } = rig;
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1300;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.5, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
    noise.connect(hp);
    hp.connect(ng);
    ng.connect(master);
    noise.start(t);
    noise.stop(t + 0.2);

    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(190, t);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.35, t);
    bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    body.connect(bg);
    bg.connect(master);
    body.start(t);
    body.stop(t + 0.14);
  }, []);

  const hat = useCallback((t: number, open = false) => {
    const rig = audioRef.current;
    if (!rig) return;
    const { ctx, master, noiseBuffer } = rig;
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7200;
    const g = ctx.createGain();
    const dur = open ? 0.16 : 0.05;
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    noise.connect(hp);
    hp.connect(g);
    g.connect(master);
    noise.start(t);
    noise.stop(t + dur + 0.02);
  }, []);

  const bassNote = useCallback((t: number, freq: number) => {
    const rig = audioRef.current;
    if (!rig) return;
    const { ctx, master } = rig;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq / 2, t);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, t);
    filter.frequency.exponentialRampToValueAtTime(160, t + 0.24);
    filter.Q.value = 2.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.26, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    osc.connect(filter);
    filter.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + 0.3);
  }, []);

  const scheduleStep = useCallback(
    (step: number, time: number) => {
      const g = gridRef.current;
      if (g[0][step]) kick(time);
      if (g[1][step]) snare(time);
      if (g[2][step]) hat(time, step % 4 === 2);
      if (g[3][step]) {
        const p = presetRef.current;
        const degree = p.bassLine[step % p.bassLine.length] % p.scale.length;
        bassNote(time, p.scale[degree]);
      }
      noteQueueRef.current.push({ step, time });
    },
    [kick, snare, hat, bassNote]
  );

  const scheduler = useCallback(() => {
    const rig = audioRef.current;
    if (!rig) return;
    const ctx = rig.ctx;
    while (nextNoteTimeRef.current < ctx.currentTime + 0.11) {
      const step = stepCounterRef.current;
      scheduleStep(step, nextNoteTimeRef.current);
      const secondsPerBeat = 60 / bpmRef.current;
      nextNoteTimeRef.current += secondsPerBeat / 4;
      stepCounterRef.current = (step + 1) % STEPS;
    }
  }, [scheduleStep]);

  const startTransport = useCallback(async () => {
    const rig = ensureAudio();
    if (!rig) return;
    await rig.ctx.resume().catch(() => {});
    setHasInteracted(true);
    isPlayingRef.current = true;
    setIsPlaying(true);
    stepCounterRef.current = 0;
    noteQueueRef.current = [];
    nextNoteTimeRef.current = rig.ctx.currentTime + 0.06;
    scheduler();
  }, [ensureAudio, scheduler]);

  const stopTransport = useCallback(() => {
    isPlayingRef.current = false;
    setIsPlaying(false);
    setCurrentStep(-1);
    noteQueueRef.current = [];
  }, []);

  const toggleTransport = useCallback(() => {
    if (isPlayingRef.current) stopTransport();
    else void startTransport();
  }, [startTransport, stopTransport]);

  // Scheduler interval while playing
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(scheduler, 25);
    return () => window.clearInterval(id);
  }, [isPlaying, scheduler]);

  // Apply preset pattern & BPM when changed
  const applyPreset = (idx: number) => {
    setPresetIdx(idx);
    setGrid(buildGrid(PRESETS[idx]));
    setBpm(PRESETS[idx].bpm);
    presetRef.current = PRESETS[idx];
  };

  // Master volume updates
  useEffect(() => {
    const rig = audioRef.current;
    if (rig) {
      rig.master.gain.setTargetAtTime(volume, rig.ctx.currentTime, 0.02);
    }
  }, [volume]);

  // Oscilloscope + visual step playhead
  useEffect(() => {
    const canvas = scopeRef.current;
    if (!canvas) return;
    const ctx2d = canvas.getContext('2d');
    if (!ctx2d) return;

    let rafId = 0;
    let lastVisualStep = -1;
    let dataArray: Uint8Array<ArrayBuffer> | null = null;

    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);
    fit();

    const draw = (now: number) => {
      rafId = requestAnimationFrame(draw);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const rig = audioRef.current;

      ctx2d.clearRect(0, 0, w, h);

      // Grid
      ctx2d.strokeStyle = 'rgba(182, 254, 0, 0.09)';
      ctx2d.lineWidth = 1;
      for (let x = 0; x <= w; x += w / 8) {
        ctx2d.beginPath();
        ctx2d.moveTo(x, 0);
        ctx2d.lineTo(x, h);
        ctx2d.stroke();
      }
      for (let y = 0; y <= h; y += h / 4) {
        ctx2d.beginPath();
        ctx2d.moveTo(0, y);
        ctx2d.lineTo(w, y);
        ctx2d.stroke();
      }

      // Waveform
      ctx2d.beginPath();
      if (rig) {
        if (!dataArray) dataArray = new Uint8Array(rig.analyser.frequencyBinCount);
        rig.analyser.getByteTimeDomainData(dataArray);
        for (let i = 0; i < dataArray.length; i++) {
          const x = (i / (dataArray.length - 1)) * w;
          const v = dataArray[i] / 128 - 1;
          const y = h / 2 + v * h * 0.44;
          if (i === 0) ctx2d.moveTo(x, y);
          else ctx2d.lineTo(x, y);
        }
      } else {
        const t = now / 1000;
        for (let x = 0; x <= w; x += 3) {
          const y = h / 2 + Math.sin(x * 0.045 + t * 2) * 2.2;
          if (x === 0) ctx2d.moveTo(x, y);
          else ctx2d.lineTo(x, y);
        }
      }
      ctx2d.strokeStyle = presetRef.current.color;
      ctx2d.lineWidth = 2.4;
      ctx2d.shadowColor = presetRef.current.color;
      ctx2d.shadowBlur = 10;
      ctx2d.stroke();
      ctx2d.shadowBlur = 0;

      // Sync visual step from audio clock
      if (rig && isPlayingRef.current) {
        const queue = noteQueueRef.current;
        while (queue.length && queue[0].time <= rig.ctx.currentTime) {
          const s = queue.shift()!.step;
          if (s !== lastVisualStep) {
            lastVisualStep = s;
            setCurrentStep(s);
          }
        }
      } else if (lastVisualStep !== -1) {
        lastVisualStep = -1;
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  // Keyboard: A-K scale jam + Space transport (only while section is on screen)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'BUTTON' ||
        tag === 'A' ||
        e.repeat
      )
        return;
      const sec = sectionRef.current;
      if (!sec) return;
      const r = sec.getBoundingClientRect();
      if (r.top > window.innerHeight * 0.7 || r.bottom < window.innerHeight * 0.3) return;

      const key = e.key.toLowerCase();
      if (key === ' ') {
        e.preventDefault();
        toggleTransport();
        return;
      }
      const idx = KEY_MAP.indexOf(key);
      if (idx !== -1) {
        e.preventDefault();
        playScaleNote(idx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [playScaleNote, toggleTransport]);

  // Cleanup audio and timers on unmount
  useEffect(() => {
    const timers = flashTimeoutsRef.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      isPlayingRef.current = false;
      const rig = audioRef.current;
      if (rig) {
        rig.ctx.close().catch(() => {});
        audioRef.current = null;
      }
    };
  }, []);

  const togglePad = (track: number, step: number) => {
    ensureAudio();
    setHasInteracted(true);
    setGrid((prev) => {
      const next = prev.map((r) => [...r]);
      next[track][step] = !next[track][step];
      return next;
    });
  };

  return (
    <section
      id="soundlab"
      ref={sectionRef}
      className="relative bg-[#061109] text-[#ecf5e7] paper-overlay arc-cut -mt-[6vw] pt-[12vw] pb-28 sm:pb-36 overflow-hidden"
    >
      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 sm:mb-16">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#b6fe00]/10 border border-[#b6fe00]/30 text-[#b6fe00] text-xs font-mono-code tracking-widest uppercase mb-3">
              <Zap className="w-3.5 h-3.5" />
              <span>INTERACTIVE HARDWARE // WEB AUDIO API</span>
            </div>
            <h2 className="font-display font-bold text-5xl sm:text-7xl lg:text-8xl leading-[0.88] tracking-tight text-[#b6fe00]">
              LIBERATION
              <br />
              SOUND LAB
            </h2>
          </div>
          <div className="space-y-2">
            <HandwrittenNote
              lines={['pluck the strings.', 'program the beat.', 'find your freedom.']}
              inkColor="#b6fe00"
            />
            <p className="font-mono-code text-[11px] text-[#ecf5e7]/55">
              KEYS A–K TO JAM · SPACE TO PLAY/PAUSE
            </p>
          </div>
        </div>

        {/* Pedalboard / Tape Deck */}
        <div className="relative rounded-[28px] border-2 border-[#b6fe00]/25 bg-gradient-to-b from-[#102319] to-[#08130b] p-4 sm:p-7 shadow-[0_30px_80px_rgba(0,0,0,0.55)]">
          <PeelTapeStrip
            kind="lime"
            mode="scroll"
            dir={90}
            from={0.56}
            className="absolute -top-5 left-10 w-32 h-10 -rotate-3 z-20"
          />
          <PeelTapeStrip
            kind="black"
            mode="scroll"
            dir={92}
            from={0.55}
            className="absolute -top-5 right-12 w-32 h-10 rotate-3 z-20"
          />

          {/* Corner screws */}
          {['top-3 left-3', 'top-3 right-3', 'bottom-3 left-3', 'bottom-3 right-3'].map((pos) => (
            <span
              key={pos}
              className={`absolute ${pos} w-3 h-3 rounded-full bg-[#b6fe00]/25 border border-[#b6fe00]/40`}
            >
              <span className="absolute inset-[3px] border-t border-[#061109] rotate-45" />
            </span>
          ))}

          {/* Transport + Oscilloscope row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-6">
            {/* Oscilloscope */}
            <div className="lg:col-span-5 relative rounded-2xl bg-[#031007] border border-[#b6fe00]/25 overflow-hidden h-32 sm:h-36">
              <canvas ref={scopeRef} className="w-full h-full block" />
              <div className="absolute top-2.5 left-3 font-mono-code text-[10px] tracking-widest text-[#b6fe00]/70">
                OSCILLOSCOPE // OUT L+R
              </div>
              <div className="absolute bottom-2 right-3 font-mono-code text-[10px] tracking-widest text-[#b6fe00]/50">
                {isPlaying ? '● REC/PLAY' : '○ STANDBY'}
              </div>
            </div>

            {/* Transport controls */}
            <div className="lg:col-span-4 flex flex-col justify-between gap-4 rounded-2xl bg-black/30 border border-white/10 p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-mono-code text-[10px] tracking-widest text-[#ecf5e7]/50">
                    PRESET CARTRIDGE
                  </div>
                  <div
                    className="font-display font-bold text-2xl tracking-wide"
                    style={{ color: preset.color }}
                  >
                    {preset.name}
                  </div>
                  <div className="font-mono-code text-[10px] text-[#ecf5e7]/55">
                    {preset.tagline}
                  </div>
                </div>
                <Magnetic strength={0.4}>
                  <button
                    type="button"
                    data-cursor={isPlaying ? 'STOP' : 'PLAY'}
                    onClick={toggleTransport}
                    aria-label={isPlaying ? 'Stop sequencer' : 'Play sequencer'}
                    className={`w-16 h-16 rounded-full flex items-center justify-center border-[3px] shadow-lg transition-transform active:scale-95 cursor-pointer ${
                      isPlaying
                        ? 'bg-[#FF7B5F] border-[#013900] text-[#013900]'
                        : 'bg-[#b6fe00] border-[#013900] text-[#013900]'
                    }`}
                  >
                    {isPlaying ? <Square className="w-6 h-6 fill-current" /> : <Play className="w-7 h-7 fill-current ml-0.5" />}
                  </button>
                </Magnetic>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="font-mono-code text-[10px] tracking-widest text-[#ecf5e7]/55">
                    BPM · {bpm}
                  </span>
                  <input
                    type="range"
                    min={70}
                    max={150}
                    value={bpm}
                    onChange={(e) => setBpm(Number(e.target.value))}
                    className="w-full accent-[#b6fe00] cursor-pointer"
                  />
                </label>
                <label className="block">
                  <span className="font-mono-code text-[10px] tracking-widest text-[#ecf5e7]/55 flex items-center gap-1">
                    <Volume2 className="w-3 h-3" /> VOL · {Math.round(volume * 100)}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(volume * 100)}
                    onChange={(e) => setVolume(Number(e.target.value) / 100)}
                    className="w-full accent-[#b6fe00] cursor-pointer"
                  />
                </label> 
              </div>
            </div>

            {/* Animated cassette reels + preset selector */}
            <div className="lg:col-span-3 rounded-2xl bg-black/30 border border-white/10 p-4 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-center gap-5 h-[74px]">
                {[0, 1].map((reel) => (
                  <div
                    key={reel}
                    className="relative w-16 h-16 rounded-full border-[3px] border-[#ecf5e7]/35 bg-[#031007] flex items-center justify-center"
                  >
                    <div
                      className={`w-12 h-12 rounded-full border-2 border-dashed border-[#b6fe00]/70 flex items-center justify-center ${
                        isPlaying ? 'animate-spin-slow' : ''
                      }`}
                    >
                      <span className="w-3.5 h-3.5 rounded-full bg-[#b6fe00]" />
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {PRESETS.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPreset(idx)}
                    data-cursor="LOAD"
                    className={`px-1.5 py-2 rounded-lg font-mono-code text-[9px] font-bold tracking-wider transition-all cursor-pointer ${
                      idx === presetIdx
                        ? 'text-[#013900] scale-[1.03]'
                        : 'bg-white/5 text-[#ecf5e7]/70 hover:bg-white/10'
                    }`}
                    style={idx === presetIdx ? { backgroundColor: p.color } : undefined}
                  >
                    {p.name.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Guitar fretboard */}
          <div className="rounded-2xl bg-[#15120d] border border-[#d7b377]/30 p-4 sm:p-5 mb-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2 text-[#f7d9a0]">
                <Guitar className="w-5 h-5" />
                <span className="font-display text-xl tracking-wider">FENDER STRAT // PLUCK ME</span>
              </div>
              <div className="flex items-center gap-2 font-mono-code text-[10px] text-[#f7d9a0]/60">
                <Keyboard className="w-3.5 h-3.5" />
                <span>A S D F G H J K = {preset.name} SCALE</span>
              </div>
            </div>

            <div className="overflow-x-auto pb-2">
              <div className="min-w-[640px] space-y-1.5">
                {STRING_TUNING.map((str, sIdx) => (
                  <div key={str.label} className="flex items-center gap-1.5">
                    <div className="w-10 shrink-0 font-mono-code text-xs text-[#f7d9a0]/80 text-right pr-1">
                      {str.label}
                    </div>
                    <div className="relative flex-1 flex items-center gap-1">
                      <div
                        className={`guitar-string-line absolute left-0 right-0 top-1/2 -translate-y-1/2 pointer-events-none ${
                          vibratingString === sIdx ? 'is-vibrating' : ''
                        }`}
                        style={{ height: `${1 + (5 - sIdx) * 0.35}px` }}
                      />
                      {Array.from({ length: 8 }, (_, fret) => {
                        const key = `g-${sIdx}-${fret}`;
                        const active = flashKeys[key];
                        return (
                          <button
                            key={fret}
                            type="button"
                            data-cursor="PLUCK"
                            onClick={() => pluckString(sIdx, fret)}
                            aria-label={`String ${str.label}, fret ${fret}`}
                            className={`relative z-10 flex-1 h-9 rounded-md border font-mono-code text-[10px] transition-all duration-100 cursor-pointer ${
                              active
                                ? 'bg-[#b6fe00] text-[#013900] border-[#b6fe00] scale-95 shadow-[0_0_18px_rgba(182,254,0,0.7)]'
                                : fret === 0
                                ? 'bg-[#2a2218] text-[#f7d9a0] border-[#d7b377]/35 hover:bg-[#3a2f1f]'
                                : 'bg-[#1d1812] text-[#f7d9a0]/70 border-[#d7b377]/20 hover:bg-[#3a2f1f] hover:text-[#b6fe00]'
                            }`}
                          >
                            {fret === 0 ? 'OPEN' : fret}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Scale shortcut keys */}
            <div className="mt-4 grid grid-cols-4 sm:grid-cols-8 gap-2">
              {KEY_MAP.map((key, idx) => (
                <button
                  key={key}
                  type="button"
                  data-cursor="PLAY"
                  onClick={() => playScaleNote(idx)}
                  className={`px-2 py-2 rounded-xl border text-center transition-all cursor-pointer ${
                    flashKeys[`s-${idx}`]
                      ? 'bg-[#b6fe00] text-[#013900] border-[#b6fe00] scale-95'
                      : 'bg-black/35 border-white/10 text-[#ecf5e7] hover:border-[#b6fe00]/60'
                  }`}
                >
                  <div className="font-display font-bold text-lg leading-none">{key.toUpperCase()}</div>
                  <div className="font-mono-code text-[9px] opacity-60 mt-0.5">
                    {preset.scaleNames[idx]}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* 16-step sequencer */}
          <div className="rounded-2xl bg-black/40 border border-white/10 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#b6fe00]" />
                <span className="font-display text-xl tracking-wider text-[#b6fe00]">
                  16-STEP TAPE SEQUENCER
                </span>
              </div>
              <div className="font-mono-code text-[10px] text-[#ecf5e7]/50">
                {hasInteracted ? 'TAP PADS TO EDIT PATTERN' : 'PRESS PLAY TO START THE ENGINE'}
              </div>
            </div>

            <div className="overflow-x-auto pb-2">
              <div className="min-w-[680px] space-y-2">
                {TRACKS.map((track, tIdx) => (
                  <div key={track.id} className="flex items-center gap-2">
                    <div className="w-16 shrink-0 flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: track.color }}
                      />
                      <span className="font-mono-code text-[10px] font-bold tracking-wider">
                        {track.id}
                      </span>
                    </div>
                    <div className="flex-1 grid grid-cols-16 gap-1">
                      {grid[tIdx].map((on, sIdx) => {
                        const isCurrent = currentStep === sIdx;
                        const isBeat = sIdx % 4 === 0;
                        return (
                          <button
                            key={sIdx}
                            type="button"
                            data-cursor="TAP"
                            onClick={() => togglePad(tIdx, sIdx)}
                            aria-label={`${track.id} step ${sIdx + 1} ${on ? 'on' : 'off'}`}
                            className={`h-8 sm:h-9 rounded-md border transition-all duration-75 cursor-pointer ${
                              on
                                ? 'border-transparent scale-[0.96] shadow-[0_0_14px_rgba(182,254,0,0.35)]'
                                : isBeat
                                ? 'bg-white/12 border-white/15 hover:bg-white/20'
                                : 'bg-white/5 border-white/10 hover:bg-white/15'
                            } ${isCurrent ? 'ring-2 ring-[#b6fe00] ring-offset-1 ring-offset-[#061109] -translate-y-0.5' : ''}`}
                            style={on ? { backgroundColor: track.color } : undefined}
                          />
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Step position ruler */}
            <div className="hidden sm:flex items-center gap-2 mt-2">
              <div className="w-16 shrink-0" />
              <div className="flex-1 grid grid-cols-16 gap-1">
                {Array.from({ length: STEPS }, (_, i) => (
                  <div
                    key={i}
                    className={`text-center font-mono-code text-[9px] ${
                      currentStep === i ? 'text-[#b6fe00] font-bold' : 'text-[#ecf5e7]/35'
                    }`}
                  >
                    {i % 4 === 0 ? i / 4 + 1 : '·'}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
