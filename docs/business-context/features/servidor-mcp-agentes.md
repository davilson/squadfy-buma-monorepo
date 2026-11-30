# Servidor MCP para agentes

**Fase:** 5 · MCP (leitura primeiro, depois escrita) · **Módulo:** 6 · **Tela:** Agentes e auditoria

## Propósito

Expor o sistema a agentes de IA (Claude no claude.ai, Claude Code, outros clientes MCP) que **agem em nome do usuário logado**, com exatamente as permissões dele. É o diferencial estratégico frente a planilhas e PSAs de mercado.

## Autenticação e permissões
- OAuth 2.1 com login do usuário; **nenhuma chave de serviço compartilhada**.
- Toda ferramenta respeita o perfil: quem não vê salário na tela não vê pelo agente; perfis sem permissão recebem custo agregado.
- Aprovação via agente só para quem aprova na tela (diretor da BU).
- Conectar agentes: Diretoria geral, Diretor da BU e Gestor. Leitura não conecta.
- Sessões conectadas listadas por usuário, com último uso e botão **Revogar**.

## Ferramentas

| Grupo | Leitura | Escrita |
|---|---|---|
| Dashboard | `get_bu_health`, `get_pipeline`, `get_receivables` | — |
| Capacidade | `get_capacity`, `find_available_people` | `set_allocation` |
| Propostas | `list_proposals`, `get_proposal`, `simulate_proposal` | `create_proposal`, `update_proposal`, `submit_for_approval`, `approve_proposal`*, `reject_proposal`*, `set_proposal_status`*, `generate_proposal_deck` |
| Projetos | `list_projects`, `get_project` | `register_invoice`, `register_payment`, `import_actuals` |
| Cadastros | `get_price_table`, `list_people`, `list_tools`, `list_clients` | `upsert_person`*, `upsert_tool`, `publish_price_table`*, `set_bu_goal` |

\* Ação crítica.

## Salvaguardas
- **Confirmação em duas etapas** para ações críticas (aprovar/reprovar, marcar ganha, publicar tabela, alterar salário): o agente recebe o resumo do impacto; a execução só acontece com confirmação explícita do usuário. Pedidos pendentes aparecem em "Aguardando sua confirmação" com Confirmar/Recusar.
- Auditoria com origem "Agente · <cliente MCP>".
- Limite de taxa por usuário; escritas **idempotentes** por chave de requisição.
- Respostas com contexto para o agente explicar números (versão de custo e tabela, base da margem, data do realizado).

## Riscos tratados
Agente agir errado (confirmação + auditoria + revogação), vazamento de salário pela resposta (filtro por perfil no servidor, não no agente), duplicidade (idempotência).

## Sucesso
0 ações críticas sem confirmação; 0 vazamentos; uso recorrente de consultas via Claude pelo Diretor da BU.
