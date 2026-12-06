/**
 * ==========================================================================
 *  OUR STORY — Vertical Scroll-Driven Chapter Engine & Parallax (iOS / iPad)
 * ==========================================================================
 */

(function () {
  "use strict";

  const config = window.STORY_CONFIG;
  if (!config) return;

  const totalChapters = config.chapters.length;
  const LAST_INDEX = totalChapters + 1; // 0 = Cover, 1..N = Chapters, N+1 = Finale

  const state = {
    activeIndex: 0,
    soundEnabled: true,
    audioUnlocked: false,
    heartsSent: 0,
    audioCtx: null,
    borderAngle: 0
  };

  // DOM References
  const feedEl = document.getElementById("story-feed");
  const segmentsEl = document.getElementById("progress-segments");
  const chapterPillEl = document.getElementById("chapter-pill");
  const soundToggleBtn = document.getElementById("sound-toggle");
  const toastEl = document.getElementById("toast");

  const lightboxEl = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxCaption = document.getElementById("lightbox-caption");
  const lightboxClose = document.getElementById("lightbox-close");

  const sections = [];

  /* ========================================================================
     1. Subtle Web Audio Chime Engine (iOS Gesture-Unlocked)
     ======================================================================== */
  function ensureAudio() {
    if (!state.soundEnabled) return null;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!state.audioCtx) {
      state.audioCtx = new AudioContextClass();
    }
    if (state.audioCtx.state === "suspended") {
      state.audioCtx.resume().catch(() => {});
    }
    state.audioUnlocked = true;
    return state.audioCtx;
  }

  function playChime(notes = [523.25, 659.25, 783.99]) {
    if (!state.soundEnabled || !state.audioUnlocked) return;
    const ctx = state.audioCtx;
    if (!ctx || ctx.state !== "running") return;

    const now = ctx.currentTime;
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.065);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.048, now + idx * 0.065 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.065 + 0.8);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.065);
      osc.stop(now + idx * 0.065 + 0.85);
    });
  }

  soundToggleBtn.addEventListener("click", () => {
    state.soundEnabled = !state.soundEnabled;
    soundToggleBtn.classList.toggle("is-muted", !state.soundEnabled);
    if (state.soundEnabled) {
      ensureAudio();
      playChime([587.33, 739.99]);
      showToast("Chimes on");
    } else {
      showToast("Chimes muted");
    }
  });

  /* ========================================================================
     2. Ambient Canvas: Floating Starlight & Interactive Heart Bursts
     ======================================================================== */
  const canvas = document.getElementById("ambient-canvas");
  const ctx2d = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  let dpr = 1;

  const motes = [];
  const bursts = [];

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initMotes() {
    motes.length = 0;
    const count = width < 600 ? 28 : 46;
    for (let i = 0; i < count; i++) {
      motes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2.1 + 0.7,
        vx: (Math.random() - 0.5) * 0.22,
        vy: -(Math.random() * 0.32 + 0.12),
        alpha: Math.random() * 0.55 + 0.2,
        phase: Math.random() * Math.PI * 2,
        hue: Math.random() > 0.45 ? "255, 168, 208" : "255, 214, 234"
      });
    }
  }

  function spawnBurst(cx, cy, count = 18) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = Math.random() * 3.2 + 1.4;
      bursts.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.1,
        size: Math.random() * 6 + 5,
        alpha: 1,
        decay: Math.random() * 0.015 + 0.014,
        isHeart: Math.random() > 0.35,
        color: Math.random() > 0.4 ? "255, 102, 163" : "255, 194, 222"
      });
    }
  }

  function drawHeart(x, y, size, color, alpha) {
    ctx2d.save();
    ctx2d.translate(x, y);
    ctx2d.scale(size / 14, size / 14);
    ctx2d.beginPath();
    ctx2d.moveTo(0, 4);
    ctx2d.bezierCurveTo(-7, -2, -12, -8, -6, -12);
    ctx2d.bezierCurveTo(-2, -14, 0, -10, 0, -8);
    ctx2d.bezierCurveTo(0, -10, 2, -14, 6, -12);
    ctx2d.bezierCurveTo(12, -8, 7, -2, 0, 4);
    ctx2d.closePath();
    ctx2d.fillStyle = `rgba(${color}, ${alpha})`;
    ctx2d.fill();
    ctx2d.restore();
  }

  function animateCanvas() {
    ctx2d.clearRect(0, 0, width, height);

    // Rotate glowing border gradient angle smoothly
    state.borderAngle = (state.borderAngle + 0.55) % 360;
    document.documentElement.style.setProperty("--border-angle", `${state.borderAngle}deg`);

    for (const m of motes) {
      m.x += m.vx;
      m.y += m.vy;
      m.phase += 0.025;

      if (m.y < -10) m.y = height + 10;
      if (m.x < -10) m.x = width + 10;
      if (m.x > width + 10) m.x = -10;

      const twinkle = m.alpha * (0.65 + 0.35 * Math.sin(m.phase));
      ctx2d.beginPath();
      ctx2d.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx2d.fillStyle = `rgba(${m.hue}, ${twinkle})`;
      ctx2d.fill();
    }

    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.x += b.vx;
      b.y += b.vy;
      b.vy += 0.04;
      b.alpha -= b.decay;

      if (b.alpha <= 0) {
        bursts.splice(i, 1);
        continue;
      }

      if (b.isHeart) {
        drawHeart(b.x, b.y, b.size, b.color, b.alpha);
      } else {
        ctx2d.beginPath();
        ctx2d.arc(b.x, b.y, b.size * 0.28, 0, Math.PI * 2);
        ctx2d.fillStyle = `rgba(${b.color}, ${b.alpha})`;
        ctx2d.fill();
      }
    }

    requestAnimationFrame(animateCanvas);
  }

  resizeCanvas();
  initMotes();
  animateCanvas();
  window.addEventListener("resize", () => {
    resizeCanvas();
    initMotes();
  });

  /* ========================================================================
     3. Progress Bar & Dynamic Aurora Shifting
     ======================================================================== */
  function getStepLabel(index) {
    if (index === 0) return "Prologue";
    if (index <= totalChapters) {
      const ch = config.chapters[index - 1];
      return `${ch.number} · ${ch.label}`;
    }
    return config.finale.badge;
  }

  function buildProgressSegments() {
    segmentsEl.innerHTML = "";
    for (let i = 0; i <= LAST_INDEX; i++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "progress-segment";
      btn.setAttribute("aria-label", getStepLabel(i));
      btn.addEventListener("click", () => scrollToSection(i));
      segmentsEl.appendChild(btn);
    }
  }

  function setActiveSection(idx) {
    if (idx === state.activeIndex && chapterPillEl.textContent === getStepLabel(idx)) return;
    const prevIdx = state.activeIndex;
    state.activeIndex = idx;

    const segments = segmentsEl.querySelectorAll(".progress-segment");
    segments.forEach((seg, sIdx) => {
      seg.classList.toggle("is-complete", sIdx < idx);
      seg.classList.toggle("is-active", sIdx === idx);
    });

    chapterPillEl.textContent = getStepLabel(idx);

    const root = document.documentElement.style;
    if (idx >= 1 && idx <= totalChapters) {
      const accent = config.chapters[idx - 1].accent;
      root.setProperty("--orb-1", accent.orb1);
      root.setProperty("--orb-2", accent.orb2);
      root.setProperty("--orb-3", accent.orb3);
    } else {
      root.setProperty("--orb-1", "#ff4d8d");
      root.setProperty("--orb-2", "#ff9ec4");
      root.setProperty("--orb-3", "#ff2e7a");
    }

    if (idx !== prevIdx && state.audioUnlocked) {
      if (idx >= 1 && idx <= totalChapters) {
        const pitchBase = [440, 493.88, 523.25, 587.33, 659.25][(idx - 1) % 5];
        playChime([pitchBase, pitchBase * 1.25, pitchBase * 1.5]);
      } else if (idx === LAST_INDEX) {
        playChime([523.25, 659.25, 783.99, 987.77]);
      }
    }
  }

  function scrollToSection(index) {
    const target = sections[index];
    if (!target) return;
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ========================================================================
     4. Build Vertical Story Sections (Prologue + Chapters + Finale)
     ======================================================================== */
  function createDivider(nextIndex, labelText) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chapter-divider reveal-item";
    btn.style.setProperty("--delay", "0.42s");
    btn.innerHTML = `
      <span class="divider-line" aria-hidden="true"></span>
      <span>${escapeHtml(labelText)}</span>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M6 9l6 6 6-6" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    `;
    btn.addEventListener("click", () => {
      ensureAudio();
      scrollToSection(nextIndex);
    });
    return btn;
  }

  function buildCoverSection() {
    const section = document.createElement("section");
    section.className = "story-section is-visible";
    section.dataset.index = "0";
    section.id = "section-prologue";

    section.innerHTML = `
      <article class="cover-card">
        <div class="seal-emblem reveal-item" style="--delay: 0.05s" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
          </svg>
        </div>
        <div class="cover-kicker reveal-item" style="--delay: 0.14s">For ${escapeHtml(config.herName)}</div>
        <h1 class="cover-title reveal-item" style="--delay: 0.22s">${escapeHtml(config.coverTitle)}</h1>
        <p class="cover-subtitle reveal-item" style="--delay: 0.3s">${escapeHtml(config.coverSubtitle)}</p>
        <button type="button" class="primary-cta reveal-item" style="--delay: 0.38s" id="start-story-btn">
          <span>${escapeHtml(config.coverButtonText)}</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <path d="M12 5v14M5 13l7 7 7-7" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
        <div class="cover-signature reveal-item" style="--delay: 0.46s">— ${escapeHtml(config.yourName)}</div>
      </article>
    `;

    section.querySelector("#start-story-btn").addEventListener("click", (e) => {
      ensureAudio();
      const rect = e.currentTarget.getBoundingClientRect();
      spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 18);
      scrollToSection(1);
    });

    section.appendChild(createDivider(1, "Scroll down to read"));
    return section;
  }

  function buildChapterSection(chapter, chapterNumIndex) {
    const section = document.createElement("section");
    section.className = "story-section";
    section.dataset.index = String(chapterNumIndex);
    section.dataset.even = chapterNumIndex % 2 === 0 ? "true" : "false";
    section.id = chapter.id || `section-${chapterNumIndex}`;

    const paragraphsHtml = chapter.message
      .map(
        (p, idx) =>
          `<p class="reveal-item" style="--delay: ${0.26 + idx * 0.1}s">${escapeHtml(p)}</p>`
      )
      .join("");

    section.innerHTML = `
      <div class="chapter-spread">
        <div class="photo-column reveal-item" style="--delay: 0.06s">
          <div class="photo-parallax">
            <div class="photo-frame-wrap">
            <div class="photo-card">
              <img
                class="photo-img"
                src="${escapeAttr(chapter.image)}"
                alt="${escapeAttr(chapter.imageAlt || chapter.title)}"
                loading="lazy"
              />
              <div class="photo-placeholder" hidden>
                <div class="placeholder-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
                    <rect x="3" y="5" width="18" height="14" rx="3" />
                    <circle cx="8.5" cy="10.5" r="1.5" />
                    <path d="M21 15l-4.5-4.5a2 2 0 0 0-2.8 0L6 18" stroke-linecap="round" />
                  </svg>
                </div>
                <div class="placeholder-title">Memory ${chapterNumIndex}</div>
                <div class="placeholder-hint">Add photo: ${escapeHtml(chapter.image)}</div>
              </div>
              <div class="photo-sheen"></div>
              <div class="photo-caption-bar">
                <span class="photo-caption-text">${escapeHtml(chapter.imageCaption || "")}</span>
                <span class="photo-zoom-badge" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                    <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                </span>
              </div>
            </div>
          </div>
          </div>
        </div>

        <div class="message-column">
          <article class="message-card">
            <div class="chapter-meta reveal-item" style="--delay: 0.12s">
              <span class="chapter-num">${escapeHtml(chapter.number)}</span>
              <span class="chapter-date">${escapeHtml(chapter.dateTag || "")}</span>
            </div>
            <h2 class="chapter-title reveal-item" style="--delay: 0.18s">${escapeHtml(chapter.title)}</h2>
            <div class="chapter-body">
              ${paragraphsHtml}
            </div>
          </article>
        </div>
      </div>
    `;

    const frame = section.querySelector(".photo-frame-wrap");
    const img = section.querySelector(".photo-img");
    const placeholder = section.querySelector(".photo-placeholder");
    const zoomBadge = section.querySelector(".photo-zoom-badge");

    img.addEventListener("error", () => {
      img.hidden = true;
      placeholder.hidden = false;
      zoomBadge.style.display = "none";
      frame.style.cursor = "default";
    });

    img.addEventListener("load", () => {
      img.hidden = false;
      placeholder.hidden = true;
      zoomBadge.style.display = "grid";
      frame.style.cursor = "pointer";
    });

    frame.addEventListener("click", () => {
      if (img.hidden || !img.complete || img.naturalWidth === 0) return;
      openLightbox(chapter.image, chapter.imageAlt, chapter.imageCaption);
    });

    attachTiltEffect(frame);

    const nextIdx = chapterNumIndex + 1;
    const nextLabel =
      nextIdx <= totalChapters
        ? `Scroll for ${config.chapters[nextIdx - 1].number}`
        : "Scroll to Final Page";
    section.appendChild(createDivider(nextIdx, nextLabel));

    return section;
  }

  function buildFinaleSection() {
    const section = document.createElement("section");
    section.className = "story-section";
    section.dataset.index = String(LAST_INDEX);
    section.id = "section-finale";
    const fin = config.finale;

    section.innerHTML = `
      <article class="finale-card">
        <span class="finale-badge reveal-item" style="--delay: 0.06s">${escapeHtml(fin.badge)}</span>
        <h2 class="finale-title reveal-item" style="--delay: 0.14s">${escapeHtml(fin.title)}</h2>
        <p class="finale-subtitle reveal-item" style="--delay: 0.22s">${escapeHtml(fin.subtitle)}</p>

        <div class="reveal-item" style="--delay: 0.3s">
          <button type="button" class="heart-action-btn" id="send-heart-btn">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
            </svg>
            <span id="heart-btn-label">${escapeHtml(fin.buttonText)}</span>
          </button>
          <div class="heart-count-badge" id="heart-count-badge"></div>
        </div>

        <p class="finale-note reveal-item" style="--delay: 0.38s">“${escapeHtml(fin.note)}”</p>

        <button type="button" class="secondary-btn reveal-item" style="--delay: 0.44s" id="replay-btn">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 19V5M5 12l7-7 7 7" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <span>${escapeHtml(fin.replayText)}</span>
        </button>
      </article>
    `;

    const heartBtn = section.querySelector("#send-heart-btn");
    const heartLabel = section.querySelector("#heart-btn-label");
    const heartBadge = section.querySelector("#heart-count-badge");

    heartBtn.addEventListener("click", (e) => {
      ensureAudio();
      state.heartsSent += 1;
      heartLabel.textContent = fin.buttonSentText;
      heartBadge.textContent = `${state.heartsSent} heart${state.heartsSent > 1 ? "s" : ""} sent — I love you`;
      const rect = e.currentTarget.getBoundingClientRect();
      spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 26);
      playChime([523.25, 659.25, 783.99, 1046.5]);
    });

    section.querySelector("#replay-btn").addEventListener("click", () => {
      scrollToSection(1);
    });

    return section;
  }

  /* ========================================================================
     5. 3D Tilt & Specular Sheen on Photo Slots
     ======================================================================== */
  function attachTiltEffect(el) {
    function updateTilt(clientX, clientY) {
      const rect = el.getBoundingClientRect();
      const px = (clientX - rect.left) / rect.width;
      const py = (clientY - rect.top) / rect.height;
      const clampedX = Math.max(0, Math.min(1, px));
      const clampedY = Math.max(0, Math.min(1, py));

      const rotateY = (clampedX - 0.5) * 10;
      const rotateX = (0.5 - clampedY) * 10;

      el.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.015, 1.015, 1.015)`;
      el.style.setProperty("--sheen-x", `${(clampedX * 100).toFixed(1)}%`);
      el.style.setProperty("--sheen-y", `${(clampedY * 100).toFixed(1)}%`);
    }

    function resetTilt() {
      el.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)";
      el.style.setProperty("--sheen-x", "50%");
      el.style.setProperty("--sheen-y", "35%");
    }

    el.addEventListener("pointermove", (e) => {
      if (e.pointerType === "mouse") {
        updateTilt(e.clientX, e.clientY);
      }
    });

    el.addEventListener("pointerleave", resetTilt);
  }

  /* ========================================================================
     6. Scroll-Triggered Reveals, Active Chapter Tracking & Photo Parallax
     ======================================================================== */
  function setupScrollObservers() {
    // 1. Reveal animations as each section enters viewport
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
          }
        });
      },
      { threshold: 0.18 }
    );

    sections.forEach((sec) => revealObserver.observe(sec));

    // 2. Track active centered section for top progress bar & aurora palette
    let scrollTicking = false;
    function onScrollUpdate() {
      scrollTicking = false;
      const vh = window.innerHeight || 800;
      const viewportCenter = vh * 0.48;

      let closestIndex = 0;
      let closestDist = Infinity;

      sections.forEach((sec, idx) => {
        const rect = sec.getBoundingClientRect();
        const secCenter = rect.top + rect.height / 2;
        const dist = Math.abs(secCenter - viewportCenter);
        if (dist < closestDist) {
          closestDist = dist;
          closestIndex = idx;
        }

        // Subtle scroll-linked parallax on photo wrapper (isolated from reveal & tilt transforms)
        const photoParallax = sec.querySelector(".photo-parallax");
        if (photoParallax && rect.bottom > 0 && rect.top < vh) {
          const progress = (secCenter - viewportCenter) / vh;
          const offsetY = Math.max(-20, Math.min(20, progress * 24));
          photoParallax.style.transform = `translate3d(0, ${offsetY.toFixed(1)}px, 0)`;
        }
      });

      setActiveSection(closestIndex);
    }

    window.addEventListener(
      "scroll",
      () => {
        if (!scrollTicking) {
          scrollTicking = true;
          requestAnimationFrame(onScrollUpdate);
        }
      },
      { passive: true }
    );

    onScrollUpdate();
  }

  /* ========================================================================
     7. Lightbox & Utilities
     ======================================================================== */
  function openLightbox(src, alt, caption) {
    lightboxImg.src = src;
    lightboxImg.alt = alt || "";
    lightboxCaption.textContent = caption || "";
    lightboxEl.classList.add("is-open");
    lightboxEl.setAttribute("aria-hidden", "false");
  }

  function closeLightbox() {
    lightboxEl.classList.remove("is-open");
    lightboxEl.setAttribute("aria-hidden", "true");
  }

  lightboxClose.addEventListener("click", closeLightbox);
  lightboxEl.addEventListener("click", (e) => {
    if (e.target === lightboxEl) closeLightbox();
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && lightboxEl.classList.contains("is-open")) {
      closeLightbox();
    }
  });

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("is-visible");
    }, 1800);
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function escapeAttr(str) {
    return escapeHtml(str);
  }

  /* ========================================================================
     8. Render Full Vertical Story
     ======================================================================== */
  buildProgressSegments();

  const cover = buildCoverSection();
  sections.push(cover);
  feedEl.appendChild(cover);

  config.chapters.forEach((chapter, i) => {
    const chSection = buildChapterSection(chapter, i + 1);
    sections.push(chSection);
    feedEl.appendChild(chSection);
  });

  const finale = buildFinaleSection();
  sections.push(finale);
  feedEl.appendChild(finale);

  setActiveSection(0);
  setupScrollObservers();
})();
