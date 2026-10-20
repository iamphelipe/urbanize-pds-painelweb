from datetime import datetime
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    KeepTogether,
    ListFlowable,
    ListItem,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)


ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "reports"
OUT_PDF = OUT_DIR / "relatorio-seguranca-painel-web-urbanize.pdf"

BLUE = colors.HexColor("#2E74B5")
DARK_BLUE = colors.HexColor("#1F4D78")
INK = colors.HexColor("#0B2545")
MUTED = colors.HexColor("#555555")
LIGHT_BLUE = colors.HexColor("#E8EEF5")
LIGHT_GRAY = colors.HexColor("#F2F4F7")
AMBER_FILL = colors.HexColor("#FFF4CC")
BORDER = colors.HexColor("#DADCE0")


def styles():
    base = getSampleStyleSheet()
    return {
        "title": ParagraphStyle(
            "ReportTitle",
            parent=base["Title"],
            fontName="Helvetica-Bold",
            fontSize=22,
            leading=27,
            textColor=INK,
            alignment=TA_LEFT,
            spaceAfter=8,
        ),
        "subtitle": ParagraphStyle(
            "Subtitle",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=10,
            leading=14,
            textColor=MUTED,
            spaceAfter=14,
        ),
        "h1": ParagraphStyle(
            "Heading1",
            parent=base["Heading1"],
            fontName="Helvetica-Bold",
            fontSize=15,
            leading=19,
            textColor=BLUE,
            spaceBefore=15,
            spaceAfter=7,
        ),
        "h2": ParagraphStyle(
            "Heading2",
            parent=base["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=12,
            leading=15,
            textColor=BLUE,
            spaceBefore=10,
            spaceAfter=5,
        ),
        "body": ParagraphStyle(
            "Body",
            parent=base["BodyText"],
            fontName="Helvetica",
            fontSize=9.5,
            leading=13,
            textColor=colors.black,
            spaceAfter=6,
        ),
        "small": ParagraphStyle(
            "Small",
            parent=base["BodyText"],
            fontName="Helvetica",
            fontSize=8.5,
            leading=11,
            textColor=colors.black,
        ),
        "table": ParagraphStyle(
            "TableText",
            parent=base["BodyText"],
            fontName="Helvetica",
            fontSize=8,
            leading=10,
            textColor=colors.black,
        ),
        "table_bold": ParagraphStyle(
            "TableTextBold",
            parent=base["BodyText"],
            fontName="Helvetica-Bold",
            fontSize=8,
            leading=10,
            textColor=INK,
        ),
        "callout": ParagraphStyle(
            "Callout",
            parent=base["BodyText"],
            fontName="Helvetica",
            fontSize=9,
            leading=12,
            textColor=colors.black,
            spaceAfter=0,
        ),
        "footer": ParagraphStyle(
            "Footer",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=7,
            textColor=MUTED,
            alignment=TA_CENTER,
        ),
    }


S = styles()


def p(text, style="body"):
    return Paragraph(text, S[style])


def bullet_list(items):
    return ListFlowable(
        [ListItem(p(item), leftIndent=12) for item in items],
        bulletType="bullet",
        start="circle",
        leftIndent=18,
        bulletFontName="Helvetica",
        bulletFontSize=8,
        spaceAfter=8,
    )


def table(data, widths, header=True):
    converted = []
    for row_index, row in enumerate(data):
        converted.append([
            Paragraph(str(cell), S["table_bold" if row_index == 0 and header else "table"])
            for cell in row
        ])
    t = Table(converted, colWidths=[w * inch for w in widths], repeatRows=1 if header else 0)
    commands = [
        ("GRID", (0, 0), (-1, -1), 0.35, BORDER),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]
    if header:
        commands.append(("BACKGROUND", (0, 0), (-1, 0), LIGHT_GRAY))
    t.setStyle(TableStyle(commands))
    return t


def callout(title, text, fill=LIGHT_BLUE):
    t = Table(
        [[Paragraph(f"<b>{title}</b> {text}", S["callout"])]],
        colWidths=[6.5 * inch],
    )
    t.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), fill),
                ("BOX", (0, 0), (-1, -1), 0.35, BORDER),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
                ("TOPPADDING", (0, 0), (-1, -1), 7),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
            ]
        )
    )
    return KeepTogether([t, Spacer(1, 8)])


def footer(canvas, doc):
    canvas.saveState()
    canvas.setFont("Helvetica", 7)
    canvas.setFillColor(MUTED)
    canvas.drawCentredString(
        LETTER[0] / 2,
        0.45 * inch,
        f"Urbanize Painel Web - Relatorio de Seguranca | Pagina {doc.page}",
    )
    canvas.restoreState()


def build():
    OUT_DIR.mkdir(exist_ok=True)
    doc = SimpleDocTemplate(
        str(OUT_PDF),
        pagesize=LETTER,
        rightMargin=inch,
        leftMargin=inch,
        topMargin=inch,
        bottomMargin=inch,
        title="Relatorio de Seguranca - Painel Web Urbanize",
        author="Codex",
    )

    story = [
        p("Relatorio de Seguranca - Painel Web Urbanize", "title"),
        p(
            "Auditoria aplicada em Next.js App Router, API Routes, cookies HttpOnly, RBAC e validacao de entrada.",
            "subtitle",
        ),
        table(
            [
                ["Item", "Detalhe"],
                ["Projeto", "Urbanize - Painel Web"],
                ["Data", datetime.now().strftime("%d/%m/%Y")],
                ["Escopo", "src/middleware.ts, src/app/api/**, src/services/**, src/store/**, src/app/dashboard/**, package.json e package-lock.json"],
                ["Stack", "Next.js App Router, TypeScript, TailwindCSS, Zustand, TanStack Query e API Routes como proxy"],
                ["Perfis", "ADMIN, MANAGER, EXECUTOR e CITIZEN"],
            ],
            [1.45, 5.05],
        ),
        Spacer(1, 10),
        callout(
            "Resumo executivo:",
            "A base ja usava cookie HttpOnly para o JWT e nao armazenava token no navegador. Os principais riscos corrigidos foram autorizacao baseada em cookie de role, falta de validacao de origem em mutacoes, persistencia local de role no Zustand e validacao insuficiente nos proxies.",
        ),
        p("1. Estrutura atual do painel", "h1"),
        p(
            "O painel usa o App Router do Next.js. As telas protegidas ficam em src/app/dashboard, enquanto as API Routes em src/app/api fazem o papel de proxy autenticado para o backend Node.js/Express.",
        ),
        table(
            [
                ["Area", "Responsabilidade", "Estado apos auditoria"],
                ["src/middleware.ts", "Controle inicial de acesso a paginas do painel", "Protege /dashboard, bloqueia perfis fora do painel e aplica restricoes ADMIN/MANAGER."],
                ["src/app/api/**", "Proxy server-side para backend", "Rotas protegidas exigem token e mutacoes sensiveis validam origem e entrada."],
                ["src/services/**", "Cliente frontend para API Routes", "Mantem chamadas via /api; tipos de resposta foram ajustados onde necessario."],
                ["src/store/authStore.ts", "Estado client-side de usuario", "Nao persiste mais user/role no localStorage."],
                ["next.config.ts", "Configuracao global do Next.js", "Headers basicos de hardening adicionados."],
            ],
            [1.55, 2.2, 2.75],
        ),
        p("2. Estado de autenticacao e sessao", "h1"),
        bullet_list(
            [
                "O JWT continua sendo armazenado em cookie HttpOnly urbanize_token.",
                "O login agora bloqueia CITIZEN e EXECUTOR antes de criar cookies de sessao.",
                "/api/auth/me deixou de confiar apenas no cookie urbanize_role e passou a consultar o backend com Authorization Bearer.",
                "O logout limpa cookies e o estado local em memoria.",
                "O Zustand nao persiste mais dados de autenticacao no localStorage.",
            ]
        ),
        p("3. Controle de acesso por perfil", "h1"),
        table(
            [
                ["Perfil", "Acesso esperado", "Protecao aplicada"],
                ["ADMIN", "Dashboard, solicitacoes, mapa, usuarios e municipios", "Bloqueado em /dashboard/executors quando a tela e exclusiva do gestor."],
                ["MANAGER", "Dashboard, solicitacoes, mapa, usuarios do municipio e executores", "Bloqueado em /dashboard/municipalities."],
                ["CITIZEN", "Sem acesso ao painel web", "Bloqueado no login, middleware e /api/auth/me."],
                ["EXECUTOR", "Sem acesso ao painel web", "Bloqueado no login, middleware e /api/auth/me."],
            ],
            [1.1, 2.55, 2.85],
        ),
        p("4. API Routes e validacao", "h1"),
        p(
            "Foi criado o helper src/lib/apiSecurity.ts para padronizar token obrigatorio, resposta 401, validacao de origem e parse seguro de respostas do backend. Tambem foi criado src/validators/apiValidator.ts com schemas Zod para login, usuarios, municipios e alteracao de status de solicitacoes.",
        ),
        table(
            [
                ["Rota/Grupo", "Risco anterior", "Correcao aplicada"],
                ["auth/login", "Aceitava payload cru e criava cookie para perfil nao permitido", "Valida payload e limita sessao a ADMIN/MANAGER."],
                ["auth/me", "Confiava em urbanize_role", "Consulta backend usando Bearer token."],
                ["users/*", "Mutacoes sem origin check e payload cru", "Adicionado requireValidOrigin, requireAuthToken e Zod."],
                ["municipalities/*", "POST/PUT sem CSRF basico e validacao", "Valida origem, token, UUID e payload."],
                ["service-requests/*/status", "PATCH parcialmente protegido, sem validacao forte", "Valida origem, token, UUID, status e notes."],
                ["dashboard stats", "Risco de Bearer undefined em manager stats", "Token obrigatorio antes do proxy."],
            ],
            [1.55, 2.35, 2.6],
        ),
        PageBreak(),
        p("5. Vulnerabilidades e severidade", "h1"),
        table(
            [
                ["Severidade", "Achado", "Status"],
                ["Alta", "Role derivada de cookie auxiliar em /api/auth/me", "Corrigido."],
                ["Alta", "Login aceitava perfis fora do painel antes de criar sessao", "Corrigido."],
                ["Alta", "Mutacoes sem validacao de origem/CSRF basica", "Corrigido nas rotas analisadas."],
                ["Media", "Bearer undefined em algumas rotas proxy", "Corrigido."],
                ["Media", "Persistencia de user/role em localStorage via Zustand", "Corrigido."],
                ["Media", "Falta de bloqueio por rota exclusiva no middleware", "Corrigido."],
                ["Media", "Payloads de mutacoes sem validacao server-side no proxy", "Corrigido com Zod."],
                ["Baixa", "Montagem direta de URL de imagem", "Mitigado com validacao de path relativo seguro."],
                ["Baixa", "Ausencia de headers basicos", "Corrigido em next.config.ts."],
                ["Media", "npm audit: PostCSS via Next.js", "Pendente de fix estavel; npm sugere downgrade inseguro."],
            ],
            [1.0, 3.85, 1.65],
        ),
        p("6. Arquivos modificados pela auditoria", "h1"),
        bullet_list(
            [
                "next.config.ts: headers de seguranca globais.",
                "src/middleware.ts: regras de acesso por perfil e Cache-Control no-store para dashboard.",
                "src/lib/validateOrigin.ts e src/lib/apiSecurity.ts: hardening de origem, token e respostas do proxy.",
                "src/validators/apiValidator.ts: schemas Zod para entradas sensiveis.",
                "src/app/api/**: token obrigatorio, origin check, validacao de entrada e respostas mais seguras.",
                "src/store/authStore.ts: remocao da persistencia em localStorage.",
                "src/app/dashboard/layout.tsx: hidratacao de usuario via /api/auth/me validado.",
                "src/app/dashboard/requests/[id]/page.tsx: sanitizacao de URLs de imagens.",
                "src/services/serviceRequestService.ts, src/services/userService.ts e tipos relacionados: ajustes de tipagem.",
            ]
        ),
        callout(
            "Observacao de autoria:",
            "package.json, package-lock.json e src/app/dashboard/executors/page.tsx ja estavam modificados antes desta auditoria e foram preservados.",
            AMBER_FILL,
        ),
        p("7. Validacoes executadas", "h1"),
        table(
            [
                ["Comando", "Resultado"],
                ["npm audit --json", "Encontrou 2 vulnerabilidades moderadas relacionadas a postcss via next."],
                ["npm view next version", "Versao estavel mais recente consultada: 16.2.7."],
                ["npx tsc --noEmit", "Passou apos ajustes de tipagem."],
                ["npm run build", "Passou com sucesso; exigiu rede para baixar fontes do next/font."],
                ["npm run lint", "Ainda falha por problemas preexistentes de lint em paginas/componentes nao relacionados diretamente ao hardening."],
            ],
            [1.8, 4.7],
        ),
        p("8. Pendencias e recomendacoes", "h1"),
        bullet_list(
            [
                "Resolver erros de lint preexistentes: setState em useEffect e usos de any no dashboard.",
                "Adicionar CSP em etapa separada, testando scripts, imagens e fontes para evitar quebra de runtime.",
                "Confirmar se IDs do backend sao UUID. Se forem CUID/nanoid, ajustar uuidSchema.",
                "Garantir no backend que MANAGER so manipule CITIZEN/EXECUTOR do proprio municipalityId.",
                "Avaliar estrategia de CSRF mais forte, como token double-submit ou nonce de sessao, se houver alto risco operacional.",
                "Acompanhar release do Next.js que corrija o PostCSS embutido sem downgrade.",
            ]
        ),
        p("9. Checklist final", "h1"),
        table(
            [
                ["Controle", "Estado"],
                ["JWT fora do localStorage/sessionStorage", "OK"],
                ["Cookie HttpOnly para urbanize_token", "OK"],
                ["Logout limpa cookies e estado local", "OK"],
                ["Zustand sem persistencia sensivel", "OK"],
                ["CITIZEN/EXECUTOR bloqueados do painel", "OK"],
                ["ADMIN/MANAGER com rotas exclusivas protegidas", "OK"],
                ["API Routes protegidas com Bearer token", "OK"],
                ["Mutacoes com validacao de origem", "OK"],
                ["Payloads sensiveis validados com Zod", "OK"],
                ["dangerouslySetInnerHTML ausente", "OK"],
                ["Headers basicos de seguranca", "OK"],
                ["CSP completa", "Recomendado em proxima etapa"],
                ["Vulnerabilidade PostCSS via Next", "Monitorar update seguro"],
            ],
            [4.7, 1.8],
        ),
        p("10. Conclusao", "h1"),
        p(
            "O painel ficou mais robusto contra manipulacao de role no navegador, requisicoes cross-site em mutacoes, payloads malformados e vazamento de dados de sessao no cliente. A autorizacao critica continua devendo ser reforcada no backend, especialmente no recorte multi-tenant por municipalityId, mas o frontend/proxy agora reduz significativamente a superficie de ataque e falha de configuracao.",
        ),
    ]

    doc.build(story, onFirstPage=footer, onLaterPages=footer)
    print(OUT_PDF)


if __name__ == "__main__":
    build()
