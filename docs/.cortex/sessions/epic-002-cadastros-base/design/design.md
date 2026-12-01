# Design Handoff: Cadastros base

**Status:** ready
**Slug:** epic-002-cadastros-base
**Responsável:** Tech Lead (sem designer dedicado)
**GATE-D:** aprovado em 2026-12-01T09:23:24-03:00
**Aprovação do PM:** liberado em 2026-12-01T09:23:24-03:00 (Tech Lead atuando como PM; sem Linear — registro neste arquivo e no manifesto)

> **Sem link Figma** (o projeto não usa Figma). A spec visual completa está em [`archive/design-spec.md`](archive/design-spec.md), e a seção **"Regras de conformidade"** dela prevalece sobre o resto da spec.
> Referência visual: `docs/assets/screens.pdf` p.13, usada em T0 e T1 · Resumo do mês. Tema: só o escuro (canônico); o tema claro está pendente no DS.
> Leia este documento primeiro. Abra a spec completa só quando precisar do detalhe visual de uma tela.

---

## Telas desta feature

| # | Tela / Fluxo | Rota | Descrição |
|---|---|---|---|
| T0 | Shell da seção | `/cadastros` (layout; `page.tsx` redireciona para a 1ª aba permitida) | PageHeader "Cadastros e metas", abas (rotas) e Select "Ano fiscal" (`?ano=`) nas abas com ano |
| T1 | Tabela de referência | `/cadastros/tabela-referencia` | Sub-abas "Resumo do mês" (layout da tela 13, com margem implícita) e "Grade anual" (MonthlyGrid cargos × meses) |
| T2 | Prestadores | `/cadastros/prestadores` | Lista com filtros, status, contrato no ano, custo mensal (diluído) e custo/hora |
| T3 | Prestador · plano anual | `/cadastros/prestadores/[id]` | 4 KpiCards de custo, grade de contrato (+ 13ª nota calculada) e matriz itens × meses |
| T4 | Cargos | `/cadastros/cargos` | Tabela cargo + nível; Dialog de criação e edição |
| T5 | Itens de custo | `/cadastros/itens` | MonthlyGrid itens × meses (custo por pessoa), sub-abas Todos/Ferramentas/Benefícios |
| T6 | Clientes | `/cadastros/clientes` | Tabela; Sheet com contatos repetíveis |
| T7 | BUs e metas | `/cadastros/bus` | Card de BUs; card de metas do ano (receita sem imposto, margem e limites do semáforo) |
| D1 | Criar N+1 a partir de N | Dialog | Cópia de ano com resumo do impacto e reajuste opcional (T1, T5) |
| D2 | Histórico de revisões | Sheet | Lista de revisões e grade em leitura com as diferenças marcadas |

Ordem das abas: **Tabela de referência · Prestadores · Cargos · Itens de custo · Clientes · BUs e metas**. O Select de ano só aparece em T1, T2/T3, T5 e T7.

---

## Interações e Comportamentos

| Tela | Ação do usuário | Resultado esperado |
|---|---|---|
| Todas as grades | "Editar grade" / "Editar preços" / "Editar plano" / "Editar metas" | Células viram Input, o cabeçalho esconde as ações (editar, copiar, criar), a GridActionBar aparece (fade de 150ms ease-out; sem fade com reduced motion) e "Salvar" passa a ser o único botão `default` |
| Grade em edição | Digitar numa célula | A célula fica marcada como alterada (`--status-info` + texto oculto "alterado nesta edição") e o contador da GridActionBar atualiza |
| Grade em edição | Colar do Google Sheets | Os valores separados por tab/linha preenchem a partir da célula ativa, para a direita e para baixo; valores inválidos ficam marcados com erro por célula |
| Grade em edição | Ctrl+Shift+→ ou botão `icon-sm` (ArrowRightToLine) na célula | Copia o valor da célula para os meses seguintes até dezembro |
| Grade (teclado) | Tab | Entra na grade **uma vez** (roving tabindex); setas movem entre células; Home/End vão ao início e ao fim da linha; Enter edita ou confirma; Esc desfaz a digitação da célula |
| Grade em edição | "Salvar" em **T1 ou T3** | Abre AlertDialog com o impacto (ver Microcopy); "Salvar revisão N" grava e mostra toast |
| Grade em edição | "Salvar" em **T5 ou T7** | Grava direto e mostra toast: T7 "Metas salvas · revisão N."; T5 "Grade salva." (em T5 cada item tem revisões próprias, não há número de revisão da grade — aceito no QA, 01/12/2026) |
| Grade em edição | "Descartar alterações" ou sair da tela | AlertDialog "Descartar alterações?" (também no `beforeunload`) |
| Grade em edição | Célula inválida | Mensagem própria ligada por `aria-describedby`; a GridActionBar lista os erros como links que focam a célula; "Salvar" fica desabilitado |
| Grade em edição | Offline | "Salvar" desabilitado, com Tooltip de "sem conexão" |
| T3 em edição | Alterar contrato ou itens | Os KpiCards recalculam na hora (sem debounce: não são região `aria-live`, ver feedback-states 1.5.0; sem animar números) e aparece o Badge neutral "Prévia, não salva" |
| T3 | Marcar o checkbox "todo o ano" de um item | Marca todos os meses com preço (fica tri-state quando parcial) |
| T3 | Menu do cabeçalho de mês | "Copiar de <mês anterior>" · "Desmarcar todos" |
| T3 | Combobox "Adicionar item" | Lista itens ativos com preço no ano; ao adicionar, marca todos os meses com preço |
| T1, T3, T5, T7 | "Criar 2028 a partir de 2027" | Dialog D1 com o impacto; cria a revisão 1 do novo ano e navega para `?ano=2028` |
| T1, T3, T7 | "Ver histórico" | Sheet D2 da grade; ao selecionar uma revisão, mostra a grade dela em leitura com as diferenças marcadas. Em T3 a grade da revisão mostra só a linha de contrato (aceito no QA) |
| T5 | Menu da linha → "Ver histórico de preços" | Sheet D2 **do item** (em T5 cada item tem revisões próprias; não existe histórico da grade inteira) |
| T1 | Sub-aba "Resumo do mês" + Select "Mês" | Tabela da tela 13 para o mês escolhido (padrão: mês corrente no ano corrente, senão janeiro) |
| T2 | Clicar na linha ou em "Abrir plano" | Navega para T3 mantendo `?ano=` |
| T2 | Ordenar coluna | `aria-sort` atualizado |
| T4, T5, T6, T7 | "Arquivar" no menu da linha | AlertDialog com o impacto; se houver bloqueio, o item fica **desabilitado** com o motivo no Tooltip e em texto oculto |
| T7 | "Distribuir valor anual igualmente" | Abre Input "Valor anual" + "Distribuir valor"; o resto vai para os primeiros meses |
| Formulários | Sair do campo / enviar | react-hook-form + Zod, `mode: 'onTouched'` (1ª validação ao sair do campo ou no envio; depois revalida a cada digitação — feedback-states 1.5.0), erro inline abaixo do campo |

---

### Ações de cabeçalho por tela (um único `default` por tela)

| Tela | `default` (laranja) | `outline` | Observação |
|---|---|---|---|
| T1 · Grade anual | "Editar grade" | "Ver histórico", "Criar 2028 a partir de 2027" | Na sub-aba Resumo do mês só aparecem os `outline` |
| T2 | "Novo prestador" | — | |
| T3 | "Editar plano" | "Editar dados", "Ver histórico", "Criar 2028 a partir de 2027" | |
| T4 | "Novo cargo" | — | |
| T5 | "Novo item" | "Editar preços", "Criar 2028 a partir de 2027" | |
| T6 | "Novo cliente" | — | |
| T7 | "Editar metas" (card Metas) | "Nova BU" (card BUs), "Ver histórico", "Criar 2028 a partir de 2027" | |

- **Modo edição:** as ações do cabeçalho somem e "Salvar" (GridActionBar) é o único `default`.
- **Empty state:** o CTA do vazio é o único `default`; o `default` do cabeçalho não é renderizado enquanto não há dados.
- **Somente leitura:** nenhum botão de edição é renderizado.

---

## Regras de Negócio

As regras de negócio completas estão em [`../context.md`](../context.md), regras 1–23. As que afetam a UI:

- **Salário nunca chega ao client.**
  - Contrato, 13ª nota, custo anual, mensal e por hora, custo médio, margem implícita, histórico do contrato e cópia do plano ficam **fora do DTO** para quem não tem `person.salary.view`.
  - A UI não tem coluna escondida nem blur.
  - O rodapé "custo mensal somado" de T2 também não aparece para esse perfil.
- **Perfis de edição:**
  - BUs, metas e tabela de referência são editadas só pela **Diretoria geral**.
  - Cargos, itens e clientes podem ser editados pela Diretoria geral e pelo Diretor da BU.
  - Prestadores só da própria BU.
  - Sem permissão de edição, os botões não são renderizados (ver o texto de somente leitura em Microcopy).
- **Custo mensal (diluído)** = (Σ contrato + contrato de dez como 13ª nota + Σ itens do ano) ÷ 12. Custo/hora = custo mensal ÷ 160.
  - A UI só exibe o cálculo do servidor/domínio; **nunca reimplementa a fórmula**.
  - Caso de referência: R$ 11.600,00 e R$ 72,50.
- **Quem edita prestador sempre vê o salário dele neste épico** (Diretoria geral: todas as BUs; Diretor da BU: a própria BU; Gestor e Leitura não editam nem são atribuíveis). Por isso a confirmação de T3 sempre mostra valores. Se um perfil de edição sem salário surgir depois, a matriz de itens fica em leitura até haver um texto de confirmação sem valores.
- **Custo de item é por pessoa:** cada prestador vinculado no mês recebe o custo inteiro do item.
- **Vínculo bloqueado:** item sem preço no mês ou arquivado não pode ser vinculado naquele mês.
- **Prestador desligado:** meses após o desligamento ficam desabilitados, e o prestador não é copiado para o ano seguinte.
- **Margem implícita:**
  - Fórmula: (preço de referência − custo médio de prestadores **ativos** no cargo e nível) ÷ preço de referência.
  - Limite de destaque **global de 35,0%**, vindo do servidor: MarginBadge warn entre o limite e 5 pp abaixo dele; crit abaixo disso.
  - Cargo sem prestador ativo mostra "Sem base" (neutral).
- **Meta de receita** é sobre o **valor sem imposto**; a meta de margem também.
- **Limites do semáforo:**
  - Margem, ocupação e receita: o limite de "Atenção" é ≤ o de "No alvo".
  - Recebimentos em atraso: o limite de "Atenção" é ≥ o de "No alvo".
- **Grades:** cada salvamento cria uma revisão nova. Uma revisão desatualizada falha com conflito (ver Edge Cases).
- **Cópia de ano:** não sobrescreve um ano que já existe.
- **Bloqueios de arquivamento:**
  - BU com prestador ativo ou em contratação não pode ser arquivada.
  - Cargo usado por prestador ativo ou em contratação também não.
- **CNPJ** é validado pelos dígitos verificadores e único entre clientes não arquivados.

---

## Microcopy

*Textos exatos; não parafrasear. Títulos em caixa de sentença na fonte, com CAIXA ALTA aplicada por CSS.*

| Tela | Elemento | Texto exato |
|---|---|---|
| T0 | Caption | "Base usada em todos os cálculos de custo, preço e margem" (+ " · BU Heineken" em Prestadores e BUs e metas) |
| T0 | Título | "Cadastros e metas" |
| T0 | Select | "Ano fiscal" |
| T0 | Abas | "Tabela de referência", "Prestadores", "Cargos", "Itens de custo", "Clientes", "BUs e metas" |
| Grades | Botões | "Editar grade" (T1) · "Editar preços" (T5) · "Editar plano" (T3) · "Editar metas" (T7) · "Salvar" · "Descartar alterações" · "Ver histórico" · "Criar 2028 a partir de 2027" |
| Grades | Unidade | "Valores em R$" (sempre visível junto da grade) · T5: "Valores em R$ por pessoa e mês" |
| Grades | Coluna de total | "Total 2027" (T1 usa "Média") |
| Grades | Legenda | "▌ valor diferente do mês anterior" |
| Grades | Tooltip do atalho | "Preencher até dezembro" |
| Grades | Contador | "1 célula alterada" / "3 células alteradas" · "1 célula com valor inválido" / "2 células com valor inválido" |
| Grades | Erro genérico ao salvar (toast `assertive`) | "Não foi possível salvar a grade. Tente novamente em instantes." |
| Grades | Link antes da grade (visível no foco) | "Ir para ações da grade" |
| Grades | Erro de célula | "Contrato · mar/27: informe um valor maior ou igual a zero." |
| Grades | Toast de sucesso | "Grade salva · revisão 4." |
| Grades | Toast de conflito | "Esta grade foi alterada por Ana S. às 10:14. Recarregue para ver a revisão atual. Suas alterações não foram salvas." · ação "Recarregar" |
| Grades | Descartar (AlertDialog) | "Descartar alterações?" · "Você alterou 3 células e não salvou." · "Continuar editando" · "Descartar alterações" (destructive-outline) |
| Grades | Offline (Tooltip) | "Sem conexão. Alterações não serão salvas até reconectar." |
| Grades | Metadado de revisão (`text-caption`, `--subtle-foreground`, sem Badge) | "Revisão 4 · Ana S. · 19/11/2026" · origem agente: "Revisão 4 · Agente · Claude a pedido de Ana S. · 19/11/2026" |
| Somente leitura | Caption | "Somente a Diretoria geral edita metas e a tabela de referência." |
| Erro bloqueante | Card | "Não foi possível carregar os cadastros. Tente novamente em instantes." · "Tentar novamente" |
| T1 | Colunas | "Cargo", "Nível", "Preço/hora", "Preço/mês", "Custo médio/mês", "Margem implícita" |
| T1 | Nota | "Preço/hora = preço/mês ÷ 160 h. Cargos abaixo de 35,0% de margem implícita aparecem em destaque." |
| T1 | Tooltip da margem | "Margem implícita = (preço de referência − custo médio) ÷ preço de referência. Preço de referência sem imposto. Custo médio = custo mensal diluído dos prestadores ativos no cargo e nível." |
| T1 | Sem base (Tooltip) | "Nenhum prestador ativo neste cargo e nível em 2027." |
| T1 | Sem permissão | "Seu perfil não dá acesso a custos individuais. A margem implícita não é exibida." |
| T1 | Salvar (AlertDialog) | "Ao confirmar, a tabela de referência de 2027 passa a valer com 5 células alteradas em 3 cargos. Propostas já enviadas mantêm os valores congelados." · "Salvar revisão 5" |
| T1 | Callout info (na página do **ano criado**, aceito no QA) | "2028 criado a partir de 2027 com reajuste de 6%. Propostas já enviadas mantêm os valores congelados." |
| T1 | Vazio (ano) | "Nenhum preço de referência para 2028. Crie 2028 a partir de 2027 ou preencha a grade." · CTA "Criar 2028 a partir de 2027" · secundário "Preencher grade" |
| T1 | Vazio (cargos) | "Nenhum cargo cadastrado. Cadastre os cargos para montar a tabela de referência." · CTA "Ir para Cargos" |
| T2 | Colunas | "Prestador", "Cargo", "Nível", "BU" (só para a Diretoria geral), "Status", "Contrato no ano", "Custo mensal (diluído)", "Custo/hora" |
| T2 | Tooltip "Custo mensal (diluído)" | "(contrato no ano + 13ª nota + itens no ano) ÷ 12" |
| T2 | Status | "Ativo" (ok) · "Em contratação" (info) · "Desligado" (neutral) |
| T2 | Filtros | "Status": "Ativos e em contratação" / "Todos" / "Desligados" · "Cargo" |
| T2 | CTA | "Novo prestador" · ação de linha "Abrir plano" |
| T2 | Rodapé | "8 prestadores · custo mensal somado R$ 96.420,00 (diluído)" |
| T2 | Sem permissão | "Seu perfil não dá acesso a valores de contrato." |
| T2 | Vazio | "Nenhum prestador cadastrado em BU Heineken. Cadastre o primeiro prestador para calcular custos." · CTA "Novo prestador" |
| T2 | Filtro vazio | "Nenhum prestador com esses filtros." · "Limpar filtros" |
| T2 | Sem plano | Badge "Sem plano em 2028" |
| T2/T3 | Dialog | Título "Novo prestador" / "Editar dados" · labels "Nome", "E-mail" (placeholder "Opcional"), "Cargo" (Combobox único "Cargo · Nível", placeholder "Escolha cargo e nível" — aceito no QA), "BU" (só com 2+ BUs), "Status", "Início", "Fim" (helper "Opcional": data nativa não tem placeholder) · botões "Cadastrar prestador" / "Salvar" |
| T2/T3 | Validação | "Informe o nome do prestador." · "Escolha um cargo." · "A data de fim precisa ser depois do início." · "E-mail inválido. Confira o endereço." |
| T2/T3 | Toast | "Prestador cadastrado." · "Dados do prestador atualizados." |
| T3 | KPIs | "Custo mensal (diluído)" — caption "(contrato + 13ª nota + itens) ÷ 12" · "Custo/hora" — "custo mensal ÷ 160 h" · "Custo anual" — "2027" · "Contrato no ano" — "12 notas + 13ª de dezembro" |
| T3 | Badge de prévia | "Prévia, não salva" |
| T3 | Cards | "Contrato" · linha "13ª nota" (Tooltip "Igual ao contrato de dezembro") · "Ferramentas e benefícios" · total "Total de itens no mês" |
| T3 | Combobox | placeholder "Buscar ferramenta ou benefício" |
| T3 | Célula indisponível | "Figma sem preço em abr/27. Cadastre o preço em Itens de custo." · "Item arquivado em 10/03/2027." |
| T3 | Salvar (AlertDialog) | "Ao confirmar, o custo mensal de Ana Souza em 2027 passa de R$ 11.600,00 para R$ 12.103,75. Propostas em rascunho que usam Ana Souza serão recalculadas quando existirem; propostas enviadas não mudam." · "Salvar revisão 4" |
| T3 | Sem plano | "Ana Souza não tem plano em 2028. Crie a partir de 2027 ou preencha o contrato." · CTA "Criar 2028 a partir de 2027" · secundário "Preencher plano" |
| T3 | Sem itens | "Nenhuma ferramenta ou benefício em 2027." |
| T3 | Desligado | Alert info "Desligado em 31/08/2027. O plano de 2027 continua no histórico; anos seguintes não são criados." |
| T3 | Sem permissão | Alert info "Seu perfil não dá acesso a valores de contrato. Mostrando apenas ferramentas e benefícios." |
| T4 | Dialog | "Novo cargo" · "Cargo" (placeholder "Eng. de dados") · "Nível": "Júnior" / "Pleno" / "Sênior" · "Cadastrar cargo" |
| T4 | Duplicado | "Já existe Eng. de dados · Pleno. Escolha outro nível ou edite o cargo existente." |
| T4 | Toasts | "Cargo cadastrado." · "Cargo atualizado." · "Cargo arquivado." |
| T4 | Arquivar | "Arquivar Eng. de dados · Pleno? Ele deixa de aparecer em novos cadastros. Prestadores e preços já registrados continuam." · "Arquivar cargo" |
| T4 | Bloqueio (Tooltip) | "3 prestadores ativos ou em contratação usam este cargo. Altere o cargo deles primeiro." |
| T4 | Vazio | "Nenhum cargo cadastrado. Cadastre cargos e níveis para usar na tabela de referência e nos prestadores." · CTA "Novo cargo" |
| T5 | Sub-abas | "Todos" · "Ferramentas" · "Benefícios" |
| T5 | Dialog | "Novo item" · "Nome" (placeholder "Google Workspace") · "Tipo": "Ferramenta" / "Benefício" · "Fornecedor" (placeholder "Opcional") · "Observação" (placeholder "Opcional") · "Cadastrar item" |
| T5 | Menu da linha | "Editar dados" · "Ver histórico de preços" · "Arquivar item" |
| T5 | Toast | "Figma cadastrado. Preencha o preço mensal na grade." · ação "Editar preços" |
| T5 | Sem preço | Badge warn "Sem preço em 2028" |
| T5 | Arquivar | "Arquivar Figma? Ele deixa de aparecer para novos meses. Os vínculos e custos já registrados continuam." · "Arquivar item" |
| T5 | Vazio | "Nenhuma ferramenta ou benefício cadastrado. Cadastre itens como Slack, Google Workspace ou Caju." · CTA "Novo item" |
| T6 | Sheet | "Novo cliente" · "Nome" · "Razão social" · "CNPJ" (placeholder "12.345.678/0001-90") · contatos "Nome", "E-mail", "Telefone", "Papel" (placeholder "Compras, financeiro…") · "Adicionar contato" · "Remover contato" · "Cadastrar cliente" |
| T6 | Validação | "CNPJ inválido. Confira os 14 dígitos." · "Já existe um cliente com este CNPJ: Heineken Brasil." |
| T6 | Toasts | "Cliente cadastrado." · "Cliente atualizado." · "Cliente arquivado." |
| T6 | Arquivar | "Arquivar Heineken Brasil? Ele deixa de aparecer em novas propostas. O histórico continua." · "Arquivar cliente" |
| T6 | Vazio | "Nenhum cliente cadastrado. Cadastre o cliente da BU para usar nas propostas." · CTA "Novo cliente" |
| T7 | Títulos dos cards | "BUs" · "Metas 2027" |
| T7 | Toasts | "BU cadastrada." · "BU atualizada." · "BU arquivada." · "Metas salvas · revisão 2." |
| T7 | Metas | "Meta de margem (%)" — helper "Sobre o valor sem imposto" · "Meta de receita no ano (valor sem imposto)" · grade "Receita (meta, sem imposto)" · "Distribuir valor anual igualmente" → "Valor anual" + "Distribuir valor" |
| T7 | Limites | Card "Limites do semáforo" · linhas "Margem real vs. orçada", "Ocupação do time", "Receita vs. meta anual", "Recebimentos em atraso" · colunas "No alvo", "Atenção", "Crítico" (derivado: "abaixo de 30,0%" / "acima de R$ 200.000") |
| T7 | Erro de limite | "O limite de Atenção precisa ser menor ou igual ao de No alvo." (recebimentos: "maior ou igual") |
| T7 | Dialog BU | "Nova BU" · "Nome" · "Identificador" (helper "Usado em links. Não pode ser alterado depois.") · "Diretor responsável" (placeholder "Opcional") · "Cadastrar BU" |
| T7 | Arquivar BU | "Arquivar BU Varejo? Ela deixa de aparecer no seletor de BU. Metas e histórico continuam consultáveis." · "Arquivar BU" |
| T7 | Bloqueio (Tooltip) | "8 prestadores ativos ou em contratação. Transfira ou desligue os prestadores primeiro." |
| T7 | Vazio de metas | "Nenhuma meta para BU Heineken em 2027. Defina a meta de receita e de margem." · CTA "Editar metas" · secundário "Criar 2027 a partir de 2026" (se existir) |
| D1 | Título / botão | "Criar 2028 a partir de 2027" · "Cancelar" · "Criar 2028" |
| D1 | Corpo T3 | "Ao confirmar, o sistema cria o plano de 2028 de Ana Souza com o mesmo contrato e os mesmos itens mês a mês de 2027. 2027 não muda." |
| D1 | Corpo T1 | "Ao confirmar, o sistema cria a tabela de 2028 para 9 cargos, copiando 2027 mês a mês com o reajuste informado. 2027 não muda." |
| D1 | Corpo T5 | "Ao confirmar, o sistema cria os preços de 2028 para 14 itens ativos, com o reajuste informado. 2027 não muda." |
| D1 | Corpo T7 | "Ao confirmar, o sistema cria as metas de 2028 de BU Heineken iguais às de 2027. 2027 não muda." |
| D1 | Reajuste | "Reajuste (%)" · placeholder "0" · helper "Aplicado a cada mês e arredondado ao centavo." |
| D1 | Já existe | "2028 já existe. Abra 2028 para alterar os valores." |
| D1 | Loading do botão | "Criando 2028…" |
| D1 | Toast | "2028 criado a partir de 2027." |
| D2 | Título | "Histórico de revisões · Contrato de Ana Souza · 2027" |
| D2 | Linha | "Revisão 3 · Ana S. · 19/11/2026 10:14 · [Tela] · 2 células alteradas" (badge "Tela" neutral / "Agente · Claude" info) |
| D2 | Vazio | Título "Sem alterações desde a criação" · "Esta grade tem apenas a revisão inicial (Ana S., 19/11/2026)." · CTA "Fechar histórico" |

---

## Edge Cases e Comportamentos Ocultos

| Tela | Situação | Comportamento esperado |
|---|---|---|
| Todas | Perfil sem `person.salary.view` | Os campos não existem no DTO; o servidor filtra. Teste de permissão obrigatório, inclusive na auditoria e no log |
| Todas | Recurso de outra BU (Diretor da BU) | 404 padrão, sem revelar existência; checagem no `layout.tsx` do segmento antes do streaming (aprendizado do epic-001) |
| Todas | Revisão desatualizada ao salvar | Toast de conflito `assertive`; as alterações locais ficam na tela até "Recarregar" |
| Todas | Ação síncrona > 15s | Toast de erro com "Tentar novamente" |
| Grades | Valores grandes (R$ 10+ mi na meta de receita) | Célula mínima de 88px com `tabular-nums`; a coluna **cresce** para caber o maior valor (nunca reticências em número) |
| Grades | Texto longo na 1ª coluna fixa (cargo, item, cliente, razão social) | Truncar com reticências em 200px, com Tooltip mostrando o texto completo |
| T1 | Margem implícita negativa (custo médio > preço de referência) | Formato com sinal de menos tipográfico ("−12,0%") e MarginBadge crit |
| Grades | Overflow horizontal (sempre: a grade tem cerca de 1.376px e a área útil cerca de 900–1.060px) | ScrollArea focável, 1ª coluna e total fixos, fade de 24px (`transparent` → `--card`), scrollbar visível; `scroll-padding` para o foco não ficar coberto |
| Grades | Colar com mais colunas do que o restante do ano | Ignora o excedente e mostra um aviso na GridActionBar: "4 valores colados além de dezembro foram ignorados." |
| Grades | Valor negativo, texto ou mais de 2 casas decimais | Célula inválida com mensagem própria; "Salvar" desabilitado |
| Grades | Nada alterado | "Salvar" desabilitado |
| T1 | Cargo com 1 prestador | Custo médio = custo dessa pessoa; por isso a coluna e a margem só aparecem para quem tem `person.salary.view` |
| T1 | Ano sem cargos ativos | Vazio "Nenhum cargo cadastrado…" |
| T2/T3 | Nome longo | Truncar com reticências na tabela (Tooltip com o nome completo); quebrar linha no cabeçalho de T3 |
| T3 | Prestador `hiring` | Plano permitido com contrato estimado; entra nos KPIs dele, mas **não** no custo médio do cargo (T1) |
| T3 | 0 itens no ano | Card com "Nenhuma ferramenta ou benefício em 2027." e o Combobox |
| T3 | Item arquivado no meio do ano | Meses passados mantêm o vínculo; meses futuros ficam desabilitados, com motivo |
| T3 | Desligado em 31/08 | Set–dez desabilitados, com texto oculto "após o desligamento em 31/08/2027" |
| T5 | Item sem preço no ano | Linha com "—" e Badge warn "Sem preço em 2028"; não pode ser vinculado em T3 |
| T6 | Muitos contatos | Coluna mostra o primeiro nome + "+N"; o Sheet rola internamente |
| T7 | Valor anual não divisível por 12 | Os centavos restantes vão para os primeiros meses (`fillEvenly`) |
| D1 | Ano de destino já existe | Erro inline no Dialog "2028 já existe…"; botão desabilitado |
| D1 | T3 de prestador desligado | A opção de cópia não aparece |

---

## Acessibilidade (obrigatória)

- **Grade:**
  - `<table>` semântica com `<th scope>`.
  - Roving tabindex: Tab entra na grade uma vez; setas movem entre células; Home/End vão ao início e ao fim da linha.
  - Link "Ir para ações da grade" antes da grade, visível no foco.
- **ScrollArea:** `tabIndex=0` e `aria-label="Grade de 2027, role horizontalmente"`.
- **Células numéricas:**
  - `aria-label` com a unidade: "Contrato, março de 2027, em reais". É obrigatório porque a célula não mostra R$.
  - Célula alterada: texto oculto "alterado nesta edição".
  - Célula inválida: `aria-invalid` + `aria-describedby` apontando para a mensagem da célula.
- **Atalho "Preencher até dezembro":** `aria-keyshortcuts="Control+Shift+ArrowRight"`; o botão `icon-sm` fica com `tabIndex=-1` e `aria-label="Preencher Contrato de março a dezembro com R$ 9.000,00"`.
- **Matriz de itens:**
  - Em leitura: texto oculto "vinculado" / "não vinculado" em cada célula (o ícone `Check` é decorativo, `aria-hidden`).
  - Checkbox "todo o ano": `aria-checked="mixed"` quando parcial e `aria-label="Figma em todos os meses de 2027"`.
  - Meses desabilitados: motivo em texto oculto.
- **Limites do semáforo:** cada input com `aria-label` (ex.: "Margem real vs. orçada, limite No alvo, em %").
- **Legenda:** o glifo "▌" é `aria-hidden`; o marcador tem texto oculto "valor diferente do mês anterior" na célula.
- **Foco não encoberto:**
  - `scroll-padding-left` = 200px (1ª coluna).
  - `scroll-padding-right` = largura da coluna de total.
  - `scroll-padding-bottom` = altura da GridActionBar.
  - 4px de espaço interno nas células para o anel de foco não ser cortado.
- **Toasts:** sucesso em `polite`; **todo** erro (conflito, falha ao salvar, timeout) em `assertive`.
- **Ordenação:** `aria-sort` nas colunas ordenáveis de T2.
- **Validação:** axe (`@axe-core/playwright`) sem violações em T1, T3 e T5.

---

## Ativos Protegidos

| Ativo | Especificação |
|---|---|
| Ícones | Lucide outline, `currentColor`, 16px inline / 20px em botões; nesta feature só `ArrowRightToLine` (atalho) e `Check` (matriz em leitura); nunca como único indicador de status |
| Ilustrações | Não usa; vazios = título + frase + CTA |
| Motion | GridActionBar com fade de 150ms ease-out (desligado com `prefers-reduced-motion`); Dialog, Sheet e toast conforme o DS; **números e KPIs nunca animam** |
| Paleta | Um único `default` laranja por tela (no modo edição, só "Salvar"); `approve` verde não é usado nesta feature |
| Microcopy | Usar os textos exatos da seção Microcopy; não parafrasear |
| Referência visual | T1 · Resumo do mês segue a tela 13 do `screens.pdf` (colunas, MarginBadge, nota de rodapé) |

---

## Novos Componentes do Projeto

| Componente | Descrição | Registrado em custom-components.md |
|---|---|---|
| **MonthlyGrid** | Table + ScrollArea. 1ª coluna (200px) e total (120px) fixos, 12 meses de 88px `tabular-nums` alinhados à direita, cabeçalho `jan/27`. Modos leitura e edição. Variante de célula `number` (Input) e `checkbox` (matriz itens × meses do prestador, com "todo o ano" tri-state e menu por mês). Linha de total. Marcador de mudança em `--muted-foreground` + legenda. Roving tabindex. Estados: default; hover (linha em `--muted`); focus (anel `--ring` 2px, offset 2px); disabled (célula `--muted`, texto `--muted-foreground`, motivo em Tooltip e texto oculto); loading (Skeleton de 6 linhas); empty (por tela) | [x] registrado em 01/12/2026 (v1.1.0) |
| **GridActionBar** | Barra sticky no rodapé do conteúdo (`--card`, borda superior). Contador de alterações (Badge info), lista de erros com link para a célula, "Descartar alterações" (outline) e "Salvar" (default). "Salvar" fica desabilitado sem alterações, com inválidos ou offline; Spinner + "Salvando…" | [x] registrado em 01/12/2026 (v1.1.0) |

Registrados no Design Context em 01/12/2026 (CHANGELOG 1.1.0–1.3.0):
- [x] Button `icon-sm` (24×24) e Tabs `secondary` (underline neutro) — components.md
- [x] Rótulos de StatusBadge "Ativo", "Em contratação", "Desligado", "Arquivado" — custom-components.md
- [x] Exceções "célula sem R$" (content-guidelines.md) e "PageHeader sem BU em abas globais e sem data de referência" (custom-components.md)
- [x] Glossário: "Prestador" e "valores de contrato" — content-guidelines.md
- [x] Marcador de mudança em `--muted-foreground` — design-system.md
- [ ] Validação do tema claro (o QA desta feature cobre só o escuro) — continua pendente no DS

---

## Notas para o Dev

1. **Fórmula só no domínio.** A prévia dos KPIs em T3 usa `providerYearCost` de `src/domain/cost`. Se o lint de fronteira impedir `components → domain`, use uma Server Action de leitura para a prévia. Nunca reimplemente a fórmula no client.
2. **Suspense por bloco.** O `loading.tsx` do segmento cobre só o cabeçalho e as abas; KPIs, grade e matriz ficam em `Suspense` separados.
3. **Checagem de permissão no `layout.tsx`** de `/cadastros` e de `/cadastros/prestadores/[id]`, para o 404 sair real antes do streaming (aprendizado do epic-001, fase 5).
4. **Formulários com react-hook-form + Zod** (FormField do shadcn), `mode: 'onTouched'` (feedback-states 1.5.0). Não repita o desvio A18 do epic-001.
5. **Tabela semântica** (`<table>`, `<th scope>`), não `role="grid"` custom; o roving tabindex fica sobre as células.
6. **Server Actions como props** dos componentes (o lint proíbe `components → app`; aprendizado do epic-001).
7. **Dados fictícios** em dev, preview e E2E (ADR-011 pendente). Nada de valor real de contrato.
8. **Tema:** só o escuro (canônico). Use tokens para o tema claro funcionar quando for validado. **O QA de design valida só o tema escuro** até o tema claro ser aprovado via `/cortex:design-update`.
9. **PageHeader sem data de referência:** cadastros não têm data de referência (o contexto temporal é o Select "Ano fiscal"). Exceção registrada junto com "PageHeader sem BU em abas globais", pendente de `/cortex:design-update`.
10. **axe** (`@axe-core/playwright`) sem violações em T1, T3 e T5 no E2E.

---

## QA de Design

**Status:** aprovado
**Aprovado em:** 2026-12-01 (rodada 2)
**Responsável:** Davilson de Castro (Tech Lead, responsável pelo design)
**Rodadas realizadas:** 2
**QA obrigatório:** sim (só tema escuro)

### Resultado do QA de Design — rodada 1

**Data:** 2026-12-01
**Preview revisado:** sem preview hospedado. App local (`next dev` + Mongo em memória, seed fictício), capturas Playwright 1440×900 de 31 telas e estados, perfis Diretoria geral e Gestor. Microcopy conferida contra o código (80 textos, todos presentes).
**Contexto:** o PR #2 foi mergeado antes do QA; as correções vão em branch nova.

**Telas aprovadas:** T0 Shell · T2 Prestadores · T4 Cargos · T6 Clientes (com observação 5) · T7 BUs e metas (com observações 3 e 4) · D1 Criar ano · D2 Histórico
**Telas com pendências:** T1 Tabela de referência ✗ (1) · T3 Prestador ✗ (1) · T5 Itens de custo ✗ (1)

**Conformes:**
- estados vazios (ano, sem plano, filtro, sem preço);
- AlertDialogs de salvar com impacto e de descartar;
- validação inline;
- **Gestor sem nenhum valor de contrato** em T1, T2 e T3;
- um único `default` por tela;
- Ativos protegidos (ícones, paleta, motion sem animar números).

| # | Tela | Problema | Severidade | Como corrigir |
|---|---|---|---|---|
| 1 | T1 · Grade anual e T5, em leitura | A página inteira rola na horizontal (2019px numa janela de 1440px). Os `span.sr-only` das células (", em reais", ", valor diferente do mês anterior") são `position:absolute`, e como a célula não é posicionada eles escapam do contêiner de overflow da MonthlyGrid. Em T7 o card corta o excesso. | Crítico | `relative` na célula (`td`) da MonthlyGrid em leitura (ou no contêiner de scroll); teste E2E com `scrollWidth === innerWidth` em T1 e T5 |
| 2 | T3 · KpiCards | Valores grandes quebram linha: "R$" fica numa linha e o número na outra (Custo mensal, Custo anual e Contrato no ano). | Relevante | `whitespace-nowrap` no valor do KpiCard; se não couber em 1280px, reduzir o tamanho de `text-kpi` nesse card |
| 3 | T5 e T7 · GridActionBar | Ao entrar em edição já aparece o Badge "0 células alteradas". | Observação | Mostrar o contador só com 1+ alteração |
| 4 | T7 · edição de metas | "Nova BU" continua visível no modo edição; a spec manda esconder as ações do cabeçalho. | Observação | Ocultar "Nova BU" enquanto `editing` |
| 5 | T6 · Sheet de cliente | Com CNPJ inválido, o texto digitado fica vermelho; o erro deve aparecer só na borda e na mensagem. | Observação | Remover a cor de erro do texto do input do CNPJ |
| 6 | T0 · cabeçalho | O título desloca 2px entre abas com e sem o Select "Ano fiscal". | Observação | Altura mínima fixa na linha do cabeçalho |

**Divergências aceitas nesta rodada:** foram registradas acima nas tabelas de Interações e Microcopy.
- Cargo · Nível num único Combobox.
- Histórico de T3 mostra só o contrato.
- Toast "Grade salva." em T5.
- Callout de cópia na página do ano criado.
- Validação `onTouched` e prévia sem debounce (Design Context 1.5.0).
- Campo BU só com 2+ BUs.
- Os itens já formalizados no Design Context 1.5.0: data nativa, scroll nativo e colunas de 128px na MonthlyGrid, limitação do voltar do navegador.

**Não verificado nesta rodada:**
- axe (`@axe-core/playwright` não instalado);
- tablet e mobile: N/A, o produto é desktop com mínimo de 1280px;
- navegação por teclado: coberta pelos E2E, sem revisão visual.

**Status geral:** Reprovado · pendências críticas: 1 · relevantes: 1 · observações: 4

### Resultado do QA de Design — rodada 2

**Data:** 2026-12-01
**Branch revisada:** `fix/epic-002-qa-rodada-1`
**Como:** mesmo setup local da rodada 1, com capturas em 1440×900 e 1280×800 e medições no navegador.

| # | Pendência da rodada 1 | Resultado |
|---|---|---|
| 1 | Página rolando na horizontal (T1, T5) | ✓ Os contêineres de scroll estão posicionados. A largura da página é igual à da janela, inclusive com a grade rolada até dezembro. Coberto por E2E. |
| 2 | Valores dos KpiCards quebrando linha (T3) | ✓ O valor fica numa linha só. A fonte reduz apenas quando o valor não cabe, com máximo de 32px. Coberto por E2E. |
| 3 | "0 células alteradas" | ✓ O contador só aparece com 1 ou mais alterações. |
| 4 | "Nova BU" visível em edição (T7) | ✓ O botão some com as metas em edição. |
| 5 | Texto do CNPJ vermelho | ✓ O texto do Input fica em `--foreground`; o erro aparece na borda e na mensagem. |
| 6 | Título deslocando entre abas | ✓ Altura fixa no cabeçalho; o título fica em y=56 com e sem o Select de ano. |

**Status geral:** Aprovado · nenhuma pendência aberta. O axe segue não verificado (o pacote não está instalado).
