# Dados do site: contatos e produtos.
# Os produtos foram lidos do catálogo (o PDF não tem camada de texto: transcrição manual).
# As fotos ficam em static/imgs/produtos/<slug>-<n>.webp e são geradas por scripts/recortar_produtos.py.
# Cada item: (nome, legenda do catálogo, página do catálogo, recorte x0,y0,x1,y1 na página de 1240x1754 px)
WHATSAPP = "557196674143"          # +55 71 9667-4143
WHATSAPP_EXIBICAO = "(71) 9667-4143"
INSTAGRAM = "redecaicara.oficial"

PRODUTOS = [
    {
        "slug": "kits-vereador", "nome": "Kits Vereador", "pagina": 3,
        "resumo": "Carteira funcional, carteira de couro, quadro, chaveiro, agenda, mochila e outros personalizados.",
        "texto": "Conjunto de itens personalizados para o mandato do vereador: identificação funcional, peças em couro legítimo e material de mesa, produzidos com o nome, o brasão e as cores da sua câmara.",
        "itens": [
            ("Carteira de identidade funcional", "Produto personalizado", 3, (60, 185, 430, 445)),
            ("Carteira de couro legítimo", "Produto personalizado", 3, (480, 205, 765, 445)),
            ("Quadro individual", "Personalizado com foto", 3, (800, 160, 1200, 450)),
            ("Chaveiro personalizado", "Couro legítimo", 3, (90, 580, 340, 800)),
            ("Agenda, caneta em ouro e marca página", "Produtos personalizados", 3, (450, 550, 790, 800)),
            ("Risque rabisque", "Produto personalizado", 3, (870, 560, 1180, 790)),
            ("Mochila e bolsa personalizadas", "Couro legítimo", 3, (80, 1300, 400, 1530)),
        ],
    },
    {
        "slug": "kits-camara", "nome": "Kits Câmara", "pagina": 4,
        "resumo": "Fardamento, galeria parlamentar, prisma de mesa, placas de sinalização e tapete capacho.",
        "texto": "Itens para identificar e padronizar a câmara municipal: uniforme dos servidores, galeria dos parlamentares, identificação de mesa, sinalização dos ambientes e tapete com o brasão da casa.",
        "itens": [
            ("Fardamento do servidor", "Produto personalizado", 4, (80, 150, 370, 450)),
            ("Quadro / galeria parlamentar", "Estrutura personalizada", 4, (390, 140, 830, 450)),
            ("Prisma de mesa", "Produto personalizado em inox ou acrílico, impressão UV/baixo relevo, com suporte para tablet", 4, (870, 230, 1200, 445)),
            ("Placas de sinalização", "Produto personalizado, bilíngue e em braile", 4, (90, 550, 360, 780)),
            ("Tapete capacho", "Produto personalizado", 4, (860, 590, 1180, 760)),
        ],
    },
    {
        "slug": "letreiros-e-brasoes-em-inox", "nome": "Letreiros e Brasões em Inox", "pagina": 4,
        "resumo": "Letreiros, brasões, quadros espelhados e corrimão em inox.",
        "texto": "Peças em aço inox para fachadas e áreas internas: letreiro com o nome da instituição, brasão do município, quadros espelhados e corrimãos. O brasão é entregue com instalação inclusa.",
        "itens": [
            ("Letreiro em inox", "", 4, (40, 930, 820, 1200)),
            ("Brasão inox personalizado", "Produto personalizado e instalação inclusa", 4, (880, 908, 1160, 1150)),
            ("Quadro em inox e espelhado", "Produto personalizado", 4, (500, 530, 720, 790)),
            ("Corrimão em inox", "", 4, (20, 1240, 360, 1510)),
        ],
    },
    {
        "slug": "honrarias-e-placas", "nome": "Honrarias e Placas", "pagina": 5,
        "resumo": "Títulos de cidadão, moções, medalhas, comendas e placas de inauguração.",
        "texto": "Peças para homenagens e solenidades: título de cidadão, moção, placa de homenagem, medalha e comenda, além de placas de inauguração em inox ou alumínio fundido, com instalação inclusa.",
        "itens": [
            ("Produtos para honraria", "Título de cidadão e/ou moção, placa de homenagem, medalha ou comenda", 5, (60, 180, 380, 410)),
            ("Placa de inauguração", "Inox ou alumínio (fundido), instalação inclusa", 5, (430, 550, 810, 790)),
        ],
    },
    {
        "slug": "bandeiras-e-itens-de-mesa", "nome": "Bandeiras e Itens de Mesa", "pagina": 5,
        "resumo": "Bandeiras do município, do estado e do Brasil; xícaras, jarras e copos personalizados.",
        "texto": "Bandeiras personalizadas do município, do estado e do Brasil, e conjunto de mesa com xícara, pires, jarra e copos gravados com a identidade da instituição.",
        "itens": [
            ("Bandeiras personalizadas", "Município, estado e Brasil", 5, (460, 110, 790, 410)),
            ("Xícara, pires, jarra e copos", "Personalizados conforme a preferência", 5, (890, 130, 1210, 400)),
        ],
    },
    {
        "slug": "microfones-e-som", "nome": "Microfones e Som", "pagina": 5,
        "resumo": "Microfone parlamentar, caixas de som, mesas e microfones.",
        "texto": "Equipamentos de áudio para plenários e eventos: microfone parlamentar de mesa, com instalação e manutenção, e equipamentos de som como mesa, caixas e microfones.",
        "itens": [
            ("Microfone parlamentar", "Instalação e manutenção", 5, (940, 510, 1160, 800)),
            ("Equipamentos de som", "Mesa, caixa de som, microfones...", 15, (70, 880, 370, 1150)),
        ],
    },
    {
        "slug": "cadeiras-executivas", "nome": "Cadeiras Executivas", "pagina": 5,
        "resumo": "Cadeiras ergonômicas, presidente e outras.",
        "texto": "Cadeiras para gabinetes, plenário e áreas administrativas, em modelos ergonômicos, cadeira presidente e outros.",
        "itens": [
            ("Cadeiras executivas", "Ergonômicas, cadeira presidente, entre outras...", 5, (60, 930, 360, 1190)),
        ],
    },
    {
        "slug": "cozinha-e-climatizacao", "nome": "Cozinha e Climatização", "pagina": 5,
        "resumo": "Kit completo para cozinha, ar-condicionado e climatizadores.",
        "texto": "Equipamentos para a copa e para o conforto térmico dos ambientes: kit completo para cozinha, instalação e manutenção de refrigeração convencional e industrial, e climatizadores de ar.",
        "itens": [
            ("Kit completo para cozinha", "Eletrodomésticos, carrinho hotelaria, entre outros...", 5, (60, 520, 390, 800)),
            ("Refrigeração e climatização", "Instalação e manutenção de refrigeração convencional e industrial (VRF ou VRV)", 5, (420, 920, 810, 1190)),
            ("Climatizador de ar", "Econômico e eficaz", 5, (950, 930, 1180, 1190)),
        ],
    },
    {
        "slug": "informatica-e-escritorio", "nome": "Informática e Escritório", "pagina": 4,
        "resumo": "Notebooks, periféricos, impressoras, papel, pranchetas e agendas.",
        "texto": "Materiais e serviços de informática e materiais de escritório para o dia a dia da instituição, do notebook ao papel A4.",
        "itens": [
            ("Materiais e serviços de informática", "Notebook, mouse, pendrives, HDs, fones, teclados, impressoras, monitores, antivírus, entre outros", 4, (420, 1290, 800, 1520)),
            ("Materiais de escritório", "Suporte de caneta, papel A4, prancheta, caneta, agenda, entre outros", 4, (870, 1270, 1220, 1530)),
        ],
    },
    {
        "slug": "cameras-e-controle-de-acesso", "nome": "Câmeras e Controle de Acesso", "pagina": 2,
        "resumo": "Câmeras, alarmes, ponto eletrônico, catracas faciais, fechaduras e drones.",
        "texto": "Equipamentos de segurança eletrônica e controle de acesso para prédios públicos e empresas, vários deles com instalação inclusa.",
        "itens": [
            ("Câmeras de segurança", "Instalação inclusa", 2, (120, 670, 390, 860)),
            ("Ponto eletrônico", "Controle de acesso de servidores", 2, (530, 710, 730, 860)),
            ("Central de alarme", "Instalação inclusa", 2, (900, 670, 1100, 860)),
            ("Drone de segurança", "Vigilância fortificada para eventos", 2, (110, 990, 410, 1140)),
            ("Catraca de acesso facial", "Controle a ambientes restritos", 2, (430, 920, 810, 1150)),
            ("Fechadura eletrônica", "Instalação inclusa", 2, (920, 960, 1130, 1140)),
        ],
    },
    {
        "slug": "calendarios-e-brindes", "nome": "Calendários e Brindes", "pagina": 3,
        "resumo": "Calendário de mesa, squeezes, bottons, adesivos e prendedores de gravata.",
        "texto": "Brindes e itens de identificação personalizados com o brasão e a marca da instituição.",
        "itens": [
            ("Calendário de mesa", "Produto personalizado", 3, (470, 910, 760, 1160)),
            ("Squeeze personalizado", "Produto personalizado", 3, (520, 1280, 710, 1530)),
            ("Botton Brasão República", "Produto personalizado", 3, (60, 940, 350, 1160)),
            ("Adesivo Poder Legislativo", "Produto personalizado", 3, (850, 980, 1190, 1150)),
            ("Prendedor de gravata", "Produto personalizado", 3, (900, 1330, 1160, 1510)),
        ],
    },
    {
        "slug": "iluminacao-natalina", "nome": "Iluminação Natalina", "pagina": 5,
        "resumo": "Decoração luminosa para praças, prédios e avenidas.",
        "texto": "Decoração natalina com iluminação para praças, árvores, prédios e avenidas.",
        "itens": [
            ("Iluminação natalina", "", 5, (30, 1300, 1210, 1660)),
        ],
    },
]
