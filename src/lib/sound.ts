let audio: AudioContext | null = null;

/** Soft two-note "ding" (~0.3 s), synthesised with Web Audio — no audio files. */
export function playDing(): void {
  try {
    if (!audio) audio = new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
    const start = audio.currentTime;
    const notes: [number, number][] = [
      [880, 0],
      [1318.5, 0.1],
    ];
    for (const [freq, offset] of notes) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const t = start + offset;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.06, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t + 0.22);
    }
  } catch {
    // Audio unavailable (old browser / blocked): notifications still show silently.
  }
}
