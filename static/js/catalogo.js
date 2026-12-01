// Visualizador do catálogo com virada de página estilo revista.
(() => {
  const TOTAL = 16;
  const DURACAO = 700;
  // As pastas das páginas e dos sons vêm do HTML (data-paginas / data-sons no #livro).
  const src = (i) => `${livro.dataset.paginas}pagina-${String(i + 1).padStart(2, "0")}.webp`;

  const livro = document.getElementById("livro");
  const esq = livro.querySelector(".sheet--left img");
  const dir = livro.querySelector(".sheet--right img");
  const btnAnt = document.getElementById("anterior");
  const btnProx = document.getElementById("proxima");
  const btnModo = document.getElementById("modo");
  const contador = document.getElementById("contador");

  const cabeDupla = matchMedia("(min-width: 900px) and (min-aspect-ratio: 5/4)");
  const mobile = matchMedia("(max-width: 767px), (pointer: coarse)");
  const semMovimento = matchMedia("(prefers-reduced-motion: reduce)");

  let pagina = 0;        // índice (base 0) da página visível mais à esquerda
  let dupla = false;
  let animando = false;

  const passo = () => (dupla ? 2 : 1);

  // Zoom por botões (PC). No celular o zoom é o gesto de pinça.
  const leitor = document.querySelector(".reader");
  const btnMenos = document.getElementById("zoom-menos");
  const btnMais = document.getElementById("zoom-mais");
  const zoomValor = document.getElementById("zoom-valor");
  const NIVEIS = [1, 1.5, 2, 3];
  let nivel = 0;
  let arrastou = false;

  function aplicarZoom(novo) {
    nivel = Math.max(0, Math.min(NIVEIS.length - 1, novo));
    // mantém o mesmo ponto no centro da tela ao trocar de nível
    const cx = (leitor.scrollLeft + leitor.clientWidth / 2) / leitor.scrollWidth;
    const cy = (leitor.scrollTop + leitor.clientHeight / 2) / leitor.scrollHeight;
    livro.style.setProperty("--zoom", NIVEIS[nivel]);
    leitor.classList.toggle("reader--zoom", nivel > 0);
    leitor.scrollLeft = cx * leitor.scrollWidth - leitor.clientWidth / 2;
    leitor.scrollTop = cy * leitor.scrollHeight - leitor.clientHeight / 2;
    zoomValor.textContent = `${Math.round(NIVEIS[nivel] * 100)}%`;
    btnMenos.disabled = nivel === 0;
    btnMais.disabled = nivel === NIVEIS.length - 1;
  }

  // Som de papel virando: quatro gravações de virada, sorteadas a cada página.
  const ARQUIVOS_SOM = [1, 2, 3, 4].map((n) => `${livro.dataset.sons}virar-pagina-${n}.mp3`);
  const baixados = ARQUIVOS_SOM.map((url) =>
    fetch(url).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null));
  const sons = [];
  let ultimoSom = -1;
  let decodificando = null;
  let semChaveSilenciosa = false;

  // iPhone/iPad antigos (sem audioSession): o som da página fica mudo com a chave lateral
  // no silencioso. Um <audio> mudo tocando em laço faz o sistema tratar tudo como mídia.
  function ignorarChaveSilenciosa() {
    if (semChaveSilenciosa || navigator.audioSession) return;
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent)
      || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (!apple) return;
    semChaveSilenciosa = true;
    try {
      const taxa = 8000;
      const n = taxa / 2; // meio segundo de silêncio, 8 bits mono
      const wav = new DataView(new ArrayBuffer(44 + n));
      const texto = (pos, t) => [...t].forEach((c, i) => wav.setUint8(pos + i, c.charCodeAt(0)));
      texto(0, "RIFF"); wav.setUint32(4, 36 + n, true); texto(8, "WAVEfmt ");
      wav.setUint32(16, 16, true); wav.setUint16(20, 1, true); wav.setUint16(22, 1, true);
      wav.setUint32(24, taxa, true); wav.setUint32(28, taxa, true);
      wav.setUint16(32, 1, true); wav.setUint16(34, 8, true);
      texto(36, "data"); wav.setUint32(40, n, true);
      for (let i = 0; i < n; i++) wav.setUint8(44 + i, 128);
      const mudo = new Audio(URL.createObjectURL(new Blob([wav], { type: "audio/wav" })));
      mudo.loop = true;
      mudo.setAttribute("playsinline", "");
      mudo.play().catch(() => { semChaveSilenciosa = false; }); // tenta de novo no próximo gesto
    } catch { /* segue sem o truque */ }
  }
  let audio = null;

  function decodificar(ctx, dados) {
    // forma com callbacks: funciona também em Safari antigo
    return new Promise((ok, erro) => ctx.decodeAudioData(dados, ok, erro));
  }

  function obterAudio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audio) {
      audio = new AC();
      audio.addEventListener("statechange", () => {
        if (audio.state === "running") btnAtivarSom.hidden = true;
      });
      // iPhone: sem isto o som fica mudo quando a chave lateral está no silencioso
      try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* ignora */ }
      decodificando = Promise.all(baixados.map((pedido) => pedido
        .then((dados) => (dados ? decodificar(audio, dados) : null))
        .then((buffer) => { if (buffer) sons.push(buffer); })
        .catch(() => {})));
    }
    return audio;
  }

  // Celulares só liberam áudio depois de um gesto. Destrava no primeiro toque/tecla
  // que o navegador aceitar, para o som já estar pronto quando a página virar.
  function destravarAudio() {
    try {
      const ctx = obterAudio();
      if (!ctx) return;
      ignorarChaveSilenciosa();
      if (ctx.state !== "running") ctx.resume().catch(() => {});
      const mudo = ctx.createBufferSource();
      mudo.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      mudo.connect(ctx.destination);
      mudo.start(0);
    } catch { /* áudio indisponível */ }
  }
  for (const tipo of ["pointerdown", "pointerup", "touchstart", "touchend", "click", "keydown"]) {
    document.addEventListener(tipo, destravarAudio, { capture: true, passive: true });
  }

  function tocarVirada() {
    try {
      const ctx = obterAudio();
      if (!ctx) return;
      if (ctx.state === "running") { tocarPapel(); return; }
      // ainda travado: tenta liberar e toca só se liberar a tempo de acompanhar a virada
      const pedido = performance.now();
      ctx.resume().then(() => {
        if (performance.now() - pedido < 350) tocarPapel();
      }).catch(() => {});
      // o navegador não aceitou o gesto: oferece um toque para ativar
      setTimeout(() => { if (ctx.state !== "running") btnAtivarSom.hidden = false; }, 450);
    } catch { /* áudio indisponível */ }
  }

  // Aviso que só aparece quando o navegador bloqueou o som (some assim que liberar).
  const btnAtivarSom = document.getElementById("ativar-som");
  btnAtivarSom.addEventListener("click", () => {
    const ctx = obterAudio();
    if (!ctx) { btnAtivarSom.hidden = true; return; }
    ctx.resume().then(() => {
      btnAtivarSom.hidden = true;
      tocarPapel();
    }).catch(() => {});
  });

  function tocarPapel() {
    try {
      if (!sons.length) {
        // arquivos ainda decodificando: toca assim que ficarem prontos, se ainda fizer sentido
        const pedido = performance.now();
        if (decodificando) decodificando.then(() => {
          if (sons.length && performance.now() - pedido < 350) tocarPapel();
        });
        return;
      }
      let i = Math.floor(Math.random() * sons.length);
      if (sons.length > 1 && i === ultimoSom) i = (i + 1) % sons.length; // não repete o mesmo em seguida
      ultimoSom = i;
      const fonte = audio.createBufferSource();
      fonte.buffer = sons[i];
      const ganho = audio.createGain();
      ganho.gain.value = 0.8;
      fonte.connect(ganho).connect(audio.destination);
      fonte.start();
    } catch { /* áudio indisponível: segue sem som */ }
  }

  function definir(img, i) {
    img.src = src(i);
    img.alt = `Página ${i + 1} do catálogo`;
  }

  function desenhar() {
    livro.dataset.mode = dupla ? "double" : "single";
    if (dupla) {
      definir(esq, pagina);
      definir(dir, pagina + 1);
      contador.textContent = `Páginas ${pagina + 1}–${pagina + 2} de ${TOTAL}`;
    } else {
      definir(dir, pagina);
      contador.textContent = `Página ${pagina + 1} de ${TOTAL}`;
    }
    btnAnt.disabled = pagina <= 0;
    btnProx.disabled = pagina + passo() >= TOTAL;
    btnModo.setAttribute("aria-pressed", String(dupla));
    // deixa as vizinhas em cache para a virada não piscar
    for (const i of [pagina - 2, pagina - 1, pagina + 1, pagina + 2, pagina + 3]) {
      if (i >= 0 && i < TOTAL) new Image().src = src(i);
    }
  }

  function face(i, classe) {
    const el = document.createElement("div");
    el.className = `leaf__face ${classe}`;
    const img = new Image();
    img.src = src(i);
    img.alt = "";
    el.append(img);
    return { el, pronto: img.decode().catch(() => {}) };
  }

  async function virar(sentido) {
    if (animando) return;
    const alvo = pagina + sentido * passo();
    if (alvo < 0 || alvo >= TOTAL) return;

    tocarVirada();

    if (semMovimento.matches) {
      pagina = alvo;
      desenhar();
      return;
    }

    animando = true;
    const folha = document.createElement("div");
    const frente = sentido > 0;
    let quadros;
    let aoTerminar;
    let preparar;

    if (dupla) {
      // a folha gira 180° em torno da lombada
      folha.className = `leaf ${frente ? "leaf--right" : "leaf--left"}`;
      const f = face(frente ? pagina + 1 : pagina, "leaf__front");
      const v = face(frente ? alvo : alvo + 1, "leaf__back");
      folha.append(f.el, v.el);
      await Promise.all([f.pronto, v.pronto]);
      preparar = () => definir(frente ? dir : esq, frente ? alvo + 1 : alvo);
      quadros = [
        { transform: "rotateY(0deg)" },
        { transform: `rotateY(${frente ? -180 : 180}deg)` },
      ];
      aoTerminar = () => definir(frente ? esq : dir, frente ? alvo : alvo + 1);
    } else {
      // página única: a folha levanta pela borda esquerda
      folha.className = "leaf leaf--single";
      const f = face(frente ? pagina : alvo, "leaf__front");
      folha.append(f.el);
      await f.pronto;
      preparar = () => { if (frente) definir(dir, alvo); };
      const aberta = { transform: "rotateY(0deg)" };
      const virada = { transform: "rotateY(-100deg)" };
      quadros = frente ? [aberta, virada] : [virada, aberta];
      aoTerminar = () => { if (!frente) definir(dir, alvo); };
    }

    const sombra = document.createElement("div");
    sombra.className = "leaf__shade";
    folha.append(sombra);
    livro.append(folha);
    if (!frente && !dupla) folha.style.transform = "rotateY(-100deg)";
    preparar();

    const opcoes = { duration: DURACAO, easing: "cubic-bezier(.45,.05,.3,1)" };
    sombra.animate([{ opacity: 0 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], opcoes);
    const anim = folha.animate(quadros, { ...opcoes, fill: "forwards" });
    try { await anim.finished; } catch { /* cancelada */ }

    pagina = alvo;
    aoTerminar();
    desenhar();
    await Promise.all([esq, dir].map((img) => (img.src ? img.decode().catch(() => {}) : null)));
    folha.remove();
    animando = false;
  }

  function irPara(i) {
    if (animando) return;
    pagina = Math.max(0, Math.min(TOTAL - passo(), i - (i % passo())));
    desenhar();
  }

  function ajustarModo() {
    btnModo.hidden = !cabeDupla.matches;
    // padrão: página dupla no PC, página simples no celular
    dupla = cabeDupla.matches;
    irPara(pagina);
  }

  // Controles
  btnAnt.addEventListener("click", () => virar(-1));
  btnProx.addEventListener("click", () => virar(1));
  btnModo.addEventListener("click", () => {
    if (animando) return;
    dupla = !dupla;
    irPara(pagina);
  });
  cabeDupla.addEventListener("change", ajustarModo);

  btnMenos.addEventListener("click", () => aplicarZoom(nivel - 1));
  btnMais.addEventListener("click", () => aplicarZoom(nivel + 1));
  mobile.addEventListener("change", () => { if (mobile.matches) aplicarZoom(0); });

  // com zoom, arrastar com o mouse move a página
  let pega = null;
  leitor.addEventListener("pointerdown", (e) => {
    if (nivel === 0 || e.pointerType !== "mouse" || e.button !== 0) return;
    pega = { x: e.clientX, y: e.clientY, sl: leitor.scrollLeft, st: leitor.scrollTop };
    arrastou = false;
  });
  window.addEventListener("pointermove", (e) => {
    if (!pega) return;
    const dx = e.clientX - pega.x;
    const dy = e.clientY - pega.y;
    if (!arrastou && Math.hypot(dx, dy) < 5) return;
    arrastou = true;
    leitor.classList.add("reader--arrastando");
    leitor.scrollLeft = pega.sl - dx;
    leitor.scrollTop = pega.st - dy;
  });
  window.addEventListener("pointerup", () => {
    pega = null;
    leitor.classList.remove("reader--arrastando");
  });

  livro.addEventListener("click", (e) => {
    if (mobile.matches) return; // no celular, só o arrastar vira a página
    if (arrastou) { arrastou = false; return; } // foi um arrasto de zoom, não um clique
    const r = livro.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    virar(x < (dupla ? 0.5 : 0.3) ? -1 : 1);
  });

  document.addEventListener("keydown", (e) => {
    switch (e.key) {
      case "ArrowRight": case "PageDown": virar(1); break;
      case "ArrowLeft": case "PageUp": virar(-1); break;
      case "+": case "=": aplicarZoom(nivel + 1); break;
      case "-": aplicarZoom(nivel - 1); break;
      case "0": aplicarZoom(0); break;
      case "Home": irPara(0); break;
      case "End": irPara(TOTAL - 1); break;
      default: return;
    }
    e.preventDefault();
  });

  // Deslizar no celular (ignora quando a pessoa está com zoom de pinça)
  let toque = null;
  const area = document.querySelector(".reader");
  area.addEventListener("touchstart", (e) => {
    toque = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  area.addEventListener("touchend", (e) => {
    if (!toque || (window.visualViewport && visualViewport.scale > 1.01)) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - toque.x;
    const dy = t.clientY - toque.y;
    toque = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) virar(dx < 0 ? 1 : -1);
  }, { passive: true });

  // Com zoom de pinça ativo, devolve ao navegador o arrasto (para mover a página ampliada).
  if (window.visualViewport) {
    visualViewport.addEventListener("resize", () => {
      document.body.classList.toggle("com-pinca", visualViewport.scale > 1.01);
    });
  }

  // catalogo.html#p=13 abre direto na página 13
  const pedida = /p=(\d+)/.exec(location.hash);
  if (pedida) pagina = Math.max(0, Math.min(TOTAL - 1, Number(pedida[1]) - 1));

  ajustarModo();
  desenhar();
  aplicarZoom(0);
})();
