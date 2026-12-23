// Small wet noises, made on the spot from oscillators and noise. Silent until switched on.
interface Tone { f: number; to?: number; at?: number; dur: number; peak: number; attack?: number; type?: OscillatorType; low?: number }
interface Puff { f: number; to?: number; at?: number; dur: number; peak: number; q?: number; attack?: number }

class Sound {
  enabled = false;
  private ctx: AudioContext | null = null; private out!: GainNode; private bus!: GainNode; private noise!: AudioBuffer;
  private hum: { amp: GainNode; osc: OscillatorNode } | null = null; private rub: { amp: GainNode; osc: OscillatorNode; band: BiquadFilterNode } | null = null;
  private recent: number[] = []; private note = 2;

  /** Browsers only let sound start from a click or key. */
  wake() {
    if (!this.enabled) return;
    try { if (!this.ctx) this.build(); if (this.ctx!.state === 'suspended') void this.ctx!.resume(); } catch { this.ctx = null; }
  }
  set(on: boolean) {
    this.enabled = on;
    if (on) this.wake();
    if (this.ctx) this.out.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.03);
  }

  private build() {
    const c = (this.ctx = new AudioContext({ latencyHint: 'interactive' }));
    this.bus = c.createGain(); this.out = c.createGain();
    const cut = c.createBiquadFilter(); cut.type = 'lowpass'; cut.frequency.value = 6500;
    const squeeze = c.createDynamicsCompressor(); squeeze.threshold.value = -16; squeeze.ratio.value = 5; squeeze.attack.value = 0.004; squeeze.release.value = 0.15;
    this.bus.gain.value = 0.7; this.bus.connect(squeeze); squeeze.connect(cut); cut.connect(this.out); this.out.connect(c.destination);
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const voice = (type: OscillatorType, f: number) => { const osc = c.createOscillator(), amp = c.createGain(); osc.type = type; osc.frequency.value = f; amp.gain.value = 0; osc.start(); return { osc, amp }; };
    const h = voice('sine', 78); h.osc.connect(h.amp); h.amp.connect(this.bus); this.hum = h;
    const r = voice('sawtooth', 60), band = c.createBiquadFilter(); band.type = 'bandpass'; band.Q.value = 7; band.frequency.value = 600;
    r.osc.connect(band); band.connect(r.amp); r.amp.connect(this.bus); this.rub = { ...r, band };
  }

  /** Start time for a sound, or null when there is nothing to play it on or too much already playing. */
  private slot(dur: number) {
    const c = this.ctx; if (!c || !this.enabled) return null;
    const t = c.currentTime + 0.004; this.recent = this.recent.filter((e) => e > t);
    if (this.recent.length > 9) return null;
    this.recent.push(t + dur); return t;
  }
  private shape(g: AudioParam, t: number, peak: number, attack: number, dur: number) { g.setValueAtTime(0, t); g.linearRampToValueAtTime(peak, t + attack); g.exponentialRampToValueAtTime(peak * 0.004, t + attack + dur); g.linearRampToValueAtTime(0, t + attack + dur + 0.01); }
  private tone(t0: number, o: Tone) {
    const c = this.ctx!, t = t0 + (o.at ?? 0), osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type ?? 'sine'; osc.frequency.setValueAtTime(o.f, t); if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + o.dur * 0.7);
    this.shape(g.gain, t, o.peak, o.attack ?? 0.006, o.dur);
    if (o.low) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.low; osc.connect(f); f.connect(g); } else osc.connect(g);
    g.connect(this.bus); osc.start(t); osc.stop(t + o.dur + 0.05);
  }
  private puff(t0: number, o: Puff) {
    const c = this.ctx!, t = t0 + (o.at ?? 0), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; s.loop = true; f.type = 'bandpass'; f.Q.value = o.q ?? 1.4; f.frequency.setValueAtTime(o.f, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + o.dur);
    this.shape(g.gain, t, o.peak, o.attack ?? 0.005, o.dur); s.connect(f); f.connect(g); g.connect(this.bus); s.start(t, Math.random() * 0.5); s.stop(t + o.dur + 0.05);
  }
  /** Small bodies sound higher. */
  private pitch(size: number) { return Math.pow(Math.max(size, 0.2), -0.55) * (0.95 + Math.random() * 0.1); }

  poke(size: number) { const t = this.slot(0.25); if (t === null) return; const p = this.pitch(size); this.tone(t, { f: 190 * p, to: 78 * p, dur: 0.15, peak: 0.34 }); this.tone(t, { f: 110 * p, to: 92 * p, at: 0.05, dur: 0.12, peak: 0.1, attack: 0.02 }); this.puff(t, { f: 1600, dur: 0.03, peak: 0.1 }); }
  boing(a: number, size: number) {
    const t = this.slot(0.7); if (t === null) return; const c = this.ctx!, p = this.pitch(size), f = (94 + 34 * a) * p, d = 0.32 + 0.4 * a;
    const o = c.createOscillator(), g = c.createGain(), w = c.createOscillator(), b = c.createGain(), lp = c.createBiquadFilter();
    o.type = 'triangle'; o.frequency.setValueAtTime(f * 1.8, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
    w.frequency.setValueAtTime(12, t); w.frequency.exponentialRampToValueAtTime(6, t + d); b.gain.setValueAtTime(f * 0.34 * (0.3 + a), t); b.gain.exponentialRampToValueAtTime(1, t + d);
    lp.type = 'lowpass'; lp.frequency.value = 480 + 420 * a; w.connect(b); b.connect(o.frequency); o.connect(lp); lp.connect(g); g.connect(this.bus);
    this.shape(g.gain, t, 0.14 + 0.2 * a, 0.007, d); o.start(t); w.start(t); o.stop(t + d + 0.05); w.stop(t + d + 0.05);
  }
  pop(size: number) { const t = this.slot(0.2); if (t === null) return; const p = this.pitch(size); this.tone(t, { f: 260 * p, to: 720 * p, dur: 0.075, peak: 0.34, attack: 0.004 }); this.puff(t, { f: 1300, to: 2600, dur: 0.045, peak: 0.16 }); }
  snap() { const t = this.slot(0.1); if (t === null) return; this.tone(t, { f: 900, to: 420, dur: 0.035, peak: 0.1, attack: 0.004 }); this.puff(t, { f: 2600, dur: 0.02, peak: 0.07 }); }
  morph(size: number) { const t = this.slot(0.5); if (t === null) return; const p = this.pitch(size); this.puff(t, { f: 320 * p, to: 1500 * p, dur: 0.22, peak: 0.34, q: 4, attack: 0.1 }); this.tone(t, { f: 130 * p, to: 330 * p, at: 0.1, dur: 0.2, peak: 0.2, attack: 0.03 }); this.tone(t, { f: 330 * p, to: 250 * p, at: 0.28, dur: 0.16, peak: 0.12 }); }
  gulp(size: number) { const t = this.slot(0.35); if (t === null) return; const p = this.pitch(size); this.tone(t, { f: 420 * p, to: 120 * p, dur: 0.14, peak: 0.32 }); this.tone(t, { f: 110 * p, to: 210 * p, at: 0.12, dur: 0.13, peak: 0.24, attack: 0.02 }); this.puff(t, { f: 900, to: 400, dur: 0.1, peak: 0.14 }); }
  land(a: number, size: number) { const t = this.slot(0.5); if (t === null) return; const p = this.pitch(size); this.tone(t, { f: 150 * p, to: 54 * p, dur: 0.24, peak: 0.3 + 0.45 * a }); this.puff(t, { f: 1500, to: 480, dur: 0.07, peak: 0.3 * a, q: 0.8 }); for (let i = 1; i < 3; i++) this.tone(t, { f: (92 - 8 * i) * p, to: 62 * p, at: 0.14 * i, dur: 0.14, peak: (0.2 * a) / i, attack: 0.028 }); }
  rumble(s: number) { const t = this.slot(s); if (t === null) return; for (let i = 0; i < 6; i++) this.tone(t, { f: 84 + i * 13, to: 120 + i * 18, at: (i * s) / 6, dur: s / 5, peak: 0.1 + i * 0.03, attack: 0.02 }); }
  done() { const t = this.slot(0.6); if (t === null) return; [392, 587, 784].forEach((f, i) => this.tone(t, { f: f * 0.98, to: f * 1.02, at: i * 0.085, dur: 0.22, peak: 0.12, attack: 0.01 })); }
  type() { const t = this.slot(0.12); if (t === null) return; const s = [0, 2, 4, 7, 9, 12, 14]; this.note = Math.min(6, Math.max(0, this.note + (Math.random() < 0.5 ? -1 : 1) * (Math.random() < 0.7 ? 1 : 2))); const f = 310 * Math.pow(2, s[this.note] / 12); this.tone(t, { f, to: f * 1.4, dur: 0.075, peak: 0.1 }); this.puff(t, { f: 2300, dur: 0.02, peak: 0.03 }); }
  /** Called while he is being stretched; fades by itself. */
  stretch(a: number) { const v = this.rub, c = this.ctx; if (!v || !c || !this.enabled) return; const t = c.currentTime; v.osc.frequency.setTargetAtTime((30 + 130 * a) * (0.8 + Math.random() * 0.4), t, 0.02); v.band.frequency.setTargetAtTime(440 + 800 * a, t, 0.04); v.amp.gain.cancelScheduledValues(t); v.amp.gain.setTargetAtTime(0.1 * a * Math.random(), t, 0.02); v.amp.gain.setTargetAtTime(0, t + 0.08, 0.05); }
  /** The hum of a wobble, called every frame. */
  wobble(e: number) { const v = this.hum, c = this.ctx; if (!v || !c || !this.enabled) return; const t = c.currentTime; v.amp.gain.setTargetAtTime(0.045 * Math.pow(e, 1.4), t, 0.05); v.osc.frequency.setTargetAtTime(72 + 10 * e, t, 0.1); }
}

export const sound = new Sound();
