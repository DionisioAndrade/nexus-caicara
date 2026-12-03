// Títulos e cartões surgem uma vez, ao entrar na área visível.
// Carregado no <head> para preparar a animação antes da primeira pintura.
(() => {
  const SELETOR = ".item, .inicio :is(.section__title, .tile, .row, .product-card)";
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
