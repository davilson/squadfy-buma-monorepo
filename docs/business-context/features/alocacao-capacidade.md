# Alocação e capacidade

**Fase:** 1 · Fundação · **Módulo:** 2 · **Tela:** Alocação e capacidade (visões por pessoa, cargo e projeto)

## Propósito

Saber quem está alocado onde, com que %, e quanto custa a capacidade livre. O % de alocação define quanto do custo de cada pessoa cai em cada BU e projeto.

## Capacidades
- Alocação por pessoa em % por período (ex.: 60% BU Heineken, 40% outra BU), com início e fim.
- Dois tipos: **reservada** (proposta ganha, ainda não iniciada) e **confirmada** (projeto em execução).
- Rateio automático do custo mensal da pessoa pelas alocações confirmadas do mês.
- **Alerta de sobrealocação** quando a soma passa de 100% (ex.: Bruno T. com 120% em nov e dez entre BU Heineken e BU Varejo). O usuário ajusta ou registra a exceção.
- Mapa de capacidade: pessoas × meses, com legenda confirmada / reservada / livre / acima de 100%.
- Ociosidade: pessoas e cargos com folga e o custo em R$ (ex.: R$ 48,6 mil/mês em 4 pessoas).
- Busca de disponibilidade por cargo e período, usada na montagem de propostas.
- Previsão de capacidade incluindo propostas em negociação, ponderadas pela probabilidade de ganho.

## Regras de negócio
- Custo de pessoa sem alocação vira **ociosidade da BU de origem**; nunca some do resultado.
- Proposta ganha cria alocações **reservadas**; o início do projeto as **confirma**.
- Pessoa compartilhada: cada diretor vê só o custo rateado para a sua BU.

## Indicadores
Ocupação (% alocado; meta Heineken > 80%), custo de ociosidade, FTE livre por mês, número de sobrealocações.

## Riscos
Alocação desatualizada distorce o rateio e a ociosidade. Revisar mensalmente junto com a importação do realizado.

## Notas para IA
- MCP: `get_capacity`, `find_available_people` (leitura), `set_allocation` (escrita).
- Antes de `set_allocation`, verifique se a alocação gera sobrealocação e informe.
- Em escopo de 12 meses só a BU Heineken opera; alocações em outras BUs aparecem só como "ocupado em outra BU".
