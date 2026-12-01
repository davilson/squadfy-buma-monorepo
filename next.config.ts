import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // cacheComponents desligado de propósito: toda rota autenticada lê o perfil do banco a cada
  // requisição (ADR-005, revogação imediata). Nenhum dado derivado da sessão é cacheado.
  cacheComponents: false,
  // E2E roda um next dev isolado (sem disputar o .next do dev local).
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
  reactCompiler: true,
  typedRoutes: true,
  serverExternalPackages: ['mongoose', 'mongodb', 'pino'],
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
}

export default nextConfig
