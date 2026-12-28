import { DOCUMENT } from '@angular/common';
import { DestroyRef, Service, inject } from '@angular/core';

const REPEAT_MS = 2500;
/** After a minute it goes quiet, but the timer stays marked on the screen. */
const MAX_REPEATS = 24;
/** Three short notes going up. */
const NOTES = [
  { frequency: 784, at: 0 },
  { frequency: 988, at: 0.18 },
  { frequency: 1175, at: 0.36 },
];

/** Rings and vibrates when a timer ends. The sound is made here, so there is no file to load. */
@Service({ autoProvided: false })
export class Alarm {
  private readonly window = inject(DOCUMENT).defaultView;
  private audio?: AudioContext;
  private interval?: ReturnType<typeof setInterval>;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.stop();
      void this.audio?.close();
    });
  }

  /** Browsers only allow sound after a tap, so this is called with one before the alarm is needed. */
  unlock(): void {
    if (!this.audio && this.window && 'AudioContext' in this.window) {
      this.audio = new AudioContext();
    }
    if (this.audio && this.audio.state !== 'running') {
      // It can be refused, and then the next tap tries again.
      this.audio.resume().catch(() => undefined);
    }
  }

  start(): void {
    this.stop();
    let repeats = 0;
    this.ring();
    this.interval = setInterval(() => {
      if (++repeats < MAX_REPEATS) {
        this.ring();
      } else {
        clearInterval(this.interval);
      }
    }, REPEAT_MS);
  }

  stop(): void {
    clearInterval(this.interval);
  }

  private ring(): void {
    this.window?.navigator.vibrate?.([200, 100, 200]);

    const audio = this.audio;
    if (audio?.state !== 'running') {
      return;
    }
    for (const { frequency, at } of NOTES) {
      const start = audio.currentTime + at;
      const oscillator = audio.createOscillator();
      const volume = audio.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.value = frequency;
      volume.gain.setValueAtTime(0, start);
      volume.gain.linearRampToValueAtTime(0.6, start + 0.02);
      volume.gain.exponentialRampToValueAtTime(0.001, start + 0.5);
      oscillator.connect(volume).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.5);
    }
  }
}
