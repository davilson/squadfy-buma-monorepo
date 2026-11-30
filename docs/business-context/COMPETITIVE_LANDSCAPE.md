# Alternativas e cenário competitivo

O BU Manager é interno e não disputa mercado. A pergunta que este documento responde é outra: **por que construir em vez de continuar na planilha ou comprar um PSA (Professional Services Automation)?** Também serve para orientar a IA quando alguém perguntar "por que não usamos a ferramenta X".

> Pesquisa web em 30/11/2026. A maior parte das comparações públicas de PSA é publicada pelos próprios fornecedores. Trate preços e posicionamentos como indicativos.

---

## 1. Status quo: planilha Google Sheets (principal "concorrente")

| Força | Fraqueza |
|---|---|
| Flexibilidade total: qualquer linha, fórmula ou ajuste | Fórmulas frágeis, sem validação |
| Custo zero e conhecida por todos | Sem histórico versionado de custo e preço |
| Já modela a regra real (abas por componente, markup, imposto) | Sem controle de acesso por campo; salário exposto a quem tem o link |
| | Sem fluxo de aprovação, alerta de vencimento ou de parcela |
| | Sem visão consolidada nem drill-down |
| | Agente de IA só lê o arquivo, sem regra de permissão |

**Risco competitivo:** volta à planilha por hábito ou flexibilidade. **Resposta:** paridade de cálculo (o número bate), campos de exceção justificada e exportação para planilha quando necessário.

---

## 2. PSAs de mercado

| Ferramenta | Posicionamento | Preço indicativo | Aderência ao caso Squadfy |
|---|---|---|---|
| **Kantata** | PSA enterprise; resource management profundo; integra Salesforce/NetSuite | Sob consulta; ~50+ licenças | Grande demais para 1 BU; não modela markup por componente nem o custo da pessoa da Squadfy |
| **Productive.io** | PSA para agências; orçamento, custo, alocação e margem por projeto num só lugar | ~US$ 10/usuário/mês (mín. 3) | Mais próximo em margem; depende de apontamento de horas interno e é pensado em USD |
| **Runn** | Planejamento de capacidade e forecast; projetos "tentativos" e cenários | ~US$ 7–8/recurso/mês | Forte em capacidade; fraco em proposta, imposto e faturamento brasileiro |
| **Scoro / Teamwork / BigTime / Accelo** | PSAs completos para agências e consultorias de 50–500 pessoas | Por usuário | Genéricos; sem regra de imposto brasileira |
| **Artia Professional Services** (BR) | PSA nacional; contratos, aditivos, alocação, rentabilidade | Sob consulta | Bom em contrato e aditivo; não cobre MCP nem o modelo de markup |
| **PSOffice** (BR) | PSA para consultorias e TI; orçamentação de propostas, proposta aprovada vira projeto | Planos TeamWork/Enterprise | Fluxo semelhante; sem agentes de IA e com regra de custo própria |

**Padrão do mercado:** PSAs partem de **apontamento de horas** e **taxas por cargo**. A Squadfy precifica por **custo real da pessoa + markup por componente + gross-up de imposto**, tem o realizado vindo de planilha e quer **agentes via MCP com permissões do usuário**. Nenhuma alternativa avaliada cobre as três coisas sem customização.

---

## 3. Construir vs. comprar

| Critério | Construir (BU Manager) | Comprar PSA |
|---|---|---|
| Regra de precificação da Squadfy | Nativa | Adaptação ou planilha paralela |
| Privacidade de salário por campo e por BU | Desenhada desde o início | Varia; geralmente por papel, não por campo |
| Agentes de IA (MCP + OAuth + confirmação em duas etapas) | Nativo | Raro ou inexistente |
| Imposto brasileiro e reforma tributária | Controlado internamente | Dependente do fornecedor |
| Custo de construção e manutenção | Alto | Baixo a médio |
| Tempo até valor | Fases, com prazo de jan/2027 | Setup de 1–6 semanas |
| Escala | 1 BU, poucos usuários | Pensado para dezenas a centenas |

**Racional para construir (inferido):** escala pequena, regra de negócio específica, dados muito sensíveis e MCP como diferencial estratégico. **Validar com a diretoria** se esse racional está registrado e aceito.

---

## Respostas prontas para a IA

- *"Por que não usamos o Productive/Runn?"* → Eles precificam por taxa e hora; a Squadfy precifica por custo real + markup por componente + imposto, e quer agentes operando o sistema com as permissões do usuário.
- *"Posso exportar para planilha?"* → Sim. Dashboard, parcelas e propostas têm exportação; a planilha passa a ser saída, não fonte.

## Fontes
- [Productive: Top 10 PSA Software Tools (2026)](https://productive.io/blog/best-psa-software/)
- [Rocketlane: Top 10 Resource Capacity Planning Software](https://blog.rocketlane.com/blogs/resource-capacity-planning-software)
- [Guideflow: 12 best resource capacity planning software for 2026](https://www.guideflow.com/blog/resource-capacity-planning-software)
- [Teamwork: Best PSA Software for Agencies 2026](https://www.teamwork.com/blog/best-psa-software-for-agencies/)
- [Accelo: Best PSA Software in 2026](https://www.accelo.com/blog/best-psa-software-leading-psa-solutions-compared)
- [Artia: Professional Services Automation em 2026](https://artia.com/blog/professional-services-automation/)
- [PSOffice](https://www.psoffice.com.br/)
