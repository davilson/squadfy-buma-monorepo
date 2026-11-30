# Projetos, faturamento e recebimentos

**Fase:** 3 · Projetos · **Módulo:** 4 · **Telas:** Projetos, Detalhe do projeto (abas Faturamento, Time e alocação, Realizado, Aditivos), Importar realizado

## Propósito

Acompanhamento **financeiro** do projeto: o que foi faturado, o que foi recebido e qual a margem real contra a proposta. Não é gestão de tarefas.

## Capacidades

**Projeto**
- Criado automaticamente a partir da proposta ganha, herdando time, valor, vigência e modelo de contrato.
- Status: aguardando início, em andamento, pausado, encerrado.
- Ao iniciar, confirma as alocações reservadas.
- Aditivos de valor ou prazo registrados como nova versão do contrato.

**Cronograma de faturamento**

| Modelo | Parcelas |
|---|---|
| Alocação mensal | Uma por mês de vigência (ex.: 12 × R$ 60.000, último dia útil) |
| Escopo fechado | Por marco de entrega, % do total (ex.: Kickoff 20%, MVP 25%, Integração 15%, Piloto 25%, Rollout 15%) |
| Banco de horas | Única na contratação ou por consumo mensal (D10); saldo contratado vs. consumido |

**Faturamento e recebimentos**
- Parcela: data prevista, valor, NF, data de emissão, data de recebimento.
- Status: prevista → a faturar → faturada → recebida | em atraso (automático quando vence sem recebimento).
- Alertas de parcela a faturar no mês e de recebimento vencido; ação "Cobrar".
- Aging: a vencer, 1–30, 31–60, 60+ dias.

**Realizado via planilha**
- Importação mensal (horas por pessoa e projeto), com modelo para download.
- Validação antes de gravar: colunas, pessoas e projetos existentes, valores, datas. Relatório de erros por linha.
- Importar só as linhas válidas ou corrigir e reenviar; histórico de importações com **desfazer**.
- Prévia por projeto: horas previstas vs. realizadas e desvio.

**Margem real**
```
Margem real = (Receita faturada − Custo realizado das pessoas − Custos diretos) ÷ Receita faturada
```
Comparada à margem da proposta em pp. Base: **valor sem imposto** (receita faturada líquida de imposto), coerente com a meta. Confirmar o tratamento com a contabilidade.

Exemplo (App Trade Marketing): 22% real vs. 38% na proposta (−16 pp); horas +18%; causa principal: integração SAP. Sugestão: aditivo de escopo antes do marco 4.

## Decisões em aberto
D1 (layout da planilha de realizado), D10 (banco de horas), D12 (quem emite a NF).

## Sucesso
0 parcelas vencidas sem NF; realizado importado até 7 dias após o fim do mês; desvio de margem detectado antes do próximo marco.

## Notas para IA
- MCP: `list_projects`, `get_project` (leitura); `register_invoice`, `register_payment`, `import_actuals` (escrita, idempotentes).
- Ao reportar margem real, cite a data da última importação do realizado.
