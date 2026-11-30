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
