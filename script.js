/**
 * Synthesizes a gentle, warm zen ambient pad using the Web Audio API
 * so the music button works offline with zero external audio dependencies.
 */
class ZenAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.nodes = [];
    this.isPlaying = false;
  }

  init() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(520, this.ctx.currentTime);
    filter.Q.setValueAtTime(0.7, this.ctx.currentTime);

    filter.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    // Warm, consonant zen chord (C3, G3, D4, E4)
    const frequencies = [130.81, 196.0, 293.66, 329.63];

    frequencies.forEach((freq, index) => {
      const osc = this.ctx.createOscillator();
      const voiceGain = this.ctx.createGain();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();

      osc.type = index === 0 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      osc.detune.setValueAtTime((index - 1.5) * 3.5, this.ctx.currentTime);

      const baseLevel = index === 0 ? 0.16 : 0.065;
      voiceGain.gain.setValueAtTime(baseLevel, this.ctx.currentTime);

      lfo.type = "sine";
      lfo.frequency.setValueAtTime(0.08 + index * 0.025, this.ctx.currentTime);
      lfoGain.gain.setValueAtTime(baseLevel * 0.35, this.ctx.currentTime);

      lfo.connect(lfoGain);
      lfoGain.connect(voiceGain.gain);

      osc.connect(voiceGain);
      voiceGain.connect(filter);

      osc.start();
      lfo.start();

      this.nodes.push(osc, lfo);
    });
  }

  async play() {
    if (!this.ctx) {
      this.init();
    }
    if (this.ctx.state === "suspended") {
      await this.ctx.resume();
    }
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.32, now + 1.4);
    this.isPlaying = true;
  }

  pause() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
    this.isPlaying = false;
  }
}

const toggleBtn = document.getElementById("musicToggle");
const navToggleBtn = document.getElementById("navMusicToggle");
const musicStage = toggleBtn.closest(".music-stage");
const musicState = document.getElementById("musicState");
const engine = new ZenAudioEngine();

function syncAudioUI(isPlaying) {
  const pressed = isPlaying ? "true" : "false";
  toggleBtn.setAttribute("aria-pressed", pressed);
  navToggleBtn.setAttribute("aria-pressed", pressed);
  toggleBtn.setAttribute(
    "aria-label",
    isPlaying ? "Pause calming ambient music" : "Play calming ambient music"
  );
  musicStage.classList.toggle("is-playing", isPlaying);
  musicState.textContent = isPlaying ? "Playing · Ambient" : "Paused";
}

async function toggleMusic() {
  if (!engine.isPlaying) {
    await engine.play();
    syncAudioUI(true);
  } else {
    engine.pause();
    syncAudioUI(false);
  }
}

toggleBtn.addEventListener("click", toggleMusic);
navToggleBtn.addEventListener("click", toggleMusic);

// Scroll-by-scroll section tracking, active nav/dots, and keyboard navigation
const snapContainer = document.getElementById("snapContainer");
const sections = Array.from(document.querySelectorAll(".snap-section"));
const navLinks = Array.from(document.querySelectorAll(".nav-links a"));
const dots = Array.from(document.querySelectorAll(".section-dots .dot"));

let currentIndex = 0;

function setActiveSection(id) {
  navLinks.forEach((link) => {
    link.classList.toggle("is-active", link.dataset.section === id);
  });
  dots.forEach((dot) => {
    dot.classList.toggle("is-active", dot.dataset.section === id);
  });
}

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        currentIndex = sections.indexOf(entry.target);
        setActiveSection(entry.target.id);
      }
    });
  },
  {
    root: snapContainer,
    threshold: 0.55,
  }
);

sections.forEach((section) => observer.observe(section));
sections[0].classList.add("is-visible");

function scrollToSection(index) {
  const clamped = Math.max(0, Math.min(sections.length - 1, index));
  sections[clamped].scrollIntoView({ behavior: "smooth" });
}

// Smoothly intercept anchor clicks inside the snap container
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener("click", (e) => {
    const targetId = anchor.getAttribute("href").slice(1);
    const target = document.getElementById(targetId);
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: "smooth" });
    }
  });
});

// Keyboard arrow / PageUp / PageDown one-scroll navigation
window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown" || e.key === "PageDown") {
    e.preventDefault();
    scrollToSection(currentIndex + 1);
  } else if (e.key === "ArrowUp" || e.key === "PageUp") {
    e.preventDefault();
    scrollToSection(currentIndex - 1);
  }
});

// Copy email helper in Contact section
const copyEmailBtn = document.getElementById("copyEmailBtn");
if (copyEmailBtn) {
  copyEmailBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText("hello@stillness.studio");
      copyEmailBtn.textContent = "Copied";
      setTimeout(() => {
        copyEmailBtn.textContent = "Copy email";
      }, 2000);
    } catch {
      copyEmailBtn.textContent = "hello@stillness.studio";
    }
  });
}
