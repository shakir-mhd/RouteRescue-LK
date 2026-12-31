'use client';

// Browsers only allow sound after the person has tapped or typed on the page
let audio: AudioContext | null = null;

export function unlockSound() {
  audio ??= new AudioContext();
  if (audio.state === 'suspended') audio.resume();
}

export function playBeep(times = 1) {
  if (!audio || audio.state !== 'running') return;
  for (let i = 0; i < times; i++) {
    const start = audio.currentTime + i * 0.3;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.15, start);
    gain.gain.exponentialRampToValueAtTime(0.01, start + 0.25);
    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(start + 0.25);
  }
}
