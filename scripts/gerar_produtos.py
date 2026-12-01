"""Gera uma página por produto em produtos/<slug>.html a partir de produtos_dados.py.

Uso: python scripts/gerar_produtos.py
As fotos (assets/produtos/) vêm de recortar_produtos.py.
"""
import html
import os
import sys
from urllib.parse import quote

from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
from produtos_dados import INSTAGRAM, PRODUTOS, WHATSAPP, WHATSAPP_EXIBICAO  # noqa: E402

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

ICONE_WHATS = (
    '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" '
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    '<path d="M3.5 20.5l1.3-4.4A8.5 8.5 0 1 1 8 19.3z"/>'
    '<path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.5-2-1.2-.9.8c-1-.5-1.8-1.3-2.3-2.3l.8-.9L11 8z"/></svg>'
)

ICONE_INSTA = (
    '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" '
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/>'
    '<path d="M17 7h.01"/></svg>'
)


def rodape(raiz=""):
    """Rodapé com os contatos (os mesmos da última página do catálogo)."""
    ola = quote("Olá! Vim pelo catálogo digital da Rede Caiçara.")
    return f"""  <footer class="footer">
    <div class="footer__inner">
      <div class="footer__brand">
        <img src="{raiz}assets/logo-caicara-branco.png" width="303" height="497" alt="Rede Caiçara">
        <p>Temos as soluções para os seus projetos.</p>
      </div>
      <div class="footer__col">
        <h2 class="footer__title">Fale com a gente</h2>
        <a class="footer__link" href="https://wa.me/{WHATSAPP}?text={ola}" target="_blank" rel="noopener">
          {ICONE_WHATS}
          WhatsApp {WHATSAPP_EXIBICAO}
        </a>
        <a class="footer__link" href="https://www.instagram.com/{INSTAGRAM}/" target="_blank" rel="noopener">
          {ICONE_INSTA}
          @{INSTAGRAM}
        </a>
      </div>
      <nav class="footer__col" aria-label="Rodapé">
        <h2 class="footer__title">Navegue</h2>
        <a class="footer__link" href="{raiz}catalogo.html">Catálogo completo</a>
        <a class="footer__link" href="{raiz}index.html#sistemas-titulo">Sistemas</a>
        <a class="footer__link" href="{raiz}index.html#servicos-titulo">Serviços</a>
        <a class="footer__link" href="{raiz}index.html#produtos-titulo">Produtos</a>
      </nav>
    </div>
    <p class="footer__copy">© 2026 Rede Caiçara. Imagens ilustrativas.</p>
  </footer>"""


def cor_de_fundo(caminho):
    """Cor do canto da foto: usada como fundo para a imagem não ficar com faixas."""
    with Image.open(caminho) as img:
        r, g, b = img.convert("RGB").getpixel((3, 3))
    return f"#{r:02x}{g:02x}{b:02x}"


def pagina(produto):
    e = html.escape
    nome = produto["nome"]
    mensagem = f"Olá! Vim pelo catálogo digital da Rede Caiçara e quero adquirir: {nome}."
    link_whats = f"https://wa.me/{WHATSAPP}?text={quote(mensagem)}"

    cartoes = []
    for n, (item, legenda, _pag, _recorte) in enumerate(produto["itens"], 1):
        arquivo = f"assets/produtos/{produto['slug']}-{n}.webp"
        with Image.open(os.path.join(RAIZ, arquivo)) as img:
            largura, altura = img.size
        fundo = cor_de_fundo(os.path.join(RAIZ, arquivo))
        desc = f'\n          <p class="item__desc">{e(legenda)}</p>' if legenda else ""
        cartoes.append(f"""        <li class="item">
          <div class="item__foto" style="background:{fundo}">
            <img src="../{arquivo}" width="{largura}" height="{altura}" alt="{e(item)}" loading="lazy">
          </div>
          <h2 class="item__nome">{e(item)}</h2>{desc}
        </li>""")

    return f"""<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{e(nome)} — Rede Caiçara</title>
  <meta name="description" content="{e(produto['resumo'])}">
  <meta name="theme-color" content="#004bda">
  <link rel="icon" href="../assets/logo-caicara.jpg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Saira:wght@400;500;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../assets/styles.css">
  <script src="../assets/animar.js"></script>
</head>
<body class="product">
  <header class="topbar">
    <a class="topbar__back" href="../index.html#produtos-titulo" aria-label="Voltar para a home">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M19 12H5M11 6l-6 6 6 6"/>
      </svg>
      <img src="../assets/logo-caicara-branco.png" width="303" height="497" alt="">
    </a>
    <p class="topbar__title">Produtos</p>
  </header>

  <main class="product__main">
    <h1 class="product__title">{e(nome)}</h1>
    <p class="product__lead">{e(produto['texto'])}</p>

    <ul class="items">
{chr(10).join(cartoes)}
    </ul>

    <p class="product__note">
      Imagens ilustrativas.
      <a href="../catalogo.html#p={produto['pagina']}">Ver no catálogo (página {produto['pagina']})</a>
    </p>
  </main>

{rodape("../")}

  <div class="cta">
    <a class="cta__btn" href="{link_whats}" target="_blank" rel="noopener">
      {ICONE_WHATS}
      Quero adquirir
    </a>
  </div>
</body>
</html>
"""


def atualizar_home():
    """Na home: liga cada produto à sua página e regrava o rodapé (entre os marcadores)."""
    caminho = os.path.join(RAIZ, "index.html")
    with open(caminho, encoding="utf-8") as f:
        home = f.read()
    for produto in PRODUTOS:
        titulo = f'<span class="row__title">{html.escape(produto["nome"])}</span>'
        fim = home.index(titulo)
        ini = home.rindex('<a class="row" href="', 0, fim) + len('<a class="row" href="')
        home = home[:ini] + f"produtos/{produto['slug']}.html" + home[home.index('"', ini):]
    ini, fim = "  <!-- rodape:inicio -->\n", "  <!-- rodape:fim -->"
    a, b = home.index(ini) + len(ini), home.index(fim)
    home = home[:a] + rodape() + "\n" + home[b:]
    with open(caminho, "w", encoding="utf-8", newline="\n") as f:
        f.write(home)


def main():
    destino = os.path.join(RAIZ, "produtos")
    os.makedirs(destino, exist_ok=True)
    for produto in PRODUTOS:
        with open(os.path.join(destino, f"{produto['slug']}.html"), "w", encoding="utf-8", newline="\n") as f:
            f.write(pagina(produto))
    atualizar_home()
    print(len(PRODUTOS), "páginas em produtos/ e home atualizada")


if __name__ == "__main__":
    main()
