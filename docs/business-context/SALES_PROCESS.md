# Processo comercial da BU

O BU Manager não é vendido. Este documento descreve **como uma BU da Squadfy vende para o cliente**, que é o processo que o sistema suporta e controla.

## Modelos de contrato

| Modelo | Como precifica | Como fatura |
|---|---|---|
| **Alocação mensal** | Custo mensal das pessoas × % × meses, + markup, + imposto | Uma parcela por mês de vigência (ex.: 12 × R$ 60.000, no último dia útil) |
| **Escopo fechado** | Custo do time no prazo do escopo, + markup, + imposto | Parcelas por marco de entrega, com % do total (ex.: 20/25/15/25/15) |
| **Banco de horas** | Custo/hora × horas contratadas, + markup, + imposto | Parcela única na contratação ou por consumo mensal (D10 em aberto) |

## Componentes de uma proposta

Cada componente tem **markup, desconto e imposto próprios** (como as abas da planilha):

| Componente | Exemplos |
|---|---|
| Squad | Pessoas nomeadas ou perfis genéricos (Júnior/Pleno/Sênior) |
| Infra / cloud | Servidores, AWS, GCP |
| Licenças e ferramentas | Databricks, SaaS repassado ao cliente |
| Fornecedores / terceiros | Freelancers, parceiros, subcontratação |
| Mídia / outros | Verba de mídia, eventos, itens pontuais |

## Funil

| Status | Entrada | Saída | Regra |
|---|---|---|---|
| Rascunho | Criação | Envio para aprovação | Custos ainda vivos (recalculam) |
| Em aprovação | Enviada pelo autor | Aprovada ou reprovada | Custos e versões **congelados** no envio |
| Aprovada | Diretor aprova | Enviada | Comentário obrigatório se a margem estiver abaixo da meta |
| Enviada | Deck enviado ao cliente | Em negociação, ganha ou perdida | Só depois de aprovada |
| Em negociação | Cliente responde | Ganha ou perdida | Mudança de valor → volta para aprovação |
| Ganha | Decisão | — | Cria projeto + alocações reservadas + parcelas, sem etapa opcional |
| Perdida | Decisão | — | Motivo obrigatório: preço, escopo, prazo, concorrência, outro |

## Qualificação e aprovação

- **Probabilidade de ganho** em toda proposta aberta (alimenta o pipeline ponderado e a previsão de capacidade).
- **Validade** com alerta de vencimento (ex.: "vence em 3 dias").
- **Aprovador:** só o diretor da BU dona da proposta. A diretoria geral não aprova, a menos que seja diretor da BU.
- **Margem abaixo da meta:** aprovar exige comentário justificando (ex.: "Cliente estratégico; fase 3 prevista com margem maior").

## Renovações

- Marcar a proposta como renovação de um contrato anterior (ex.: "Renovação de MyBar 2026").
- Mostrar diferença em R$ e % contra o contrato anterior.
- Quando o valor cai, **registrar o motivo antes de enviar** (time menor, escopo reduzido etc.).

## Objeções comuns do cliente → onde o sistema ajuda

| Objeção | Apoio do sistema |
|---|---|
| "Está caro" | Cenários lado a lado (completo vs. enxuto vs. com desconto) com impacto em margem |
| "Precisamos começar antes" | Busca de disponibilidade por cargo e período; alerta de sobrealocação |
| "Reduzam o time" | Cenário enxuto com riscos explícitos (ex.: "escopo atual não cabe em 4 meses") |

## Expansão dentro do cliente

- Aditivos de valor ou prazo registrados como nova versão do contrato.
- Sinal de aditivo: projeto com custo realizado acima do orçado (ex.: App Trade Marketing: "avaliar aditivo de escopo para a integração SAP antes do marco 4").
