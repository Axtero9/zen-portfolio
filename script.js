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

// Portfolio Work categories & Google Drive /preview embeds (streams directly from Drive)
const WORK_DATA = {
  music: [
    { id: "17gzUKcGvUhVJ3KSzYxXLceI6RBNbZakb", tag: "Music Video", title: "Free Verse", desc: "Editorial cut & rhythm." },
    { id: "1Wo0X2KjCkZWNltPAlB0pOjJ6y8KBdd4G", tag: "Music Video", title: "XDG", desc: "Visual pacing & grade." },
    { id: "1fz42fyeEbKc_572ieROEcMHvcvBQQ4CF", tag: "Music Video", title: "Ashu Music × Mini Killer", desc: "4K60 music video edit." },
  ],
  fashion: [
    { id: "1uBsr93EwygLWHBNuTFhOgXvCRgV0R36a", tag: "AI Fashion", title: "Look 01", desc: "Looping editorial visual." },
    { id: "1PakW_bXG6uAJShq51loV0LBn4NUyCYFd", tag: "AI Fashion", title: "Look 02", desc: "Looping editorial visual." },
    { id: "1CHUNN0x_f7_VkcEqqeY0tS3g6tYAherA", tag: "AI Fashion", title: "Look 03", desc: "Looping editorial visual." },
  ],
  motion: [
    { id: "1PVWvwVwQx3Siv3gI_zaVBCm_mnfQolmN", tag: "AI Visual & Motion", title: "Motion 01", desc: "Looping motion study." },
    { id: "1QViYO8H1khkWFpINCYuqjDuIoZduVKPS", tag: "AI Visual & Motion", title: "Motion 02", desc: "Looping motion study." },
    { id: "1x55QVUmyXl9wuTCh9sG889mCSqSodoAF", tag: "AI Visual & Motion", title: "Motion 03", desc: "Looping motion study." },
  ],
  commercial: [
    { id: "1BFhXd_FkYG0zSRqAB8MnHDLgMfrTt6sa", tag: "AI Product Commercial", title: "Cap Commercial", desc: "Product spot & sound." },
  ],
  story: [
    { id: "1evhFByNYvgN8oeKdeQAYTek6MeYek01i", tag: "Visual Storytelling", title: "Joh Ishq Hua", desc: "Narrative cut & mood." },
    { id: "13e2dz-7YubolMV9FBiH92St4xK-g56V-", tag: "Visual Storytelling", title: "Khali Ghar", desc: "Storytelling & grade." },
    { id: "1Qot2rifmc_JkpGwsZTdIR0DZzUeWqfx9", tag: "Visual Storytelling", title: "Talha Anjum", desc: "Editorial visual piece." },
  ],
};

const workGrid = document.getElementById("workGrid");
const workTabs = Array.from(document.querySelectorAll(".work-tab"));

function renderWorkCategory(cat) {
  const items = WORK_DATA[cat] || [];
  workGrid.innerHTML = items
    .map(
      (item) => `
      <article class="glass-card work-card">
        <div class="work-thumb">
          <iframe
            src="https://drive.google.com/file/d/${item.id}/preview"
            allow="autoplay; fullscreen"
            loading="lazy"
            title="${item.title}"
          ></iframe>
        </div>
        <div class="work-meta">
          <span class="work-tag">${item.tag}</span>
          <h3>${item.title}</h3>
          <p>${item.desc}</p>
        </div>
      </article>
    `
    )
    .join("");
}

workTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    workTabs.forEach((t) => {
      t.classList.remove("is-active");
      t.setAttribute("aria-selected", "false");
    });
    tab.classList.add("is-active");
    tab.setAttribute("aria-selected", "true");
    renderWorkCategory(tab.dataset.cat);
  });
});

renderWorkCategory("music");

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
