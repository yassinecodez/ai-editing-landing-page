(() => {
  const PLAY_SVG =
    '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"><path d="M8.8 6.8L17.6 12L8.8 17.2Z"/></svg>';
  const PAUSE_SVG =
    '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/></svg>';

  /* ========================================================================
     1. Live Header Countdown Timer
     ======================================================================== */
  const cdDays = document.getElementById('cd-days');
  const cdHours = document.getElementById('cd-hours');
  const cdMins = document.getElementById('cd-mins');
  const cdSecs = document.getElementById('cd-secs');

  let remainingSeconds = 13 * 86400 + 16 * 3600 + 4 * 60 + 40;
  function renderCountdown() {
    if (!cdDays) return;
    const d = Math.floor(remainingSeconds / 86400);
    const h = Math.floor((remainingSeconds % 86400) / 3600);
    const m = Math.floor((remainingSeconds % 3600) / 60);
    const s = remainingSeconds % 60;
    cdDays.textContent = `${String(d).padStart(2, '0')}j`;
    cdHours.textContent = `${String(h).padStart(2, '0')}h`;
    cdMins.textContent = `${String(m).padStart(2, '0')}m`;
    cdSecs.textContent = `${String(s).padStart(2, '0')}s`;
  }
  renderCountdown();
  setInterval(() => {
    if (remainingSeconds > 0) remainingSeconds -= 1;
    renderCountdown();
  }, 1000);

  /* ========================================================================
     2. GoxStudio 9-Video Depth Carousel (data-pos -4..0..+4)
     ======================================================================== */
  const slides = Array.from(document.querySelectorAll('.ds-slide'));
  const dots = Array.from(document.querySelectorAll('.slider-dot'));
  const prevBtn = document.getElementById('slider-prev');
  const nextBtn = document.getElementById('slider-next');
  const sliderStage = document.getElementById('slider-stage');

  const TOTAL = slides.length;
  let activeIndex = 0;

  function signedOffset(idx, center) {
    let diff = (idx - center + TOTAL) % TOTAL;
    if (diff > TOTAL / 2) diff -= TOTAL;
    return diff;
  }

  function stopSlidePlayback() {
    slides.forEach((slide) => {
      slide.classList.remove('is-playing');
      const video = slide.querySelector('video');
      if (video) {
        if (!video.paused) video.pause();
        video.currentTime = 0;
      }
      const fill = slide.querySelector('.slide-progress-fill');
      if (fill) fill.style.width = '0%';
      const btn = slide.querySelector('.slide-play-btn');
      if (btn) btn.innerHTML = PLAY_SVG;
    });
  }

  slides.forEach((slide) => {
    const video = slide.querySelector('video');
    const fill = slide.querySelector('.slide-progress-fill');
    const btn = slide.querySelector('.slide-play-btn');
    if (!video) return;

    video.addEventListener('timeupdate', () => {
      if (video.duration && fill) {
        fill.style.width = `${(video.currentTime / video.duration) * 100}%`;
      }
    });

    video.addEventListener('ended', () => {
      slide.classList.remove('is-playing');
      video.currentTime = 0;
      if (fill) fill.style.width = '0%';
      if (btn) btn.innerHTML = PLAY_SVG;
    });
  });

  function toggleActiveSlidePlay() {
    const activeSlide = slides[activeIndex];
    const video = activeSlide?.querySelector('video');
    if (!activeSlide || !video) return;

    if (!video.paused) {
      video.pause();
      activeSlide.classList.remove('is-playing');
      const btn = activeSlide.querySelector('.slide-play-btn');
      if (btn) btn.innerHTML = PLAY_SVG;
      return;
    }

    if (vslPlaying) setVslPlaying(false);
    stopSlidePlayback();
    activeSlide.classList.add('is-playing');
    const btn = activeSlide.querySelector('.slide-play-btn');
    if (btn) btn.innerHTML = PAUSE_SVG;
    video.play().catch(() => {
      activeSlide.classList.remove('is-playing');
      if (btn) btn.innerHTML = PLAY_SVG;
    });
  }

  function updateSlider(nextIdx) {
    stopSlidePlayback();
    activeIndex = ((nextIdx % TOTAL) + TOTAL) % TOTAL;

    slides.forEach((slide, idx) => {
      const offset = signedOffset(idx, activeIndex);
      slide.dataset.pos = String(offset);
    });

    dots.forEach((dot, idx) => {
      dot.classList.toggle('is-active', idx === activeIndex);
    });
  }

  prevBtn?.addEventListener('click', () => updateSlider(activeIndex - 1));
  nextBtn?.addEventListener('click', () => updateSlider(activeIndex + 1));

  dots.forEach((dot, idx) => {
    dot.addEventListener('click', () => updateSlider(idx));
  });

  slides.forEach((slide, idx) => {
    slide.addEventListener('click', () => {
      if (idx === activeIndex) {
        toggleActiveSlidePlay();
      } else {
        updateSlider(idx);
      }
    });
  });

  let touchStartX = null;
  sliderStage?.addEventListener(
    'touchstart',
    (e) => {
      touchStartX = e.changedTouches[0].clientX;
    },
    { passive: true }
  );
  sliderStage?.addEventListener(
    'touchend',
    (e) => {
      if (touchStartX === null) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 40) {
        updateSlider(dx < 0 ? activeIndex + 1 : activeIndex - 1);
      }
      touchStartX = null;
    },
    { passive: true }
  );

  updateSlider(activeIndex);

  /* ========================================================================
     3. Clean VSL Video Player (Placed Below Example Videos)
     ======================================================================== */
  const vslScreen = document.getElementById('vsl-screen');
  const vslPlayBtn = document.getElementById('vsl-play-btn');
  const vslToggle = document.getElementById('vsl-toggle');
  const vslIconPause = document.getElementById('vsl-icon-pause');
  const vslIconPlay = document.getElementById('vsl-icon-play');
  const vslProgressTrack = document.getElementById('vsl-progress-track');
  const vslProgressFill = document.getElementById('vsl-progress-fill');
  const vslTime = document.getElementById('vsl-time');

  const VSL_DURATION = 222;
  let vslPlaying = false;
  let vslCurrent = 0;
  let vslTimer = null;

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function renderVsl() {
    if (!vslProgressFill || !vslTime) return;
    const pct = Math.min(100, (vslCurrent / VSL_DURATION) * 100);
    vslProgressFill.style.width = `${pct}%`;
    vslTime.textContent = `${formatTime(vslCurrent)} / ${formatTime(VSL_DURATION)}`;
    if (vslIconPause) vslIconPause.style.display = vslPlaying ? 'block' : 'none';
    if (vslIconPlay) vslIconPlay.style.display = vslPlaying ? 'none' : 'block';
  }

  function setVslPlaying(next) {
    vslPlaying = next;
    vslScreen?.classList.toggle('is-playing', vslPlaying);
    if (vslPlaying) {
      stopSlidePlayback();
      vslScreen?.classList.add('has-started');
      clearInterval(vslTimer);
      vslTimer = setInterval(() => {
        vslCurrent += 0.25;
        if (vslCurrent >= VSL_DURATION) vslCurrent = 0;
        renderVsl();
      }, 250);
    } else {
      clearInterval(vslTimer);
    }
    renderVsl();
  }

  vslPlayBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    setVslPlaying(true);
  });

  vslToggle?.addEventListener('click', (e) => {
    e.stopPropagation();
    setVslPlaying(!vslPlaying);
  });

  vslScreen?.addEventListener('click', (e) => {
    if (e.target.closest('#vsl-controls')) return;
    setVslPlaying(!vslPlaying);
  });

  vslScreen?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setVslPlaying(!vslPlaying);
    }
  });

  vslProgressTrack?.addEventListener('click', (e) => {
    e.stopPropagation();
    const rect = vslProgressTrack.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    vslCurrent = ratio * VSL_DURATION;
    renderVsl();
  });

  /* ========================================================================
     4. Scroll-Reveal Steps in Solid Blue "Le déroulé" Section
     ======================================================================== */
  const timelineItems = Array.from(document.querySelectorAll('.timeline-item'));
  if ('IntersectionObserver' in window && timelineItems.length) {
    const stepObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.dataset.step || 0);
            setTimeout(() => {
              entry.target.classList.add('is-visible');
            }, idx * 140);
            stepObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.25 }
    );
    timelineItems.forEach((item) => stepObserver.observe(item));
  } else {
    timelineItems.forEach((item) => item.classList.add('is-visible'));
  }

  /* ========================================================================
     4b. Dynamic True-Ratio Jigsaw Puzzle Card (Never Stretched on Any Screen)
     ======================================================================== */
  const scheduleCard = document.getElementById('schedule-card');
  const puzzleSvg = document.getElementById('schedule-puzzle-svg');

  function mulberry32(seed) {
    let a = seed;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function puzzleEdgeH(x1, x2, y, dir, r, jitter) {
    const dx = x2 - x1;
    const mid = x1 + dx * (0.5 + jitter);
    const neck = r * 0.42;
    const d = dir;
    return [
      `L ${(mid - neck).toFixed(1)} ${y.toFixed(1)}`,
      `C ${(mid - neck * 0.9).toFixed(1)} ${(y + d * r * 0.38).toFixed(1)}, ${(mid - r).toFixed(1)} ${(y + d * r * 0.42).toFixed(1)}, ${(mid - r).toFixed(1)} ${(y + d * r * 1.02).toFixed(1)}`,
      `C ${(mid - r).toFixed(1)} ${(y + d * r * 1.72).toFixed(1)}, ${(mid + r).toFixed(1)} ${(y + d * r * 1.72).toFixed(1)}, ${(mid + r).toFixed(1)} ${(y + d * r * 1.02).toFixed(1)}`,
      `C ${(mid + r).toFixed(1)} ${(y + d * r * 0.42).toFixed(1)}, ${(mid + neck * 0.9).toFixed(1)} ${(y + d * r * 0.38).toFixed(1)}, ${(mid + neck).toFixed(1)} ${y.toFixed(1)}`,
      `L ${x2.toFixed(1)} ${y.toFixed(1)}`,
    ].join(' ');
  }

  function puzzleEdgeV(x, y1, y2, dir, r, jitter) {
    const dy = y2 - y1;
    const mid = y1 + dy * (0.5 + jitter);
    const s = dy >= 0 ? 1 : -1;
    const neck = r * 0.42 * s;
    const bulb = r * s;
    const d = dir;
    return [
      `L ${x.toFixed(1)} ${(mid - neck).toFixed(1)}`,
      `C ${(x + d * r * 0.38).toFixed(1)} ${(mid - neck * 0.9).toFixed(1)}, ${(x + d * r * 0.42).toFixed(1)} ${(mid - bulb).toFixed(1)}, ${(x + d * r * 1.02).toFixed(1)} ${(mid - bulb).toFixed(1)}`,
      `C ${(x + d * r * 1.72).toFixed(1)} ${(mid - bulb).toFixed(1)}, ${(x + d * r * 1.72).toFixed(1)} ${(mid + bulb).toFixed(1)}, ${(x + d * r * 1.02).toFixed(1)} ${(mid + bulb).toFixed(1)}`,
      `C ${(x + d * r * 0.42).toFixed(1)} ${(mid + bulb).toFixed(1)}, ${(x + d * r * 0.38).toFixed(1)} ${(mid + neck * 0.9).toFixed(1)}, ${x.toFixed(1)} ${(mid + neck).toFixed(1)}`,
      `L ${x.toFixed(1)} ${y2.toFixed(1)}`,
    ].join(' ');
  }

  function renderPuzzleCard() {
    if (!scheduleCard || !puzzleSvg) return;
    const rect = scheduleCard.getBoundingClientRect();
    const W = Math.round(rect.width);
    const H = Math.round(rect.height);
    if (W < 80 || H < 80) return;

    const isMobile = W < 680;
    const cols = isMobile ? 2 : 6;
    const rows = isMobile ? 4 : 3;
    const radius = isMobile ? 22 : 28;
    const cw = W / cols;
    const ch = H / rows;
    const r = Math.min(cw, ch) * (isMobile ? 0.11 : 0.145);
    const rng = mulberry32(42);

    // Interior randomized jigsaw seams (straight outer edges, rounded card corners)
    const seams = [];
    for (let row = 1; row < rows; row++) {
      const y = row * ch;
      const p = [`M 0 ${y.toFixed(1)}`];
      let last = 1;
      for (let col = 0; col < cols; col++) {
        let dir = rng() > 0.5 ? 1 : -1;
        if (col > 0 && dir === last && rng() < 0.72) dir = -dir;
        last = dir;
        p.push(puzzleEdgeH(col * cw, (col + 1) * cw, y, dir, r, (rng() - 0.5) * 0.12));
      }
      seams.push(p.join(' '));
    }
    for (let col = 1; col < cols; col++) {
      const x = col * cw;
      const p = [`M ${x.toFixed(1)} 0`];
      let last = 1;
      for (let row = 0; row < rows; row++) {
        let dir = rng() > 0.5 ? 1 : -1;
        if (row > 0 && dir === last && rng() < 0.72) dir = -dir;
        last = dir;
        p.push(puzzleEdgeV(x, row * ch, (row + 1) * ch, dir, r, (rng() - 0.5) * 0.12));
      }
      seams.push(p.join(' '));
    }

    const gradStops = isMobile
      ? `<linearGradient id="puzzleFade" x1="0%" y1="0%" x2="0%" y2="100%">
           <stop offset="0%" stop-color="white" stop-opacity="1"/>
           <stop offset="18%" stop-color="white" stop-opacity="0.9"/>
           <stop offset="29%" stop-color="white" stop-opacity="0.14"/>
           <stop offset="100%" stop-color="white" stop-opacity="0.08"/>
         </linearGradient>`
      : `<linearGradient id="puzzleFade" x1="0%" y1="0%" x2="100%" y2="0%">
           <stop offset="0%" stop-color="white" stop-opacity="1"/>
           <stop offset="38%" stop-color="white" stop-opacity="0.95"/>
           <stop offset="54%" stop-color="white" stop-opacity="0.22"/>
           <stop offset="70%" stop-color="white" stop-opacity="0.08"/>
           <stop offset="88%" stop-color="white" stop-opacity="0.14"/>
           <stop offset="100%" stop-color="white" stop-opacity="0.65"/>
         </linearGradient>`;

    puzzleSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    puzzleSvg.style.left = '0';
    puzzleSvg.style.width = '100%';
    puzzleSvg.innerHTML = `
      <defs>
        ${gradStops}
        <clipPath id="puzzleCardClip">
          <rect x="0" y="0" width="${W}" height="${H}" rx="${radius}" ry="${radius}"/>
        </clipPath>
        <mask id="puzzleSeamMask">
          <rect x="0" y="0" width="${W}" height="${H}" fill="url(#puzzleFade)"/>
        </mask>
      </defs>
      <g clip-path="url(#puzzleCardClip)">
        <rect x="0" y="0" width="${W}" height="${H}" fill="#1D5BFF"/>
        <g mask="url(#puzzleSeamMask)" fill="none" stroke="#FFFFFF" stroke-opacity="0.62" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          ${seams.map((d) => `<path d="${d}"/>`).join('')}
        </g>
      </g>
    `;
  }

  renderPuzzleCard();
  if ('ResizeObserver' in window && scheduleCard) {
    new ResizeObserver(renderPuzzleCard).observe(scheduleCard);
  } else {
    window.addEventListener('resize', renderPuzzleCard);
  }

  /* ========================================================================
     4c. Dynamic Side-Notched Chamfered VSL Card Frame (Never Stretched)
     ======================================================================== */
  const vslCard = document.getElementById('vsl-card');
  const vslCardSvg = document.getElementById('vsl-card-svg');

  function renderVslCard() {
    if (!vslCard || !vslCardSvg) return;
    const rect = vslCard.getBoundingClientRect();
    const W = Math.round(rect.width);
    const H = Math.round(rect.height);
    if (W < 80 || H < 80) return;

    const isMobile = W < 600;
    const r = isMobile ? 12 : 16;
    const depth = isMobile ? 5 : 8;
    const notchH = Math.round(H * 0.36);
    const slope = isMobile ? 8 : 12;
    const y1 = Math.round((H - notchH) / 2);
    const y2 = y1 + slope;
    const y3 = H - y1 - slope;
    const y4 = H - y1;

    const outerPath = [
      `M ${r} 0`,
      `L ${W - r} 0`,
      `Q ${W} 0 ${W} ${r}`,
      `L ${W} ${y1}`,
      `L ${W - depth} ${y2}`,
      `L ${W - depth} ${y3}`,
      `L ${W} ${y4}`,
      `L ${W} ${H - r}`,
      `Q ${W} ${H} ${W - r} ${H}`,
      `L ${r} ${H}`,
      `Q 0 ${H} 0 ${H - r}`,
      `L 0 ${y4}`,
      `L ${depth} ${y3}`,
      `L ${depth} ${y2}`,
      `L 0 ${y1}`,
      `L 0 ${r}`,
      `Q 0 0 ${r} 0`,
      'Z',
    ].join(' ');

    const inset = isMobile ? 2.5 : 3.5;
    const ir = Math.max(7, r - 3);
    const innerPath = [
      `M ${ir + inset} ${inset}`,
      `L ${W - ir - inset} ${inset}`,
      `Q ${W - inset} ${inset} ${W - inset} ${ir + inset}`,
      `L ${W - inset} ${y1 - 2}`,
      `L ${W - depth - inset} ${y2 - 1}`,
      `L ${W - depth - inset} ${y3 + 1}`,
      `L ${W - inset} ${y4 + 2}`,
      `L ${W - inset} ${H - ir - inset}`,
      `Q ${W - inset} ${H - inset} ${W - ir - inset} ${H - inset}`,
      `L ${ir + inset} ${H - inset}`,
      `Q ${inset} ${H - inset} ${inset} ${H - ir - inset}`,
      `L ${inset} ${y4 + 2}`,
      `L ${depth + inset} ${y3 + 1}`,
      `L ${depth + inset} ${y2 - 1}`,
      `L ${inset} ${y1 - 2}`,
      `L ${inset} ${ir + inset}`,
      `Q ${inset} ${inset} ${ir + inset} ${inset}`,
      'Z',
    ].join(' ');

    vslCardSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    vslCardSvg.innerHTML = `
      <path d="${outerPath}" fill="#1D5BFF"/>
      <path d="${innerPath}" fill="none" stroke="#FFFFFF" stroke-opacity="0.48" stroke-width="1.5" stroke-linejoin="round"/>
    `;
  }

  renderVslCard();
  if ('ResizeObserver' in window && vslCard) {
    new ResizeObserver(renderVslCard).observe(vslCard);
  } else {
    window.addEventListener('resize', renderVslCard);
  }

  /* ========================================================================
     5. Interactive FAQ Accordion
     ======================================================================== */
  const faqItems = Array.from(document.querySelectorAll('.faq-item'));
  faqItems.forEach((item) => {
    const trigger = item.querySelector('.faq-trigger');
    if (!trigger) return;
    trigger.addEventListener('click', () => {
      const isOpen = item.classList.contains('is-open');
      faqItems.forEach((other) => {
        other.classList.remove('is-open');
        other.querySelector('.faq-trigger')?.setAttribute('aria-expanded', 'false');
      });
      if (!isOpen) {
        item.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* ========================================================================
     6. Seat Reservation Modal
     ======================================================================== */
  const signupBackdrop = document.getElementById('signup-backdrop');
  const signupClose = document.getElementById('signup-close');
  const signupForm = document.getElementById('signup-form');
  const signupFormWrap = document.getElementById('signup-form-wrap');
  const signupSuccess = document.getElementById('signup-success');
  const signupConfirmMsg = document.getElementById('signup-confirm-msg');

  function openSignup() {
    signupFormWrap.style.display = 'block';
    signupSuccess.classList.remove('is-visible');
    signupBackdrop.classList.add('is-open');
    signupBackdrop.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(() => document.getElementById('attendee-name')?.focus(), 100);
  }

  function closeSignup() {
    signupBackdrop.classList.remove('is-open');
    signupBackdrop.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  ['nav-cta', 'hero-cta', 'results-cta', 'pricing-cta'].forEach((id) => {
    document.getElementById(id)?.addEventListener('click', openSignup);
  });

  signupClose?.addEventListener('click', closeSignup);
  signupBackdrop?.addEventListener('click', (e) => {
    if (e.target === signupBackdrop) closeSignup();
  });

  signupForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('attendee-name').value.trim();
    const email = document.getElementById('attendee-email').value.trim();
    signupConfirmMsg.textContent = `Place réservée pour ${name}. Le lien du direct et la checklist de préparation ont été envoyés à ${email}.`;
    signupFormWrap.style.display = 'none';
    signupSuccess.classList.add('is-visible');
    signupForm.reset();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && signupBackdrop?.classList.contains('is-open')) {
      closeSignup();
    } else if (!signupBackdrop?.classList.contains('is-open')) {
      if (e.key === 'ArrowLeft') updateSlider(activeIndex - 1);
      if (e.key === 'ArrowRight') updateSlider(activeIndex + 1);
    }
  });
})();
