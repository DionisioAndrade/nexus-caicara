from functools import lru_cache

from django.conf import settings
from django.http import Http404
from django.shortcuts import render
from PIL import Image

from .dados import PRODUTOS

PRODUTOS_POR_SLUG = {p["slug"]: p for p in PRODUTOS}


def home(request):
    produtos = [
        {**produto, **_foto_produto(produto["slug"], 1)}
        for produto in PRODUTOS
    ]
    return render(request, "catalogo/home.html", {"produtos": produtos})


def catalogo(request):
    """Visualizador do catálogo com virada de página (revista)."""
    return render(request, "catalogo/catalogo.html")


@lru_cache(maxsize=None)
def _foto_produto(slug, numero):
    nome = f"{slug}-{numero}"
    foto = f"imgs/produtos/{nome}.webp"
    mascara = f"imgs/produtos/mascaras/{nome}.png"
    pasta_static = settings.BASE_DIR / "static"
    with Image.open(pasta_static / foto) as img:
        largura, altura = img.size
    return {
        "foto": foto, "largura": largura, "altura": altura,
        "mascara": mascara if (pasta_static / mascara).is_file() else None,
    }


def produto(request, slug):
    dados = PRODUTOS_POR_SLUG.get(slug)
    if dados is None:
        raise Http404("Produto não encontrado")

    itens = []
    for n, (nome, legenda, _pagina, _recorte) in enumerate(dados["itens"], 1):
        itens.append({"nome": nome, "legenda": legenda, **_foto_produto(slug, n)})

    nome_produto = dados["nome"]
    return render(request, "catalogo/produto.html", {
        "produto": dados,
        "itens": itens,
        "pagina_catalogo": f"imgs/catalogo/pagina-{dados['pagina']:02d}.webp",
        "mensagem": f"Olá! Vim pelo catálogo digital da Rede Caiçara e quero adquirir: {nome_produto}.",
    })
