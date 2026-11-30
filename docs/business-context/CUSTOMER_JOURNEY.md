# Jornada do usuário

Por ser ferramenta interna, a jornada não passa por aquisição. Ela tem duas partes: a **adoção** (sair da planilha) e o **ciclo recorrente** (mês a mês, proposta a proposta).

---

## 1. Adoção (dez/2026 – jan/2027)

| Etapa | O que acontece | Gatilho | Marco de sucesso | Risco |
|---|---|---|---|---|
| Acesso | Diretoria geral convida o Diretor da BU; login Google Workspace + 2FA | Sistema em produção | Primeiro login | — |
| Carga de cadastros | Pessoas (salário, benefícios, ferramentas, reajuste), cargos, clientes, ferramentas, tabela de referência | Precisa de custo real para precificar | 100% das pessoas da BU com custo vigente | **Qualidade dos dados**: custo incompleto gera margem errada |
| Metas 2027 | Diretoria cadastra receita e margem alvo da BU Heineken, com quebra mensal | Início do ano fiscal | Meta 2027 no sistema antes de jan/2027 | — |
| Migração de carteira | Projetos ativos e parcelas futuras cadastrados; alocações atuais | Dashboard só faz sentido com carteira completa | Carteira e recebíveis batem com a planilha | Dupla manutenção prolongada |
| Primeira proposta real | Ex.: renovação MyBar 2027 montada no sistema | Proposta de 2027 em andamento | Valor do sistema = valor da planilha (conferência) | Diretor desconfiar do número e voltar à planilha |
| Corte da planilha | Planilha vira só leitura/arquivo | Duas ou três propostas e um fechamento mensal sem divergência | **Planilha deixa de ser atualizada** | Volta à planilha por flexibilidade |

**Critério para declarar a adoção concluída:** a precificação, a alocação e o controle de faturamento da BU Heineken passam a acontecer só no BU Manager.

---

## 2. Ciclo da proposta

```
Rascunho → Em aprovação → Aprovada → Enviada → Em negociação → Ganha | Perdida
                 ↓ reprovada                         ↓ mudou valor
              Rascunho                          Em aprovação
```

| Etapa | Ação do usuário | O sistema faz |
|---|---|---|
| Montar | Escolhe cliente, modelo de contrato, componentes, pessoas ou perfis genéricos, markup, desconto | Calcula custo, valor sem imposto, imposto, valor do contrato e as três leituras de margem; consulta disponibilidade; compara com o contrato anterior em renovações |
| Simular | Cria cenários (completo, enxuto, com desconto), por conta própria ou via agente | Mostra cenários lado a lado com a distância da meta em pp |
| Aprovar | Envia para aprovação; o diretor aprova ou reprova | Congela custos e versões no envio; exige comentário se a margem estiver abaixo da meta |
| Apresentar | Gera o deck no Google Slides | Preenche escopo, time, prazo e preço com a identidade Squadfy |
| Negociar | Atualiza probabilidade e validade | Alerta de vencimento; qualquer mudança de valor volta para aprovação |
| Decidir | Marca ganha ou perdida (motivo obrigatório) | Ganha: cria projeto, alocações reservadas e parcelas de uma vez |

---

## 3. Ciclo mensal do projeto

| Momento | Ação | Sinal de saúde |
|---|---|---|
| Início do projeto | Confirma alocações reservadas | Nenhuma sobrealocação sem exceção registrada |
| Todo mês | Fatura parcelas previstas (registra NF) | Nenhuma parcela "a faturar" esquecida |
| Ao receber | Registra recebimento | Aging de recebíveis sob controle |
| Início do mês seguinte | Importa a planilha de realizado | Margem real vs. proposta atualizada |
| Quando o custo estoura | Avalia aditivo de escopo ou prazo | Desvio detectado antes do marco seguinte |
| Encerramento | Encerra o projeto e libera alocações | Margem final registrada |

---

## 4. Ciclo de gestão (mensal/trimestral)

- Diretor revisa o dashboard: margem, ocupação, receita vs. meta, inadimplência.
- Revisa a ociosidade: quem está livre e quanto isso custa em R$/mês.
- Revisa a projeção de fechamento do ano (realizado + contratado a faturar + pipeline ponderado).
- Diretoria geral publica nova versão da tabela de referência quando houver reajuste.

---

## Pontos de confusão previsíveis

| Ponto | Mitigação |
|---|---|
| Markup × margem | Mostrar sempre as três leituras e qual é comparada à meta |
| Custo congelado × custo atual | Indicar a data de congelamento; rascunho avisa e recalcula se o custo da pessoa mudou |
| Alocação reservada × confirmada | Legenda visual fixa no mapa de capacidade |
| Pessoa compartilhada entre BUs | Mostrar só o custo rateado para a BU do usuário |
| Planilha de realizado com erro | Validação linha a linha antes de gravar, com opção de desfazer a importação |
