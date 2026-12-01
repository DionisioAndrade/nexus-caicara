"""Recorta do PDF do catálogo a foto de cada item de produto.

Uso: python scripts/recortar_produtos.py "caminho/do/catalogo.pdf" [folha-de-conferencia.png]
Gera assets/produtos/<slug>-<n>.webp a partir dos recortes definidos em produtos_dados.py.
"""
import os
import sys

import pymupdf
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(__file__))
from produtos_dados import PRODUTOS  # noqa: E402

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LARGURA_PAGINA = 1240  # largura, em px, da página usada para medir os recortes


def main():
    pdf = pymupdf.open(sys.argv[1])
    destino = os.path.join(RAIZ, "assets", "produtos")
    os.makedirs(destino, exist_ok=True)
    miniaturas = []
    for produto in PRODUTOS:
        for n, (_nome, _legenda, pagina, (x0, y0, x1, y1)) in enumerate(produto["itens"], 1):
            folha = pdf[(pagina - 1) // 2]          # cada folha do PDF tem duas páginas
            r = folha.rect
            meia = r.width / 2
            origem = r.x0 + (meia if pagina % 2 == 0 else 0)
            k = meia / LARGURA_PAGINA
            recorte = pymupdf.Rect(origem + x0 * k, r.y0 + y0 * k, origem + x1 * k, r.y0 + y1 * k)
            zoom = min(4.0, 1000 / recorte.width)
            pm = folha.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), clip=recorte, alpha=False)
            img = Image.frombytes("RGB", (pm.width, pm.height), pm.samples)
            img.save(os.path.join(destino, f"{produto['slug']}-{n}.webp"), "WEBP", quality=84, method=6)
            miniaturas.append((f"{produto['slug'][:16]}-{n}", img))

    if len(sys.argv) > 2:  # folha de conferência dos recortes
        larg, colunas = 260, 7
        linhas = (len(miniaturas) + colunas - 1) // colunas
        folha = Image.new("RGB", (colunas * larg, linhas * 230), "#888")
        desenho = ImageDraw.Draw(folha)
        for i, (rotulo, img) in enumerate(miniaturas):
            mini = img.copy()
            mini.thumbnail((larg - 10, 200))
            x, y = (i % colunas) * larg + 5, (i // colunas) * 230 + 5
            folha.paste(mini, (x, y))
            desenho.text((x, y + 205), rotulo, fill="white")
        folha.save(sys.argv[2])
    print(len(miniaturas), "recortes")


if __name__ == "__main__":
    main()
