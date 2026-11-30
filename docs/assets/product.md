# Squadfy BU Manager — Documentação do Produto

Nov 19, 2026 · @Davilson

## Visão geral

O BU Manager é o sistema interno da Squadfy para gerir a saúde financeira de cada BU e todo o ciclo de propostas, do rascunho ao projeto faturado. O primeiro uso é a BU Heineken, mas o produto nasce multi-BU.

**Problema atual.** Hoje a proposta é montada à mão: cria-se a apresentação, define-se time e prazo e, só então, calcula-se o custo a inserir na proposta. Não há visão consolidada de margem, ocupação, pipeline e recebimentos por BU.

**Objetivos.**

- Montar propostas com custo real e preço de tabela calculados automaticamente.
- Controlar o funil comercial com aprovação do diretor da BU.
- Transformar proposta ganha em projeto, alocação e cronograma de faturamento sem retrabalho.
- Mostrar a saúde da BU em um dashboard comparado às metas anuais.
- Permitir que agentes de IA consultem e operem o sistema via servidor MCP.

**Usuários.** Liderança e diretoria das BUs. Por envolver salário real, o acesso nasce restrito e preparado para perfis adicionais no futuro.

**Fora de escopo inicial.** Apontamento de horas dentro do sistema (o realizado vem de planilha), integração com ERP e notificações por Slack ou e-mail.

## Entidades do modelo de dados

O modelo gira em torno de 12 entidades; pessoas e alocações são o elo entre custo, propostas e projetos.

| Entidade | O que representa | Campos principais | Relações |
| --- | --- | --- | --- |
| BU | Unidade de negócio | nome, diretor, status | tem metas, pessoas alocadas, propostas, projetos |
| Meta anual | Objetivo financeiro da BU no ano | ano, receita alvo (R$), margem alvo (%), quebra mensal | pertence a 1 BU |
| Cliente | Conta atendida | nome, CNPJ, contatos | 1 BU pode ter vários; BU Heineken tem 1 |
| Cargo | Função e senioridade | nome, nível | tem preços na tabela |
| Tabela de preço | Preço de venda por cargo | cargo, valor/hora e valor/mês (R$), vigência | versionada; proposta grava a versão usada |
| Pessoa | Colaborador | nome, cargo, salário, encargos, vigência | histórico de custo versionado |
| Ferramenta | Licença ou software | nome, custo mensal (R$), fornecedor | vinculada a propostas e projetos |
| Alocação | % do tempo de uma pessoa | pessoa, BU, projeto ou proposta, %, início, fim, tipo (reservada/confirmada) | rateia custo |
| Proposta | Oferta ao cliente | cliente, BU, modelo de contrato, status, versão, custo, preço, margem | gera 1 projeto quando ganha |
| Item de proposta | Linha de time | cargo ou pessoa, %, meses ou horas | pertence a 1 proposta |
| Projeto | Contrato em execução | proposta de origem, vigência, valor contratado | tem parcelas e realizado |
| Parcela de faturamento | Evento a faturar e receber | data prevista, valor, NF, data de recebimento, status | pertence a 1 projeto |

## Módulo 1 — Cadastros base

Os cadastros alimentam todos os cálculos; custo e preço são versionados para que números do passado nunca mudem.

**BUs e metas**

- Criar, editar e arquivar BUs, com diretor responsável.
- Cadastrar meta anual de receita e margem por BU, com quebra mensal opcional.

**Pessoas**

- Cadastro com cargo, salário e encargos, cada mudança gerando nova vigência.
- Custo mensal e custo/hora calculados automaticamente.
- Visão de histórico de custo e de alocações da pessoa.
- Status ativo, desligado ou em contratação (vaga prevista para propostas).

**Cargos e tabela de preço**

- Cadastro de cargos com nível de senioridade.
- Preço de venda por cargo em valor/hora e valor/mês.
- Nova versão da tabela com data de vigência; propostas gravam a versão usada.
- Comparativo entre preço de tabela e custo médio do cargo, sinalizando cargos com margem baixa.

**Ferramentas e licenças**

- Cadastro com custo mensal, fornecedor e responsável.
- Vínculo a propostas e projetos para entrar no cálculo de margem.

**Clientes**

- Cadastro com dados fiscais e contatos.
- Histórico de propostas, projetos e recebimentos por cliente.

## Módulo 2 — Alocação e capacidade

Cada pessoa é alocada em percentual por período, e esse percentual define quanto do custo dela cai em cada BU e projeto.

- Alocação por pessoa em % (ex.: 60% BU Heineken, 40% outra BU), com início e fim.
- Dois tipos: **reservada** (proposta ganha, ainda não iniciada) e **confirmada** (projeto em execução).
- Rateio automático do custo mensal da pessoa conforme as alocações do mês.
- Alerta de sobrealocação quando a soma passa de 100% no período.
- Mapa de capacidade: grade pessoas × meses com % alocado e livre.
- Visão de ociosidade: pessoas e cargos com capacidade livre, e o custo dessa ociosidade em R$.
- Busca de disponibilidade por cargo e período, usada ao montar propostas.
- Previsão de capacidade incluindo propostas em negociação, ponderadas pela probabilidade de ganho.
- Custo de pessoa sem alocação vai para a BU de origem como ociosidade, nunca some do resultado.

## Módulo 3 — Propostas

A proposta é montada a partir do time e do prazo, e o sistema calcula custo, preço e margem antes de qualquer apresentação ser criada.

**Montagem**

- Escolha de cliente, BU e modelo de contrato: alocação mensal, escopo fechado ou banco de horas.
- Time por cargo (genérico) ou por pessoa nomeada, com % de dedicação e duração.
- Inclusão de ferramentas e licenças específicas do projeto.
- Consulta de disponibilidade do time direto na montagem.
- Templates de proposta (ex.: squad padrão) para começar mais rápido.

**Cálculo e simulação**

- Custo calculado pelo custo real das pessoas (ou custo médio do cargo, quando genérico) + ferramentas.
- Preço calculado pela tabela de preço vigente por cargo.
- Margem bruta em R$ e %, com alerta abaixo da margem alvo da BU.
- Desconto comercial em % ou R$, mostrando o impacto na margem.
- Cenários lado a lado (ex.: time enxuto vs. completo) e versões numeradas.

**Funil e aprovação**

- Status: rascunho → em aprovação → aprovada → enviada → em negociação → ganha ou perdida.
- Aprovação obrigatória do diretor da BU, com comentário; reprovada volta a rascunho.
- Qualquer alteração de valor após aprovação exige nova aprovação.
- Motivo de perda obrigatório (preço, escopo, prazo, concorrência, outro).
- Probabilidade de ganho por proposta para o pipeline ponderado.
- Validade da proposta com alerta de vencimento.

**Apresentação**

- Geração do deck da proposta no Google Slides com a identidade visual da Squadfy, preenchido com escopo, time, prazo e preço.
- Link do deck gravado na proposta e na versão correspondente.

**Ao ganhar**

- Projeto criado automaticamente com os dados da proposta.
- Alocações reservadas para o time da proposta.
- Cronograma de faturamento gerado conforme o modelo de contrato.

## Módulo 4 — Projetos, faturamento e recebimentos

O acompanhamento de projetos é financeiro: o que foi faturado, o que foi recebido e qual a margem real contra a proposta.

**Projeto**

- Criado a partir da proposta ganha, herdando time, valor, vigência e modelo de contrato.
- Status: aguardando início, em andamento, pausado, encerrado.
- Confirmação das alocações reservadas ao iniciar.
- Aditivos de valor ou prazo registrados como nova versão do contrato.

**Cronograma de faturamento por modelo**

| Modelo de contrato | Como as parcelas são geradas |
| --- | --- |
| Alocação mensal | Uma parcela por mês de vigência com o valor mensal do time |
| Escopo fechado | Parcelas por marco de entrega, com % do valor total definido na proposta |
| Banco de horas | Parcela única na contratação ou faturamento por consumo mensal, conforme contrato |

**Faturamento e recebimentos**

- Parcela com data prevista, valor, número da NF, data de emissão e data de recebimento.
- Status da parcela: prevista, faturada, recebida, em atraso.
- Alerta de parcela a faturar no mês e de recebimento vencido.
- Aging de recebíveis: a vencer, 1–30, 31–60 e 60+ dias de atraso.
- Banco de horas: saldo contratado vs. consumido.

**Realizado via planilha**

- Importação mensal de planilha com o realizado (horas por pessoa e projeto).
- Modelo de planilha padrão para download e validação antes de gravar (colunas, pessoas e projetos existentes, totais).
- Relatório de erros por linha e histórico de importações, com opção de desfazer.
- Margem real do projeto = receita faturada − custo realizado das pessoas − ferramentas, comparada à margem da proposta.

## Módulo 5 — Metas e dashboard de saúde

O dashboard responde em uma tela se a BU está no caminho da meta anual, com quatro indicadores e um semáforo por indicador.

| Indicador | Cálculo | Visões |
| --- | --- | --- |
| Margem real vs. orçada | Margem realizada no período vs. margem das propostas e margem alvo da BU | Por BU, projeto e mês |
| Ocupação e ociosidade | % da capacidade alocada; custo em R$ da capacidade livre | Por BU, cargo e pessoa |
| Receita e pipeline vs. meta | Receita faturada acumulada + pipeline ponderado vs. meta anual | Mensal e acumulado no ano |
| Recebimentos e inadimplência | Recebido vs. faturado; valor em atraso por faixa | Por cliente e projeto |

**Funcionalidades do dashboard**

- Filtro por BU, período e projeto; visão consolidada de todas as BUs.
- Semáforo configurável por indicador (verde, amarelo, vermelho) com limites definidos por BU.
- Projeção de fechamento do ano: realizado + contratado a faturar + pipeline ponderado.
- Drill-down de cada número até o registro de origem (proposta, parcela, pessoa).
- Funil comercial: quantidade e valor por status, taxa de conversão e motivos de perda.
- Exportação dos dados do dashboard em planilha.

## Módulo 6 — Servidor MCP para agentes

O servidor MCP expõe todo o sistema a agentes de IA, que agem em nome do usuário logado via OAuth e com exatamente as mesmas permissões dele, inclusive para aprovar propostas.

**Autenticação e permissões**

- OAuth 2.1 com login do usuário; nenhuma chave de serviço compartilhada.
- Toda ferramenta respeita o perfil do usuário: quem não vê salário na tela não vê pelo agente.
- Dados de salário individual só retornam para perfis autorizados; demais recebem custo agregado.
- Aprovação via agente só para quem já aprova na tela (diretor da BU).

**Ferramentas propostas**

| Grupo | Ferramenta | Tipo |
| --- | --- | --- |
| Dashboard | `get_bu_health` — indicadores da BU no período | Leitura |
| Dashboard | `get_pipeline` — funil, valores e conversão | Leitura |
| Dashboard | `get_receivables` — faturado, recebido e atrasos | Leitura |
| Capacidade | `get_capacity` — alocação e ociosidade por pessoa ou cargo | Leitura |
| Capacidade | `find_available_people` — disponibilidade por cargo e período | Leitura |
| Capacidade | `set_allocation` — criar ou ajustar alocação | Escrita |
| Propostas | `list_proposals` / `get_proposal` | Leitura |
| Propostas | `create_proposal` / `update_proposal` — rascunho, time, prazo, ferramentas | Escrita |
| Propostas | `simulate_proposal` — custo, preço e margem de um cenário sem salvar | Leitura |
| Propostas | `submit_for_approval` / `approve_proposal` / `reject_proposal` | Escrita |
| Propostas | `set_proposal_status` — enviada, negociação, ganha, perdida | Escrita |
| Propostas | `generate_proposal_deck` — deck no Google Slides | Escrita |
| Projetos | `list_projects` / `get_project` | Leitura |
| Projetos | `register_invoice` / `register_payment` — NF e recebimento | Escrita |
| Projetos | `import_actuals` — importar planilha de realizado | Escrita |
| Cadastros | `get_price_table`, `list_people`, `list_tools`, `list_clients` | Leitura |
| Cadastros | `upsert_person`, `upsert_tool`, `publish_price_table`, `set_bu_goal` | Escrita |

**Salvaguardas para ações do agente**

- Ações críticas (aprovar, marcar como ganha, publicar tabela de preço, alterar salário) exigem confirmação em duas etapas: o agente recebe um resumo do impacto e só executa com confirmação explícita do usuário.
- Toda ação registrada na auditoria com a marcação "via agente" e o cliente MCP usado.
- Limite de taxa por usuário e ferramentas de escrita idempotentes (chave de requisição) para evitar duplicidade.
- Respostas com contexto suficiente para o agente explicar números (ex.: versão da tabela de preço usada).

## Permissões, segurança e auditoria

O acesso nasce restrito à liderança, mas com perfis por BU desde o início, porque salário individual é o dado mais sensível do sistema.

| Perfil | Escopo | Vê salário individual | Aprova proposta |
| --- | --- | --- | --- |
| Diretoria geral | Todas as BUs | Sim | Não (a menos que seja diretor da BU) |
| Diretor da BU | A própria BU | Sim, das pessoas alocadas na BU | Sim, da própria BU |
| Gestor (futuro) | Projetos e propostas atribuídos | Não, só custo agregado | Não |
| Leitura (futuro) | Dashboard da BU | Não | Não |

- Pessoa compartilhada entre BUs: cada diretor vê o custo rateado para a sua BU, não o salário completo, salvo regra contrária a definir.
- Login corporativo com SSO (Google Workspace) e 2FA.
- Salários e encargos criptografados em repouso.
- Auditoria completa: quem, quando, o quê, valor antes e depois, origem (tela ou agente).
- Histórico preservado: nada financeiro é apagado, apenas arquivado ou versionado.
- Backup diário e trilha de exportações de dados.

## Regras de negócio e fórmulas

Todo cálculo parte do custo mensal real da pessoa e do preço de tabela do cargo, ambos na versão vigente na data de referência.

**Custo da pessoa**

```latex
\text{Custo mensal} = \text{Salário} + \text{Encargos}
```

```latex
\text{Custo/hora} = \frac{\text{Custo mensal}}{\text{Horas úteis do mês}}
```

**Custo e preço de uma proposta**

```latex
\text{Custo} = \sum_{\text{itens}} (\text{Custo mensal} \times \%\,\text{dedicação} \times \text{meses}) + \sum \text{Ferramentas}
```

```latex
\text{Preço} = \sum_{\text{itens}} (\text{Preço de tabela do cargo} \times \%\,\text{dedicação} \times \text{meses}) - \text{Desconto}
```

```latex
\text{Margem \%} = \frac{\text{Preço} - \text{Custo}}{\text{Preço}} \times 100
```

**Regras**

1. Item por cargo genérico usa o custo médio das pessoas ativas no cargo.
2. Banco de horas e escopo fechado usam custo/hora e preço/hora; alocação mensal usa valores mensais.
3. A proposta congela a versão da tabela de preço e dos custos no envio para aprovação.
4. Custo mensal da pessoa é rateado pelas alocações confirmadas do mês; a parte não alocada é ociosidade da BU de origem.
5. Proposta só muda para "enviada" depois de aprovada; mudança de valor após aprovação volta para "em aprovação".
6. Proposta ganha gera projeto, alocações reservadas e parcelas; nenhum desses passos é opcional.
7. Parcela vencida sem recebimento vira "em atraso" automaticamente.
8. Pipeline ponderado = soma de (valor da proposta × probabilidade) das propostas abertas.

## Decisões em aberto e roadmap

O MVP entrega o ciclo comercial completo para a BU Heineken; dashboard avançado e MCP de escrita vêm em seguida.

**Decisões em aberto**

- [ ] Layout exato da planilha de realizado: só horas por pessoa e projeto, ou também custos?
- [ ] Encargos: % padrão por regime de contratação (CLT, PJ) ou valor individual por pessoa?
- [ ] Regra e periodicidade de reajuste da tabela de preço.
- [ ] Horas úteis do mês: valor fixo (ex.: 160 h) ou calendário com feriados?
- [ ] Diretor de uma BU vê salário completo de pessoa compartilhada com outra BU?
- [ ] Faturamento de banco de horas: antecipado ou por consumo?
- [ ] Modelo de deck no Google Slides: quais slides são gerados automaticamente.

**Roadmap sugerido**

1. **Fase 1 — Fundação:** cadastros, tabela de preço versionada, pessoas com custo, alocação e permissões.
2. **Fase 2 — Propostas:** montagem, cálculo, cenários, funil, aprovação e geração do deck.
3. **Fase 3 — Projetos:** criação automática, cronograma de faturamento, NF, recebimentos e importação do realizado.
4. **Fase 4 — Dashboard:** quatro indicadores, metas, semáforos, projeção anual e visão multi-BU.
5. **Fase 5 — MCP:** ferramentas de leitura primeiro, depois escrita com confirmação em duas etapas e auditoria.
