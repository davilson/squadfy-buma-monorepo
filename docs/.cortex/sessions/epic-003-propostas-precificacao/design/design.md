# Design Handoff: Propostas e precificação

**Status:** ready
**Slug:** epic-003-propostas-precificacao
**Responsável:** Tech Lead (sem designer dedicado)
**GATE-D:** aprovado em 2026-12-03T12:35:38-03:00
**Aprovação do PM:** liberado em 2026-12-03T12:35:38-03:00 (Tech Lead atuando como PM; sem Linear — registro neste arquivo e no manifesto)

> **Sem link Figma** (o projeto não usa Figma).
> - A spec visual completa está em [`archive/design-spec.md`](archive/design-spec.md), corrigida após o compliance check de 02/12/2026.
> - A direção e as alternativas descartadas estão em [`archive/concepts.md`](archive/concepts.md).
> - Referência visual: `docs/assets/screens.pdf` págs. 4 (kanban), 5 (detalhe), 6 (cenários) e 8 (precificação MyBar, **modelo canônico**). As págs. 5 e 6 usam o modelo antigo de "preço de tabela"; vale o texto desta spec, não o PDF.
> - Tema: só o escuro (canônico). O tema claro não está implementado (`design-system.md` 1.5.0), então o QA e os screenshots do PR cobrem só o escuro. É uma exceção consciente a `accessibility.md` ("nos dois temas") e a `handoff-rules.md`.
> - **Onde spec e handoff divergem, vale este documento.** Exemplos já resolvidos aqui: D4 é AlertDialog; D8 também existe reduzido fora de `draft`; não há botões Aprovar/Reprovar no cabeçalho; overlines em caixa de sentença no texto fonte.
> - Regras de negócio: [`../context.md`](../context.md) (regras 1–22). Este documento não repete fórmulas.
>
> Leia este documento primeiro. Abra a spec completa só quando precisar do detalhe visual de uma tela.

---

## Telas desta feature

| # | Tela / Fluxo | Rota | Descrição |
|---|---|---|---|
| T0 | Item "Propostas" na sidebar | shell | Entre "Visão consolidada" e "Alocação e capacidade"; só com `proposal.view` |
| T1 | Propostas · Kanban (padrão) | `/propostas?view=kanban` | 4 KPIs, filtros, contadores Ganhas/Perdidas e 5 colunas abertas (Rascunho → Em negociação) |
| T2 | Propostas · Lista | `/propostas?view=lista` | Mesmos KPIs e filtros + Select "Status"; tabela densa ordenável |
| T3 | Nova proposta | `/propostas/nova` | Cards Dados gerais, Renovação e Padrões de precificação (leitura); "Criar proposta" → T6 |
| T4 | Cabeçalho da proposta | `/propostas/[id]` (layout) | Título, badges, stepper (indicador), contexto do cenário, 4 KPIs, abas Resumo · Precificação · Cenários, ações do funil por status |
| T5 | Resumo | `/propostas/[id]` | Alerts, painel de decisão (aprovador), Dados gerais, Renovação, Versões e decisões; FinancialSummaryPanel à direita (2:1) |
| T6 | Precificação | `/propostas/[id]/precificacao?cenario=` | Select de cenário, componentes em Tabs secundárias, PricingTable, custos diretos, 4 sub-cards de ajuste, PricingWaterfall; GridActionBar ao editar |
| T7 | Cenários | `/propostas/[id]/cenarios` | 1–4 ScenarioCards no modelo de markup |
| T8 | Cadastros · Precificação | `/cadastros/precificacao?ano=` | Alíquota padrão e markup padrão por componente, por ano fiscal, com revisão |
| D1 | Enviar para aprovação | Dialog | Resumo + bloqueios + motivo da redução (renovação) + texto de congelamento |
| D2 | Revisar proposta | AlertDialog | Cria a versão N+1 e volta para Rascunho |
| D3 | Marcar como enviada / em negociação | AlertDialog | Registro simples de transição |
| D4 | Marcar como ganha | AlertDialog | Resumo + aviso de que projeto e faturamento chegam na Fase 3 |
| D5 | Marcar como perdida | Dialog | Motivo + comentário |
| D6 | Pessoa / perfil genérico / vaga | Dialog | Item do Squad, com prévia de custo conforme a permissão |
| D7 | Custo direto | Dialog | Descrição, recorrência e valor |
| D8 | Editar dados gerais | Dialog | Completo em `draft`; só probabilidade e validade em `approved`/`sent`/`negotiating` |
| D9 | Novo cenário / renomear | Dialog | Nome + "Começar de" |
| D10 | Arquivar rascunho / cenário | AlertDialog | `destructive-outline` |
| D11 | Conflito ao salvar | AlertDialog | Nome de quem salvou + Recarregar |
| D12 | Aprovar com margem abaixo da meta | AlertDialog | Confirmação com o comentário citado |

---

## Interações e Comportamentos

| Tela | Ação do usuário | Resultado esperado |
|---|---|---|
| T1 | Clicar num card | Abre T5 da proposta. O card inteiro é link |
| T1 | "Ganhas em 2026 · 4 · R$ 2,3 mi" / "Perdidas…" | Abre T2 com `status=won`/`lost` e o ano fiscal corrente |
| T1/T2 | Trocar a aba Kanban / Lista | Troca `?view=`, mantendo os filtros na URL |
| T1/T2 | Filtros (Buscar, Cliente, Modelo; Status em T2) | Filtram no servidor (query string); "Limpar filtros" aparece com filtro ativo |
| T2 | Ordenar coluna | `aria-sort` atualizado; ordenação padrão: Atualizada (desc) |
| T3 | Marcar "É renovação de um contrato anterior" | Aparece o Select "Contrato anterior": propostas ganhas da mesma BU e cliente + "Informar manualmente". Desabilitado sem cliente |
| T3 | "Informar manualmente" | Aparecem "Nome do contrato anterior" e "Valor do contrato anterior (R$)" |
| T3 | Trocar Mês/Ano de início | O card "Padrões de precificação" mostra os padrões do ano escolhido (ou o fallback com aviso) |
| T3 | "Criar proposta" | Cria a proposta, a versão 1 e o cenário "Completo"; redireciona para T6; toast "Proposta criada." |
| T4 | Qualquer aba | KPIs mostram o cenário indicado na linha de contexto (principal no Resumo; selecionado em T6/T7) |
| T4 | "Ir para a decisão" (`in_approval`, aprovador) | Navega para T5 `#decisao` e põe o foco no Textarea "Comentário" |
| T4 | Ações do funil | Ver *Ações por status* abaixo; cada uma abre o diálogo correspondente |
| T5 | "Aprovar proposta" com margem ≥ meta | Aprova direto (o painel já mostra o impacto); stepper e status mudam; sem toast |
| T5 | "Aprovar proposta" com margem < meta ou sem meta | Exige comentário (erro inline se vazio); depois abre D12; confirmar aprova |
| T5 | "Reprovar" | Exige comentário; reprova; a versão fica "Reprovada" e é criada a versão N+1 em rascunho; toast "Proposta reprovada. A versão 2 está em rascunho." |
| T5 | "Salvar motivo" (renovação com Δ < 0, `draft`) | Grava o motivo; toast "Motivo salvo." |
| T5 | "Editar dados" / "Editar probabilidade e validade" | Abre D8 (completo ou reduzido conforme o status) |
| T5 | "Ver cálculo" / "Comparar cenários" | Navega para T6 / T7 |
| T6 | Select "Cenário" | Troca `?cenario=`. Com alterações não salvas, abre o AlertDialog "Descartar alterações?" |
| T6 | Editar markup, desconto ou imposto; adicionar/editar/remover item ou custo direto | Altera o rascunho **local**; a GridActionBar aparece com "N alterações"; o "Enviar para aprovação" do cabeçalho some |
| T6 | Qualquer alteração local | Prévia: Server Action de **simulação** (não grava), debounce de 300ms. Os KPIs (região `aria-live="polite"`), sub-cards e cascata são atualizados. Os números não animam; o KPI alterado recebe destaque de 1s em `--muted` (sem destaque com reduced motion). "Atualizando…" aparece ao lado da linha de contexto |
| T6 | Select de unidade do desconto (`%` ↔ `R$`) | Troca a unidade e limpa o valor; o desconto volta a R$ 0 até ser informado de novo (context regra 2: desconto é `bp` **ou** `cents`, nunca os dois) |
| T6 | "Adicionar componente" | DropdownMenu com os tipos ainda ausentes; cria o componente com os padrões do ano |
| T6 | "Salvar" | Grava o cenário inteiro com `expectedUpdatedAt`; toast "Cenário salvo."; conflito → D11 |
| T6 | "Descartar alterações" / sair da tela com alterações | AlertDialog "Descartar alterações?" (também no `beforeunload`) |
| T6/T7 | Versão congelada (`frozenAt`) | O Select "Cenário" continua navegável; nenhum campo de edição, botão de edição ou menu de ação; Alert `info` de congelamento entre os KPIs e as abas |
| T5–T7 | `draft` visto por quem tem `proposal.view` sem `proposal.edit` | Modo leitura igual ao congelado, **sem** a faixa de congelamento e com a Linha 3b. Sem "Novo cenário", "Adicionar cenário", "Usar como principal", "Editar dados" nem "Salvar motivo" |
| T7 | "Usar como principal" | Define o principal; borda `--primary` e badge "Principal" mudam na tela; **sem toast** (mudança visível) |
| T7 | Menu do card → Editar / Duplicar / Renomear / Arquivar cenário | T6 `?cenario=` / cria a cópia / D9 / D10. "Arquivar" não existe no principal |
| T7 | "Adicionar cenário" | D9; some com 4 cenários ("Limite de 4 cenários por versão.") |
| T8 | "Editar padrões" | Inputs no card + GridActionBar; "Salvar" grava nova revisão direto, **sem** AlertDialog (os padrões não alteram valores existentes) |
| T8 | "Criar 2028 a partir de 2027" | Diálogo de cópia de ano do epic-002 (sem reajuste %); navega para `?ano=2028` |
| T8 | "Histórico" | Sheet de revisões do epic-002 |
| Formulários | Sair do campo / enviar | react-hook-form + Zod, `mode: 'onTouched'`, erro inline abaixo do campo |

### Ações por status (cabeçalho T4) — no máximo um `default` laranja; `approve` só no painel, no D12 e no D4

| Status | Quem | Ações |
|---|---|---|
| `draft` | `proposal.edit` | `default` "Enviar para aprovação" (D1) · DropdownMenu "Mais ações": "Arquivar rascunho" (D10), "Marcar como perdida" (D5, se `set_outcome`) |
| `in_approval` | `proposal.approve` na BU | `outline` "Ir para a decisão" (link para T5 `#decisao`) |
| `in_approval` | demais | nenhuma; linha 2 mostra "Aguardando aprovação do Diretor da BU" |
| `approved` | `proposal.edit` | `default` "Marcar como enviada" (D3) · `outline` "Revisar proposta" (D2) · Mais ações: "Marcar como perdida" |
| `sent` | `proposal.edit` / `set_outcome` | `outline` "Marcar como ganha" (D4) · `outline` "Marcar em negociação" (D3) · `outline` "Revisar proposta" (D2) · Mais ações: "Marcar como perdida" |
| `negotiating` | idem | `outline` "Marcar como ganha" (D4) · `outline` "Revisar proposta" (D2) · Mais ações: "Marcar como perdida" |
| `won` / `lost` / arquivada | — | nenhuma |

Sem a permissão da ação, o botão **não aparece** (não fica desabilitado). Com `proposal.view` sem `proposal.edit`, a linha 3b mostra "Somente a Diretoria geral e o Diretor da BU editam esta proposta."

### Permissão por rota

| Rota | Sem permissão |
|---|---|
| `/propostas` (T1/T2) | Sem `proposal.view` → 404 no `layout.tsx`. "Nova proposta" (cabeçalho e vazio) só aparece com `proposal.edit` |
| `/propostas/nova` (T3) | Sem `proposal.edit` → 404 (exceção 1.4.0 de `feedback-states.md`) |
| `/propostas/[id]` e abas | Sem `proposal.view` na BU da proposta, ou proposta inexistente → 404 |
| `/cadastros/precificacao` (T8) | Sem `registry.view` → 404; sem `pricing.edit` → leitura com a legenda de quem edita |

---

## Regras de Negócio (as que mudam a tela)

- **Valores dos KPIs da lista** = cenário principal da versão atual. "Abertas" = `draft`, `in_approval`, `approved`, `sent` e `negotiating`.
- **Ordem dos cards** no kanban: "Aguarda você" → validade mais próxima → atualização mais recente.
- **"Aguarda você"** (texto e borda `--primary`):
  - em `in_approval`, para quem pode aprovar;
  - em `draft` com bloqueio de envio, para quem tem `proposal.edit` (estado "Revise para enviar").
- **Item do Squad com pessoa:** o Combobox lista só pessoas `active` e `hiring` da **BU da proposta** (context regra 3; pessoa compartilhada entre BUs, decisão D9 do produto, fica fora do escopo).
- **Custo por pessoa no client:** o custo por pessoa só vai ao client de quem tem `person.salary.view` na BU da proposta. Sem a permissão, o DTO omite:
  - as colunas "Custo mensal" e "Custo no período";
  - o detalhamento por ano do tooltip "Varia por ano" (a coluna inteira some);
  - a prévia de custo do D6.

  O caption "Seu perfil não dá acesso a salários individuais. Mostrando o custo agregado." aparece acima da tabela. Totais e sub-cards continuam.
- **Alerta "Abaixo da referência" (context regra 11): só existe para quem tem `person.salary.view` na BU.** Sem a permissão, o servidor **não serializa o alerta**: nem o badge, nem o tooltip, nem a contagem no painel de decisão e no ScenarioCard, nem a prévia do D6, nem a resposta da simulação. A simples presença do badge já revelaria uma faixa do custo da pessoa (custo × (1 + markup) < 80% da referência).
- **Variantes de KpiCard:**
  - T1 KPI 3 usa `accent-value` quando > 0.
  - T4 KPI 3 depende da margem:
    - `highlight-warn` abaixo da meta;
    - `highlight-crit` com margem negativa;
    - `default` quando a BU não tem meta.
- **Comentário obrigatório:**
  - ao aprovar com margem s/ valor sem imposto < meta, ou sem meta no ano (com D12);
  - sempre ao reprovar;
  - na perda com motivo "Outro".
- **Motivo da redução:** obrigatório para enviar quando a renovação tem Δ < 0. Pode ser salvo antes em T5 ou digitado no D1.
- **Bloqueios de envio** (regra 15): o D1 lista os bloqueios num Alert `crit` e o botão fica `aria-disabled`. T5 mostra os mesmos bloqueios como links para onde se resolve:

  | Bloqueio | Texto do link | Destino |
  |---|---|---|
  | Nenhum componente com custo > 0 | "Adicione custo a um componente" | T6 |
  | Item com `cost_not_available` | "2 pessoas sem custo cadastrado" | T6 (cenário principal) |
  | Cliente inativo | "Reative o cliente em Cadastros › Clientes" | `/cadastros/clientes` |
  | Probabilidade vazia | "Informe a probabilidade de ganho" | D8 |
  | Validade vazia | "Defina a validade" | D8 |
  | Renovação com Δ < 0 sem motivo | "Escreva o motivo da redução" | card Renovação (T5) |
- **Validade:** "Vence em N dias" a partir de 7 dias; "Vencida" depois da data. Mudar validade e probabilidade **não** exige revisão (D8 reduzido).
- **Período dos itens:** mudar início ou duração no D8 ajusta os itens que passariam do fim, com aviso no próprio diálogo.
- **Padrões de precificação:** valem só para componentes criados depois. Componentes existentes mantêm os próprios valores.

---

## Estados por tela

| Tela | Loading | Erro ao carregar (card bloqueante + "Tentar novamente") |
|---|---|---|
| T1 | Skeleton de 4 KPIs + 5 colunas × 2 cards | "Não foi possível carregar as propostas. Tente novamente." |
| T2 | Skeleton de 4 KPIs + 8 linhas da tabela | idem T1 |
| T3 | Spinner no popover do Combobox de cliente | — (formulário estático) |
| T4/T5 | Skeleton nos 4 KPIs; Resumo com Skeleton de 3 cards + painel lateral | "Não foi possível carregar a proposta. Tente novamente." |
| T6 | Skeleton da tabela (5 linhas) + 4 sub-cards + cascata | "Não foi possível carregar o cenário. Tente novamente." |
| T7 | Skeleton de 3 cards | "Não foi possível carregar os cenários. Tente novamente." |
| T8 | Skeleton do card | "Não foi possível carregar os padrões de precificação. Tente novamente." |

**Botões em ação** (spinner + label; botão desabilitado):

| Botão | Label de progresso |
|---|---|
| "Criar proposta" | "Criando…" |
| "Enviar para aprovação" | "Enviando…" |
| "Aprovar proposta" | "Aprovando…" |
| "Reprovar" | "Reprovando…" |
| "Criar versão 2" | "Criando versão 2…" |
| "Marcar como enviada" / "Marcar em negociação" / "Confirmar proposta ganha" / "Marcar como perdida" | "Registrando…" |
| "Salvar" (T6, T8, D8) / "Salvar motivo" | "Salvando…" |
| "Criar cenário" / "Renomear" / "Usar como principal" | "Salvando…" |
| "Arquivar rascunho" / "Arquivar cenário" | "Arquivando…" |
| "Criar 2028 a partir de 2027" | "Criando 2028…" |

**Erros de ação** (toast persistente, `aria-live="assertive"`):

| Ação | Texto |
|---|---|
| Enviar | "Não foi possível enviar a proposta para aprovação. Tente novamente." |
| Aprovar / reprovar | "Não foi possível registrar a decisão. Tente novamente." |
| Revisar | "Não foi possível criar a nova versão. Tente novamente." |
| Enviada / em negociação / ganha / perdida | "Não foi possível atualizar o status da proposta. Tente novamente." |
| Salvar cenário | "Não foi possível salvar o cenário. Suas alterações continuam na tela; tente novamente." |
| Dados gerais / motivo | "Não foi possível salvar as alterações. Tente novamente." |
| Criar, renomear, usar como principal, arquivar cenário | "Não foi possível atualizar os cenários. Tente novamente." |
| Arquivar rascunho | "Não foi possível arquivar o rascunho. Tente novamente." |
| Padrões (T8) | "Não foi possível salvar os padrões. Tente novamente." |
| Transição inválida (status mudou) | "A proposta mudou de status enquanto você decidia. Recarregue para ver o estado atual." |

**Conflito** em T6 e T8: AlertDialog (D11, e o mesmo padrão do epic-002 em T8), nunca toast.

---

## Microcopy

Textos exatos. Não parafrasear.

| Tela | Elemento | Texto exato |
|---|---|---|
| T0 | Item da sidebar | "Propostas" |
| T1/T2 | Título | "Propostas" |
| T1/T2 | Caption | "BU Heineken · 14 propostas abertas · atualizado em 02/12/2026" (visão consolidada: "Todas as BUs · …") |
| T1/T2 | CTA | "Nova proposta" |
| T1/T2 | Abas | "Kanban" · "Lista" |
| T1/T2 | KPI 1 | "Pipeline aberto" · nota "Soma do valor do contrato das propostas abertas" |
| T1/T2 | KPI 2 | "Pipeline ponderado" · nota "Valor × probabilidade de ganho" |
| T1/T2 | KPI 3 | "Aguardando sua aprovação" (sem `proposal.approve`: "Em aprovação") · valor "2 propostas" · nota "R$ 648 mil em valor do contrato" |
| T1/T2 | KPI 4 | "Vencem em 7 dias" · valor "1 proposta" · nota "1 vencida" / "Nenhuma vencida" |
| T1/T2 | Filtros | "Buscar" (placeholder "Nome da proposta ou cliente") · "Cliente" · "Modelo de contrato" (Todos · Alocação mensal · Escopo fechado · Banco de horas) · T2: "Status" (Abertas · Todos · <cada status> · Arquivadas) · "Limpar filtros" |
| T1 | Desfechos | "Ganhas em 2026 · 4 · R$ 2,3 mi" · "Perdidas em 2026 · 2 · R$ 0,8 mi" |
| T1 | Coluna | "Rascunho" · "Em aprovação" · "Aprovada" · "Enviada" · "Em negociação" + "3 · R$ 1,2 mi"; vazia: "Nenhuma proposta" |
| T1 | Estado do card | "Aguarda você" · "Revise para enviar" · "Vence em 3 dias" · "Vencida" · "Editado hoje" · "Editado há 2 dias" |
| T2 | Colunas | "Proposta" · "Status" · "Versão" · "Modelo" · "Valor do contrato" · "Margem s/ valor sem imposto" · "Probabilidade" · "Validade" · "Atualizada" |
| T2 | Rodapé | "14 propostas · R$ 4,3 mi em valor do contrato" |
| T1/T2 | Vazio | "Nenhuma proposta ainda." · "Crie uma proposta para montar custo, markup e imposto por componente." · CTA `outline` "Nova proposta" (o cabeçalho já tem o `default`) |
| T1/T2 | Filtro sem resultado | "Nenhuma proposta com esses filtros." · "Limpar filtros" |
| T1/T2 | Erro ao carregar | card bloqueante: ver *Estados por tela* |
| T3 | Título | "Nova proposta" |
| T3 | Labels | "Título da proposta" (placeholder "MyBar 2027") · "BU" (Select; só aparece com mais de 1 BU no escopo) · "Cliente" ("Buscar cliente") · "Modelo de contrato" · "Início" (Selects "Mês" e "Ano"; helper "Mês em que o contrato começa.") · "Duração (meses)" ("12") · "Probabilidade de ganho (%)" ("60") · "Validade da proposta" (`<input type="date">` nativo, exceção 1.5.0; helper "Até quando o cliente pode aceitar.") · "Link da documentação" ("Opcional") · "Link da proposta comercial" ("Opcional") |
| T3 | Renovação | "É renovação de um contrato anterior" · "Contrato anterior" · "Informar manualmente" · "Nome do contrato anterior" ("MyBar 2026") · "Valor do contrato anterior (R$)" · helper sem cliente: "Escolha o cliente para ver os contratos anteriores." |
| T3 | Padrões | "Os componentes começam com imposto de 20% e markup de 50%, os padrões de 2027. Você pode mudar em cada componente." · fallback: "Os componentes começam com imposto de 20% e markup de 50%, os padrões de 2026; 2027 ainda não tem padrões. Você pode mudar em cada componente." |
| T3 | Ações | "Cancelar" · "Criar proposta" · loading "Criando…" |
| T3 | Sem clientes | Alert `info` "Nenhum cliente ativo." · "Cadastre o cliente em Cadastros › Clientes antes de criar a proposta." · link "Ir para Clientes" |
| T3 | Sucesso / erro | "Proposta criada." · "Não foi possível criar a proposta. Tente novamente." |
| T4 | Linha 2 | "Renovação de MyBar 2026" · "Rascunho · v1" · "BU Heineken · 12 meses · jan/27 a dez/27 · Heineken · Alocação mensal" · "Documentação" · "Proposta comercial" · "Válida até 18/12/2026" |
| T4 | Linha 3b | "Somente a Diretoria geral e o Diretor da BU editam esta proposta." |
| T4 | Linha 4 | "Cenário principal · Completo" · "Cenário em edição · Enxuto (não é o principal)" |
| T4 | KPI 1 | "Valor do contrato" · nota "Já com imposto · 12 meses" |
| T4 | KPI 2 | "Lucro bruto" · nota "Markup efetivo de 50% sobre R$ 918.398 de custo" |
| T4 | KPI 3 | "Margem sobre o valor sem imposto" · nota "Meta da BU: 35% · −1,7 pp · 26,7% sobre o contrato" · sem meta: "A BU não tem meta de 2027" |
| T4 | KPI 4 | Renovação: "Vs. MyBar 2026" · nota "R$ 2.095.080 no contrato anterior" · demais: "Valor ponderado" · nota "Probabilidade de ganho de 60%" |
| T4 | Abas | "Resumo" · "Precificação" · "Cenários" |
| T4 | Congelamento | "Versão 1 congelada em 18/11/2026" · "Custos, markup, desconto e imposto ficaram fixos no envio para aprovação. Para mudar valores, revise a proposta; isso cria a versão 2." |
| T4 | Aguardando | "Aguardando aprovação do Diretor da BU" |
| T4 | Botões | "Enviar para aprovação" · "Ir para a decisão" · "Marcar como enviada" · "Marcar em negociação" · "Marcar como ganha" · "Revisar proposta" · "Mais ações" · "Arquivar rascunho" · "Marcar como perdida" |
| T5 | Alert margem | "Margem abaixo da meta da BU." · "O cenário principal tem margem de 33,3% sobre o valor sem imposto, abaixo da meta de 35%. Para aprovar, o Diretor da BU deixa um comentário justificando." |
| T5 | Alert bloqueio | "Proposta não pode ser enviada." + links da tabela de bloqueios (Regras de Negócio) |
| T5 | Alert vencida | "Proposta vencida." · "A validade terminou em 18/12/2026. Atualize a validade antes de enviar ao cliente." · link "Atualizar validade" (D8) |
| T5 | Alert arquivada | "Proposta arquivada em 02/12/2026." · "Ela não aparece nas listas nem no pipeline; o histórico e a auditoria continuam disponíveis." · link "Voltar para Propostas" |
| T5 | Painel | Título "Sua decisão sobre a versão 1" · impacto: "Margem sobre o valor sem imposto" · "Margem sobre o contrato" · "Valor do contrato" · "Vs. contrato anterior" · "1 pessoa abaixo do preço de referência" (só com `person.salary.view`) |
| T5 | Painel · comentário | Label "Comentário" · helper "Obrigatório: margem abaixo da meta." / sem meta: "Obrigatório: a BU não tem meta de 2027." / "Opcional ao aprovar. Obrigatório ao reprovar." |
| T5 | Painel · impacto | "Ao aprovar, a versão 1 fica aprovada e pode ser enviada ao cliente. Ao reprovar, a proposta volta para Rascunho com a versão 2, copiada da versão 1." |
| T5 | Painel · botões | "Reprovar" ("Reprovando…") · "Aprovar proposta" ("Aprovando…") |
| T5 | Painel · erros | "Escreva um comentário: a margem está abaixo da meta." · sem meta: "Escreva um comentário: a BU não tem meta de 2027." · "Escreva o motivo da reprovação." |
| T5 | Cards | "Dados gerais" ("Editar dados" / "Editar probabilidade e validade") · "Renovação" ("Motivo da redução", helper "Ex.: time menor, escopo reduzido.", "Salvar motivo") · "Versões e decisões" |
| T5 | Versões | Colunas "Versão" · "Enviada em" · "Desfecho" · "Cenário principal" · "Valor do contrato" · "Margem s/ valor sem imposto"; v1 não enviada: "v1 · Rascunho · não enviada" |
| T5 | Linha do tempo | "Diretor da BU criou a proposta · 10/11/2026" · "Diretor da BU enviou a versão 1 para aprovação · 18/11/2026 16:42" |
| T5 | Resumo financeiro | Overline "Cenário principal · Completo · 12 meses" · "Custo" · "Markup (50%)" · "Desconto" · "Valor sem imposto" · "Imposto (20%)" · "Valor do contrato" · "Lucro bruto" (o rótulo é gatilho focável do tooltip "Valor sem imposto − custo.") · margem "sobre o valor sem imposto · meta 35% · −1,7 pp" · "Custos congelados no envio para aprovação (18/11/2026)." · "Ver cálculo" · "Comparar cenários" |
| T5 | Toasts | "Motivo salvo." · "Proposta reprovada. A versão 2 está em rascunho." · "Versão 2 criada em rascunho." |
| T6 | Barra | "Cenário" · "Novo cenário" |
| T6 | Alert fallback | "Custo de 2028 ainda não cadastrado." · "3 pessoas usam o custo de 2027 nos meses de 2028. Cadastre os planos de 2028 em Cadastros › Prestadores para o valor refletir o ano." |
| T6 | Alert sem custo | "Pessoa sem custo." · "Eng. de dados · Pleno não tem pessoa ativa para calcular o custo médio. Escolha outro perfil ou uma pessoa." |
| T6 | Card | "Componentes da proposta" · "Cada componente tem markup, desconto e imposto próprios, como as abas da planilha" · "Adicionar componente" (Squad · Infra e cloud · Licenças e ferramentas · Fornecedores e terceiros · Mídia e outros) |
| T6 | Aba de componente | "Squad · R$ 1.616.114" |
| T6 | Colunas Squad | "Pessoa" · "Função" · "Tipo" · "% atuação" · "Período" · "Meses" · "Custo mensal" · "Custo no período" · "Alertas" |
| T6 | Tipos | "Pessoa" · "Perfil genérico" · "Contratar"; nome da linha: "Perfil genérico" / "Vaga" |
| T6 | Total | "Custo do time · R$ 861.928" |
| T6 | Sem salário | "Seu perfil não dá acesso a salários individuais. Mostrando o custo agregado." |
| T6 | Ações | "Adicionar pessoa" · "Adicionar perfil genérico" · "Adicionar vaga" · "Adicionar custo" · menu da linha "Editar" / "Remover" (botão `aria-label` "Ações de <nome>", Tooltip "Mais ações") |
| T6 | Fórmula | "Custo mensal = custo anual da pessoa ÷ 12, do cadastro em Cadastros › Prestadores. Perfil genérico e vaga = média das pessoas ativas do cargo e nível. O rascunho recalcula quando o cadastro muda." |
| T6 | Custos diretos | Sub-título "Custos diretos" · colunas "Descrição" · "Recorrência" · "Valor" · "Total" · vazio: "Nenhum custo neste componente. Adicione servidores, licenças ou outro custo." |
| T6 | Vazio Squad | "Nenhuma pessoa neste componente. Adicione uma pessoa, um perfil genérico ou uma vaga." |
| T6 | Sub-cards | "Custo" ("time + custos diretos") · "Markup" ("+ R$ 430.964", helper "Padrão 2027: 50%" só quando o markup difere do padrão) · "Desconto" ("− R$ 0 · sobre o valor sem imposto, antes do imposto") · "Imposto" ("+ R$ 323.223 · gross-up") |
| T6 | Cascata | "Do custo ao valor do contrato" · "Soma dos componentes, na ordem em que a planilha calcula" · "Custo do time" · "Custos diretos e fornecedores" · "Markup (50%)" / "Markup (efetivo 47,2%)" · "Desconto" · "Imposto (20%)" · "Valor do contrato" |
| T6 | Callout | "Markup não é margem" · "O markup de 50% sobre o custo vira 33,3% de margem sobre o valor sem imposto e 26,7% sobre o valor do contrato. O sistema mostra as três leituras para evitar comparar números diferentes com a meta." |
| T6 | Badges de alerta | "Abaixo da referência" (só com `person.salary.view`) · "Custo de 2027" · "Sem custo" |
| T6 | Tooltip referência | Só com `person.salary.view`: "Preço implícito R$ 17.400,00 por mês, 24% abaixo da referência de R$ 22.900,00 para Tech lead · Sênior em jan/27." |
| T6 | Tooltip "Varia por ano" | Só com `person.salary.view`: "jan/27 a dez/27: R$ 11.600,00 · jan/28 a jun/28: R$ 11.600,00 (custo de 2027; 2028 ainda não cadastrado)" |
| T6 | Tooltips | Desconto: "Aplicado sobre o valor sem imposto, antes do imposto." · Imposto: "Gross-up: o valor do contrato é o valor sem imposto ÷ (1 − alíquota)." |
| T6 | GridActionBar | "3 alterações" · "Descartar alterações" · "Salvar" ("Salvando…") |
| T6 | Validação | "Desconto maior que o valor sem imposto. Reduza o desconto." · "Informe um imposto menor que 100%." · "A pessoa termina depois do fim da proposta. Ajuste os meses." |
| T6 | Toasts | "Cenário salvo." (erros: ver *Estados por tela*) |
| T6 | Prévia | "Atualizando…" |
| T7 | Barra | "Mesmo cliente, prazo de 12 meses e padrões de 2027 · versão 1" · "Adicionar cenário" · "Limite de 4 cenários por versão." |
| T7 | Card | Badge "Principal" · overline "Margem sobre o valor sem imposto" · "Meta 35% · −1,7 pp" · "Valor do contrato" · "Valor sem imposto" · "Custo" · "Lucro bruto" · "Margem sobre o contrato" · "Pessoas (FTE)" · "Vs. principal · −R$ 120.000 · −2,1 pp" · "Time" · "Alertas" |
| T7 | Ações | "Cenário principal" · "Usar como principal" · menu ("Ações do cenário <nome>", Tooltip "Mais ações"): "Editar" · "Duplicar" · "Renomear" · "Arquivar cenário" |
| T7 | Um só cenário | "Crie outro cenário para comparar, por exemplo um time enxuto ou um cenário com desconto." |
| T7 | Toasts | nenhum de sucesso (mudanças visíveis no card); erros: ver *Estados por tela* |
| T8 | Aba | "Precificação" |
| T8 | Revisão | RevisionTag "Revisão 2 · Diretoria geral · 01/12/2026" (texto `text-caption`, `--subtle-foreground`) |
| T8 | Cabeçalho | "Histórico" · "Criar 2028 a partir de 2027" · "Editar padrões" · sem `pricing.edit`: "Somente a Diretoria geral edita os padrões de precificação." |
| T8 | Card | "Padrões de 2027" · "Alíquota de imposto" (helper "Gross-up: valor do contrato = valor sem imposto ÷ (1 − alíquota).") · "Markup padrão por componente" · colunas "Componente" · "Markup" · "Margem equivalente sobre o valor sem imposto" |
| T8 | Alert | "Os padrões valem para propostas criadas daqui em diante. Componentes já criados mantêm os próprios valores, e versões enviadas ficam congeladas." |
| T8 | Vazio | "2028 ainda não tem padrões de precificação." · "Propostas que começam em 2028 usam os padrões de 2027 até você criar este ano." · "Criar 2028 a partir de 2027" |
| T8 | Toasts | "Padrões salvos." · "2028 criado a partir de 2027." |
| T8 | Conflito (AlertDialog) | "Ana Souza salvou os padrões de 2027 às 10:14. Recarregue para ver a revisão atual." · "Recarregar" |
| D1 | Resumo | "Cenário principal" · "Valor do contrato" · "Margem sobre o valor sem imposto" (com "−1,7 pp da meta de 35%") · "Cenários nesta versão" |
| D1 | Título / impacto | "Enviar versão 1 para aprovação" · "Ao enviar, custos, markup, desconto e imposto desta versão ficam congelados. O Diretor da BU aprova ou reprova; para mudar valores depois, será preciso revisar a proposta." |
| D1 | Bloqueio | "Resolva os itens abaixo para enviar." |
| D1 | Botões | "Cancelar" · "Enviar para aprovação" ("Enviando…") |
| D2 | AlertDialog | "Revisar a proposta" · "Isso cria a versão 2 em rascunho, copiada da versão 1, e a proposta volta para Rascunho. A versão 1 continua no histórico como substituída. A nova versão precisa de nova aprovação." · "Cancelar" · "Criar versão 2" ("Criando versão 2…") |
| D3 | AlertDialog | "Marcar como enviada ao cliente?" · "Registra que a versão 1 aprovada foi enviada em 02/12/2026." · "Marcar como enviada" — "Marcar como em negociação?" · "Registra que o cliente respondeu e a proposta está em negociação." · "Marcar em negociação" ("Registrando…") |
| D4 | Resumo | "Versão final" · "Cenário" · "Valor do contrato" · "Margem sobre o valor sem imposto" · "Período" |
| D4 | AlertDialog | "Marcar MyBar 2027 como ganha" · "A proposta sai do pipeline e fica registrada como ganha com a versão 1. Essa ação não pode ser desfeita." · Alert `info` "Projeto, alocações reservadas e cronograma de faturamento serão criados na próxima etapa do produto. Por enquanto, a proposta fica registrada como ganha com a versão 1." · "Cancelar" · "Confirmar proposta ganha" |
| D5 | Dialog | "Marcar MyBar 2027 como perdida" · "Motivo" (Preço · Escopo · Prazo · Concorrência · Outro) · "Comentário" ("Opcional"; com Outro, helper "Descreva o motivo.") · "A proposta sai do pipeline e fica registrada como perdida com a versão 1. Essa ação não pode ser desfeita." · "Cancelar" · "Marcar como perdida" |
| D5 | Erros | "Escolha o motivo da perda." · "Descreva o motivo." |
| D6 | Dialog | Títulos "Adicionar pessoa" / "Adicionar perfil genérico" / "Adicionar vaga"; na edição, "Editar pessoa" / "Editar perfil genérico" / "Editar vaga" · "Pessoa" ("Buscar pessoa") / "Cargo e nível" ("Buscar cargo") · "% de atuação" · "Início no mês" ("jan/27 (mês 1)") · "Meses" · prévia "Custo mensal R$ 11.600,00 · custo no período R$ 139.200,00" · "Usa o custo de 2027 nos meses de 2028" · botões "Adicionar pessoa" / "Adicionar perfil" / "Adicionar vaga" / "Aplicar alterações" |
| D6 | Erros | "Escolha a pessoa." · "Escolha o cargo e o nível." · "Informe a atuação entre 1% e 100%." · "Ajuste os meses para caber na proposta." |
| D7 | Dialog | "Descrição" ("Servidores AWS") · "Recorrência" (Mensal · Único) · "Valor (R$)" · prévia "Total R$ 56.471,04 (R$ 4.705,92 × 12)" · "Adicionar custo" / "Aplicar alterações" |
| D7 | Erros | "Informe a descrição." · "Informe o valor." |
| D8 | Dialog | "Editar dados gerais" / "Editar probabilidade e validade" · aviso de período "2 pessoas terminam depois do novo fim e serão ajustadas para caber em 6 meses." · toast "Dados gerais salvos." |
| T3/D8 | Validação geral | "Informe um link válido, começando com https://." · "Informe o título da proposta." · "Escolha o cliente." · "Informe o mês de início." · "Informe a duração entre 1 e 60 meses." · "Informe a probabilidade entre 0% e 100%." · "Informe a validade para enviar." · "Escolha o contrato anterior ou informe o valor." · "Informe o valor do contrato anterior." · "Escreva o motivo da redução." |
| D9 | Dialog | "Novo cenário" / "Renomear cenário" · "Nome do cenário" ("Enxuto") · "Começar de" (Vazio · Duplicar "<nome>") · "Criar cenário" / "Renomear" |
| D9 | Erros | "Informe o nome do cenário." · "Escolha um nome que ainda não existe nesta versão." |
| D10 | AlertDialog | "Arquivar MyBar 2027?" · "A proposta sai das listas e do pipeline e continua no histórico e na auditoria." · "Arquivar rascunho" — "Arquivar o cenário Enxuto?" · "Ele sai da comparação e da lista de cenários desta versão." · "Arquivar cenário" |
| D11 | AlertDialog | "Este cenário foi alterado por outra pessoa" · "Ana Souza salvou o cenário Completo às 10:14. Recarregue para ver a versão atual; suas alterações não salvas serão descartadas." · "Manter minhas alterações na tela" · "Recarregar" |
| D12 | AlertDialog | "Aprovar com margem abaixo da meta" · "A versão 1 tem margem de 33,3% sobre o valor sem imposto, 1,7 pp abaixo da meta de 35%. Seu comentário fica registrado na proposta e na auditoria." + comentário citado · "Cancelar" · "Aprovar proposta" |
| D12 | Sem meta | "Aprovar sem meta da BU" · "A BU não tem meta de 2027. A versão 1 tem margem de 33,3% sobre o valor sem imposto. Seu comentário fica registrado na proposta e na auditoria." |
| Todas | Descartar | "Descartar alterações?" |

---

## Edge Cases e Comportamentos Ocultos

| Tela | Situação | Comportamento esperado |
|---|---|---|
| T1 | Largura de 1280px | 5 colunas de ≥ 176px; abaixo disso, `ScrollArea` horizontal com fade de 24px (nunca scrollbar nativa clara) |
| T1/T2 | Título longo no card ou na tabela | Quebra em até 2 linhas no card; na tabela trunca com Tooltip. **Números nunca truncam** |
| T1/T2/T4 | Valores grandes (R$ 10+ mi) | Resumo "R$ 12,4 mi" no card e nos KPIs da lista (mesmo número de casas no grupo); T4 mostra o valor cheio "R$ 12.400.000" |
| T1/T4/T7 | Margem negativa | MarginBadge `crit` "−4%"; KPI 3 com `highlight-crit`; nota "Meta da BU: 35% · −39,0 pp" |
| T1/T4 | BU sem meta no ano | MarginBadge sem cor de status (`neutral`) com tooltip "A BU não tem meta de 2027"; aprovação exige comentário (D12) |
| T1/T2 | Visão "Todas as BUs" | Cards e linhas mostram a BU no caption ("Heineken · BU Heineken"); "Aguarda você" só nas BUs onde o actor aprova |
| T2 | Proposta arquivada | Só aparece com o filtro "Arquivadas"; badge "Arquivada" |
| T3/D8 | Duração fora de 1–60 | Erro "Informe a duração entre 1 e 60 meses." |
| T3 | Cliente sem proposta ganha | Select "Contrato anterior" mostra só "Informar manualmente" |
| T4 | Proposta de outra BU ou inexistente | 404 (checagem no `layout.tsx`, antes do streaming) |
| T4 | Status mudou enquanto o diálogo estava aberto | Erro `invalid_transition` → toast persistente "A proposta mudou de status enquanto você decidia. Recarregue para ver o estado atual." |
| T4 | Diretoria geral em `in_approval` | Vê a proposta, sem "Ir para a decisão" (não aprova); linha 2 "Aguardando aprovação do Diretor da BU" |
| T5 | Renovação com Δ ≥ 0 | Card de diferença sem `warn` e sem campo de motivo |
| T5 | Renovação vinculada a proposta ganha | "Contrato anterior" é link para a proposta anterior |
| T6 | Período cruza anos fiscais | "Custo mensal" mostra "Varia por ano" com Tooltip; se algum ano usa fallback, badge "Custo de 2027" no item + Alert `warn` |
| T6 | Perfil genérico sem nenhuma pessoa ativa no cargo | Badge "Sem custo" (`crit`), Alert `crit`, envio bloqueado |
| T6 | Pessoa nomeada desligada depois de incluída | Continua no rascunho com o custo do plano; badge "Sem custo" se não houver plano no ano |
| T6 | Componente com 0 itens e 0 custos | Aba mostra o vazio; a aba aparece com "· R$ 0"; não bloqueia o envio se outro componente tiver custo |
| T6 | Desconto em R$ maior que o valor sem imposto | Erro inline no sub-card + na GridActionBar; "Salvar" desabilitado |
| T6 | Componentes com markups diferentes | Rótulo da cascata "Markup (efetivo 47,2%)" |
| T6 | Sem `person.salary.view` | Colunas de custo por pessoa ausentes; **nenhum alerta de referência** (badge, tooltip e contagens); D6 sem prévia de custo |
| T6 | Simulação falhou (rede) | KPIs mantêm o último valor; "Atualizando…" vira "Prévia indisponível" (`--subtle-foreground`); salvar continua possível |
| T6 | Trocar de cenário com alterações | AlertDialog "Descartar alterações?" antes de trocar |
| T6 | Navegação voltar/avançar do navegador com alterações | Mesma limitação conhecida da GridActionBar (1.5.0): não interceptado; `beforeunload` cobre recarregar e fechar |
| T6/T7 | Versão congelada aberta por link antigo `?cenario=` | Mostra o cenário em leitura; se o cenário foi arquivado, volta ao principal |
| T7 | 4 cenários | "Adicionar cenário" some; caption "Limite de 4 cenários por versão." |
| T7 | Arquivar o principal | Opção inexistente no menu do principal |
| T8 | Ano sem padrões | Vazio com CTA; "Editar padrões" e o `outline` de cópia somem do cabeçalho |
| T8 | Ano N+1 já existe | "Criar 2028 a partir de 2027" não aparece |
| Todas | Offline | Banner global; "Salvar", ações do funil e diálogos de escrita desabilitados |
| Todas | Ação síncrona sem resposta em 15s | Erro com "Tentar novamente" (feedback-states) |

---

## Acessibilidade (obrigatória)

- **Kanban (T1):**
  - Cada coluna é `section` com `aria-labelledby` ("Rascunho, 3 propostas, R$ 1,2 milhão").
  - Bolinhas decorativas, `aria-hidden`: Rascunho `--chart-muted` · Em aprovação `--chart-4` · Aprovada `--status-ok-foreground` · Enviada `--chart-5` · Em negociação `--chart-3`.
  - Card = link com nome acessível completo: "Squad CRM Vendas, versão 1, Heineken, alocação mensal, margem 33% sobre o valor sem imposto, R$ 540 mil, editado hoje".
  - **Sem tooltip dentro do card** (seria `nested-interactive`): a base da margem já está no nome acessível.
- **Tooltips em tabelas (T6, T2):** o gatilho é focável (`button` com `aria-describedby`) para "Abaixo da referência", "Varia por ano" e MarginBadge; nunca span só com hover.
- **Tabelas com rolagem (T2, T6):**
  - `ScrollArea` com `tabIndex=0` e `aria-label` ("Tabela de propostas, role horizontalmente" / "Tabela de pessoas do componente Squad, role horizontalmente").
  - Fade de 24px e scrollbar visível; `<th scope>`; `aria-sort` nas colunas ordenáveis.
- **Stepper (T4):** `aria-current="step"`; sem foco, sem cursor de botão (A6).
- **"Ir para a decisão" (T4):** link para `#decisao`, que move o foco para o Textarea.
- **Painel de decisão (T5):** `section` "Sua decisão sobre a versão 1"; `aria-required` dinâmico no comentário; erros via `aria-describedby`.
- **Prévia (T6):** a região dos KPIs é `aria-live="polite"` com debounce de 300ms. Inputs dos sub-cards com `aria-label` com unidade ("Markup do componente Squad, em porcentagem").
- **Coluna "Alertas" (T6):** badges com texto, nunca só ícone.
- **Cascata e Renovação:** barras `aria-hidden`; rótulos e valores em `dl` lida em ordem (A8).
- **Cenários (T7):** `article` por cenário com `aria-labelledby`; linhas em `dl`/`dt`/`dd`; diferença lida com sinal ("menos 2,1 pontos percentuais").
- **Botões só de ícone:** `aria-label` + Tooltip "Mais ações".
- **Diálogos:** foco preso e retorno ao gatilho (Radix). Primeiro foco no primeiro campo; em AlertDialog, em "Cancelar". Botão de envio bloqueado no D1 é `aria-disabled` (focável), não `disabled`.
- **Toasts:** sucesso em `polite`; todo erro em `assertive`.
- **Overlines:** texto fonte em sentença; CAIXA ALTA só via CSS (`text-overline`, `text-page-title`).
- **axe** (`@axe-core/playwright`, a instalar) sem violações em T1, T5, T6 e T7 no E2E.

---

## Ativos Protegidos

| Ativo | Especificação |
|---|---|
| Ícones | Lucide outline, `currentColor`, 16px inline / 20px em botões. Nesta feature **só** `MoreHorizontal` (menus de linha e de card). Sem ícone em KpiCard (`icon-guidelines.md`). Navegação só com texto; ícone nunca como único indicador de status |
| Ilustrações | Não usa; vazios = título + frase + CTA |
| Motion | GridActionBar com fade de 150ms ease-out; Dialog, AlertDialog, Sheet e toast conforme o DS (150–200ms ease-out). Destaque de 1s em `--muted` no KPI recalculado. Tudo desligado com `prefers-reduced-motion`. **Números, barras da cascata e KPIs nunca animam.** Kanban sem drag-and-drop |
| Paleta | Um único `default` laranja por tela (com a GridActionBar visível, só "Salvar"). `approve` verde **só** em "Aprovar proposta" (painel e D12) e "Confirmar proposta ganha" (D4). Cascata: custo `--chart-muted`, markup `--chart-1`, desconto `--chart-2`, imposto `--chart-4`, contrato `--foreground` |
| Nomenclatura | "Valor do contrato", "Valor sem imposto", "Custo", "Lucro bruto", "Margem sobre o valor sem imposto". Nunca "Preço final", "Preço de tabela", "Custo bruto" ou margem sem base. "Pessoa" (não "Prestador") nas telas de proposta |
| Microcopy | Usar os textos exatos da seção Microcopy; não parafrasear |
| Referência visual | T6 segue a pág. 8 do `screens.pdf` (com Tabs secundárias nos componentes e sem coluna lateral). T1 segue a pág. 4 com as 5 colunas visíveis e os contadores de desfecho |

---

## Novos Componentes do Projeto

| Componente | Descrição | Registrado em custom-components.md |
|---|---|---|
| **ApprovalDecisionPanel** | Card (`id="decisao"`, `section` "Sua decisão sobre a versão N"). **Anatomia:** título · lista de impacto (pares rótulo/valor; valores mono à direita) · Textarea "Comentário" com helper dinâmico · texto de impacto (`text-caption`) · `destructive-outline` "Reprovar" + `approve` "Aprovar proposta" à direita. **Estados:** default; comentário obrigatório (`aria-required`); erro inline (`--status-crit-foreground`); loading dos botões ("Aprovando…"/"Reprovando…", ambos desabilitados); oculto para quem não aprova ou fora de `in_approval`. **Tokens:** `--card`, `--border`, `--muted` (citação), `--approve`, `--status-crit-foreground`. Abaixo da meta, "Aprovar" abre AlertDialog de confirmação (D12) | [ ] pendente (`/cortex:design-update`) |

**Pendências para `/cortex:design-update`** (fora do modo Design; não bloqueiam a implementação):
- [ ] Registrar o **ApprovalDecisionPanel** em `custom-components.md`.
- [ ] **Rótulos e estados extras:**
  - Renovação / Renovação de <nome> (`neutral`) · Arquivada (`neutral`, forma feminina para proposta);
  - estado `neutral` da MarginBadge quando a BU não tem meta.
- [ ] **Rótulos de StatusBadge:**
  - Aprovada (`ok`) · Enviada (`info`) · Em negociação (`info`) · Ganha (`ok`) · Perdida (`neutral`);
  - Reprovada (`crit`) · Substituída (`neutral`);
  - Pessoa (`neutral`) · Perfil genérico (`neutral`);
  - Abaixo da referência (`warn`) · Custo de AAAA (`warn`) · Sem custo (`crit`);
  - Principal (`info`) · Vence em N dias (`warn`) · Vencida (`crit`).
- [ ] **Ajustes de componentes:**
  - GridActionBar: uso ampliado para tabelas e formulários, com o rótulo "N alterações";
  - ProposalCard: linha 2 = cliente, sem "Deck pronto";
  - FinancialSummaryPanel e ScenarioCard no modelo de markup;
  - PricingComponentTabs com Tabs `secondary`.
- [ ] **Componentes do epic-002 ainda fora do catálogo:** RevisionTag, diálogo "Criar ano a partir de" e Sheet "Histórico de revisões".
- [ ] **Token próprio para desconto** em gráfico (`--chart-discount`); hoje a cascata usa `--chart-2`.

---

## Notas para o Dev

1. **Prévia sem custo no client.** KPIs, sub-cards e cascata durante a edição vêm de uma Server Action de **simulação**, que chama o domínio no servidor e devolve o `PricingResultDTO` já serializado conforme a permissão.
   - Nunca calcular no client com custo por pessoa (regra crítica 4).
   - Nunca reimplementar a fórmula fora de `src/domain/pricing`.
2. **Serialização por permissão no servidor.** Sem `person.salary.view` na BU, `serializeProposalVersion` (e a resposta da simulação) omite:
   - o custo por pessoa: colunas, prévia do D6 e detalhamento por ano ("Varia por ano");
   - **todo alerta de referência**: badge, tooltip e contagens no painel e no ScenarioCard.

   Teste de permissão: "não retorna custo de pessoa" e "não retorna alerta de referência", na leitura e na simulação.
3. **Risco aceito: custo agregado com uma pessoa.** O custo agregado de um componente com uma pessoa, e também o lucro e a margem, equivalem ao custo dela.
   - Com a simulação, um perfil sem `person.salary.view` que tenha `proposal.edit` (Gestor, `assigned`) pode pôr qualquer pessoa num componente vazio e ler o resultado. A simulação vira um oráculo de salário.
   - Hoje isso só afeta Gestor e Leitura, ainda não atribuíveis.
   - **Antes de habilitar esses perfis**, definir uma regra de agregação mínima que valha também para a simulação, e atualizar o `architecture.md`. Não bloqueia este épico.
4. **Checagem de permissão no `layout.tsx`** de `/propostas` e `/propostas/[id]`, para o 404 sair antes do streaming (aprendizado do epic-001).
5. **Suspense por bloco.** Cabeçalho (KPIs) e conteúdo da aba em `Suspense` separados; o `loading.tsx` cobre só a estrutura.
6. **Abas são rotas** (`/propostas/[id]`, `/precificacao`, `/cenarios`), não estado local. Cenário em `?cenario=`; vista da lista em `?view=`.
7. **Server Actions como props** dos componentes (o lint proíbe `components → app`).
8. **Formulários:** react-hook-form + Zod (FormField do shadcn), `mode: 'onTouched'`.
9. **Mês de início** = dois `Select` (Mês, Ano), não `<input type="month">` (vira texto livre no Firefox e no Safari).
10. **Toasts do funil:** só quando há efeito que o stepper não mostra (reprovar, revisar). Enviar, aprovar, marcar enviada, em negociação, ganha e perdida mudam o stepper e o status na tela, sem toast (`feedback-states.md`: "mudanças visíveis dispensam toast").
    - `feedback-states.md` pede "toast + resumo" para proposta ganha, porque lá ganhar cria projeto, alocações e parcelas.
    - Neste épico, ganhar só muda o status, então a regra não se aplica. Quando a Fase 3 trouxer esses efeitos, o toast com resumo volta.
11. **Dados fictícios** em dev, preview e E2E (ADR-011 pendente). O seed da proposta MyBar usa pessoas fictícias; o caso de referência da planilha fica só no teste de domínio, com valores agregados.
12. **Tema:** só o escuro. Use tokens; o QA de design valida só o tema escuro.
13. **`@axe-core/playwright`** ainda não está instalado (tech-stack). Instalar no épico, versão exata com mais de 2 semanas.

---

## QA de Design

**Status:** aguardando implementação
**QA obrigatório:** sim (só tema escuro)
**Rodadas:** 0
