/* Nexus Painel Eletrônico · Landing page
   Rolagem nativa + IntersectionObserver + um único laço rAF para efeitos
   ligados à rolagem. Só transform/opacity são animados. */
(() => {
  'use strict';

  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const staticDeckQuery = window.matchMedia('(max-width: 960px), (prefers-reduced-motion: reduce)');
  let reduceMotion = reduceQuery.matches;
  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  /* ---------- Rolagem "manteiga": inércia suave na roda do mouse ----------
     Lenis só suaviza a roda/trackpad; o toque no celular continua nativo.
     Com movimento reduzido, a rolagem volta a ser a do navegador. */
  let lenis = null;
  const startSmoothScroll = () => {
    if (lenis || reduceMotion || typeof window.Lenis !== 'function') return;
    lenis = new window.Lenis({
      lerp: 0.07,
      wheelMultiplier: 0.95,
      smoothWheel: true,
      syncTouch: false,
      autoRaf: true,
      anchors: true, // usa o scroll-padding-top do CSS (altura do cabeçalho)
      stopInertiaOnNavigate: true,
      allowNestedScroll: true,
    });
  };
  const stopSmoothScroll = () => {
    if (!lenis) return;
    lenis.destroy();
    lenis = null;
  };
  startSmoothScroll();

  /* ---------- Ícones (Lucide, mesma biblioteca do sistema) ---------- */
  const renderIcons = () => {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
    }
  };
  renderIcons();
  window.addEventListener('load', renderIcons, { once: true });

  /* ---------- Entrada do hero ---------- */
  requestAnimationFrame(() => {
    requestAnimationFrame(() => document.body.classList.add('is-ready'));
  });

  /* ---------- Manifesto: quebra o texto em palavras ---------- */
  const wordsEl = document.querySelector('[data-words]');
  const words = [];
  if (wordsEl) {
    const splitNode = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(' '));
            } else {
              const span = document.createElement('span');
              span.className = 'w';
              span.textContent = part;
              frag.appendChild(span);
              words.push(span);
            }
          });
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          splitNode(child);
        }
      });
    };
    wordsEl.setAttribute('aria-label', wordsEl.textContent.replace(/\s+/g, ' ').trim());
    splitNode(wordsEl);
  }

  /* ---------- Revelações ao entrar na tela ---------- */
  const revealEls = [...document.querySelectorAll('[data-reveal], [data-panel]')];
  let revealObserver = null;
  if ('IntersectionObserver' in window && !reduceMotion) {
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- Contador das câmaras parceiras ---------- */
  const counters = [...document.querySelectorAll('[data-count-to]')];
  if (counters.length && 'IntersectionObserver' in window && !reduceMotion) {
    const runCount = (el) => {
      const target = parseInt(el.dataset.countTo, 10) || 0;
      const duration = 1300;
      let start = 0;
      const step = (now) => {
        if (!start) start = now;
        const p = clamp((now - start) / duration);
        el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const countObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        countObserver.unobserve(entry.target);
        runCount(entry.target);
      });
    }, { threshold: 0.6 });
    counters.forEach((el) => {
      el.textContent = '0';
      countObserver.observe(el);
    });
  }

  /* ---------- Painéis empilhados da sessão ---------- */
  const deckTrack = document.querySelector('[data-deck-track]');
  const panels = [...document.querySelectorAll('[data-panel]')];
  const deckCurrent = document.querySelector('[data-deck-current]');
  const deckBar = document.querySelector('[data-deck-bar]');
  const deckSection = document.querySelector('[data-deck]');
  let deckStatic = staticDeckQuery.matches;
  let lastCurrent = -1;

  const clearPanels = () => {
    panels.forEach((panel) => {
      panel.style.transform = '';
      panel.style.opacity = '';
      panel.style.visibility = '';
      panel.style.zIndex = '';
    });
  };

  const updateDeck = (vh) => {
    if (!deckTrack || !panels.length || deckStatic) return;
    const rect = deckTrack.getBoundingClientRect();
    const total = rect.height - vh;
    const progress = clamp(-rect.top / total);
    const n = panels.length;
    const s = progress * (n - 1);
    const a = Math.min(n - 1, Math.floor(s));
    const f = s - a;
    // Cada painel fica parado um trecho antes de sair: a troca acontece no fim do segmento.
    const eased = a >= n - 1 ? 0 : easeInOut(clamp((f - 0.3) / 0.7));
    const pos = a + eased;
    const stageH = panels[0].offsetHeight;

    panels.forEach((panel, i) => {
      const d = pos - i;
      let transform;
      let opacity = 1;
      let visible = true;

      if (d >= 0) {
        // Painel da frente sai subindo e tombando para trás.
        const t = clamp(d);
        const y = -t * (stageH * 1.15 + vh * 0.12);
        transform = `translate3d(0, ${y.toFixed(1)}px, 0) rotateX(${(t * 38).toFixed(2)}deg) scale(${(1 - t * 0.08).toFixed(4)})`;
        opacity = t > 0.82 ? clamp(1 - (t - 0.82) / 0.18) : 1;
        visible = t < 1;
      } else {
        // Próximos painéis aguardam atrás, menores, aparecendo pela borda de baixo.
        const k = -d;
        const y = Math.min(k, 3) * 30;
        const scale = 1 - Math.min(k, 3) * 0.05;
        transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
        opacity = k <= 2 ? 1 : clamp(3 - k);
        visible = k < 3;
      }

      panel.style.transform = transform;
      panel.style.opacity = opacity.toFixed(3);
      panel.style.visibility = visible ? 'visible' : 'hidden';
      panel.style.zIndex = String(n - i);
    });

    const current = Math.min(n - 1, Math.round(pos));
    if (current !== lastCurrent) {
      lastCurrent = current;
      if (deckCurrent) deckCurrent.textContent = String(current + 1).padStart(2, '0');
    }
    if (deckBar) deckBar.style.setProperty('--deck-p', progress.toFixed(4));
  };

  const setDeckMode = () => {
    deckStatic = staticDeckQuery.matches;
    if (deckStatic) {
      clearPanels();
      lastCurrent = -1;
    }
    if (deckSection) deckSection.classList.toggle('is-static', deckStatic);
  };

  /* ---------- Cabeçalho e CTA fixo no celular ---------- */
  const header = document.querySelector('[data-header]');
  const mobileCta = document.querySelector('[data-mobile-cta]');
  const mobileCtaLink = mobileCta && mobileCta.querySelector('a');
  const heroCta = document.querySelector('[data-hero-cta]');
  const finalSection = document.querySelector('[data-final]');
  let heroCtaVisible = true;
  let finalVisible = false;

  const updateMobileCta = () => {
    if (!mobileCta) return;
    const show = !heroCtaVisible && !finalVisible;
    mobileCta.classList.toggle('is-visible', show);
    if (mobileCtaLink) mobileCtaLink.tabIndex = show ? 0 : -1;
  };

  if ('IntersectionObserver' in window) {
    if (heroCta) {
      new IntersectionObserver(([entry]) => {
        heroCtaVisible = entry.isIntersecting;
        updateMobileCta();
      }).observe(heroCta);
    }
    if (finalSection) {
      new IntersectionObserver(([entry]) => {
        finalVisible = entry.isIntersecting;
        updateMobileCta();
      }, { threshold: 0.15 }).observe(finalSection);
    }
  }

  /* ---------- 3D: ponteiro (mouse) ---------- */
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const scene = document.querySelector('[data-scene]');
  const nautaSection = document.querySelector('[data-nauta]');
  const nautaHead = document.querySelector('[data-nauta-head]');
  const nautaFace = document.querySelector('[data-nauta-face]');
  const pointer = { x: 0, y: 0, cx: -1, cy: -1, active: false };
  let pointerTicking = false;

  const applyPointer = () => {
    pointerTicking = false;
    if (reduceMotion) return;
    const { x, y } = pointer;

    const hero = document.querySelector('[data-hero-stage]');
    if (hero) {
      hero.style.setProperty('--mx', x.toFixed(3));
      hero.style.setProperty('--my', y.toFixed(3));
    }

    // O Nauta acompanha o cursor com o rosto e inclina a cabeça.
    if (nautaHead && nautaFace && pointer.cx >= 0) {
      const r = nautaHead.getBoundingClientRect();
      if (r.bottom > 0 && r.top < window.innerHeight) {
        const dx = clamp((pointer.cx - (r.left + r.width / 2)) / (r.width * 1.4), -1, 1);
        const dy = clamp((pointer.cy - (r.top + r.height / 2)) / (r.height * 1.4), -1, 1);
        nautaFace.style.transform = `translate(${(dx * 16).toFixed(1)}px, ${(dy * 10).toFixed(1)}px)`;
        nautaHead.style.setProperty('--hy', `${(dx * 14).toFixed(2)}deg`);
        nautaHead.style.setProperty('--hx', `${(dy * -10).toFixed(2)}deg`);
      }
    }
    if (scene) scene.dataset.px = x.toFixed(3);
    onScroll();
  };

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    pointer.cx = e.clientX;
    pointer.cy = e.clientY;
    pointer.x = clamp((e.clientX / window.innerWidth) * 2 - 1, -1, 1);
    pointer.y = clamp((e.clientY / window.innerHeight) * 2 - 1, -1, 1);
    if (!pointerTicking) {
      pointerTicking = true;
      requestAnimationFrame(applyPointer);
    }
  }, { passive: true });

  /* ---------- 3D: inclinação dos cards ---------- */
  document.querySelectorAll('[data-tilt]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      if (reduceMotion || !finePointer.matches || e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      const strength = el.classList.contains('mini') ? 10 : 5;
      el.classList.add('is-tilting');
      el.style.setProperty('--ry', `${((px - 0.5) * strength).toFixed(2)}deg`);
      el.style.setProperty('--rx', `${((0.5 - py) * strength).toFixed(2)}deg`);
      el.style.setProperty('--lift', '-4px');
      el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
    });
    el.addEventListener('pointerleave', () => {
      el.classList.remove('is-tilting');
      ['--rx', '--ry', '--lift'].forEach((p) => el.style.removeProperty(p));
    });
  });

  /* ---------- Nauta: conversa de exemplo ---------- */
  const replies = {
    lei: {
      ask: 'Preciso redigir um projeto de lei.',
      answer: 'Posso montar a minuta com ementa, artigos e justificativa. Qual é a ideia central do projeto?',
    },
    indicacao: {
      ask: 'Quero preparar uma indicação ao Executivo.',
      answer: 'Vamos lá. Me conte a demanda e o local, que eu organizo o texto para encaminhar ao Executivo.',
    },
    requerimento: {
      ask: 'Como estruturo um requerimento de informações?',
      answer: 'Diga quais informações a câmara precisa e a qual órgão pedir. Eu estruturo o requerimento para você revisar.',
    },
    duvidas: {
      ask: 'Como libero uma pauta para votação?',
      answer: 'No controle da sessão, abra Votação e libere a pauta. Ela aparece na hora nos tablets dos vereadores.',
    },
  };
  const promptButtons = [...document.querySelectorAll('[data-prompt]')];
  const userText = document.querySelector('[data-chat-user-text]');
  const replyText = document.querySelector('[data-chat-reply]');
  const sceneWrap = document.querySelector('.nauta-scene');
  let chatTimers = [];

  const clearChat = () => {
    chatTimers.forEach((t) => clearTimeout(t));
    chatTimers = [];
  };

  const playPrompt = (key) => {
    const item = replies[key];
    if (!item || !userText || !replyText) return;
    clearChat();
    promptButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.prompt === key)));
    userText.textContent = item.ask;

    if (reduceMotion) {
      replyText.textContent = item.answer;
      return;
    }
    replyText.innerHTML = '<span class="typing" aria-label="Nauta está digitando"><span></span><span></span><span></span></span>';
    if (sceneWrap) sceneWrap.classList.add('is-talking');
    chatTimers.push(setTimeout(() => {
      replyText.textContent = '';
      let i = 0;
      const type = () => {
        i += 2;
        replyText.textContent = item.answer.slice(0, i);
        if (i < item.answer.length) {
          chatTimers.push(setTimeout(type, 18));
        } else if (sceneWrap) {
          sceneWrap.classList.remove('is-talking');
        }
      };
      type();
    }, 850));
  };
  promptButtons.forEach((b) => b.addEventListener('click', () => playPrompt(b.dataset.prompt)));

  /* ---------- Efeitos ligados à rolagem (um único rAF) ---------- */
  const heroStage = document.querySelector('[data-hero-stage]');
  const ticker = document.querySelector('.ticker');
  const parallaxEls = [...document.querySelectorAll('[data-parallax]')];
  let ticking = false;
  let vh = window.innerHeight;

  const update = () => {
    ticking = false;
    const y = window.scrollY;

    if (header) header.classList.toggle('is-scrolled', y > 24);

    updateDeck(vh);

    if (reduceMotion) return;

    // Hero: a demonstração endireita e cresce enquanto a pessoa rola.
    if (heroStage) {
      heroStage.style.setProperty('--p', clamp(y / (vh * 0.7)).toFixed(4));
    }

    // Faixa de módulos desliza nos dois sentidos.
    if (ticker) {
      const r = ticker.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh) {
        ticker.style.setProperty('--shift', ((vh - r.top) * 0.35).toFixed(1));
      }
    }

    // Manifesto: palavras acendem conforme o texto atravessa a tela.
    if (wordsEl && words.length) {
      const r = wordsEl.getBoundingClientRect();
      const progress = clamp((vh * 0.85 - r.top) / (vh * 0.3 + r.height));
      const lit = Math.round(progress * words.length);
      for (let i = 0; i < words.length; i++) words[i].classList.toggle('is-lit', i < lit);
    }

    // Cena do Nauta: gira levemente com a rolagem (e com o mouse, quando houver).
    if (scene && nautaSection) {
      const r = nautaSection.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh) {
        const prog = clamp((vh - r.top) / (vh + r.height));
        const px = parseFloat(scene.dataset.px) || 0;
        const amp = (window.innerWidth < 760 ? 0.35 : 1) * (nautaHead && nautaHead.classList.contains('has-3d') ? 0.4 : 1);
        scene.style.setProperty('--ry', (((prog - 0.5) * -22 + px * 10) * amp).toFixed(2));
        scene.style.setProperty('--rx', (((prog - 0.5) * 8 + pointer.y * -6) * amp).toFixed(2));
      }
    }

    // Camadas com deslocamento discreto (apenas elementos decorativos).
    parallaxEls.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const speed = parseFloat(el.dataset.parallax) || 0;
      const center = r.top + r.height / 2 - vh / 2;
      el.style.setProperty('--py', `${(center * -speed).toFixed(1)}px`);
    });
  };

  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => {
    vh = window.innerHeight;
    onScroll();
  }, { passive: true });

  const applyReduced = () => {
    reduceMotion = reduceQuery.matches;
    if (reduceMotion) stopSmoothScroll();
    else startSmoothScroll();
    if (reduceMotion) {
      if (heroStage) heroStage.style.setProperty('--p', '1');
      words.forEach((w) => w.classList.add('is-lit'));
      revealEls.forEach((el) => el.classList.add('is-in'));
    }
    setDeckMode();
    onScroll();
  };
  [reduceQuery, staticDeckQuery].forEach((q) => {
    if (typeof q.addEventListener === 'function') q.addEventListener('change', applyReduced);
  });
  applyReduced();

  /* =========================================================
     Nauta em 3D (Three.js)
     Modelo montado em código a partir das proporções do mascote
     (static/logos/nauta-light.svg). Se o WebGL ou a biblioteca não
     estiverem disponíveis, o SVG continua aparecendo no lugar.
     ========================================================= */
  const nautaCanvas = document.querySelector('[data-nauta-canvas]');
  const hasWebGL = (() => {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (e) {
      return false;
    }
  })();

  if (nautaCanvas && nautaHead && hasWebGL && 'IntersectionObserver' in window) {
    const loadObserver = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      loadObserver.disconnect();
      initNauta3D().catch((err) => console.warn('Nauta 3D indisponível; usando a versão em SVG.', err));
    }, { rootMargin: '600px 0px' });
    loadObserver.observe(nautaHead);
  }

  async function initNauta3D() {
    const THREE = await import('three');
    const { RoundedBoxGeometry } = await import('three/addons/geometries/RoundedBoxGeometry.js');
    const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');

    const renderer = new THREE.WebGLRenderer({ canvas: nautaCanvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;

    const scene3d = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene3d.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
    camera.position.set(0, -0.15, 11.6);
    camera.lookAt(0, -0.15, 0);

    scene3d.add(new THREE.HemisphereLight(0xffffff, 0xb9c3dd, 0.55));
    const key = new THREE.DirectionalLight(0xffffff, 1.5);
    key.position.set(-3.5, 4.5, 6);
    scene3d.add(key);
    const rim = new THREE.DirectionalLight(0xff9a9a, 0.7);
    rim.position.set(4, 1.5, -4);
    scene3d.add(rim);
    const fill = new THREE.DirectionalLight(0xa9bde8, 0.45);
    fill.position.set(3, -2.5, 4);
    scene3d.add(fill);

    /* ---------- utilidades ---------- */
    const roundedRect = (w, h, r) => {
      const s = new THREE.Shape();
      const x = -w / 2;
      const y = -h / 2;
      s.moveTo(x + r, y);
      s.lineTo(x + w - r, y);
      s.quadraticCurveTo(x + w, y, x + w, y + r);
      s.lineTo(x + w, y + h - r);
      s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      s.lineTo(x + r, y + h);
      s.quadraticCurveTo(x, y + h, x, y + h - r);
      s.lineTo(x, y + r);
      s.quadraticCurveTo(x, y, x + r, y);
      return s;
    };
    const radialTexture = (inner, outer) => {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const g = c.getContext('2d');
      const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0, inner);
      grad.addColorStop(1, outer);
      g.fillStyle = grad;
      g.fillRect(0, 0, 128, 128);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    /* ---------- texturas que reproduzem o SVG original ---------- */
    const canvasTexture = (w, h, paint) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      paint(c.getContext('2d'), w, h);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };
    // Ajusta as coordenadas UV de uma forma plana para 0..1 (o ShapeGeometry usa unidades do mundo).
    const fitUVs = (geo) => {
      geo.computeBoundingBox();
      const { min, max } = geo.boundingBox;
      const pos = geo.attributes.position;
      const uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        uv.setXY(i, (pos.getX(i) - min.x) / (max.x - min.x), (pos.getY(i) - min.y) / (max.y - min.y));
      }
      uv.needsUpdate = true;
      return geo;
    };
    // Gradiente da tela: #2A3A63 → #16213F → #0A1022, com centro no alto à esquerda.
    const screenTex = canvasTexture(512, 328, (g, w, h) => {
      const grad = g.createRadialGradient(w * 0.4, h * 0.3, 0, w * 0.4, h * 0.3, w * 0.9);
      grad.addColorStop(0, '#2A3A63');
      grad.addColorStop(0.55, '#16213F');
      grad.addColorStop(1, '#0A1022');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
    });
    // Reflexo do vidro: branco 30% no topo até transparente.
    const glossTex = canvasTexture(8, 128, (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, 'rgba(255,255,255,0.30)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
    });
    // Gradiente dos olhos: #FF7A7A no topo até #E8383F.
    const eyeTex = canvasTexture(8, 128, (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#FF7A7A');
      grad.addColorStop(1, '#E8383F');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
    });
    const blushTex = radialTexture('rgba(255,107,138,0.75)', 'rgba(255,107,138,0)');

    /* ---------- materiais ---------- */
    const shellMat = new THREE.MeshPhysicalMaterial({
      color: 0xf3f5fb, roughness: 0.36, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.28, sheen: 0.4, sheenColor: new THREE.Color(0xdde3f2),
    });
    const lipMat = new THREE.MeshPhysicalMaterial({ color: 0xd3d9e7, roughness: 0.5, clearcoat: 0.3, envMapIntensity: 0.6 });
    const screenBodyMat = new THREE.MeshStandardMaterial({ color: 0x0a1022, roughness: 0.7, envMapIntensity: 0.15 });
    const redMat = new THREE.MeshPhysicalMaterial({ color: 0xe8323f, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.18, envMapIntensity: 0.7 });

    // Tudo o que fica "dentro" da tela é recortado pelo formato dela (como o clipPath do SVG).
    const STENCIL = 1;
    const insideScreen = (mat) => {
      mat.stencilWrite = true;
      mat.stencilRef = STENCIL;
      mat.stencilFunc = THREE.EqualStencilFunc;
      mat.stencilFail = THREE.KeepStencilOp;
      mat.stencilZFail = THREE.KeepStencilOp;
      mat.stencilZPass = THREE.KeepStencilOp;
      return mat;
    };
    const screenFaceMat = new THREE.MeshBasicMaterial({ map: screenTex });
    screenFaceMat.stencilWrite = true;
    screenFaceMat.stencilRef = STENCIL;
    screenFaceMat.stencilFunc = THREE.AlwaysStencilFunc;
    screenFaceMat.stencilZPass = THREE.ReplaceStencilOp;

    // Olhos e boca são luz própria: material sem iluminação, sem reflexo do ambiente.
    const eyeMat = insideScreen(new THREE.MeshBasicMaterial({ map: eyeTex }));
    const mouthMat = insideScreen(new THREE.MeshBasicMaterial({ color: 0xff5c5c }));
    const mouthLineMat = insideScreen(new THREE.MeshBasicMaterial({ color: 0xffd2d2, transparent: true, opacity: 0.7 }));
    const highlightMat = insideScreen(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }));
    const dotMat = insideScreen(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 }));
    const blushMat = insideScreen(new THREE.MeshBasicMaterial({ map: blushTex, transparent: true, depthWrite: false, opacity: 0.55 }));
    const glossMat = insideScreen(new THREE.MeshBasicMaterial({ map: glossTex, transparent: true, depthWrite: false }));
    const sparkleMat = insideScreen(new THREE.MeshBasicMaterial({ map: radialTexture('rgba(255,255,255,0.9)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false, opacity: 0.35 }));

    /* ---------- modelo ---------- */
    const nauta = new THREE.Group();
    const bob = new THREE.Group();
    nauta.add(bob);
    scene3d.add(nauta);

    // Capacete: silhueta do SVG (324 × 290, cantos de 112) extrudada com borda macia.
    const shellGeo = new THREE.ExtrudeGeometry(roundedRect(2.7, 2.34, 0.86), {
      depth: 0.6, bevelEnabled: true, bevelThickness: 0.58, bevelSize: 0.27, bevelSegments: 18, curveSegments: 48,
    });
    shellGeo.center();
    shellGeo.computeBoundingBox();
    const front = shellGeo.boundingBox.max.z;
    bob.add(new THREE.Mesh(shellGeo, shellMat));

    // Aro onde a tela encaixa (268 × 175, cantos de 73).
    const lipGeo = new THREE.ExtrudeGeometry(roundedRect(2.68, 1.75, 0.73), {
      depth: 0.03, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3, curveSegments: 48,
    });
    const lip = new THREE.Mesh(lipGeo, lipMat);
    lip.position.z = front - 0.01;
    bob.add(lip);

    // Tela (256 × 163, cantos de 67): corpo levemente rebaixado + face com o gradiente do SVG.
    const screenShape = roundedRect(2.56, 1.626, 0.67);
    const screenBody = new THREE.Mesh(new THREE.ExtrudeGeometry(screenShape, {
      depth: 0.02, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 3, curveSegments: 48,
    }), screenBodyMat);
    screenBody.position.z = front + 0.02;
    bob.add(screenBody);
    const screenZ = front + 0.062;
    const screenFace = new THREE.Mesh(fitUVs(new THREE.ShapeGeometry(screenShape, 48)), screenFaceMat);
    screenFace.position.z = screenZ;
    screenFace.renderOrder = 1;
    bob.add(screenFace);

    // Rosto (olhos, boca, bochechas e halos) num grupo que acompanha o cursor, recortado pela tela.
    const face = new THREE.Group();
    face.position.z = screenZ;
    bob.add(face);
    const layer = (mesh, z, order) => {
      mesh.position.z = z;
      mesh.renderOrder = order;
      return mesh;
    };

    // Bochechas (elipses 56 × 30 em 96,176 e 274,176).
    [-0.9, 0.88].forEach((x) => {
      const blush = layer(new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.34), blushMat), 0.002, 2);
      blush.position.x = x;
      blush.position.y = -0.27;
      face.add(blush);
    });

    // Olhos (cápsulas 26,4 × 58,9) com halo neon atrás e reflexos brancos, como no SVG.
    const eyeGeo = new THREE.CapsuleGeometry(0.132, 0.325, 8, 20);
    const eyes = new THREE.Group();
    face.add(eyes);
    [-0.65, 0.63].forEach((x) => {
      const eye = new THREE.Group();
      eye.position.set(x, 0.18, 0);
      const ball = layer(new THREE.Mesh(eyeGeo, eyeMat), 0.03, 4);
      ball.scale.z = 0.22;
      eye.add(ball);
      const hl = layer(new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.18), highlightMat), 0.062, 5);
      hl.position.x = -0.04;
      hl.position.y = 0.115;
      eye.add(hl);
      const dot = layer(new THREE.Mesh(new THREE.CircleGeometry(0.026, 16), dotMat), 0.062, 5);
      dot.position.x = 0.06;
      dot.position.y = -0.17;
      eye.add(dot);
      eyes.add(eye);
    });

    // Boca: curva do SVG com o traço claro por dentro e halo neon.
    const mouthCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.254, -0.339, 0),
      new THREE.Vector3(-0.15, -0.432, 0),
      new THREE.Vector3(0.008, -0.461, 0),
      new THREE.Vector3(0.168, -0.432, 0),
      new THREE.Vector3(0.254, -0.339, 0),
    ]);
    const mouthLine = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.18, -0.38, 0),
      new THREE.Vector3(-0.06, -0.425, 0),
      new THREE.Vector3(0.08, -0.425, 0),
      new THREE.Vector3(0.18, -0.38, 0),
    ]);
    const mouth = new THREE.Group();
    mouth.position.y = -0.4;
    face.add(mouth);
    const mouthInner = new THREE.Group();
    mouthInner.position.y = 0.4;
    mouth.add(mouthInner);
    const tube = layer(new THREE.Mesh(new THREE.TubeGeometry(mouthCurve, 40, 0.06, 14, false), mouthMat), 0.03, 4);
    tube.scale.z = 0.4;
    mouthInner.add(tube);
    [mouthCurve.getPoint(0), mouthCurve.getPoint(1)].forEach((p) => {
      const cap = layer(new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), mouthMat), 0.03, 4);
      cap.position.x = p.x;
      cap.position.y = p.y;
      cap.scale.z = 0.4;
      mouthInner.add(cap);
    });
    mouthInner.add(layer(new THREE.Mesh(new THREE.TubeGeometry(mouthLine, 30, 0.015, 8, false), mouthLineMat), 0.058, 5));

    // Reflexo do vidro (fixo na tela, não acompanha o rosto).
    const glossShape = new THREE.Shape();
    const sx = (x) => (x - 186) / 100;
    const sy = (y) => -(y - 149) / 100;
    glossShape.moveTo(sx(66), sy(128));
    glossShape.bezierCurveTo(sx(74), sy(84), sx(116), sy(74), sx(186), sy(74));
    glossShape.bezierCurveTo(sx(240), sy(74), sx(280), sy(80), sx(300), sy(104));
    glossShape.bezierCurveTo(sx(252), sy(96), sx(186), sy(98), sx(136), sy(110));
    glossShape.bezierCurveTo(sx(102), sy(118), sx(80), sy(124), sx(66), sy(128));
    const gloss = layer(new THREE.Mesh(fitUVs(new THREE.ShapeGeometry(glossShape, 32)), glossMat), screenZ + 0.07, 6);
    bob.add(gloss);
    const sparkle = layer(new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.14), sparkleMat), screenZ + 0.071, 6);
    sparkle.position.set(sx(96), sy(94), sparkle.position.z);
    sparkle.rotation.z = THREE.MathUtils.degToRad(20);
    bob.add(sparkle);

    // Orelhas e queixo.
    const earGeo = new RoundedBoxGeometry(0.42, 0.9, 0.82, 6, 0.19);
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(earGeo, redMat);
      ear.position.set(side * 1.66, 0, -0.02);
      bob.add(ear);
    });
    const chin = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.17, 0.12, 4, 0.06), redMat);
    chin.position.set(0, -1.095, front + 0.01);
    bob.add(chin);

    /* ---------- tamanho ---------- */
    const resize = () => {
      const w = nautaCanvas.clientWidth;
      const h = nautaCanvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    if ('ResizeObserver' in window) new ResizeObserver(() => { resize(); requestRender(); }).observe(nautaCanvas);

    /* ---------- animação ---------- */
    const lerp = (a, b, t) => a + (b - a) * t;
    let running = false;
    let inView = true;
    let rafId = 0;
    let nextBlink = 2.5;
    const start = performance.now();

    const pose = (t) => {
      const animate = !reduceMotion;
      const hasMouse = pointer.cx >= 0 && finePointer.matches;
      let nx = 0;
      let ny = 0;
      if (hasMouse) {
        const r = nautaCanvas.getBoundingClientRect();
        nx = clamp((pointer.cx - (r.left + r.width / 2)) / (r.width * 0.9), -1, 1);
        ny = clamp((pointer.cy - (r.top + r.height / 2)) / (r.height * 0.9), -1, 1);
      }

      const yaw = animate ? (hasMouse ? nx * 0.45 : Math.sin(t * 0.5) * 0.3) : 0.3;
      const pitch = animate ? (hasMouse ? ny * 0.28 : Math.sin(t * 0.7) * 0.05) : 0.06;
      const k = animate ? 0.07 : 1;
      nauta.rotation.y = lerp(nauta.rotation.y, yaw, k);
      nauta.rotation.x = lerp(nauta.rotation.x, pitch, k);
      nauta.rotation.z = lerp(nauta.rotation.z, animate ? -nx * 0.05 : 0, k);
      bob.position.y = animate ? Math.sin(t * 1.4) * 0.09 : 0;

      face.position.x = lerp(face.position.x, animate && hasMouse ? nx * 0.12 : 0, k);
      face.position.y = lerp(face.position.y, animate && hasMouse ? -ny * 0.07 : 0, k);

      // Piscar de tempos em tempos.
      let eyeY = 1;
      if (animate) {
        if (t > nextBlink + 0.18) nextBlink = t + 2.6 + Math.random() * 3.2;
        const p = (t - nextBlink) / 0.18;
        if (p >= 0 && p <= 1) eyeY = 1 - Math.sin(p * Math.PI) * 0.9;
      }
      eyes.children.forEach((e) => { e.scale.y = eyeY; });

      // Falando: boca e brilho pulsam enquanto a resposta é digitada.
      const talking = animate && !!sceneWrap && sceneWrap.classList.contains('is-talking');
      mouth.scale.y = lerp(mouth.scale.y, talking ? 1 + Math.abs(Math.sin(t * 13)) * 0.7 : 1, 0.35);
      mouth.scale.x = lerp(mouth.scale.x, talking ? 1 - Math.abs(Math.sin(t * 13)) * 0.12 : 1, 0.35);
    };

    const renderOnce = () => {
      pose((performance.now() - start) / 1000);
      renderer.render(scene3d, camera);
    };
    const loop = () => {
      rafId = requestAnimationFrame(loop);
      renderOnce();
    };
    const setRunning = () => {
      const should = inView && !document.hidden && !reduceMotion;
      if (should && !running) {
        running = true;
        loop();
      } else if (!should && running) {
        running = false;
        cancelAnimationFrame(rafId);
      }
      if (!should) renderOnce();
    };
    function requestRender() {
      if (!running) renderOnce();
    }

    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      setRunning();
    }, { rootMargin: '100px 0px' }).observe(nautaCanvas);
    document.addEventListener('visibilitychange', setRunning);
    if (typeof reduceQuery.addEventListener === 'function') reduceQuery.addEventListener('change', setRunning);

    renderOnce();
    nautaHead.classList.add('has-3d');
    setRunning();
  }

  /* =========================================================
     Cubos da marca em 3D (Three.js)
     Cubos sólidos de bordas arredondadas, uma cor da Nexus por face.
     Cada seção usa um único canvas; as âncoras no HTML definem
     posição e tamanho de cada cubo.
     ========================================================= */
  const cubeFields = [...document.querySelectorAll('[data-cube-field]')];
  if (cubeFields.length && hasWebGL) {
    Promise.all([
      import('three'),
      import('three/addons/geometries/RoundedBoxGeometry.js'),
      import('three/addons/environments/RoomEnvironment.js'),
    ]).then(([THREE, { RoundedBoxGeometry }, { RoomEnvironment }]) => {
      const geometry = new RoundedBoxGeometry(1, 1, 1, 6, 0.17);
      // Ordem das faces: +x, -x, +y, -y, +z, -z.
      const brand = [0x406cb3, 0x1c9174, 0xffc645, 0x305186, 0xf1726b, 0x157a61];
      const palettes = [0, 1, 2, 3].map((shift) => brand.map((_, i) => brand[(i + shift) % brand.length]));
      cubeFields.forEach((field) => createCubeField(field));

      function createCubeField(field) {
        const canvas = field.querySelector('canvas');
        const anchors = [...field.querySelectorAll('[data-cube-anchor]')];
        if (!canvas || !anchors.length) return;

        const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.NoToneMapping;

        const scene = new THREE.Scene();
        const pmrem = new THREE.PMREMGenerator(renderer);
        scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
        scene.add(new THREE.HemisphereLight(0xffffff, 0xc3cbe0, 0.7));
        const key = new THREE.DirectionalLight(0xffffff, 1.3);
        key.position.set(-300, 500, 600);
        scene.add(key);
        const fill = new THREE.DirectionalLight(0xdfe6ff, 0.4);
        fill.position.set(400, -200, 300);
        scene.add(fill);

        const camera = new THREE.PerspectiveCamera(30, 1, 1, 6000);

        const cubes = anchors.map((anchor, i) => {
          const palette = palettes[(parseInt(anchor.dataset.cubePalette, 10) || 0) % palettes.length];
          const materials = palette.map((color) => new THREE.MeshPhysicalMaterial({
            color, roughness: 0.32, metalness: 0, clearcoat: 0.9, clearcoatRoughness: 0.18, envMapIntensity: 0.8,
          }));
          const mesh = new THREE.Mesh(geometry, materials);
          scene.add(mesh);
          return {
            mesh,
            anchor,
            k: parseFloat(anchor.dataset.cubeScroll) || 0,
            dir: i % 2 ? -1 : 1,
            phase: i * 1.7,
            base: new THREE.Euler(-0.45 + i * 0.3, 0.6 + i * 0.9, 0.1 * i),
            x: 0,
            y: 0,
            size: 0,
            mx: 0,
            my: 0,
          };
        });

        let w = 0;
        let h = 0;
        const layout = () => {
          const fr = field.getBoundingClientRect();
          w = Math.round(fr.width);
          h = Math.round(fr.height);
          if (!w || !h) return;
          renderer.setSize(w, h, false);
          camera.aspect = w / h;
          camera.position.set(0, 0, (h / 2) / Math.tan(THREE.MathUtils.degToRad(15)));
          camera.updateProjectionMatrix();
          cubes.forEach((c) => {
            const r = c.anchor.getBoundingClientRect();
            c.size = r.width;
            c.mesh.visible = r.width > 0;
            c.x = r.left - fr.left + r.width / 2 - w / 2;
            c.y = h / 2 - (r.top - fr.top + r.height / 2);
            // A diagonal de um cubo girando é maior que o lado: reduz para caber na âncora.
            c.mesh.scale.setScalar(r.width * 0.78);
          });
        };

        const start = performance.now();
        const draw = () => {
          if (!w || !h) return;
          const t = (performance.now() - start) / 1000;
          const animate = !reduceMotion;
          const fr = field.getBoundingClientRect();
          const centerOffset = fr.top + fr.height / 2 - window.innerHeight / 2;
          cubes.forEach((c) => {
            const hasMouse = animate && finePointer.matches && pointer.cx >= 0;
            c.mx = lerp(c.mx, hasMouse ? pointer.x : 0, 0.06);
            c.my = lerp(c.my, hasMouse ? pointer.y : 0, 0.06);
            const scrollTurn = animate ? window.scrollY * c.k * 0.006 : 0;
            c.mesh.rotation.set(
              c.base.x + (animate ? t * 0.22 * c.dir : 0) + c.my * 0.5,
              c.base.y + (animate ? t * 0.3 * c.dir : 0) + c.mx * 0.7 + scrollTurn,
              c.base.z,
            );
            const float = animate ? Math.sin(t * 0.9 + c.phase) * c.size * 0.06 : 0;
            const parallax = animate ? centerOffset * c.k * 0.4 : 0;
            c.mesh.position.set(c.x, c.y + float + parallax, 0);
          });
          renderer.render(scene, camera);
        };

        let running = false;
        let inView = true;
        let raf = 0;
        const loop = () => {
          raf = requestAnimationFrame(loop);
          draw();
        };
        const setRunning = () => {
          const should = inView && !document.hidden && !reduceMotion;
          if (should && !running) {
            running = true;
            loop();
          } else if (!should && running) {
            running = false;
            cancelAnimationFrame(raf);
          }
          if (!should) draw();
        };

        layout();
        draw();
        field.classList.add('is-ready');

        if ('ResizeObserver' in window) {
          new ResizeObserver(() => { layout(); if (!running) draw(); }).observe(field);
        }
        window.addEventListener('resize', () => { layout(); if (!running) draw(); }, { passive: true });
        new IntersectionObserver(([entry]) => {
          inView = entry.isIntersecting;
          setRunning();
        }, { rootMargin: '80px 0px' }).observe(field);
        document.addEventListener('visibilitychange', setRunning);
        if (typeof reduceQuery.addEventListener === 'function') reduceQuery.addEventListener('change', setRunning);
        setRunning();
      }
    }).catch((err) => console.warn('Cubos 3D indisponíveis.', err));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
})();
