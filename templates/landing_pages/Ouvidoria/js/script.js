/* =========================================================
   Ouvidoria — Landing page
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
  // seções sem link no menu limpam o destaque
  document.querySelectorAll('[data-hero], #manifesto, #como-funciona, #contato').forEach((s) => sectionObserver.observe(s));

  /* ---------- Números do hero contam até o valor ---------- */
  if (!reduceMotion) {
    document.querySelectorAll('[data-count]').forEach((el, i) => {
      const end = Number(el.dataset.count);
      const start = performance.now() + 900 + i * 150;
      const dur = 1200;
      el.textContent = '0';
      const tick = (now) => {
        const p = clamp((now - start) / dur);
        el.textContent = String(Math.round(end * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  /* ---------- Cartão do hero: o assunto da manifestação vai mudando ---------- */
  const typeCycle = document.querySelector('[data-type-cycle]');
  if (typeCycle && !reduceMotion) {
    const types = ['Sugestão', 'Elogio', 'Reclamação', 'Pedido de Informação', 'Denúncia', 'Solicitação'];
    let t = 0;
    setInterval(() => {
      if (document.hidden) return;
      t = (t + 1) % types.length;
      typeCycle.classList.add('is-swapping');
      setTimeout(() => {
        typeCycle.textContent = types[t];
        typeCycle.classList.remove('is-swapping');
      }, 250);
    }, 2200);
  }

  /* ---------- Faixa: duplica para o loop contínuo ---------- */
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

  /* ---------- Scrollytelling: troca de tela e enquadramento ---------- */
  const SHOT_W = 1440;
  const VIEW_H = SHOT_W * (10 / 16); // altura visível com zoom 1 (janela 16:10)
  const steps = [...document.querySelectorAll('.step')];

  // Posiciona a captura para mostrar a região (x, y) com zoom z, sem sair da imagem.
  // Os percentuais de translate se referem ao tamanho da própria imagem.
  const frameTo = (img, step) => {
    const h = Number(img.getAttribute('height'));
    const z = Number(step.dataset.z);
    const x = clamp(Number(step.dataset.x), 0, SHOT_W - SHOT_W / z);
    const y = clamp(Number(step.dataset.y), 0, Math.max(0, h - VIEW_H / z));
    img.style.setProperty('--tx', `${(-x * z / SHOT_W) * 100}%`);
    img.style.setProperty('--ty', `${(-y * z / h) * 100}%`);
    img.style.setProperty('--z', z);
  };

  // No celular cada etapa mostra o próprio recorte, em blocos verticais
  steps.forEach((step) => {
    const img = step.querySelector('.step-media img');
    if (img) frameTo(img, step);
  });
  if (mobileQuery.matches) steps.forEach((s) => s.classList.add('reveal'));

  const frame = document.querySelector('[data-frame]');
  const layers = [...document.querySelectorAll('[data-viewport] img[data-layer]')];
  const overlays = [...document.querySelectorAll('[data-overlay]')];
  const progressItems = [...document.querySelectorAll('.story-progress li')];
  const frameUrl = document.querySelector('[data-frame-url]');
  const focusTag = document.querySelector('[data-focus-tag]');
  const subjectItems = [...document.querySelectorAll('.ov-subjects li')];
  let currentStep = -1;
  let currentLayer = null;
  let tagTimer;
  let subjectTimer;

  const setStep = (index) => {
    if (index === currentStep || !frame) return;
    currentStep = index;
    const step = steps[index];
    const layerName = step.dataset.layer;

    layers.forEach((img) => {
      const on = img.dataset.layer === layerName;
      if (on && layerName !== currentLayer) {
        // a tela que entra já chega enquadrada e aparece com fade
        img.classList.add('no-anim');
        frameTo(img, step);
        void img.offsetWidth;
        img.classList.remove('no-anim');
      } else if (on) {
        frameTo(img, step);
      }
      img.classList.toggle('is-on', on);
    });
    currentLayer = layerName;

    frame.style.setProperty('--r', `${step.dataset.r}deg`);
    overlays.forEach((o) => o.classList.toggle('is-on', Number(o.dataset.overlay) === index));
    progressItems.forEach((li, i) => li.classList.toggle('is-active', i === index));
    steps.forEach((s, i) => s.classList.toggle('is-active', i === index));
    if (frameUrl) frameUrl.textContent = step.dataset.url;

    // lista de assuntos: destaca um item por vez enquanto a etapa está ativa
    clearInterval(subjectTimer);
    subjectItems.forEach((li) => li.classList.remove('is-hot'));
    if (index === 3 && !reduceMotion) {
      let s = 0;
      subjectTimer = setInterval(() => {
        subjectItems.forEach((li, i) => li.classList.toggle('is-hot', i === s));
        s = (s + 1) % subjectItems.length;
      }, 700);
    }

    if (focusTag) {
      focusTag.classList.add('is-swapping');
      clearTimeout(tagTimer);
      tagTimer = setTimeout(() => {
        focusTag.textContent = step.dataset.tag;
        focusTag.classList.remove('is-swapping');
      }, reduceMotion ? 0 : 300);
    }
  };

  // Etapa ativa: a última cujo topo já passou de pouco mais da metade da tela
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
      el.style.translate = `0 ${offset.toFixed(1)}px`;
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

  /* ---------- Manifestações: com ou sem identificação ---------- */
  const modeRoot = document.querySelector('[data-mode-root]');
  const modeSwitch = document.querySelector('.mode-switch');
  const modeNote = document.querySelector('[data-mode-note]');
  if (modeRoot && modeSwitch) {
    const notes = {
      identificado: 'A resposta volta por telefone ou e-mail.',
      anonimo: 'Sem nome nem contato. A manifestação chega, mas não há resposta por telefone ou e-mail.',
    };
    const buttons = [...modeSwitch.querySelectorAll('.mode-btn')];
    const setMode = (mode) => {
      modeRoot.dataset.mode = mode;
      modeSwitch.dataset.active = mode;
      buttons.forEach((b) => {
        const on = b.dataset.mode === mode;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      if (modeNote) {
        modeNote.classList.add('is-swapping');
        setTimeout(() => {
          modeNote.textContent = notes[mode];
          modeNote.classList.remove('is-swapping');
        }, reduceMotion ? 0 : 220);
      }
    };
    buttons.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
    // setas do teclado alternam entre as duas opções
    modeSwitch.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const i = buttons.indexOf(document.activeElement);
      if (i < 0) return;
      const next = buttons[(i + 1) % buttons.length];
      next.focus();
      setMode(next.dataset.mode);
    });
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
