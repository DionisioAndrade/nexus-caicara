from .dados import INSTAGRAM, WHATSAPP, WHATSAPP_EXIBICAO


def contato(request):
    """Contatos da Rede Caiçara, disponíveis em todos os templates (rodapé, botão de compra)."""
    return {
        "contato": {
            "whatsapp": WHATSAPP,
            "whatsapp_exibicao": WHATSAPP_EXIBICAO,
            "instagram": INSTAGRAM,
        }
    }
