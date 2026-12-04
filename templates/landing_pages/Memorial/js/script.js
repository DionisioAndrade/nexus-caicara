/* =========================================================
   Memorial Digital — Landing page
   Rolagem nativa; os efeitos só alteram transform e opacity.
   ========================================================= */
(() => {
  'use strict';

  const root = document.documentElement;
  root.classList.remove('no-js');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileQuery = window.matchMedia('(max-width: 900px)');
  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));

  /* ---------- Ano no rodapé ---------- */
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = new Date().getFullYear();
  });

  /* ---------- Cabeçalho e menu ---------- */
  const header = document.querySelector('.site-header');
  const nav = document.getElementById('main-nav');
  const toggle = document.querySelector('.menu-toggle');

  const closeMenu = () => {
    nav.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Abrir menu');
  };

  toggle.addEventListener('click', () => {
    const open = !nav.classList.contains('is-open');
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  });
  nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) {
      closeMenu();
      toggle.focus();
    }
  });

  /* ---------- Destaque do link da seção atual ---------- */
  const navLinks = [...nav.querySelectorAll('a[href^="#"]')];
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) =>
          a.classList.toggle('is-current', a.getAttribute('href') === `#${entry.target.id}`)
        );
      });
    },
    { rootMargin: '-45% 0px -50% 0px' }
  );
  navLinks.forEach((a) => {
    const target = document.querySelector(a.getAttribute('href'));
    if (target) sectionObserver.observe(target);
  });

  /* ---------- Manifesto: divide o texto em palavras ---------- */
  const wordsEl = document.querySelector('[data-words]');
  let words = [];
  if (wordsEl) {
    const text = wordsEl.textContent.trim().replace(/\s+/g, ' ');
    wordsEl.setAttribute('aria-label', text);
    wordsEl.innerHTML = text
      .split(' ')
      .map((w) => `<span class="w" aria-hidden="true">${w}</span>`)
      .join(' ');
    words = [...wordsEl.querySelectorAll('.w')];
  }

  /* ---------- Etapas no celular viram blocos com reveal ---------- */
  const steps = [...document.querySelectorAll('.step')];
  if (mobileQuery.matches) steps.forEach((s) => s.classList.add('reveal'));

  /* ---------- Reveal ao entrar na tela ---------- */
  const revealObserver = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    },
    { rootMargin: '0px 0px -10% 0px', threshold: 0.08 }
  );
  document.querySelectorAll('.reveal').forEach((el) => {
    if (reduceMotion.matches) el.classList.add('is-visible');
    else revealObserver.observe(el);
  });

  /* ---------- Scrollytelling: etapa ativa ---------- */
  const frame = document.querySelector('[data-frame]');
  const screens = [...document.querySelectorAll('[data-screen]')];
  const progressItems = [...document.querySelectorAll('.story-progress li')];
  const frameUrl = document.querySelector('[data-frame-url]');
  let currentStep = -1;

  const setStep = (index) => {
    if (index === currentStep || !frame) return;
    currentStep = index;
    frame.dataset.step = String(index);
    screens.forEach((s) => s.classList.toggle('is-active', Number(s.dataset.screen) === index));
    progressItems.forEach((li, i) => li.classList.toggle('is-active', i === index));
    steps.forEach((s, i) => s.classList.toggle('is-active', i === index));
    if (frameUrl && steps[index]) frameUrl.textContent = steps[index].dataset.url;
  };

  const stepObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setStep(Number(entry.target.dataset.stepIndex));
      });
    },
    { rootMargin: '-48% 0px -48% 0px' }
  );
  steps.forEach((s) => stepObserver.observe(s));
  setStep(0);

  /* ---------- Efeitos ligados à rolagem ---------- */
  const hero = document.querySelector('[data-hero]');
  const floatCards = [...document.querySelectorAll('.float-card[data-depth]')];
  const manifesto = document.querySelector('.manifesto');
  const strip = document.querySelector('[data-strip]');
  const parallaxEls = [...document.querySelectorAll('[data-parallax]')];
  const mobileCta = document.querySelector('[data-mobile-cta]');
  const heroCta = document.querySelector('[data-cta-main]');
  const contact = document.getElementById('contato');

  floatCards.forEach((card) => {
    card.style.setProperty('--depth-px', `${-Number(card.dataset.depth) * 320}px`);
  });

  let ticking = false;

  const update = () => {
    ticking = false;
    const vh = window.innerHeight;
    const y = window.scrollY;

    header.classList.toggle('is-scrolled', y > 12);

    if (reduceMotion.matches) {
      words.forEach((w) => w.classList.add('on'));
      return;
    }

    // Hero: a tela se endireita e ganha destaque conforme a rolagem
    if (hero) {
      const hp = clamp(y / (vh * 0.85));
      hero.style.setProperty('--hp', hp.toFixed(4));
    }

    // Manifesto: palavras acendem em sequência
    if (manifesto && words.length) {
      const r = wordsEl.getBoundingClientRect();
      const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35));
      const lit = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < lit));
    }

    // Faixa da linha do tempo desliza na horizontal
    if (strip) {
      const r = strip.getBoundingClientRect();
      const p = clamp((vh - r.top) / (vh + r.height));
      const shift = Math.max(0, strip.scrollWidth - window.innerWidth);
      strip.style.setProperty('--strip-shift', `${shift}px`);
      strip.style.setProperty('--sp', p.toFixed(4));
    }

    // Camadas com movimento discreto
    parallaxEls.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const offset = (r.top + r.height / 2 - vh / 2) * Number(el.dataset.parallax);
      el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    });
  };

  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();

  /* ---------- Botão principal fixo no celular ---------- */
  if (mobileCta && heroCta && contact) {
    const state = { heroVisible: true, contactVisible: false };
    const refresh = () =>
      mobileCta.classList.toggle('is-visible', !state.heroVisible && !state.contactVisible);
    new IntersectionObserver(([e]) => {
      state.heroVisible = e.isIntersecting;
      refresh();
    }).observe(heroCta);
    new IntersectionObserver(([e]) => {
      state.contactVisible = e.isIntersecting;
      refresh();
    }, { threshold: 0.15 }).observe(contact);
  }

})();
