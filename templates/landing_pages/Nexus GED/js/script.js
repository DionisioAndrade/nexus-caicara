/* =========================================================
   Nexus GED — Landing page
   ========================================================= */

// Número do WhatsApp da equipe: DDI + DDD + número, só dígitos. Troque pelo número real.
const WHATSAPP_NUMBER = '557196674143';

document.documentElement.classList.add('js');

document.addEventListener('DOMContentLoaded', () => {
  setupHeader();
  setupMobileMenu();
  setupActiveNav();
  setupReveal();
  setupDeviceScreens();
  setupTabs();
  drawSealQr();
  setupWhatsAppLinks();
  document.getElementById('ano').textContent = new Date().getFullYear();
});

/* ---------- Cabeçalho com sombra ao rolar ---------- */
function setupHeader() {
  const header = document.querySelector('.site-header');
  const update = () => header.classList.toggle('scrolled', window.scrollY > 8);
  update();
  window.addEventListener('scroll', update, { passive: true });
}

/* ---------- Menu móvel ---------- */
function setupMobileMenu() {
  const toggle = document.querySelector('.menu-toggle');
  const menu = document.getElementById('menu');

  const close = () => {
    menu.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Abrir menu');
  };

  toggle.addEventListener('click', () => {
    const open = !menu.classList.contains('open');
    menu.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  });

  menu.querySelectorAll('a').forEach((link) => link.addEventListener('click', close));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('open')) {
      close();
      toggle.focus();
    }
  });

  window.matchMedia('(min-width: 921px)').addEventListener('change', (e) => { if (e.matches) close(); });
}

/* ---------- Link ativo conforme a seção visível ---------- */
function setupActiveNav() {
  const links = [...document.querySelectorAll('.main-nav ul a')];
  const sections = links
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((link) =>
        link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`)
      );
    });
  }, { rootMargin: '-45% 0px -50% 0px' });

  sections.forEach((section) => observer.observe(section));
}

/* ---------- Animação de entrada ---------- */
function setupReveal() {
  const items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('visible'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  // Pequeno atraso em cascata para itens irmãos
  items.forEach((el) => {
    const siblings = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
    const index = siblings.indexOf(el);
    if (index > 0) el.style.transitionDelay = `${Math.min(index, 5) * 80}ms`;
    observer.observe(el);
  });
}

/* ---------- Telas encaixadas nas fotos dos aparelhos ----------
   Cada .device-screen tem:
   - data-size: tamanho em que a interface é desenhada (ex.: 1024x640)
   - data-quad: cantos da tela na foto, em % (superior esquerdo, superior direito,
     inferior direito, inferior esquerdo)
   A interface é projetada nesses quatro cantos com uma transformação matrix3d,
   então acompanha a perspectiva da foto em qualquer largura de tela. */
function setupDeviceScreens() {
  const screens = [...document.querySelectorAll('.device-screen[data-quad]')];
  if (!screens.length) return;

  // Álgebra de matrizes 3x3 para a projeção de 4 pontos
  const adj = (m) => [
    m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4],
    m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5],
    m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3],
  ];
  const mul = (a, b) => {
    const c = [];
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        c[3 * i + j] = a[3 * i] * b[j] + a[3 * i + 1] * b[3 + j] + a[3 * i + 2] * b[6 + j];
      }
    }
    return c;
  };
  const mulVec = (m, v) => [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ];
  const basis = (p) => {
    const m = [p[0][0], p[1][0], p[2][0], p[0][1], p[1][1], p[2][1], 1, 1, 1];
    const v = mulVec(adj(m), [p[3][0], p[3][1], 1]);
    return mul(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]);
  };

  const fit = (screen) => {
    const stage = screen.parentElement;
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    if (!W || !H) return; // painel oculto: calcula quando aparecer

    const [w, h] = screen.dataset.size.split('x').map(Number);
    const q = screen.dataset.quad.trim().split(/\s+/)
      .map((pair) => pair.split(',').map(Number))
      .map(([x, y]) => [x / 100 * W, y / 100 * H]);
    const [tl, tr, br, bl] = q;

    // Ordem: superior esquerdo, superior direito, inferior esquerdo, inferior direito
    const src = [[0, 0], [w, 0], [0, h], [w, h]];
    const dst = [tl, tr, bl, br];
    const t = mul(basis(dst), adj(basis(src)));
    for (let i = 0; i < 9; i++) t[i] /= t[8];

    screen.style.width = `${w}px`;
    screen.style.height = `${h}px`;
    screen.style.transform =
      `matrix3d(${t[0]},${t[3]},0,${t[6]},${t[1]},${t[4]},0,${t[7]},0,0,1,0,${t[2]},${t[5]},0,${t[8]})`;
    screen.classList.add('ready');
  };

  const observer = new ResizeObserver((entries) =>
    entries.forEach((entry) => fit(entry.target.querySelector('.device-screen')))
  );
  screens.forEach((screen) => {
    fit(screen);
    observer.observe(screen.parentElement);
  });
}

/* ---------- Abas de recursos (acessíveis por teclado) ---------- */
function setupTabs() {
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  if (!tabs.length) return;

  const select = (tab, focus = false) => {
    tabs.forEach((t) => {
      const selected = t === tab;
      t.setAttribute('aria-selected', String(selected));
      t.tabIndex = selected ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !selected;
    });
    if (focus) tab.focus();
    tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (e) => {
      let next = null;
      if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
      if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
      if (e.key === 'Home') next = tabs[0];
      if (e.key === 'End') next = tabs[tabs.length - 1];
      if (next) {
        e.preventDefault();
        select(next, true);
      }
    });
  });
}

/* ---------- QR Code ilustrativo do selo ----------
   Desenha um padrão com aparência de QR Code (apenas decorativo, não é lido por câmeras). */
function drawSealQr() {
  const svg = document.getElementById('seal-qr');
  if (!svg) return;

  const size = 25;
  const cells = [];
  let seed = 87;
  const random = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  const inFinder = (x, y) =>
    (x < 8 && y < 8) || (x > size - 9 && y < 8) || (x < 8 && y > size - 9);

  // Marcadores de canto
  [[0, 0], [size - 7, 0], [0, size - 7]].forEach(([fx, fy]) => {
    cells.push(`<rect x="${fx}" y="${fy}" width="7" height="1"/><rect x="${fx}" y="${fy + 6}" width="7" height="1"/>`);
    cells.push(`<rect x="${fx}" y="${fy + 1}" width="1" height="5"/><rect x="${fx + 6}" y="${fy + 1}" width="1" height="5"/>`);
    cells.push(`<rect x="${fx + 2}" y="${fy + 2}" width="3" height="3"/>`);
  });

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!inFinder(x, y) && random() > 0.52) cells.push(`<rect x="${x}" y="${y}" width="1" height="1"/>`);
    }
  }
  svg.innerHTML = cells.join('');
}

/* ---------- Links de WhatsApp ----------
   Todo elemento com data-whatsapp abre a conversa com a mensagem pronta. */
function setupWhatsAppLinks() {
  document.querySelectorAll('[data-whatsapp]').forEach((link) => {
    link.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(link.dataset.whatsapp)}`;
  });
}
