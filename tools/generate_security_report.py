from datetime import datetime
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor


ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "reports"
OUT_DOCX = OUT_DIR / "relatorio-seguranca-painel-web-urbanize.docx"


BLUE = "2E74B5"
DARK_BLUE = "1F4D78"
LIGHT_BLUE = "E8EEF5"
LIGHT_GRAY = "F2F4F7"
GREEN = "2E7D32"
AMBER = "7A5A00"
RED = "9B1C1C"


def set_cell_shading(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = tc_pr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        tc_pr.append(shd)
    shd.set(qn("w:fill"), fill)


def set_cell_text(cell, text, bold=False, color=None):
    cell.text = ""
    paragraph = cell.paragraphs[0]
    paragraph.alignment = WD_ALIGN_PARAGRAPH.LEFT
    run = paragraph.add_run(text)
    run.bold = bold
    run.font.size = Pt(9)
    if color:
        run.font.color.rgb = RGBColor.from_string(color)
    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER


def style_table(table, header_fill=LIGHT_GRAY):
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    for row_index, row in enumerate(table.rows):
        for cell in row.cells:
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            for paragraph in cell.paragraphs:
                paragraph.paragraph_format.space_after = Pt(2)
                paragraph.paragraph_format.line_spacing = 1.1
            if row_index == 0:
                set_cell_shading(cell, header_fill)
                for paragraph in cell.paragraphs:
                    for run in paragraph.runs:
                        run.bold = True
                        run.font.color.rgb = RGBColor.from_string("0B2545")


def add_heading(doc, text, level=1):
    paragraph = doc.add_heading(text, level=level)
    for run in paragraph.runs:
        run.font.color.rgb = RGBColor.from_string(BLUE if level < 3 else DARK_BLUE)
    return paragraph


def add_body(doc, text):
    paragraph = doc.add_paragraph(text)
    paragraph.paragraph_format.space_after = Pt(6)
    paragraph.paragraph_format.line_spacing = 1.1
    return paragraph


def add_bullet(doc, text):
    paragraph = doc.add_paragraph(style="List Bullet")
    paragraph.paragraph_format.space_after = Pt(4)
    paragraph.paragraph_format.line_spacing = 1.1
    paragraph.add_run(text)


def add_callout(doc, title, text, fill=LIGHT_BLUE):
    table = doc.add_table(rows=1, cols=1)
    table.autofit = False
    table.columns[0].width = Inches(6.5)
    cell = table.cell(0, 0)
    set_cell_shading(cell, fill)
    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
    paragraph = cell.paragraphs[0]
    paragraph.paragraph_format.space_after = Pt(3)
    title_run = paragraph.add_run(title + " ")
    title_run.bold = True
    title_run.font.color.rgb = RGBColor.from_string(DARK_BLUE)
    title_run.font.size = Pt(10)
    body_run = paragraph.add_run(text)
    body_run.font.size = Pt(10)
    doc.add_paragraph()


def add_key_value_table(doc, rows):
    table = doc.add_table(rows=1, cols=2)
    table.autofit = False
    table.columns[0].width = Inches(1.75)
    table.columns[1].width = Inches(4.75)
    set_cell_text(table.rows[0].cells[0], "Item", bold=True)
    set_cell_text(table.rows[0].cells[1], "Detalhe", bold=True)
    for label, value in rows:
        cells = table.add_row().cells
        set_cell_text(cells[0], label, bold=True, color=DARK_BLUE)
        set_cell_text(cells[1], value)
    style_table(table)
    doc.add_paragraph()
    return table


def add_matrix_table(doc, headers, rows, widths=None):
    table = doc.add_table(rows=1, cols=len(headers))
    table.autofit = False
    if widths:
        for column, width in zip(table.columns, widths):
            column.width = Inches(width)
    for cell, header in zip(table.rows[0].cells, headers):
        set_cell_text(cell, header, bold=True)
    for row in rows:
        cells = table.add_row().cells
        for cell, value in zip(cells, row):
            set_cell_text(cell, value)
    style_table(table)
    doc.add_paragraph()
    return table


def configure_document(doc):
    section = doc.sections[0]
    section.top_margin = Inches(1)
    section.bottom_margin = Inches(1)
    section.left_margin = Inches(1)
    section.right_margin = Inches(1)

    styles = doc.styles
    normal = styles["Normal"]
    normal.font.name = "Calibri"
    normal.font.size = Pt(11)
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.line_spacing = 1.1

    for style_name, size, color, before, after in [
        ("Heading 1", 16, BLUE, 16, 8),
        ("Heading 2", 13, BLUE, 12, 6),
        ("Heading 3", 12, DARK_BLUE, 8, 4),
    ]:
        style = styles[style_name]
        style.font.name = "Calibri"
        style.font.size = Pt(size)
        style.font.color.rgb = RGBColor.from_string(color)
        style.paragraph_format.space_before = Pt(before)
        style.paragraph_format.space_after = Pt(after)

    footer = section.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    run = footer.add_run("Urbanize Painel Web - Relatorio de Seguranca")
    run.font.size = Pt(8)
    run.font.color.rgb = RGBColor.from_string("555555")


def build_report():
    OUT_DIR.mkdir(exist_ok=True)
    doc = Document()
    configure_document(doc)

    title = doc.add_paragraph()
    title.paragraph_format.space_after = Pt(3)
    title_run = title.add_run("Relatorio de Seguranca - Painel Web Urbanize")
    title_run.font.size = Pt(24)
    title_run.font.bold = True
    title_run.font.color.rgb = RGBColor.from_string("0B2545")

    subtitle = doc.add_paragraph()
    subtitle.paragraph_format.space_after = Pt(12)
    run = subtitle.add_run(
        "Auditoria aplicada em Next.js App Router, API Routes, cookies HttpOnly, RBAC e validacao de entrada."
    )
    run.font.size = Pt(11)
    run.font.color.rgb = RGBColor.from_string("555555")

    add_key_value_table(
        doc,
        [
            ("Projeto", "Urbanize - Painel Web"),
            ("Data", datetime.now().strftime("%d/%m/%Y")),
            ("Escopo", "src/middleware.ts, src/app/api/**, src/services/**, src/store/**, src/app/dashboard/**, package.json e package-lock.json"),
            ("Stack", "Next.js App Router, TypeScript, TailwindCSS, Zustand, TanStack Query e API Routes como proxy"),
            ("Perfis", "ADMIN, MANAGER, EXECUTOR e CITIZEN"),
        ],
    )

    add_callout(
        doc,
        "Resumo executivo:",
        "A base ja usava cookie HttpOnly para o JWT e nao armazenava token no navegador. Os principais riscos corrigidos foram autorizacao baseada em cookie de role, falta de validacao de origem em mutacoes, persistencia local de role no Zustand e validacao insuficiente nos proxies.",
    )

    add_heading(doc, "1. Estrutura atual do painel", 1)
    add_body(
        doc,
        "O painel usa o App Router do Next.js. As telas protegidas ficam em src/app/dashboard, enquanto as API Routes em src/app/api fazem o papel de proxy autenticado para o backend Node.js/Express.",
    )
    add_matrix_table(
        doc,
        ["Area", "Responsabilidade", "Estado apos auditoria"],
        [
            ("src/middleware.ts", "Controle inicial de acesso a paginas do painel", "Protege /dashboard, bloqueia perfis fora do painel e aplica restricoes ADMIN/MANAGER."),
            ("src/app/api/**", "Proxy server-side para backend", "Rotas protegidas exigem token e mutacoes sensiveis validam origem e entrada."),
            ("src/services/**", "Cliente frontend para API Routes", "Mantem chamadas via /api; tipos de resposta foram ajustados onde necessario."),
            ("src/store/authStore.ts", "Estado client-side de usuario", "Nao persiste mais user/role no localStorage."),
            ("next.config.ts", "Configuracao global do Next.js", "Headers basicos de hardening adicionados."),
        ],
        widths=[1.55, 2.35, 2.6],
    )

    add_heading(doc, "2. Estado de autenticacao e sessao", 1)
    add_bullet(doc, "O JWT continua sendo armazenado em cookie HttpOnly urbanize_token.")
    add_bullet(doc, "O login agora bloqueia CITIZEN e EXECUTOR antes de criar cookies de sessao.")
    add_bullet(doc, "/api/auth/me deixou de confiar apenas no cookie urbanize_role e passou a consultar o backend com Authorization Bearer.")
    add_bullet(doc, "O logout limpa cookies e o estado local em memoria.")
    add_bullet(doc, "O Zustand nao persiste mais dados de autenticacao no localStorage.")

    add_heading(doc, "3. Controle de acesso por perfil", 1)
    add_matrix_table(
        doc,
        ["Perfil", "Acesso esperado", "Protecao aplicada"],
        [
            ("ADMIN", "Dashboard, solicitacoes, mapa, usuarios e municipios", "Bloqueado em /dashboard/executors quando a tela e exclusiva do gestor."),
            ("MANAGER", "Dashboard, solicitacoes, mapa, usuarios do municipio e executores", "Bloqueado em /dashboard/municipalities."),
            ("CITIZEN", "Sem acesso ao painel web", "Bloqueado no login, middleware e /api/auth/me."),
            ("EXECUTOR", "Sem acesso ao painel web", "Bloqueado no login, middleware e /api/auth/me."),
        ],
        widths=[1.15, 2.65, 2.7],
    )

    add_heading(doc, "4. API Routes e validacao", 1)
    add_body(
        doc,
        "Foi criado o helper src/lib/apiSecurity.ts para padronizar token obrigatorio, resposta 401, validacao de origem e parse seguro de respostas do backend. Tambem foi criado src/validators/apiValidator.ts com schemas Zod para login, usuarios, municipios e alteracao de status de solicitacoes.",
    )
    add_matrix_table(
        doc,
        ["Rota/Grupo", "Risco anterior", "Correcao aplicada"],
        [
            ("auth/login", "Aceitava payload cru e criava cookie para perfil nao permitido", "Valida payload e limita sessao a ADMIN/MANAGER."),
            ("auth/me", "Confiava em urbanize_role", "Consulta backend usando Bearer token."),
            ("users/*", "Mutacoes sem origin check e payload cru", "Adicionado requireValidOrigin, requireAuthToken e Zod."),
            ("municipalities/*", "POST/PUT sem CSRF basico e validacao", "Valida origem, token, UUID e payload."),
            ("service-requests/*/status", "PATCH parcialmente protegido, sem validacao forte", "Valida origem, token, UUID, status e notes."),
            ("dashboard stats", "Risco de Bearer undefined em manager stats", "Token obrigatorio antes do proxy."),
        ],
        widths=[1.6, 2.35, 2.55],
    )

    add_heading(doc, "5. Vulnerabilidades e severidade", 1)
    add_matrix_table(
        doc,
        ["Severidade", "Achado", "Status"],
        [
            ("Alta", "Role derivada de cookie auxiliar em /api/auth/me", "Corrigido."),
            ("Alta", "Login aceitava perfis fora do painel antes de criar sessao", "Corrigido."),
            ("Alta", "Mutacoes sem validacao de origem/CSRF basica", "Corrigido nas rotas analisadas."),
            ("Media", "Bearer undefined em algumas rotas proxy", "Corrigido."),
            ("Media", "Persistencia de user/role em localStorage via Zustand", "Corrigido."),
            ("Media", "Falta de bloqueio por rota exclusiva no middleware", "Corrigido."),
            ("Media", "Payloads de mutacoes sem validacao server-side no proxy", "Corrigido com Zod."),
            ("Baixa", "Montagem direta de URL de imagem", "Mitigado com validacao de path relativo seguro."),
            ("Baixa", "Ausencia de headers basicos", "Corrigido em next.config.ts."),
            ("Media", "npm audit: PostCSS via Next.js", "Pendente de fix estavel; npm sugere downgrade inseguro."),
        ],
        widths=[1.1, 3.9, 1.5],
    )

    add_heading(doc, "6. Arquivos modificados pela auditoria", 1)
    add_bullet(doc, "next.config.ts: headers de seguranca globais.")
    add_bullet(doc, "src/middleware.ts: regras de acesso por perfil e Cache-Control no-store para dashboard.")
    add_bullet(doc, "src/lib/validateOrigin.ts e src/lib/apiSecurity.ts: hardening de origem, token e respostas do proxy.")
    add_bullet(doc, "src/validators/apiValidator.ts: schemas Zod para entradas sensiveis.")
    add_bullet(doc, "src/app/api/**: token obrigatorio, origin check, validacao de entrada e respostas mais seguras.")
    add_bullet(doc, "src/store/authStore.ts: remocao da persistencia em localStorage.")
    add_bullet(doc, "src/app/dashboard/layout.tsx: hidratacao de usuario via /api/auth/me validado.")
    add_bullet(doc, "src/app/dashboard/requests/[id]/page.tsx: sanitizacao de URLs de imagens.")
    add_bullet(doc, "src/services/serviceRequestService.ts, src/services/userService.ts e tipos relacionados: ajustes de tipagem.")

    add_callout(
        doc,
        "Observacao de autoria:",
        "package.json, package-lock.json e src/app/dashboard/executors/page.tsx ja estavam modificados antes desta auditoria e foram preservados.",
        fill="FFF4CC",
    )

    add_heading(doc, "7. Validacoes executadas", 1)
    add_matrix_table(
        doc,
        ["Comando", "Resultado"],
        [
            ("npm audit --json", "Encontrou 2 vulnerabilidades moderadas relacionadas a postcss via next."),
            ("npm view next version", "Versao estavel mais recente consultada: 16.2.7."),
            ("npx tsc --noEmit", "Passou apos ajustes de tipagem."),
            ("npm run build", "Passou com sucesso; exigiu rede para baixar fontes do next/font."),
            ("npm run lint", "Ainda falha por problemas preexistentes de lint em paginas/componentes nao relacionados diretamente ao hardening."),
        ],
        widths=[2.0, 4.5],
    )

    add_heading(doc, "8. Pendencias e recomendacoes", 1)
    add_bullet(doc, "Resolver erros de lint preexistentes: setState em useEffect e usos de any no dashboard.")
    add_bullet(doc, "Adicionar CSP em etapa separada, testando scripts, imagens e fontes para evitar quebra de runtime.")
    add_bullet(doc, "Confirmar se IDs do backend sao UUID. Se forem CUID/nanoid, ajustar uuidSchema.")
    add_bullet(doc, "Garantir no backend que MANAGER so manipule CITIZEN/EXECUTOR do proprio municipalityId.")
    add_bullet(doc, "Avaliar estrategia de CSRF mais forte, como token double-submit ou nonce de sessao, se houver alto risco operacional.")
    add_bullet(doc, "Acompanhar release do Next.js que corrija o PostCSS embutido sem downgrade.")

    add_heading(doc, "9. Checklist final", 1)
    checklist = [
        ("JWT fora do localStorage/sessionStorage", "OK"),
        ("Cookie HttpOnly para urbanize_token", "OK"),
        ("Logout limpa cookies e estado local", "OK"),
        ("Zustand sem persistencia sensivel", "OK"),
        ("CITIZEN/EXECUTOR bloqueados do painel", "OK"),
        ("ADMIN/MANAGER com rotas exclusivas protegidas", "OK"),
        ("API Routes protegidas com Bearer token", "OK"),
        ("Mutacoes com validacao de origem", "OK"),
        ("Payloads sensiveis validados com Zod", "OK"),
        ("dangerouslySetInnerHTML ausente", "OK"),
        ("Headers basicos de seguranca", "OK"),
        ("CSP completa", "Recomendado em proxima etapa"),
        ("Vulnerabilidade PostCSS via Next", "Monitorar update seguro"),
    ]
    add_matrix_table(doc, ["Controle", "Estado"], checklist, widths=[4.7, 1.8])

    add_heading(doc, "10. Conclusao", 1)
    add_body(
        doc,
        "O painel ficou mais robusto contra manipulacao de role no navegador, requisicoes cross-site em mutacoes, payloads malformados e vazamento de dados de sessao no cliente. A autorizacao critica continua devendo ser reforcada no backend, especialmente no recorte multi-tenant por municipalityId, mas o frontend/proxy agora reduz significativamente a superficie de ataque e falha de configuracao.",
    )

    doc.save(OUT_DOCX)
    return OUT_DOCX


if __name__ == "__main__":
    path = build_report()
    print(path)
