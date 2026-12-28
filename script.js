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
