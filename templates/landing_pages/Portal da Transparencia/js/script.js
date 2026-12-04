/* =========================================================
   Portal da Transparência — Landing page
   Rolagem nativa, sem dependências. Os efeitos ligados à rolagem
   só alteram transform e opacity (via variáveis CSS).
   ========================================================= */
(() => {
  'use strict';

  document.documentElement.classList.remove('no-js');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobileQuery = window.matchMedia('(max-width: 960px)');
  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));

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
  // seções sem link no menu (hero, manifesto, CTA) limpam o destaque
  document.querySelectorAll('[data-hero], #manifesto, #como-funciona, #contato').forEach((s) => sectionObserver.observe(s));

  /* ---------- Números do hero contam até o valor ---------- */
  if (!reduceMotion) {
    document.querySelectorAll('[data-count]').forEach((el, i) => {
      const end = Number(el.dataset.count);
      const start = performance.now() + 900 + i * 150;
      const dur = 1400;
      el.textContent = '0';
      const frame = (now) => {
        const p = clamp((now - start) / dur);
        el.textContent = String(Math.round(end * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
  }

  /* ---------- Faixa dos eixos: duplica para o loop contínuo ---------- */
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

  /* ---------- Scrollytelling: enquadramento do portal ---------- */
  const SHOT_W = 1440;
  const SHOT_H = 2912;
  const steps = [...document.querySelectorAll('.step')];

  // Posiciona a imagem da página inteira para mostrar a região (x, y) com zoom z.
  // Os percentuais de translate se referem ao tamanho da própria imagem.
  const frameTo = (viewport, step) => {
    const x = Number(step.dataset.x);
    const y = Number(step.dataset.y);
    const z = Number(step.dataset.z);
    viewport.style.setProperty('--tx', `${(-x * z / SHOT_W) * 100}%`);
    viewport.style.setProperty('--ty', `${(-y * z / SHOT_H) * 100}%`);
    viewport.style.setProperty('--z', z);
  };

  // No celular cada etapa mostra o próprio recorte, em blocos verticais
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
    frameTo(mainViewport, step);
    frame.style.setProperty('--r', `${step.dataset.r}deg`);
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

  // Etapa ativa: a última cujo topo já passou da metade da tela
  const syncStep = () => {
    if (!frame || mobileQuery.matches) return;
    const mid = window.innerHeight * 0.55;
    let idx = 0;
    steps.forEach((s, i) => { if (s.getBoundingClientRect().top <= mid) idx = i; });
    setStep(idx);
  };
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
  const storySection = document.getElementById('por-dentro');
  const meter = document.querySelector('[data-meter]');
  const parallaxEls = [...document.querySelectorAll('[data-parallax]')];
  let ticking = false;

  const update = () => {
    ticking = false;
    const vh = window.innerHeight;
    const y = window.scrollY;

    const pastHero = y > hero.offsetHeight - 90;
    header.classList.toggle('is-scrolled', pastHero);
    header.classList.toggle('is-floating', y > 12 && !pastHero);

    if (reduceMotion) {
      words.forEach((w) => w.classList.add('on'));
      return;
    }

    // Hero: a tela se endireita e cresce enquanto o texto sai
    hero.style.setProperty('--hp', clamp(y / (vh * 0.85)).toFixed(4));

    // Manifesto: palavras acendem em sequência
    if (words.length) {
      const r = wordsEl.getBoundingClientRect();
      const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.3));
      const lit = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < lit));
    }

    // Barra de progresso da seção fixa
    if (meter && storySection) {
      const r = storySection.getBoundingClientRect();
      const p = clamp((vh * 0.5 - r.top) / (r.height - vh * 0.5));
      meter.style.setProperty('--sp', p.toFixed(4));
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
    syncStep();
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();

  /* ---------- Tabela de empenhos: alterna o filtro de fase ---------- */
  const table = document.querySelector('[data-table-demo]');
  if (table && !reduceMotion) {
    const phaseChip = table.querySelector('[data-phase]');
    const phaseLabel = phaseChip.querySelector('b');
    const rows = [...table.querySelectorAll('.td-row')];
    const phases = [
      { key: null, label: 'Todas' },
      { key: 'pago', label: 'Pago' },
      { key: 'liquidado', label: 'Liquidado' },
      { key: 'empenhado', label: 'Empenhado' },
    ];
    let i = 0;
    let timer;
    const next = () => {
      i = (i + 1) % phases.length;
      const ph = phases[i];
      phaseLabel.textContent = ph.label;
      phaseChip.classList.add('is-changing');
      setTimeout(() => phaseChip.classList.remove('is-changing'), 600);
      rows.forEach((r) => r.classList.toggle('is-dim', !!ph.key && r.dataset.f !== ph.key));
    };
    new IntersectionObserver(([e]) => {
      clearInterval(timer);
      if (e.isIntersecting) timer = setInterval(next, 2200);
    }, { threshold: 0.3 }).observe(table);
  }

  /* ---------- e-SIC: o pedido avança de etapa ---------- */
  const sic = document.querySelector('.sic-demo');
  if (sic && !reduceMotion) {
    const items = [...sic.querySelectorAll('.sd-step')];
    let n = 0;
    let timer;
    new IntersectionObserver(([e]) => {
      clearInterval(timer);
      if (!e.isIntersecting) return;
      timer = setInterval(() => {
        n = (n + 1) % (items.length + 1);
        items.forEach((it, idx) => it.classList.toggle('is-on', idx <= n - 1 || idx === 0));
      }, 1100);
    }, { threshold: 0.4 }).observe(sic);
  } else if (sic) {
    sic.querySelectorAll('.sd-step').forEach((it) => it.classList.add('is-on'));
  }

  /* ---------- Dúvidas: só uma pergunta aberta por vez ---------- */
  // O atributo name="faq" já faz isso nos navegadores atuais; este trecho cobre os demais.
  const faqItems = [...document.querySelectorAll('.faq details')];
  faqItems.forEach((d) => {
    d.addEventListener('toggle', () => {
      if (!d.open) return;
      faqItems.forEach((other) => { if (other !== d && other.open) other.open = false; });
    });
  });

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
