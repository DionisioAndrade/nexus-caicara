/* =========================================================
   Sites Institucionais — Landing page
   Rolagem nativa, sem dependências. Os efeitos ligados à rolagem
   só alteram transform e opacity (via variáveis CSS).
   ========================================================= */
(() => {
  'use strict';

  document.documentElement.classList.remove('no-js');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobileQuery = window.matchMedia('(max-width: 960px)');
  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const pad = (n) => String(n).padStart(2, '0');

  /* ---------- Ano no rodapé ---------- */
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = new Date().getFullYear();
  });

  /* ---------- Cabeçalho e menu ---------- */
  const header = document.querySelector('.site-header');
  const nav = document.getElementById('main-nav');
  const toggle = document.querySelector('.menu-toggle');

  const setMenu = (open) => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  };
  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) {
      setMenu(false);
      toggle.focus();
    }
  });

  /* ---------- Link da seção atual ---------- */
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

  /* ---------- Faixa de nomes: duplica para o loop contínuo ---------- */
  const marquee = document.querySelector('[data-marquee]');
  if (marquee) {
    [...marquee.children].forEach((item) => {
      const clone = item.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      marquee.appendChild(clone);
    });
  }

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

  /* ---------- Scrollytelling: enquadramento da página ---------- */
  const SHOT_W = 1440;
  const SHOT_H = 6713;
  const steps = [...document.querySelectorAll('.step')];

  // Posiciona uma imagem da página inteira para mostrar a região (x, y) com zoom z.
  // Os percentuais de translate se referem ao tamanho da própria imagem.
  const frameTo = (viewport, step) => {
    const x = Number(step.dataset.x);
    const y = Number(step.dataset.y);
    const z = Number(step.dataset.z);
    viewport.style.setProperty('--tx', `${(-x * z / SHOT_W) * 100}%`);
    viewport.style.setProperty('--ty', `${(-y * z / SHOT_H) * 100}%`);
    viewport.style.setProperty('--z', z);
  };

  // No celular cada etapa mostra o próprio recorte
  steps.forEach((step) => {
    const vp = step.querySelector('.step-media .viewport');
    if (vp) frameTo(vp, step);
  });
  if (mobileQuery.matches) steps.forEach((s) => s.classList.add('reveal'));

  const frame = document.querySelector('[data-frame]');
  const mainViewport = document.querySelector('[data-viewport]');
  const progressItems = [...document.querySelectorAll('.story-progress li')];
  const frameUrl = document.querySelector('[data-frame-url]');
  const focusTag = document.querySelector('[data-focus-tag]');
  let currentStep = -1;
  let tagTimer;

  const setStep = (index) => {
    if (index === currentStep || !frame) return;
    currentStep = index;
    const step = steps[index];
    frame.dataset.step = String(index);
    frameTo(mainViewport, step);
    progressItems.forEach((li, i) => li.classList.toggle('is-active', i === index));
    steps.forEach((s, i) => s.classList.toggle('is-active', i === index));
    if (frameUrl) frameUrl.textContent = step.dataset.url;
    if (focusTag) {
      focusTag.classList.add('is-swapping');
      clearTimeout(tagTimer);
      tagTimer = setTimeout(() => {
        focusTag.textContent = step.dataset.tag;
        focusTag.classList.remove('is-swapping');
      }, reduceMotion ? 0 : 300);
    }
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

  /* ---------- Reveal ao entrar na tela ---------- */
  const revealObserver = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target);
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
  );
  document.querySelectorAll('.reveal').forEach((el) => {
    if (reduceMotion) el.classList.add('is-visible');
    else revealObserver.observe(el);
  });

  /* ---------- Efeitos ligados à rolagem ---------- */
  const hero = document.querySelector('[data-hero]');
  const strip = document.querySelector('[data-strip]');
  const parallaxEls = [...document.querySelectorAll('[data-parallax]')];
  let ticking = false;

  const update = () => {
    ticking = false;
    const vh = window.innerHeight;
    const y = window.scrollY;

    header.classList.toggle('is-scrolled', y > 12);

    if (reduceMotion) {
      words.forEach((w) => w.classList.add('on'));
      return;
    }

    // Hero: as telas se endireitam e a principal ganha destaque
    if (hero) hero.style.setProperty('--hp', clamp(y / (vh * 0.8)).toFixed(4));

    // Manifesto: palavras acendem em sequência
    if (words.length) {
      const r = wordsEl.getBoundingClientRect();
      const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.3));
      const lit = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < lit));
    }

    // Galeria de sites desliza na horizontal
    if (strip) {
      const r = strip.getBoundingClientRect();
      const p = clamp((vh - r.top) / (vh + r.height));
      strip.style.setProperty('--strip-shift', `${Math.max(0, strip.scrollWidth - window.innerWidth)}px`);
      strip.style.setProperty('--sp', p.toFixed(4));
    }

    // Camadas decorativas com movimento discreto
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

  /* ---------- Dúvidas: só uma pergunta aberta por vez ---------- */
  // O atributo name="faq" já faz isso nos navegadores atuais; este trecho cobre os demais.
  const faqItems = [...document.querySelectorAll('.faq details')];
  faqItems.forEach((d) => {
    d.addEventListener('toggle', () => {
      if (!d.open) return;
      faqItems.forEach((other) => { if (other !== d && other.open) other.open = false; });
    });
  });

  /* ---------- Contagem regressiva: próxima terça-feira, 9h (exemplo) ---------- */
  const nextSession = () => {
    const now = new Date();
    const d = new Date(now);
    d.setHours(9, 0, 0, 0);
    let add = (2 - now.getDay() + 7) % 7;
    if (add === 0 && now >= d) add = 7;
    d.setDate(d.getDate() + add);
    return d;
  };
  let target = nextSession();
  const tick = () => {
    let diff = target - new Date();
    if (diff <= 0) {
      target = nextSession();
      diff = target - new Date();
    }
    const s = Math.floor(diff / 1000);
    const parts = { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
    document.querySelectorAll('[data-countdown] [data-cd]').forEach((el) => {
      el.textContent = pad(parts[el.dataset.cd]);
    });
  };
  tick();
  setInterval(tick, 1000);

  /* ---------- Demo de acessibilidade ---------- */
  const a11y = document.querySelector('[data-a11y-demo]');
  if (a11y) {
    let size = 0.95;
    a11y.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-a11y]');
      if (!btn) return;
      const action = btn.dataset.a11y;
      if (action === 'plus') size = Math.min(1.35, size + 0.1);
      if (action === 'minus') size = Math.max(0.8, size - 0.1);
      if (action === 'contrast') {
        const on = !a11y.classList.contains('is-contrast');
        a11y.classList.toggle('is-contrast', on);
        btn.setAttribute('aria-pressed', String(on));
      }
      a11y.style.setProperty('--fs', `${size.toFixed(2)}rem`);
    });
  }

  /* ---------- Painel: título sendo digitado ---------- */
  const typing = document.querySelector('[data-typing]');
  if (typing && !reduceMotion) {
    const titles = [
      'Dispõe sobre a denominação de via pública',
      'Ata da 12ª Sessão Ordinária',
      'Moção de aplausos aos professores da rede municipal',
      'Pauta da Sessão Ordinária de terça-feira',
    ];
    let t = 0;
    let i = typing.textContent.length;
    let deleting = true;
    const step = () => {
      const full = titles[t];
      i += deleting ? -1 : 1;
      typing.textContent = full.slice(0, i);
      let delay = deleting ? 22 : 48;
      if (!deleting && i === full.length) { deleting = true; delay = 1800; }
      else if (deleting && i === 0) { deleting = false; t = (t + 1) % titles.length; delay = 350; }
      setTimeout(step, delay);
    };
    new IntersectionObserver(([e], obs) => {
      if (!e.isIntersecting) return;
      obs.disconnect();
      setTimeout(step, 1600);
    }).observe(typing);
  }

  /* ---------- Checklist da transparência ---------- */
  const checklist = document.querySelector('[data-checklist]');
  if (checklist) {
    const items = [...checklist.querySelectorAll('li')];
    const ring = checklist.querySelector('.ring');
    const label = checklist.querySelector('[data-ring-label]');
    const set = (n) => {
      items.forEach((li, idx) => li.classList.toggle('is-on', idx < n));
      ring.style.setProperty('--progress', n / items.length);
      label.textContent = `${n}/${items.length}`;
    };
    if (reduceMotion) set(items.length);
    else {
      new IntersectionObserver(([e], obs) => {
        if (!e.isIntersecting) return;
        obs.disconnect();
        let n = 0;
        const run = () => {
          set(++n);
          if (n < items.length) setTimeout(run, 260);
        };
        setTimeout(run, 400);
      }, { threshold: 0.35 }).observe(checklist);
    }
  }

  /* ---------- Personalize: nome do município e cor ---------- */
  const form = document.querySelector('[data-builder]');
  if (form) {
    const cityInput = form.querySelector('[data-builder-city]');
    const ufSelect = form.querySelector('[data-builder-uf]');
    const cta = form.querySelector('[data-builder-cta]');
    const slugify = (s) =>
      s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

    const render = () => {
      const city = cityInput.value.trim().replace(/\s+/g, ' ') || 'Sua Cidade';
      const uf = ufSelect.value.toLowerCase();
      const theme = form.querySelector('input[name="theme"]:checked').value;
      document.querySelectorAll('[data-mock-city]').forEach((el) => { el.textContent = city; });
      document.querySelectorAll('[data-mock-url]').forEach((el) => {
        el.textContent = `camarade${slugify(city) || 'suacidade'}.${uf}.gov.br`;
      });
      document.querySelectorAll('[data-mock]').forEach((el) => {
        if (theme === 'azul') el.removeAttribute('data-theme');
        else el.dataset.theme = theme;
      });
      const msg = cityInput.value.trim()
        ? `Olá! Quero conhecer os Sites Institucionais para a Câmara Municipal de ${city} (${uf.toUpperCase()}).`
        : 'Olá! Quero conhecer os Sites Institucionais para a minha Câmara.';
      cta.href = `https://wa.me/557196674143?text=${encodeURIComponent(msg)}`;
    };
    form.addEventListener('input', render);
    form.addEventListener('change', render);
    form.addEventListener('submit', (e) => e.preventDefault());
    render();
  }

  /* ---------- Botão fixo no celular ---------- */
  const mobileCta = document.querySelector('[data-mobile-cta]');
  const heroCta = document.querySelector('[data-cta-main]');
  const contact = document.getElementById('contato');
  if (mobileCta && heroCta && contact) {
    const link = mobileCta.querySelector('a');
    const state = { hero: true, contact: false };
    const refresh = () => {
      const show = !state.hero && !state.contact;
      mobileCta.classList.toggle('is-visible', show);
      link.tabIndex = show ? 0 : -1;
    };
    new IntersectionObserver(([e]) => { state.hero = e.isIntersecting; refresh(); }).observe(heroCta);
    new IntersectionObserver(([e]) => { state.contact = e.isIntersecting; refresh(); }, { threshold: 0.15 }).observe(contact);
  }
})();
