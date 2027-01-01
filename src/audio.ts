let ctx: AudioContext | undefined, effects: GainNode, music: GainNode;
type Theme = "ashes-of-dawn" | "iron-procession" | "lanterns-below";
type Channel = "music" | "effects";
let theme: Theme = "ashes-of-dawn";
let active: Theme | undefined;
const streams = new Map<
  Theme,
  { song: HTMLAudioElement; amp: GainNode; stop?: number }
>();
function saved(name: string, fallback: number) {
  const value = Number(localStorage.getItem(name) ?? fallback);
  return Number.isFinite(value) && value >= 0 && value <= 1 ? value : fallback;
}
const legacy = saved("volume", 0.48);
function mix() {
  if (!ctx) return;
  const time = ctx.currentTime;
  effects.gain.setTargetAtTime(audio.muted ? 0 : audio.effects, time, 0.018);
  music.gain.setTargetAtTime(audio.muted ? 0 : audio.music * 0.72, time, 0.035);
  const wanted = !audio.muted && audio.music ? theme : undefined;
  if (active === wanted) return;
  active = wanted;
  if (wanted && !streams.has(wanted)) {
    const song = new Audio("/music/" + wanted + ".ogg"),
      amp = ctx.createGain();
    song.loop = true;
    amp.gain.value = 0;
    ctx.createMediaElementSource(song).connect(amp).connect(music);
    streams.set(wanted, { song, amp });
  }
  for (const [name, stream] of streams) {
    const { song, amp } = stream;
    clearTimeout(stream.stop);
    const current = name === wanted;
    amp.gain.setTargetAtTime(current ? 1 : 0, time, current ? 0.45 : 0.32);
    if (current) {
      void song.play().catch(() => {
        if (active === name) active = undefined;
      });
    } else if (!song.paused) {
      stream.stop = window.setTimeout(() => {
        song.pause();
      }, 1500);
    }
  }
}
const levels: Record<string, number> = {
  frost: 730,
  flare: 203,
  hit: 92,
  jump: 144,
  step: 55,
  crash: 132,
  ward: 420,
  relic: 560,
  bell: 146.83,
  chime0: 293.66,
  chime1: 349.23,
  chime2: 440,
  chime3: 587.33,
  victory: 660,
  defeat: 175,
  select: 410,
};
export const audio = {
  music: saved("musicVolume", legacy || 0.48),
  effects: saved("effectsVolume", legacy || 0.48),
  muted:
    localStorage.getItem("audioMuted") === "true" ||
    (!legacy && localStorage.getItem("audioMuted") === null),
  set(bus: Channel, n: number) {
    this[bus] = Math.min(1, Math.max(0, n));
    localStorage.setItem(bus + "Volume", String(this[bus]));
    if (n > 0 && this.muted) this.mute(false);
    else mix();
  },
  mute(value: boolean) {
    this.muted = value;
    localStorage.setItem("audioMuted", String(value));
    mix();
  },
  score(next: Theme) {
    if (next === theme) return;
    theme = next;
    mix();
  },
  start() {
    if (!ctx) {
      ctx = new AudioContext();
      effects = ctx.createGain();
      music = ctx.createGain();
      effects.gain.value = music.gain.value = 0;
      effects.connect(ctx.destination);
      music.connect(ctx.destination);
    }
    if (ctx.state === "suspended") void ctx.resume();
    mix();
  },
  // Damped inharmonic bell partials, a rising choir, and the dragon's growl.
  // Short, one-shot envelopes share the existing effects bus and its volume control.
  scene(n: number) {
    if (!ctx || this.muted || !this.effects) return;
    const ac = ctx,
      now = ac.currentTime;
    const base = [73.42, 55, 98, 82.41, 49, 146.83, 65.41][n];
    const roar = n === 4;
    const partials = roar
      ? [1, 1.018, 1.5, 2.06]
      : n === 5
        ? [1, 1.5, 2, 2.5, 3, 4]
        : [1, 1.497, 2.01, 2.71, 4.19, 5.38];
    partials.forEach((m, i) => {
      const o = ac.createOscillator(),
        v = ac.createGain(),
        filter = ac.createBiquadFilter();
      const start = now + (n === 5 ? 0.21 : 0.033) * i,
        end = start + 3.85 - 0.31 * i;
      o.type = roar ? "sawtooth" : i ? "sine" : "triangle";
      o.frequency.setValueAtTime(base * m * (roar ? 1.59 : 1), start);
      o.frequency.exponentialRampToValueAtTime(
        base * m * (roar ? 0.62 : 0.987),
        end,
      );
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(roar ? 241 : 1600, start);
      filter.frequency.linearRampToValueAtTime(roar ? 844 : 1200, start + 0.4);
      filter.frequency.exponentialRampToValueAtTime(roar ? 106 : 700, end);
      v.gain.setValueAtTime(0.0001, start);
      v.gain.exponentialRampToValueAtTime(
        (roar ? 0.088 : 0.112) / (1 + 0.56 * i),
        start + (roar ? 0.32 : 0.04),
      );
      v.gain.exponentialRampToValueAtTime(0.0001, end);
      o.connect(filter).connect(v).connect(effects);
      o.start(start);
      o.stop(end + 0.03);
    });
  },
  cue(key: string, _bus?: string, _range?: number) {
    if (!ctx || this.muted || !this.effects) return;
    const id = key.split(":").pop()!,
      note = levels[id] || 330;
    const chord =
      id.startsWith("chime") ||
      ["bell", "ward", "relic", "victory", "select"].includes(id);
    for (const m of chord ? [1, 1.5, 2] : [1, 0.51]) {
      const t = ctx.currentTime + 0.085 * (m - 1) + 0.05,
        o = ctx.createOscillator(),
        v = ctx.createGain();
      const len = chord ? 1.3 : id === "step" ? 0.115 : 0.35;
      o.type = chord ? "sine" : "triangle";
      o.frequency.setValueAtTime(note * m, t);
      o.frequency.exponentialRampToValueAtTime(
        note * m * (chord ? 0.992 : 0.23),
        t + len,
      );
      v.gain.setValueAtTime(0.001, t);
      v.gain.linearRampToValueAtTime(chord ? 0.07 : 0.15, t + 0.012);
      v.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(v).connect(effects);
      o.start(t);
      o.stop(t + len + 0.02);
    }
  },
};
