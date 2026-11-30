# Personas

O BU Manager é interno e tem poucos usuários. Cada persona abaixo corresponde a um **perfil de permissão** real do sistema. O dado mais sensível é o **salário individual**, então a persona define também o que cada um pode ver.

---

## P1 · Diretor da BU (persona principal)

**Quem é.** Responsável pelo resultado financeiro de uma BU, hoje a BU Heineken. Conduz a relação com o cliente, define time e prazo das propostas e responde à diretoria geral pela meta anual de receita e margem.

**O que faz no sistema (MVP).**
- Monta propostas: escolhe componentes, pessoas ou perfis genéricos, % de dedicação, duração, markup, desconto.
- Aprova propostas da própria BU, com comentário obrigatório quando a margem fica abaixo da meta.
- Registra a decisão (ganha ou perdida) e confere projeto, alocações e parcelas criados automaticamente.
- Registra NF e recebimentos, cobra parcelas em atraso.
- Importa a planilha mensal de realizado.
- Acompanha o dashboard de saúde da BU.
- Usa o Claude (via MCP) para consultas e para simular cenários.

**Objetivos.**
- Fechar o ano dentro da meta (ex.: R$ 9,0 mi de receita, 35% de margem).
- Precificar rápido sem errar a conta, principalmente em renovações (ex.: MyBar 2027 vs. MyBar 2026).
- Saber cedo quando um projeto está consumindo mais que o orçado (ex.: App Trade Marketing com +46% de custo em outubro).
- Não esquecer parcela a faturar nem recebimento vencido.

**Dores atuais.**
- A proposta nasce do deck: primeiro a apresentação, depois time e prazo, e só no fim o custo. A margem é descoberta tarde.
- A planilha tem uma aba por componente, com fórmulas frágeis e sem histórico. Ninguém sabe qual versão de custo foi usada.
- Ocupação, pipeline e recebimentos ficam em lugares diferentes. Montar a visão do mês é trabalho manual.
- Confusão entre markup e margem ao comparar com a meta.

**Contexto tecnológico.** Usuário de Google Workspace (Sheets, Slides) e de Claude. Confortável com planilha e já usa agente de IA no dia a dia. Acessa pelo desktop.

**Vê salário individual?** Sim, das pessoas alocadas na própria BU. Para pessoa compartilhada com outra BU, vê só o custo rateado (regra a confirmar).

**Notas para IA.**
- Fale em números com unidade e base: "33,3% de margem sobre o valor sem imposto (meta 35%)".
- Antes de ações críticas, mostre o impacto em R$ e em pp contra a meta.
- Ele decide; o agente propõe e simula.

---

## P2 · Diretoria geral

**Quem é.** Sócios ou diretoria executiva da Squadfy. Olham todas as BUs e definem metas, política de preço e reajustes.

**O que faz no sistema.**
- Define metas anuais de receita e margem por BU, com quebra mensal.
- Mantém a tabela de preço de referência por cargo e publica novas versões (ex.: v2027.1 com reajuste de 6%).
- Convida usuários e define perfis.
- Acompanha a visão consolidada.

**Objetivos.** Saber se a Squadfy fecha o ano na meta, quais BUs puxam a margem para baixo e onde há ociosidade cara.

**Dores.** Dependem de cada diretor montar e enviar números; não há uma fonte única e comparável entre BUs.

**Vê salário individual?** Sim, de todas as BUs. **Não aprova** proposta, a menos que também seja diretor da BU.

**Notas para IA.** Prefira visão agregada e comparativa (BU vs. BU, realizado vs. meta, projeção de fechamento). Escopo de 12 meses: só a BU Heineken tem dados reais.

---

## P3 · Gestor / PM (perfil futuro)

**Quem é.** Product manager ou gestor de projeto que hoje ajuda a montar propostas (nas telas, a Ana S.).

**Status.** **Fora do MVP.** O perfil existe no modelo de permissões, mas o uso fica restrito à liderança enquanto o sistema mostra salário real. Os protótipos que mostram a Ana S. criando e enviando propostas representam o estado futuro.

**O que fará.** Criar e editar propostas e projetos atribuídos, ver **só custo agregado** (nunca salário), enviar para aprovação, conectar agentes via MCP.

**Notas para IA.** Nunca retornar salário individual. Explicar números com custo agregado por componente.

---

## P4 · Leitura (perfil futuro)

Acesso só ao dashboard da BU, sem salário e sem ação. Pensado para quando o uso sair da liderança. Fora do MVP.

---

## P5 · Agente de IA (usuário delegado)

**Quem é.** Um cliente MCP (Claude no claude.ai, Claude Code ou outro) agindo **em nome de um usuário logado via OAuth**, com exatamente as permissões dele.

**O que faz.** Consulta indicadores, simula cenários, cria rascunhos e cenários de proposta, importa realizado e prepara ações críticas.

**Restrições.**
- Ações críticas (aprovar, marcar ganha, publicar tabela de preço, alterar salário) **só executam depois da confirmação explícita do usuário**, na tela "Aguardando sua confirmação".
- Toda ação fica auditada com a origem "Agente · <cliente MCP>".
- Respostas trazem contexto para o agente explicar os números (versão de custo/tabela usada, base da margem).

**Notas para IA.** Ver [Comunicação com o usuário](CUSTOMER_COMMUNICATION.md) e [Servidor MCP](features/servidor-mcp-agentes.md).

---

## Personas fora do sistema

| Persona | Relação |
|---|---|
| Cliente (Heineken) | Recebe o deck e a proposta comercial; **nunca acessa o sistema** |
| Colaborador alocado | É o "objeto" de custo e alocação; não acessa o sistema e não vê o próprio custo por ele |
| Financeiro / contabilidade | **RESEARCH NEEDED:** confirmar se emite as NFs e se precisará de acesso ou só de exportação |
