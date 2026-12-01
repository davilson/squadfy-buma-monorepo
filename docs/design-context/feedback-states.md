# Feedback States · BU Manager

**Status:** active
**Gerado em:** 2026-11-30

> Padrões globais. Toda feature aplica estes padrões; não criar padrões paralelos.

---

## Loading

- **Dados de tela (KPIs, tabelas, gráficos):** `Skeleton` com a forma final (card de KPI, linhas de tabela). Server Components com `Suspense` por bloco, para não bloquear a tela inteira.
- **Ação de botão:** spinner dentro do botão + label de progresso ("Enviando…"); botão desabilitado para evitar duplo envio.
- **Tarefas longas (deck, importação, exportação):** estado de job: "Gerando deck… isso pode levar até 1 minuto", com progresso por etapa quando houver; o usuário pode sair da tela; o resultado aparece no registro (link do deck) e em toast.
- **Timeout:** após 15s sem resposta em ação síncrona, mostrar erro com "Tentar novamente".

## Sucesso

- **Componente:** toast Sonner, variante success, **bottom-right**, 4s, com ação quando fizer sentido ("Ver projeto").
- Mudanças visíveis na própria tela dispensam toast (ex.: status muda no stepper).
- Ação com efeitos múltiplos (proposta ganha) → toast + resumo: "Projeto criado com 4 alocações e 12 parcelas."

## Erro

- **Validação de campo:** inline, abaixo do campo, texto `--status-crit-foreground` (≈ 7,2:1 sobre `--background`), associado por `aria-describedby`. Borda do campo inválido: `--destructive`.
- **Erro de ação:** toast error persistente (até fechar) com **o que aconteceu + o que fazer**.
- **Erro bloqueante** (falha ao carregar tela): card no lugar do conteúdo com mensagem e "Tentar novamente".
- **Permissão (dado dentro de tela permitida):** nunca erro genérico; mensagem explicando o perfil e, se houver, o dado agregado alternativo.
- **Permissão (rota ou recurso inteiro) — exceção 1.4.0:** responder **404** (página não encontrada padrão), sem mensagem de perfil, para não revelar que o recurso existe (ex.: tela de Usuários para quem não gerencia acesso; prestador de outra BU). A checagem ocorre no `layout.tsx` do segmento, antes do streaming.
- **Conflito de versão:** "Esta proposta foi alterada por Ana S. às 10:14. Recarregue para ver a versão atual."

## Alertas de negócio (callout inline)

Componente `Alert` acima do conteúdo afetado, nas cores de status:

| Tipo | Exemplo |
|---|---|
| warn | "Margem abaixo da meta da BU. Este cenário tem margem de 33,8%, abaixo da meta de 35%…" |
| crit | "Sobrealocação em novembro e dezembro. Bruno T. soma 120%… Ajuste a alocação ou registre a exceção." |
| ok | "Ao confirmar, o sistema cria tudo abaixo de uma vez…" |
| info | "Rascunho v2027.1 pronto para revisão. Reajuste de 6%…" / "Markup não é margem…" |

Regra: **título + explicação + saída** (o que fazer).

## Vazio (empty state)

- **Estrutura:** título + frase de contexto + CTA (sem ilustração).
- **Tom:** neutro e orientado à ação. Ex.: "Nenhuma importação ainda. Baixe a planilha modelo e envie o realizado de outubro/2026."
- **Filtro sem resultado:** "Nenhuma proposta com esses filtros." + "Limpar filtros".
- **Gráfico sem dados:** área do gráfico com texto central, nunca eixo vazio.

## Confirmação de ação crítica

- Ações irreversíveis (ganhar, aprovar abaixo da meta, publicar tabela, alterar salário, desfazer importação): `AlertDialog` ou tela dedicada (Registrar decisão) com **resumo do impacto** e botão com verbo específico.
- Ação pedida por agente: `PendingActionCard` em Agentes e auditoria + badge de contagem na navegação.

## Offline

Ferramenta interna desktop: sem modo offline. Ao perder a conexão, banner no topo "Sem conexão. Alterações não serão salvas até reconectar." e ações de escrita desabilitadas.

## Validação de formulários

- **Quando:** a primeira validação de cada campo acontece ao sair dele (on blur) ou no submit. Depois que o campo mostrou erro, revalida a cada digitação e o erro some assim que o valor fica correto, sem esperar o blur (react-hook-form `mode: 'onTouched'`). Motivo: um erro que só sumia no blur mudava o layout no meio do clique e o clique no botão abaixo se perdia (epic-002).
- **Recálculo on change:** campos numéricos recalculam o resumo financeiro a cada digitação. Debounce de 300ms **só** quando o resumo é região `aria-live` (para o leitor de tela não anunciar cada tecla); prévia que não é anunciada recalcula na hora.
- **Posição:** abaixo do campo, texto `--status-crit-foreground`.
- **Ícone de erro:** não (texto basta).
