# Referências Figma · BU Manager

**Status:** active
**Gerado em:** 2026-11-30

---

## Arquivos principais

| Arquivo | Link | Descrição |
|---|---|---|
| Design System / Biblioteca | **Não existe** | Tokens vivem no código (`globals.css` + Tailwind), ver [design-system.md](design-system.md) |
| Produto: telas | **Não existe**. Referência: [`docs/assets/screens.pdf`](../assets/screens.pdf) | 16 páginas de protótipo (tema escuro) |
| Protótipos | N/A | — |

> Se um arquivo Figma for criado, registrar os links aqui via `/cortex:design-update`.

---

## Mapa das telas do protótipo (`screens.pdf`)

| Pág. | Tela | Módulo |
|---|---|---|
| 1 | Login (Google Workspace) | Permissões |
| 2 | Saúde da BU | Dashboard |
| 3 | Visão consolidada | Dashboard |
| 4 | Propostas: kanban | Propostas |
| 5 | Proposta: detalhe (Data Lake fase 2) | Propostas |
| 6 | Comparar cenários | Propostas |
| 7 | Registrar decisão: ganha | Propostas → Projetos |
| 8 | Precificação (MyBar 2027) | Propostas (**modelo de markup, canônico**) |
| 9 | Alocação e capacidade | Alocação |
| 10 | Projetos | Projetos |
| 11 | Projeto: detalhe (App Trade Marketing) | Projetos |
| 12 | Importar realizado | Projetos |
| 13 | Cadastros: tabela de preço | Cadastros |
| 14 | Agentes e auditoria | MCP |
| 15 | Usuários e acessos | Permissões |
| 16 | Sidebar (navegação) | Shell |

**Ausentes no protótipo (a desenhar):** tema claro; telas de Cadastros (pessoas, cargos, ferramentas, clientes, BUs e metas); lista de propostas; registrar perda; registrar NF/recebimento; aditivo; 2FA; estados de loading, vazio e erro.

---

## Convenções (se o Figma for adotado)

- Frames: `[Módulo] / [Tela] / [Estado] / [Tema]`
- Componentes: `[Categoria] / [Nome] / [Variante]`, com os mesmos nomes de [custom-components.md](custom-components.md)
- Variáveis Figma com os mesmos nomes dos tokens CSS
