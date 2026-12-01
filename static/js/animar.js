// Animação de entrada dos cards: cada um surge (sobe e aparece) quando entra na tela.
// Carregado no <head> para esconder os cards antes da primeira pintura, sem piscar.
(() => {
  const SELETOR = ".card, .tile, .row, .item";
  const semMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (semMovimento || !("IntersectionObserver" in window)) return; // sem animação: tudo visível

  document.documentElement.classList.add("js-anima");

  function iniciar() {
    const observador = new IntersectionObserver((entradas) => {
      // os que entram juntos surgem em sequência, um logo após o outro
      const chegando = entradas.filter((e) => e.isIntersecting);
      chegando.forEach((entrada, i) => {
        const el = entrada.target;
        el.style.setProperty("--atraso", `${Math.min(i, 8) * 70}ms`);
        el.classList.add("visivel");
        observador.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -5% 0px" });

    document.querySelectorAll(SELETOR).forEach((el) => observador.observe(el));
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
