/**
 * ============================================================
 * PORTFOLIO — script.js
 * Modules:
 *   1. Cursor glow (mouse-tracking radial gradient)
 *   2. Nav scroll behaviour + mobile drawer
 *   3. Active nav link on scroll (IntersectionObserver)
 *   4. Scroll reveal (IntersectionObserver)
 *   5. Hero canvas — oscilloscope / signal-grid animation
 *   6. Typewriter effect
 *   7. Animated counters (hero stats)
 *   8. Contact form (client-side demo)
 *   9. Footer year
 * ============================================================
 */

'use strict';

/* ─────────────────────────────────────────────────────────── *
 *  1. CURSOR GLOW
 * ─────────────────────────────────────────────────────────── */
(function initCursorGlow() {
  const glow = document.getElementById('cursorGlow');
  if (!glow) return;

  // Only active on devices that have a fine pointer (mouse)
  const mq = window.matchMedia('(pointer: fine)');
  if (!mq.matches) return;

  let x = -999, y = -999; // start off-screen

  document.addEventListener('mousemove', (e) => {
    x = e.clientX;
    y = e.clientY;
    glow.style.background = `
      radial-gradient(
        600px circle at ${x}px ${y}px,
        rgba(0, 212, 255, 0.07) 0%,
        transparent 70%
      )`;
  });
})();


/* ─────────────────────────────────────────────────────────── *
 *  2. NAV — scroll class + mobile drawer
 * ─────────────────────────────────────────────────────────── */
(function initNav() {
  const nav    = document.getElementById('nav');
  const burger = document.getElementById('navBurger');
  const drawer = document.getElementById('navDrawer');
  if (!nav) return;

  /* Scroll: add .scrolled class once user leaves top */
  const onScroll = () => {
    nav.classList.toggle('scrolled', window.scrollY > 40);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Mobile drawer toggle */
  if (burger && drawer) {
    burger.addEventListener('click', () => {
      const isOpen = burger.classList.toggle('open');
      burger.setAttribute('aria-expanded', String(isOpen));
      drawer.setAttribute('aria-hidden', String(!isOpen));
    });

    /* Close drawer when a link inside is clicked */
    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        burger.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
        drawer.setAttribute('aria-hidden', 'true');
      });
    });
  }
})();

(function initThemeToggle() {
  const button = document.getElementById('themeToggle');
  if (!button) return;

  const storageKey = 'portfolioTheme';
  const themes = ['light', 'night'];

  function normalizeTheme(theme) {
    return theme === 'night' ? 'night' : 'light';
  }

  function readStoredTheme() {
    try {
      return normalizeTheme(localStorage.getItem(storageKey));
    } catch {
      return 'light';
    }
  }

  function saveTheme(theme) {
    try {
      localStorage.setItem(storageKey, normalizeTheme(theme));
    } catch {
      // ignore write errors
    }
  }

  function applyTheme(theme) {
    const normalizedTheme = normalizeTheme(theme);
    const isNight = normalizedTheme === 'night';
    document.body.classList.toggle('theme-night', isNight);
    const icon = button.querySelector('.theme-toggle__icon');
    if (icon) icon.textContent = isNight ? '🌙' : '☀️';
    button.setAttribute('aria-label', isNight ? 'Switch to light mode' : 'Switch to night mode');
    saveTheme(normalizedTheme);
  }

  function nextTheme(current) {
    const normalizedCurrent = normalizeTheme(current);
    const index = themes.indexOf(normalizedCurrent);
    return themes[(index + 1) % themes.length] || 'light';
  }

  const initialTheme = readStoredTheme();
  applyTheme(initialTheme);

  button.addEventListener('click', () => {
    const currentTheme = document.body.classList.contains('theme-night') ? 'night' : 'light';
    const theme = nextTheme(currentTheme);
    applyTheme(theme);
  });
})();


/* ─────────────────────────────────────────────────────────── *
 *  3. ACTIVE NAV LINK (IntersectionObserver)
 * ─────────────────────────────────────────────────────────── */
(function initActiveNav() {
  const sections = document.querySelectorAll('section[id]');
  const links    = document.querySelectorAll('.nav__link');
  if (!sections.length || !links.length) return;

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((l) => l.classList.remove('active'));
        const active = document.querySelector(`.nav__link[href="#${entry.target.id}"]`);
        if (active) active.classList.add('active');
      });
    },
    { rootMargin: '-45% 0px -45% 0px', threshold: 0 }
  );

  sections.forEach((s) => io.observe(s));
})();


/* ─────────────────────────────────────────────────────────── *
 *  4. SCROLL REVEAL (IntersectionObserver)
 * ─────────────────────────────────────────────────────────── */
(function initReveal() {
  const items = document.querySelectorAll('.reveal');
  if (!items.length) return;

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('visible');
        io.unobserve(entry.target); // animate only once
      });
    },
    { threshold: 0.12 }
  );

  items.forEach((el, i) => {
    // Stagger sibling elements inside the same grid/flex parent
    el.style.transitionDelay = `${(i % 4) * 80}ms`;
    io.observe(el);
  });
})();


/* ─────────────────────────────────────────────────────────── *
 *  5. HERO CANVAS — oscilloscope / signal-grid
 *
 *  Renders a set of animated sine waves and node connections
 *  that give the hero a data-flow / signal-propagation feel.
 *  Controlled by a single rAF loop; paused when tab is hidden.
 * ─────────────────────────────────────────────────────────── */
(function initHeroCanvas() {
  const canvas = document.getElementById('heroCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let W, H, raf;
  let t = 0;

  /* ---------- Resize handling ---------- */
  function resize() {
    const dpr = window.devicePixelRatio || 1;
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width  = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);
  }

  /* ---------- Node network ----------
   * A small set of fixed nodes with animated connection pulses.
   */
  const NODE_COUNT = 12;
  let nodes = [];

  function createNodes() {
    nodes = [];
    for (let i = 0; i < NODE_COUNT; i++) {
      nodes.push({
        x:    Math.random() * W,
        y:    Math.random() * H,
        vx:   (Math.random() - 0.5) * 0.25,
        vy:   (Math.random() - 0.5) * 0.25,
        r:    2 + Math.random() * 2,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  /* ---------- Draw ---------- */
  const CYAN    = '0, 212, 255';
  const GREEN   = '0, 255, 157';
  const MAGENTA = '255, 45, 110';
  const COLORS  = [CYAN, GREEN, MAGENTA];

  function draw() {
    ctx.clearRect(0, 0, W, H);

    /* — Sine waves (3 overlapping, offset in phase & color) — */
    [0, 1, 2].forEach((i) => {
      const color = COLORS[i];
      const amp   = H * (0.06 + i * 0.03);
      const freq  = 0.004 - i * 0.0008;
      const speed = 0.012 + i * 0.006;
      const yBase = H * (0.35 + i * 0.12);

      ctx.beginPath();
      ctx.strokeStyle = `rgba(${color}, ${0.22 - i * 0.05})`;
      ctx.lineWidth = 1.5 - i * 0.3;

      for (let x = 0; x <= W; x += 2) {
        const y = yBase + Math.sin(x * freq + t * speed) * amp;
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    });

    /* — Node dots (drifting slowly) — */
    nodes.forEach((n) => {
      // Drift
      n.x += n.vx;
      n.y += n.vy;
      // Wrap
      if (n.x < -20) n.x = W + 20;
      if (n.x > W + 20) n.x = -20;
      if (n.y < -20) n.y = H + 20;
      if (n.y > H + 20) n.y = -20;

      // Pulsing alpha
      const alpha = 0.4 + 0.35 * Math.sin(t * 0.04 + n.phase);
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${CYAN}, ${alpha})`;
      ctx.fill();
    });

    /* — Connections between nearby nodes — */
    const MAX_DIST = Math.min(W, H) * 0.28;

    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > MAX_DIST) continue;

        const alpha = (1 - dist / MAX_DIST) * 0.18;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = `rgba(${CYAN}, ${alpha})`;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }

    /* — Animated "packet" that travels along a random line — */
    const packet = {
      // Pick a source / target pair deterministically from time
      src: Math.floor((t * 0.003) % nodes.length) | 0,
      tgt: Math.floor(((t * 0.003) + 4) % nodes.length) | 0,
    };
    if (packet.src !== packet.tgt) {
      const progress = (t % 300) / 300; // 0 → 1 over 300 frames
      const s = nodes[packet.src], e = nodes[packet.tgt];
      const px = s.x + (e.x - s.x) * progress;
      const py = s.y + (e.y - s.y) * progress;

      ctx.beginPath();
      ctx.arc(px, py, 3, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${CYAN}, 0.9)`;
      ctx.fill();

      // Glow
      const grd = ctx.createRadialGradient(px, py, 0, px, py, 14);
      grd.addColorStop(0, `rgba(${CYAN}, 0.35)`);
      grd.addColorStop(1, 'transparent');
      ctx.beginPath();
      ctx.arc(px, py, 14, 0, Math.PI * 2);
      ctx.fillStyle = grd;
      ctx.fill();
    }

    t++;
    raf = requestAnimationFrame(draw);
  }

  /* ---------- Init & lifecycle ---------- */
  function init() {
    resize();
    createNodes();
    cancelAnimationFrame(raf);
    draw();
  }

  init();

  // Re-init on resize (debounced)
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(init, 150);
  });

  // Pause when tab is not visible (saves battery / CPU)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(raf);
    } else {
      cancelAnimationFrame(raf);
      draw();
    }
  });
})();


/* ─────────────────────────────────────────────────────────── *
 *  6. TYPEWRITER — cycles through engineering titles
 * ─────────────────────────────────────────────────────────── */
(function initTypewriter() {
  const el = document.getElementById('typewriter');
  if (!el) return;

  const words = ['Artificial Intelligence','Database Systems','Networking','Web Development'];
  
  let wordIdx  = 0;
  let charIdx  = 0;
  let deleting = false;
  let paused   = false;

  const TYPING_SPEED  = 90;   // ms per character typed
  const DELETING_SPEED = 55;  // ms per character deleted
  const PAUSE_MS      = 1800; // pause at full word

  function tick() {
    const word = words[wordIdx];

    if (paused) {
      paused = false;
      deleting = true;
      setTimeout(tick, PAUSE_MS);
      return;
    }

    if (!deleting) {
      // Typing
      charIdx++;
      el.textContent = word.slice(0, charIdx);

      if (charIdx === word.length) {
        paused = true;
        setTimeout(tick, PAUSE_MS);
      } else {
        setTimeout(tick, TYPING_SPEED);
      }
    } else {
      // Deleting
      charIdx--;
      el.textContent = word.slice(0, charIdx);

      if (charIdx === 0) {
        deleting = false;
        wordIdx  = (wordIdx + 1) % words.length;
        setTimeout(tick, 400);
      } else {
        setTimeout(tick, DELETING_SPEED);
      }
    }
  }

  // Small initial delay so the page settles first
  setTimeout(tick, 800);
})();


/* ─────────────────────────────────────────────────────────── *
 *  7. ANIMATED COUNTERS (hero stats)
 *  Counts up from 0 to data-target when scrolled into view.
 * ─────────────────────────────────────────────────────────── */
(function initCounters() {
  const nums = document.querySelectorAll('.hero__stat-num[data-target]');
  if (!nums.length) return;

  function animateCounter(el) {
    const target   = parseInt(el.dataset.target, 10);
    const duration = 1400; // ms
    const step     = 16;   // ~60fps
    const steps    = duration / step;
    let current    = 0;
    let frame      = 0;

    const timer = setInterval(() => {
      frame++;
      // Ease-out cubic
      const progress = 1 - Math.pow(1 - frame / steps, 3);
      current = Math.round(progress * target);
      el.textContent = current;

      if (frame >= steps) {
        el.textContent = target;
        clearInterval(timer);
      }
    }, step);
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animateCounter(entry.target);
        io.unobserve(entry.target);
      });
    },
    { threshold: 0.5 }
  );

  nums.forEach((n) => io.observe(n));
})();


/* ─────────────────────────────────────────────────────────── *
 *  8. CONTACT FORM (client-side demo — wire up to backend)
 * ─────────────────────────────────────────────────────────── */
(function initContactForm() {
  const form     = document.getElementById('contactForm');
  const feedback = document.getElementById('formFeedback');
  if (!form || !feedback) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Simple validation
    const inputs = form.querySelectorAll('[required]');
    let valid = true;
    inputs.forEach((inp) => {
      inp.style.borderColor = '';
      if (!inp.value.trim()) {
        inp.style.borderColor = 'var(--magenta)';
        valid = false;
      }
    });

    if (!valid) {
      feedback.textContent = '// Please fill in all required fields.';
      feedback.className   = 'form-feedback error';
      return;
    }

    // Simulate async send (replace with fetch() to your backend / Formspree)
    const submitBtn = form.querySelector('.contact__submit');
    submitBtn.disabled   = true;
    submitBtn.textContent = 'Sending…';

    await new Promise((r) => setTimeout(r, 1200)); // fake network delay

    feedback.textContent = '// Message received — I\'ll reply within 48 h.';
    feedback.className   = 'form-feedback success';
    submitBtn.textContent = 'Sent ✓';
    form.reset();

    setTimeout(() => {
      submitBtn.disabled   = false;
      submitBtn.innerHTML  = '<span class="btn__text">Send Message</span><span class="btn__icon">→</span>';
      feedback.textContent = '';
      feedback.className   = 'form-feedback';
    }, 5000);
  });
})();


/* ─────────────────────────────────────────────────────────── *
 *  9. FOOTER — current year
 * ─────────────────────────────────────────────────────────── */
(function initYear() {
  const el = document.getElementById('year');
  if (el) el.textContent = new Date().getFullYear();
})();
