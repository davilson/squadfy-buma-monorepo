# Diagnóstico de UI/UX · BU Manager

**Status:** active
**Gerado em:** 2026-11-30

> Produto **não está em produção**. Esta é uma avaliação heurística do **protótipo** (`docs/assets/screens.pdf`, 16 telas) contra as decisões de negócio de 30/11/2026. Refazer depois do primeiro uso real.

---

## Avaliação heurística (Nielsen)

| Heurística | Status | Observações | Severidade |
|---|---|---|---|
| Visibilidade do status do sistema | OK | Data de atualização no header, status em badges, "Aguarda você", stepper de importação | — |
| Compatibilidade com o mundo real | Atenção | Linguagem do negócio bem usada; mas o detalhe da proposta usa "Preço de tabela" e o modelo antigo | Alta |
| Controle e liberdade | OK | Desfazer importação, reprovar volta a rascunho, cancelar decisão | — |
| Consistência e padrões | Atenção | Termos diferentes para o mesmo valor ("Preço final" × "Valor do contrato"); casas decimais variáveis | Média |
| Prevenção de erros | OK | Conflito de alocação antes de ganhar, comentário obrigatório, validação de planilha | — |
| Reconhecimento vs. memória | Atenção | Legenda do mapa de alocação incompleta; mês parcial sem legenda | Média |
| Flexibilidade e eficiência | OK | Filtros, cenários, agentes via MCP; faltam atalhos de teclado (P2) | Baixa |
| Estética e minimalismo | OK | Hierarquia forte; risco de cortes em tabelas largas | Média |
| Reconhecer e recuperar erros | OK | Erros de importação por linha com coluna, valor e problema | — |
| Ajuda e documentação | Atenção | Fórmulas explicadas em MyBar; ausentes em outras telas | Baixa |

---

## Problemas críticos (P0)

1. **Detalhe da proposta e Comparar cenários usam o modelo antigo (tabela de preço).** "Preço de tabela", "Preço final" e "Custos e tabela de preço congelados". Pela decisão de 30/11/2026, o modelo é **markup por componente**. Redesenhar o `FinancialSummaryPanel` e o `ScenarioCard` com custo → markup → desconto → imposto → valor do contrato e as três leituras de margem (como a tela MyBar).
2. **Margem sem base explícita.** "Margem bruta 33,8%" (detalhe) e "Margem 33%" (cards) não dizem a base; a MyBar mostra 33,3% sobre o valor sem imposto e 26,7% sobre o contrato. Toda margem comparada à meta precisa dizer "sobre o valor sem imposto" (rótulo ou tooltip).

## Problemas relevantes (P1)

3. **Tabelas cortadas com scrollbar nativa clara** (Margem real por projeto, Pessoas compartilhadas, Time e dedicação, Erros de importação, Precificação): colunas escondidas (delta cortado "−1…"), barra branca no tema escuro. Usar `ScrollArea`, colunas prioritárias, primeira coluna fixa, ou reduzir colunas.
4. **Kanban com colunas fora da viewport** (Em negociação, Ganha e Perdida ficam escondidas à direita). Colunas mais estreitas, colapsar Ganha/Perdida em contadores ou padrão Lista.
5. **Legenda do mapa de alocação incompleta.** Células marrons (Camila R. 40%, Pedro A. 60%) não constam na legenda (confirmada, reservada, livre, acima de 100%). Definir o significado (alocação em outra BU? parcial?) e legendar.
6. **Seletor de BU na Visão consolidada** mostra "BU Heineken" enquanto a tela é "Todas as BUs". Deve refletir "Todas as BUs" ou ficar desabilitado.
7. **Perfil Gestor no protótipo** (Ana S. criando e enviando proposta) contradiz o escopo do MVP (só diretores). Ajustar os exemplos ou marcar o estado como futuro.
8. **Tema claro inexistente** nas telas, mas decidido para o produto. Desenhar ao menos Saúde da BU, Propostas e Precificação no tema claro.

## Melhorias de oportunidade (P2)

9. Stepper de status no detalhe da proposta parece botões; transformar em indicador.
10. Casas decimais inconsistentes em um mesmo grupo ("R$ 1,18 mi" × "R$ 6,2 mi" × "R$ 6,20 mi").
11. Mês corrente parcial (novembro) com cor diferente no gráfico de receita sem legenda.
12. Sidebar sem acesso a sair, preferências ou troca de tema.
13. Contadores de navegação (ex.: "Agentes e auditoria · 2" pendentes) para ações aguardando o usuário.
14. Placeholders de dados no protótipo ("[DIRETOR DA BU]", "[E-MAIL]", "[SEU-DOMÍNIO]") a resolver na implementação.
15. Dados de exemplo inconsistentes entre telas (Bruno T.: 120% em nov/dez no mapa, "Conflito 150% em jan" na decisão, 100% em jan no mapa). Usar um conjunto de dados fictício coerente no seed.
16. Atalhos de teclado para usuários frequentes (N = nova proposta, / = buscar).
