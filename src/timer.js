/**
 * Tea-specific brewing countdown timer with Web Audio harmonic tea-bell chime
 * and accurate wall-clock tracking (immune to background tab throttling).
 */

const RING_CIRCUMFERENCE = 2 * Math.PI * 52; // matches r="52" in index.html

function formatMMSS(totalSec) {
  const s = Math.max(0, Math.ceil(totalSec));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function playTeaBell() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Warm harmonic brass bell chord (C5 + G5 + E6 shimmer)
    const freqs = [523.25, 783.99, 1318.51];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(idx === 0 ? 0.18 : 0.1, now + idx * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 2.2);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 2.3);
    });
  } catch {
    // Audio playback blocked or unavailable — fail gracefully
  }
}

export class BrewTimer {
  constructor(els, onFinish) {
    this.els = els;
    this.onFinish = onFinish;
    this.soundEnabled = true;

    this.totalSeconds = 150;
    this.remainingSeconds = 150;
    this.endTimeMs = null;
    this.intervalId = null;
    this.running = false;
    this.finished = false;

    this.els.ring.style.strokeDasharray = `${RING_CIRCUMFERENCE}`;
    this.els.ring.style.strokeDashoffset = '0';

    this.els.startBtn.addEventListener('click', () => this.toggle());
    this.els.resetBtn.addEventListener('click', () => this.reset());
    this.els.plusBtn.addEventListener('click', () => this.addSeconds(30));
    this.els.soundBtn.addEventListener('click', () => {
      this.soundEnabled = !this.soundEnabled;
      this.els.soundBtn.textContent = this.soundEnabled ? '🔔 Ääni päällä' : '🔕 Äänetön';
      if (this.soundEnabled) playTeaBell();
    });
  }

  configure(tea) {
    this.stop();
    this.totalSeconds = tea.brewSeconds || 180;
    this.remainingSeconds = this.totalSeconds;
    this.finished = false;

    this.els.specsLine.textContent = `${tea.brewTempLabel} · ${tea.brewTimeLabel}`;
    this.els.dosageLine.textContent = tea.dosage ? `Annostelu: ${tea.dosage}` : '';
    this.els.waterTip.textContent = tea.waterTip || '';
    if (tea.resteep) {
      this.els.resteepTip.textContent = `♻️ ${tea.resteep}`;
      this.els.resteepTip.classList.remove('hidden');
    } else {
      this.els.resteepTip.classList.add('hidden');
    }

    // Build preset pills
    this.els.presetsWrap.innerHTML = '';
    const presets = tea.presets || [{ label: tea.brewTimeLabel, seconds: this.totalSeconds }];
    presets.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-pill' + (p.seconds === this.totalSeconds ? ' active' : '');
      btn.textContent = p.label;
      btn.addEventListener('click', () => {
        this.els.presetsWrap.querySelectorAll('.preset-pill').forEach((el) => el.classList.remove('active'));
        btn.classList.add('active');
        this.setDuration(p.seconds);
      });
      this.els.presetsWrap.appendChild(btn);
    });

    this.render();
  }

  setDuration(seconds) {
    this.stop();
    this.totalSeconds = seconds;
    this.remainingSeconds = seconds;
    this.finished = false;
    this.render();
  }

  addSeconds(delta) {
    this.totalSeconds = Math.max(15, this.totalSeconds + delta);
    if (this.running && this.endTimeMs) {
      this.endTimeMs += delta * 1000;
      this.remainingSeconds = Math.max(0, (this.endTimeMs - Date.now()) / 1000);
    } else {
      this.remainingSeconds = Math.max(15, this.remainingSeconds + delta);
      this.finished = false;
    }
    this.render();
  }

  toggle() {
    if (this.running) {
      this.pause();
    } else {
      if (this.finished || this.remainingSeconds <= 0) {
        this.remainingSeconds = this.totalSeconds;
        this.finished = false;
      }
      this.start();
    }
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.endTimeMs = Date.now() + this.remainingSeconds * 1000;
    this.intervalId = setInterval(() => this.tick(), 200);
    this.render();
  }

  pause() {
    if (!this.running) return;
    this.remainingSeconds = Math.max(0, (this.endTimeMs - Date.now()) / 1000);
    this.running = false;
    this.endTimeMs = null;
    clearInterval(this.intervalId);
    this.intervalId = null;
    this.render();
  }

  stop() {
    this.running = false;
    this.endTimeMs = null;
    clearInterval(this.intervalId);
    this.intervalId = null;
  }

  reset() {
    this.stop();
    this.remainingSeconds = this.totalSeconds;
    this.finished = false;
    this.render();
  }

  tick() {
    if (!this.running || !this.endTimeMs) return;
    const rem = (this.endTimeMs - Date.now()) / 1000;
    if (rem <= 0) {
      this.remainingSeconds = 0;
      this.finished = true;
      this.stop();
      this.render();
      if (this.soundEnabled) playTeaBell();
      if (this.onFinish) this.onFinish();
    } else {
      this.remainingSeconds = rem;
      this.render();
    }
  }

  render() {
    this.els.display.textContent = formatMMSS(this.remainingSeconds);

    const progress = this.totalSeconds > 0
      ? Math.max(0, Math.min(1, 1 - this.remainingSeconds / this.totalSeconds))
      : 0;
    this.els.ring.style.strokeDashoffset = `${RING_CIRCUMFERENCE * (1 - progress)}`;

    if (this.finished) {
      this.els.statusText.textContent = 'Tee on valmis! ☕';
      this.els.startBtn.textContent = 'Hauduta uudelleen';
      this.els.ring.classList.add('done');
    } else if (this.running) {
      this.els.statusText.textContent = 'Hautuu…';
      this.els.startBtn.textContent = 'Tauko';
      this.els.ring.classList.remove('done');
    } else if (this.remainingSeconds < this.totalSeconds) {
      this.els.statusText.textContent = 'Tauolla';
      this.els.startBtn.textContent = 'Jatka';
      this.els.ring.classList.remove('done');
    } else {
      this.els.statusText.textContent = 'Valmis';
      this.els.startBtn.textContent = 'Käynnistä';
      this.els.ring.classList.remove('done');
    }
  }
}
