(function () {
  const stage = document.getElementById('stage');
  const slides = Array.from(document.querySelectorAll('.slide'));
  const totalSlides = slides.length;
  const progressFill = document.getElementById('progress-fill');
  const slideCounter = document.getElementById('slide-counter');
  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const btnOverview = document.getElementById('btn-overview');
  const btnCloseOverview = document.getElementById('btn-close-overview');
  const btnPrint = document.getElementById('btn-print');
  const btnFullscreen = document.getElementById('btn-fullscreen');
  const overviewModal = document.getElementById('overview-modal');
  const overviewGrid = document.getElementById('overview-grid');

  let currentIndex = 0;

  // Responsive 1920x1080 scaler
  function updateScale() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const scale = Math.min(vw / 1920, vh / 1080);
    stage.style.transform = `scale(${scale})`;
  }
  window.addEventListener('resize', updateScale);
  updateScale();

  // Build Overview Grid
  function buildOverview() {
    overviewGrid.innerHTML = '';
    slides.forEach((slide, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'overview-item' + (idx === currentIndex ? ' is-current' : '');
      const num = String(idx + 1).padStart(2, '0');
      const title = slide.dataset.title || `Slide ${num}`;
      btn.innerHTML = `<span class="overview-num">SLIDE ${num}</span><span class="overview-name">${title}</span>`;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeOverview();
        goToSlide(idx);
      });
      overviewGrid.appendChild(btn);
    });
  }

  function openOverview() {
    buildOverview();
    overviewModal.classList.add('is-open');
  }

  function closeOverview() {
    overviewModal.classList.remove('is-open');
  }

  function animateSlideEntrance(slideEl) {
    if (typeof gsap === 'undefined') return;
    const targets = slideEl.querySelectorAll(
      '.slide-header, .glass-card, .timeline-card, .callout-bar, .quiz-card, .cover-hero > *'
    );
    gsap.killTweensOf(targets);
    gsap.fromTo(
      targets,
      { opacity: 0, y: 20 },
      {
        opacity: 1,
        y: 0,
        duration: 0.55,
        stagger: 0.055,
        ease: 'power3.out',
        clearProps: 'transform,opacity'
      }
    );
  }

  function goToSlide(index) {
    const targetIdx = Math.max(0, Math.min(totalSlides - 1, index));
    if (targetIdx === currentIndex && slides[targetIdx].classList.contains('is-active')) {
      return;
    }

    slides[currentIndex].classList.remove('is-active');
    currentIndex = targetIdx;
    slides[currentIndex].classList.add('is-active');

    const numStr = String(currentIndex + 1).padStart(2, '0');
    const totalStr = String(totalSlides).padStart(2, '0');
    slideCounter.textContent = `${numStr} / ${totalStr}`;
    progressFill.style.width = `${((currentIndex + 1) / totalSlides) * 100}%`;

    animateSlideEntrance(slides[currentIndex]);
    if (typeof window.updateSceneForSlide === 'function') {
      window.updateSceneForSlide(currentIndex);
    }
  }

  function nextSlide() {
    if (currentIndex < totalSlides - 1) goToSlide(currentIndex + 1);
  }

  function prevSlide() {
    if (currentIndex > 0) goToSlide(currentIndex - 1);
  }

  // Interactive Quiz / Discussion Cards (Slide 12)
  document.querySelectorAll('[data-quiz]').forEach((card) => {
    card.addEventListener('click', (e) => {
      e.stopPropagation();
      card.classList.toggle('revealed');
    });
  });

  // Button Events
  btnPrev.addEventListener('click', (e) => {
    e.stopPropagation();
    prevSlide();
  });

  btnNext.addEventListener('click', (e) => {
    e.stopPropagation();
    nextSlide();
  });

  btnOverview.addEventListener('click', (e) => {
    e.stopPropagation();
    openOverview();
  });

  btnCloseOverview.addEventListener('click', (e) => {
    e.stopPropagation();
    closeOverview();
  });

  btnPrint.addEventListener('click', (e) => {
    e.stopPropagation();
    window.print();
  });

  btnFullscreen.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  });

  // Click anywhere on slide stage (except interactive controls) to advance
  document.getElementById('viewport').addEventListener('click', (e) => {
    if (overviewModal.classList.contains('is-open')) return;
    if (e.target.closest('button, a, [data-quiz], .hud-bar, .overview-modal')) return;
    nextSlide();
  });

  // Keyboard Navigation
  window.addEventListener('keydown', (e) => {
    if (overviewModal.classList.contains('is-open')) {
      if (e.key === 'Escape') closeOverview();
      return;
    }

    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
      e.preventDefault();
      nextSlide();
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      prevSlide();
    } else if (e.key === 'Home') {
      e.preventDefault();
      goToSlide(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      goToSlide(totalSlides - 1);
    } else if (e.key === 'g' || e.key === 'G') {
      e.preventDefault();
      openOverview();
    } else if (e.key === 'p' || e.key === 'P') {
      e.preventDefault();
      window.print();
    }
  });

  // Touch Swipe
  let touchStartX = 0;
  window.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].clientX;
  }, { passive: true });

  window.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 60) {
      if (dx < 0) nextSlide();
      else prevSlide();
    }
  }, { passive: true });

  // Expose helper for automated verification
  window.__deck = {
    goToSlide,
    getTotalSlides: () => totalSlides
  };

  animateSlideEntrance(slides[0]);
})();
