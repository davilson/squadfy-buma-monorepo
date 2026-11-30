# Voz do usuário

> **Status: RESEARCH NEEDED.** O produto ainda não tem uso real. Este documento separa o que foi **declarado** (documento de produto e entrevista de 30/11/2026) do que é **hipótese**. Atualize depois das primeiras semanas de uso.

## Dores declaradas

| Dor | Fonte | Citação ou evidência |
|---|---|---|
| Proposta montada de trás para frente | `product.md` | "Hoje a proposta é montada à mão: cria-se a apresentação, define-se time e prazo e, só então, calcula-se o custo" |
| Sem visão consolidada | `product.md` | "Não há visão consolidada de margem, ocupação, pipeline e recebimentos por BU" |
| Markup confundido com margem | Tela MyBar 2027 | "Markup não é margem… O sistema mostra as três leituras para evitar comparar números diferentes com a meta" |
| Planilha como sistema de registro | Entrevista | Precificação, alocação e faturamento vivem em Google Sheets |
| Medo de vazamento de salário | Entrevista + `product.md` | "Salário individual é o dado mais sensível do sistema" |

## O que o usuário valoriza (declarado)

1. **Velocidade** para montar e aprovar propostas.
2. **Acabar com a planilha.**
3. **Margem sob controle:** nenhuma proposta abaixo da meta sem justificativa; desvio de margem real detectado cedo.
4. **Recebimentos em dia:** nenhuma parcela esquecida.
5. **Operar pelo Claude** com as mesmas permissões da tela.

## Hipóteses a validar

| # | Hipótese | Como validar |
|---|---|---|
| H1 | O diretor confia no número do sistema se ele bater com a planilha nas primeiras propostas | Precificar MyBar 2027 em paralelo e comparar centavo a centavo |
| H2 | A flexibilidade da planilha (linhas avulsas, ajustes manuais) é o maior motivo de volta a ela | Registrar todo "precisei abrir a planilha porque…" nas primeiras 4 semanas |
| H3 | A importação mensal de realizado acontece em dia | Medir dias entre fim do mês e importação |
| H4 | O agente MCP é usado para consulta mais do que para escrita | Auditoria: proporção leitura/escrita por origem |
| H5 | A comparação com o contrato anterior é decisiva em renovações | Observar o uso do card "Renovação vs. contrato anterior" |
| H6 | O componente Squad responde pela maior parte do valor e os demais são residuais | Distribuição de valor por tipo de componente nas propostas de 2027 |

## Vocabulário do usuário

Use estes termos, que vêm das telas e do documento:

- "Saúde da BU", "margem real vs. orçada", "ociosidade", "pipeline ponderado"
- "Proposta ganha / perdida", "motivo de perda", "aditivo"
- "Parcela", "NF", "recebimento", "em atraso", "aging"
- "Realizado" (horas da planilha mensal)
- "Squad" (componente de time), "Servidores" (componente de infra)
- "Perfil genérico (Júnior, Pleno, Sênior)", "vaga / contratar"

## Comparações citadas

- **Planilha atual:** referência de conferência. Os números do sistema precisam bater com ela.
- **Contrato do ano anterior:** em renovações, o diretor compara com o valor anterior (ex.: MyBar 2027 está 17,8% abaixo de MyBar 2026) e precisa registrar o motivo.
