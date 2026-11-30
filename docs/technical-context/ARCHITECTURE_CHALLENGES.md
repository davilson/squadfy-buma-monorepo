# Desafios de arquitetura

Riscos e pontos a resolver, em ordem de prioridade.

## 1. Tarefas longas no Amplify Hosting · Alta

**Problema.** As funções SSR do Amplify têm limite de tempo por requisição. Gerar o deck no Google Slides, importar planilhas grandes, exportar e rodar respostas MCP pesadas podem estourar.

**Opções.**
- (a) Jobs assíncronos: coleção `jobs` + SQS + Lambda worker que reutiliza `src/domain` e `src/server/services`. Exige empacotar parte do app fora do Next.
- (b) Processar em pedaços curtos a partir do client (polling), sem infra extra.
- (c) Migrar o compute para ECS/Fargate ou OpenNext/SST se o limite virar um problema recorrente.

**Próximo passo.** Medir com protótipo na Fase 2 (deck) e registrar um ADR.

## 2. Dados financeiros relacionais em MongoDB · Alta

**Problema.** Rateio, aging, projeção e margem real cruzam pessoas × alocações × projetos × parcelas × realizado. Sem integridade referencial no banco.

**Mitigações.** Serviços validam referências; transações em toda escrita multi-coleção; índices compostos desde o início; avaliar **coleções de leitura materializadas** (ex.: `monthly_bu_snapshot`) recalculadas a cada escrita relevante ou por job; testes de invariantes ([BUSINESS_LOGIC](BUSINESS_LOGIC.md#invariantes-testar-sempre)).

## 3. Paridade de arredondamento com a planilha · Alta

**Problema.** A tela MyBar 2027 mostra R$ 1.721.996 e Servidores R$ 105.882, mas o cálculo direto dá ~R$ 1.721.997 e R$ 105.883. A planilha arredonda em algum ponto específico.

**Próximo passo.** Obter a planilha real, mapear célula a célula e fixar a política de arredondamento em `domain/money` com casos de referência. **Bloqueia a homologação da Fase 2.**

## 4. Criptografia de salário · Média-alta

**Opções.** Queryable Encryption ou CSFLE do Atlas (exige driver com libmongocrypt e KMS, e afeta consultas e agregações) vs. criptografia na aplicação (AES-GCM com chave no AWS KMS), deixando agregações de custo sobre valores derivados não sensíveis (custo rateado).

**Próximo passo.** ADR na Fase 1, antes de cadastrar salário real.

## 5. Conectividade Amplify ↔ Atlas · Média

Amplify Hosting não tem IP de saída fixo, o que dificulta a allowlist do Atlas. Avaliar PrivateLink/peering (se suportado pelo compute do Amplify), ou allowlist ampla + credenciais fortes + TLS + usuário de banco com privilégio mínimo.

## 6. Agendamentos · Média

Parcelas "em atraso", alertas de validade e de parcela a faturar. Opções: calcular na leitura (simples, sem job) e usar EventBridge Scheduler → `/api/jobs/*` só para o que precisa persistir.

## 7. Imposto versionado e reforma tributária · Média

A alíquota de 20% está fixa na tela. A transição CBS/IBS a partir de 2027 muda a alíquota efetiva por ano. Modelar `tax_rates` com vigência e permitir alíquota por ano de vigência do contrato. Depende de D5 e da contabilidade.

## 8. Maturidade do Better Auth para OAuth/MCP · Média

Biblioteca jovem; a spec de autorização do MCP evolui. Fixar versões, cobrir com E2E e manter a camada de autenticação MCP isolada para poder trocar.

## 9. Prazo de janeiro/2027 · Alta (gestão)

Fases 1 e 2 (fundação + propostas) em cerca de 1 mês, com time ainda indefinido. Recomendações: cortar o deck no Slides da primeira entrega (exportar planilha/PDF), entregar a visão consolidada depois e priorizar a paridade de cálculo e a privacidade.

## 10. Integração Google Slides/Drive · Baixa (pendente)

Decidir entre OAuth do usuário (escopos extras no login) e service account com delegação de domínio (template central, pasta compartilhada). Impacta [ADR 0005](adr/0005-better-auth-sso-2fa-oauth.md).
