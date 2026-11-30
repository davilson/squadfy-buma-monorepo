# ADR 0007 · AWS Amplify Hosting com deploy por branch

**Status:** Aceito · 30/11/2026

## Contexto
O app Next.js full-stack precisa de hosting gerenciado com SSR, ambientes separados e previews de PR, com pouca operação.

## Decisão
- **AWS Amplify Hosting** (compute SSR para Next.js) conectado ao GitHub.
- Branches: `main` → **produção**; `staging` → **homologação**; **previews por PR** apontando para um banco de preview (nunca de produção).
- Segredos (Atlas URI, Better Auth secret, Google OAuth) em variáveis de ambiente do Amplify / AWS Secrets Manager.
- MongoDB Atlas na mesma região AWS (ex.: `sa-east-1`), com acesso restrito por IP/peering (validar a viabilidade com o Amplify, que não tem IP fixo de saída).
- Logs no CloudWatch.

## Consequências
- ✅ Deploy por push, previews automáticos, TLS e CDN gerenciados.
- ⚠️ **Limite de tempo por requisição nas funções SSR** (confirmar o valor vigente na documentação da AWS). Deck, importação grande, exportações e projeções pesadas precisam de processamento assíncrono.
- ⚠️ Sem IP de saída fixo: a allowlist do Atlas fica difícil. Avaliar PrivateLink/VPC ou credenciais fortes + TLS.
- ⚠️ Cron/agendamentos (ex.: marcar parcelas "em atraso" diariamente) não são nativos do Amplify Hosting: usar EventBridge Scheduler chamando uma rota protegida, ou calcular o status na leitura.

## Alternativas
Vercel (melhor suporte ao Next, fora da AWS); ECS/Fargate (sem limite de tempo, mais operação); SST/OpenNext em Lambda.
