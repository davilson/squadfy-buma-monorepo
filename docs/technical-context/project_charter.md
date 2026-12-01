# Project Charter · BU Manager

## Visão

Cada BU da Squadfy sabe, numa única tela, se está no caminho da meta anual. Cada proposta nasce com custo real e margem calculados antes de qualquer apresentação. Ver [Estratégia de produto](../business-context/PRODUCT_STRATEGY.md).

## Problema

Precificação, alocação e faturamento vivem em planilhas Google Sheets, e os decks são montados à mão. Não há histórico versionado, controle de acesso por campo (salário), fluxo de aprovação nem visão consolidada.

## Objetivos técnicos

1. Motor de precificação determinístico e testado: custo + markup − desconto + imposto por componente, com paridade de centavos com a planilha.
2. Histórico imutável: custos, tabelas e propostas versionados; nada financeiro apagado.
3. Privacidade de salário garantida no servidor, igual para tela e agente.
4. Fluxo proposta → projeto → parcelas atômico.
5. Servidor MCP com OAuth 2.1, permissões do usuário, confirmação em duas etapas e auditoria.

## Critérios de sucesso

| Critério | Medida |
|---|---|
| Paridade de cálculo | Propostas de referência (MyBar 2027) = valor da planilha, ao centavo |
| Segurança | 0 vazamentos de salário em testes de permissão (tela + MCP) |
| Integridade | 0 propostas ganhas sem projeto, alocações e parcelas |
| Auditoria | 100% das escritas auditadas com origem |
| Prazo | Fases 1 e 2 em produção até janeiro/2027 |

## Escopo

**Dentro (por fase, ver [roadmap](../business-context/PRODUCT_STRATEGY.md#roadmap))**
1. Fundação: auth (SSO Google), perfis, auditoria, cadastros (pessoas com custo versionado, cargos, tabela de referência, clientes, ferramentas, BUs e **metas**), alocação.
2. Propostas: componentes, precificação, cenários, renovação, funil, aprovação, decisão ganha/perdida.
3. Projetos: cronograma por modelo de contrato, NF, recebimentos, importação do realizado.
4. Dashboard: indicadores, semáforos, projeção, visão consolidada.
5. MCP: leitura, depois escrita com confirmação.

**Fora**
- Apontamento de horas no sistema; integração com ERP; notificações Slack/e-mail
- App mobile (desktop-first)
- Multi-tenant externo (é interno, só Squadfy)
- Rollout para outras BUs em 12 meses (o modelo suporta, o uso não)

## Partes interessadas

| Papel | Interesse |
|---|---|
| Diretor da BU Heineken | Usuário principal; valida paridade com a planilha |
| Diretoria geral | Metas, tabela de referência, visão consolidada, acessos |
| Time de desenvolvimento | **TO BE COMPLETED** |
| Contabilidade | Imposto, NF, reforma tributária (decisões D5 e D12) |

## Restrições técnicas

- **Next.js full-stack em app único** no **AWS Amplify Hosting**: as funções SSR têm limite de tempo por requisição, então tarefas longas precisam de processamento assíncrono (ver [desafios](ARCHITECTURE_CHALLENGES.md)).
- **MongoDB Atlas** com replica set (necessário para transações).
- **Google Workspace** como provedor de identidade obrigatório.
- Dados de salário sob LGPD.
