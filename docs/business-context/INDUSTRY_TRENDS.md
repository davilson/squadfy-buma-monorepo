# Tendências do setor

Tendências que afetam as decisões do BU Manager, com a implicação prática de cada uma.

## 1. Rentabilidade em tempo real em serviços profissionais

Consultorias e agências estão saindo da planilha para PSAs que unem orçamento, custo, alocação e margem num só lugar. Os fornecedores destacam "margem por projeto sem exportar para planilha" e alertas de estouro de orçamento.

**Implicação:** confirma a direção do produto. O diferencial da Squadfy fica na regra de precificação própria e no MCP, não na existência do dashboard.

## 2. Planejamento de capacidade com cenários e projetos "tentativos"

Ferramentas de capacidade modelam projetos ainda não ganhos e cenários alternativos para prever ocupação.

**Implicação:** o BU Manager já prevê alocação **reservada** e previsão de capacidade ponderada pela probabilidade de ganho. Manter isso no escopo.

## 3. Agentes de IA operando sistemas de negócio (MCP)

O Model Context Protocol virou o padrão para conectar agentes (Claude, entre outros) a sistemas internos, com autenticação OAuth do usuário. A tendência é o agente **agir**, e não só consultar. Isso traz riscos novos: ação indevida, duplicidade, vazamento por resposta do agente.

**Implicação:** o BU Manager trata o agente como usuário delegado, com as mesmas permissões, confirmação em duas etapas para ações críticas, idempotência e auditoria marcada "via agente". É o diferencial estratégico do produto.

## 4. Regulação

| Tema | Impacto | Ação |
|---|---|---|
| **LGPD** | Salário é dado pessoal; acesso precisa de finalidade e controle | Acesso mínimo por perfil, criptografia em repouso, auditoria de leitura sensível e de exportações |
| **Reforma tributária (EC 132/2023, LC 214/2025)** | CBS/IBS substituem PIS/Cofins/ISS gradualmente a partir de 2026–2027 (fase de teste em 2026, CBS a partir de 2027, transição do IBS até 2033). A alíquota efetiva sobre serviços muda ao longo da transição | **Imposto parametrizável e versionado** por vigência, não fixo em 20%. Contratos plurianuais precisam suportar alíquotas diferentes por ano. Validar com contabilidade (ver D5 em [Estratégia](PRODUCT_STRATEGY.md)) |
| **Reajustes salariais e dissídio** | Custo da pessoa muda anualmente | Custo versionado por vigência; proposta em rascunho avisa quando o custo muda |

> RESEARCH NEEDED: confirmar com a contabilidade da Squadfy o cronograma e as alíquotas aplicáveis ao regime da empresa.

## 5. Pressão de preço em renovações

Clientes enterprise pressionam o valor nas renovações. As telas mostram MyBar 2027 17,8% abaixo de MyBar 2026.

**Implicação:** a comparação "renovação vs. contrato anterior", com motivo obrigatório, é recurso central e não acessório.

## Implicações estratégicas

1. O valor está na **regra de negócio da Squadfy + MCP**, não no dashboard genérico.
2. **Imposto como parâmetro versionado** é requisito de 2027, por causa da reforma.
3. **Segurança do agente** é requisito de produto, não detalhe técnico.
