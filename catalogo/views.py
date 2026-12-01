from functools import lru_cache

from django.conf import settings
from django.http import Http404
from django.shortcuts import render
from PIL import Image

from .dados import PRODUTOS

PRODUTOS_POR_SLUG = {p["slug"]: p for p in PRODUTOS}


def home(request):
    return render(request, "catalogo/home.html")


def catalogo(request):
    """Visualizador do catálogo com virada de página (revista)."""
    return render(request, "catalogo/catalogo.html")


@lru_cache(maxsize=None)
def _dados_da_foto(caminho_static):
    """Tamanho da foto e cor do canto (usada como fundo, para a imagem não ficar com faixas)."""
    with Image.open(settings.BASE_DIR / "static" / caminho_static) as img:
        largura, altura = img.size
        r, g, b = img.convert("RGB").getpixel((3, 3))
    return largura, altura, f"#{r:02x}{g:02x}{b:02x}"


def produto(request, slug):
    dados = PRODUTOS_POR_SLUG.get(slug)
    if dados is None:
        raise Http404("Produto não encontrado")

    itens = []
    for n, (nome, legenda, _pagina, _recorte) in enumerate(dados["itens"], 1):
        foto = f"imgs/produtos/{slug}-{n}.webp"
        largura, altura, fundo = _dados_da_foto(foto)
        itens.append({"nome": nome, "legenda": legenda, "foto": foto,
                      "largura": largura, "altura": altura, "fundo": fundo})

    nome_produto = dados["nome"]
    return render(request, "catalogo/produto.html", {
        "produto": dados,
        "itens": itens,
        "mensagem": f"Olá! Vim pelo catálogo digital da Rede Caiçara e quero adquirir: {nome_produto}.",
    })
