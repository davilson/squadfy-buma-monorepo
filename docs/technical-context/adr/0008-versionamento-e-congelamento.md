# ADR 0008 · Versionamento por vigência e congelamento de propostas

**Status:** Aceito · 30/11/2026

## Contexto
Princípio de produto: "número do passado nunca muda". Custo da pessoa, tabela de referência, alíquota e metas mudam ao longo do tempo; propostas aprovadas e projetos precisam continuar reproduzíveis.

## Decisão
- **Vigências:** custo da pessoa (salário, reajuste, benefícios, ferramentas), tabela de referência, alíquota de imposto e metas são registros com `validFrom`/`validTo`. Alterar = **criar nova vigência**; nunca editar a anterior.
- **Proposta → versões → cenários:** cada versão numerada é imutável depois de enviada para aprovação. Editar depois disso cria nova versão.
- **Congelamento no envio para aprovação:** a versão grava um **snapshot** de tudo que entrou no cálculo (custo mensal de cada pessoa, custo médio de perfis genéricos, markup, desconto, alíquota, versão da tabela de referência, data de referência) e o resultado calculado. Recalcular do snapshot tem que dar o mesmo número.
- **Rascunho é vivo:** recalcula com os custos vigentes e avisa quando algum insumo mudou.
- **Nada financeiro é apagado:** `archivedAt` em vez de delete; parcelas e importações são desfeitas por estorno ou reversão registrada.

## Consequências
- ✅ Auditoria e reprodutibilidade; aprovação sobre números estáveis.
- ⚠️ Documentos de versão maiores (snapshot) e consultas "vigente em data X" precisam de índice `(entityId, validFrom)`.

## Emenda 01/12/2026 · Grades anuais versionadas por revisão (epic-002)

Cadastros financeiros com granularidade mensal — **tabela de referência**, **preço de item de custo**, **plano anual do prestador** e **metas da BU** — usam **revisão por (entidade, ano fiscal)** em vez de `validFrom`/`validTo`:

- Cada salvamento cria a revisão `n+1`, imutável; a anterior recebe `isCurrent: false` + `supersededAt` (único update permitido, garantido pelo plugin `year-plan`).
- Índice parcial único `(entidade, ano)` com `isCurrent: true`: uma só revisão vigente. Revisão desatualizada no salvamento → `conflict` (com quem salvou e quando).
- "Vigente em data X" = revisão vigente do ano de X, mês de X.
- A tabela de referência tem uma revisão para a **tabela inteira** (todas as linhas); os demais, uma por entidade.
- O ano N+1 nasce de uma cópia do ano N (com reajuste % opcional na tabela e nos itens); nunca sobrescreve um ano existente.

O congelamento de propostas (snapshot no envio para aprovação) continua como acima.

## Emenda 03/12/2026 · Versões, cenários e padrões de precificação (epic-003)

- **Versão contém cenários:** cada versão (`proposal_versions`) embute de 1 a 4 cenários ativos, com exatamente 1 principal. Congelar a versão é atômico num único documento.
- **Congelamento:** o envio para aprovação congela a **versão inteira** (`frozenAt`) e grava o snapshot de **todos os cenários ativos**. Depois disso o repositório só altera `outcome` (`version_frozen` em qualquer outra escrita).
- **Snapshot** (`src/domain/proposal/snapshot.ts`): data de referência, política de arredondamento, meta da BU e revisão, padrões (ano + revisão), revisões da tabela de referência, **preços de referência usados** (para reproduzir o alerta de referência), custo mensal de cada item em cada mês com o ano de origem (`sourceYear`) e a fonte (prestador + revisão do plano, ou cargo + nível + nº de prestadores da média), e o resultado por cenário. Contém custo por pessoa: nunca vai para auditoria, log nem DTO sem `person.salary.view`.
- **Reprovar:** a versão fica `outcome: 'rejected'` e nasce a N+1 em rascunho, cópia da anterior; a proposta volta para `draft`.
- **Revisar** (de `approved`, `sent` ou `negotiating`): a versão fica `superseded` e nasce a N+1 em rascunho; a proposta volta para `draft` e precisa de novo envio. Substitui o "mudança de valor → em aprovação" original.
- **Padrões de precificação por ano com revisão:** alíquota e markup padrão (D5/D6) vivem em `pricing_default_plans`, no mesmo modelo `year-plan` das grades anuais, em vez de `tax_rates` com `validFrom/validTo`. A alíquota muda por ano fiscal, não por data. A versão guarda em `defaultsRef` o ano e a revisão dos padrões usados.
