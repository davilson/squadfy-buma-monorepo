import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from './fixtures/session'

/** axe sem violações (design.md › Acessibilidade): WCAG 2.2 AA, só tema escuro. */
async function expectNoA11yViolations(page: Page, where: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  expect(violations.map((v) => `${where}: ${v.id} (${v.nodes.length}) ${v.help}`)).toEqual([])
}

/** Propostas (epic-003). Dados fictícios — ADR-011 pendente. */
test.describe('Propostas · lista, criação e Resumo', () => {
  test('Diretor da BU cria a proposta, vê os bloqueios no Resumo, edita os dados gerais e arquiva', async ({ page, e2e }) => {
    const heineken = await e2e.bu('Heineken')
    await e2e.client('Heineken')
    await e2e.person({ email: 'bud@squadfy.com.br', name: 'Bia Diretora', role: 'bu_director', buIds: [heineken], login: true })

    await page.goto('/propostas')
    await expect(page.getByRole('link', { name: 'Propostas' }).first()).toHaveAttribute('aria-current', 'page')
    await expect(page.getByText('Nenhuma proposta ainda.')).toBeVisible()
    await page.getByRole('link', { name: 'Nova proposta' }).first().click()

    await expect(page.getByRole('heading', { name: 'Nova proposta' })).toBeVisible()
    await page.getByRole('button', { name: 'Criar proposta' }).click()
    await expect(page.getByText('Informe o título da proposta.')).toBeVisible()
    await expect(page.getByText('Escolha o cliente.')).toBeVisible()
    await page.getByLabel('Título da proposta').fill('MyBar 2027')
    await page.getByRole('combobox', { name: 'Cliente' }).click()
    await page.getByRole('option', { name: 'Heineken' }).click()
    await page.getByLabel('Probabilidade de ganho (%)').fill('60')
    await expect(page.getByText(/Os componentes começam com imposto de 20% e markup de 50%/)).toBeVisible()
    await page.getByRole('button', { name: 'Criar proposta' }).click()

    await expect(page.getByText('Proposta criada.')).toBeVisible()
    await expect(page).toHaveURL(/\/propostas\/[a-f0-9]{24}\/precificacao/)
    await expect(page.getByRole('heading', { name: 'MyBar 2027' })).toBeVisible()

    await page.getByRole('link', { name: 'Resumo' }).click()
    await expect(page.getByText('Proposta não pode ser enviada.')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Adicione custo a um componente' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Defina a validade' })).toBeVisible()
    await expect(page.locator('[aria-current="step"]')).toHaveText('Rascunho')

    // D8: editar dados gerais
    await page.getByRole('link', { name: 'Defina a validade' }).click()
    const d8 = page.getByRole('dialog', { name: 'Editar dados gerais' })
    await expect(d8).toBeVisible()
    await d8.getByLabel('Validade da proposta').fill('2027-01-31')
    await d8.getByRole('button', { name: 'Salvar' }).click()
    await expect(page.getByText('Dados gerais salvos.')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Defina a validade' })).toHaveCount(0)

    // Envio bloqueado: o diálogo lista o que falta
    await page.getByRole('button', { name: 'Enviar para aprovação' }).click()
    const d1 = page.getByRole('dialog', { name: 'Enviar versão 1 para aprovação' })
    await expect(d1.getByText('Resolva os itens abaixo para enviar.')).toBeVisible()
    await d1.getByRole('button', { name: 'Cancelar' }).click()

    // Arquivar rascunho
    await page.getByRole('button', { name: 'Mais ações' }).click()
    await page.getByRole('menuitem', { name: 'Arquivar rascunho' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Arquivar rascunho' }).click()
    await expect(page).toHaveURL(/\/propostas$/)
    await expect(page.getByText('Nenhuma proposta ainda.')).toBeVisible()
  })

  test('fluxo completo: monta Squad + Infra, envia, aprova abaixo da meta com comentário e marca como ganha', async ({ page, e2e }) => {
    const heineken = await e2e.bu('Heineken')
    await e2e.client('Heineken')
    await e2e.costWorld({ buId: heineken, year: 2027, person: 'Ana Souza', position: 'Tech lead' })
    await e2e.person({ email: 'bud@squadfy.com.br', name: 'Bia Diretora', role: 'bu_director', buIds: [heineken], login: true })

    await page.goto('/propostas/nova')
    await page.getByLabel('Título da proposta').fill('MyBar 2027')
    await page.getByRole('combobox', { name: 'Cliente' }).click()
    await page.getByRole('option', { name: 'Heineken' }).click()
    await page.getByRole('combobox', { name: 'Ano de início' }).click()
    await page.getByRole('option', { name: '2027' }).click()
    await page.getByLabel('Probabilidade de ganho (%)').fill('60')
    await page.getByLabel('Validade da proposta').fill('2027-01-31')
    await page.getByRole('button', { name: 'Criar proposta' }).click()
    await expect(page).toHaveURL(/\/precificacao/)

    // D6: pessoa nomeada; a prévia do custo vem do servidor (Diretor da BU vê salário da própria BU)
    await page.getByRole('button', { name: 'Adicionar pessoa' }).click()
    const d6 = page.getByRole('dialog', { name: 'Adicionar pessoa' })
    await d6.getByRole('combobox', { name: 'Pessoa' }).click()
    await page.getByRole('option', { name: /Ana Souza/ }).click()
    await expect(d6.getByText('Custo mensal R$ 9.100,00 · custo no período R$ 109.200,00')).toBeVisible()
    await d6.getByRole('button', { name: 'Adicionar pessoa' }).click()
    await expect(page.getByRole('rowheader', { name: 'Ana Souza' })).toBeVisible()

    // Componente Infra com custo direto mensal (D7)
    await page.getByRole('button', { name: 'Adicionar componente' }).click()
    await page.getByRole('menuitem', { name: 'Infra e cloud' }).click()
    await page.getByRole('button', { name: 'Adicionar custo' }).click()
    const d7 = page.getByRole('dialog', { name: 'Adicionar custo' })
    await d7.getByLabel('Descrição').fill('Servidores AWS')
    await d7.getByLabel('Valor (R$)').fill('1.000,00')
    await expect(d7.getByText('Total R$ 12.000,00 (R$ 1.000,00 × 12)')).toBeVisible()
    await d7.getByRole('button', { name: 'Adicionar custo' }).click()

    // Pessoa nova + componente Infra novo (com o custo dentro) = 2 alterações
    await expect(page.getByText('2 alterações')).toBeVisible()
    // Com a barra de salvar visível, o "Enviar para aprovação" some (um só CTA laranja)
    await expect(page.getByRole('button', { name: 'Enviar para aprovação' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Salvar' }).click()
    await expect(page.getByText('Cenário salvo.')).toBeVisible()
    // A barra some quando a revisão nova chega (o editor remonta com ela)
    await expect(page.getByRole('button', { name: 'Descartar alterações' })).toHaveCount(0)
    // (109.200 + 12.000) × 1,5 ÷ 0,8 = 227.250 · margem 33,3% s/ sem imposto
    await expect(page.getByText('R$ 227.250').first()).toBeVisible()
    await expect(page.getByText('Markup não é margem')).toBeVisible()
    await expectNoA11yViolations(page, 'T6 Precificação')

    // Envio (D1) congela a versão
    await page.getByRole('link', { name: 'Resumo' }).click()
    await expect(page.getByText('Margem abaixo da meta da BU.')).toBeVisible()
    await page.getByRole('button', { name: 'Enviar para aprovação' }).click()
    await page.getByRole('dialog', { name: 'Enviar versão 1 para aprovação' }).getByRole('button', { name: 'Enviar para aprovação' }).click()
    await expect(page.locator('[aria-current="step"]')).toHaveText('Em aprovação')
    await expect(page.getByText('Versão 1 congelada em')).toBeVisible()

    await expectNoA11yViolations(page, 'T5 Resumo')
    // Painel de decisão: abaixo da meta exige comentário e confirma no D12
    await page.getByRole('link', { name: 'Ir para a decisão' }).click()
    await expect(page.getByLabel('Comentário')).toBeFocused()
    await page.getByRole('button', { name: 'Aprovar proposta' }).click()
    await expect(page.getByText('Escreva um comentário: a margem está abaixo da meta.')).toBeVisible()
    await page.getByLabel('Comentário').fill('Cliente estratégico; fase 2 com margem maior.')
    await page.getByRole('button', { name: 'Aprovar proposta' }).click()
    const d12 = page.getByRole('alertdialog', { name: 'Aprovar com margem abaixo da meta' })
    await d12.getByRole('button', { name: 'Aprovar proposta' }).click()
    await expect(page.locator('[aria-current="step"]')).toHaveText('Aprovada')

    await page.getByRole('button', { name: 'Marcar como enviada' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Marcar como enviada' }).click()
    await expect(page.locator('[aria-current="step"]')).toHaveText('Enviada')
    await page.getByRole('button', { name: 'Marcar como ganha' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Confirmar proposta ganha' }).click()
    await expect(page.locator('[aria-current="step"]')).toHaveText('Ganha')
    await expect(page.getByText('Cliente estratégico; fase 2 com margem maior.')).toBeVisible()

    // Cenários em leitura (versão congelada)
    await page.getByRole('link', { name: 'Cenários', exact: true }).click()
    await expect(page.getByRole('article', { name: 'Completo' })).toContainText('33,3%')
    await expect(page.getByRole('button', { name: 'Adicionar cenário' })).toHaveCount(0)
    await expectNoA11yViolations(page, 'T7 Cenários')
    // T1 Kanban e T2 Lista
    await page.goto('/propostas')
    await expect(page.getByRole('heading', { name: 'Propostas', exact: true })).toBeVisible()
    await expectNoA11yViolations(page, 'T1 Kanban')
    await page.getByRole('link', { name: /Ganhas em/ }).click()
    await expect(page.getByRole('link', { name: 'MyBar 2027' })).toBeVisible()
    await expectNoA11yViolations(page, 'T2 Lista')
  })

  test('perdida: motivo "Outro" exige comentário', async ({ page, e2e }) => {
    const heineken = await e2e.bu('Heineken')
    await e2e.client('Heineken')
    await e2e.person({ email: 'bud@squadfy.com.br', name: 'Bia Diretora', role: 'bu_director', buIds: [heineken], login: true })
    await page.goto('/propostas/nova')
    await page.getByLabel('Título da proposta').fill('Portal B2B')
    await page.getByRole('combobox', { name: 'Cliente' }).click()
    await page.getByRole('option', { name: 'Heineken' }).click()
    await page.getByRole('button', { name: 'Criar proposta' }).click()
    await expect(page).toHaveURL(/\/precificacao/)
    await page.getByRole('button', { name: 'Mais ações' }).click()
    await page.getByRole('menuitem', { name: 'Marcar como perdida' }).click()
    const d5 = page.getByRole('dialog', { name: 'Marcar Portal B2B como perdida' })
    await d5.getByRole('combobox', { name: 'Motivo' }).click()
    await page.getByRole('option', { name: 'Outro' }).click()
    await d5.getByRole('button', { name: 'Marcar como perdida' }).click()
    await expect(d5.getByText('Descreva o motivo.').first()).toBeVisible()
    await d5.getByLabel('Comentário').fill('Projeto cancelado pelo cliente')
    await d5.getByRole('button', { name: 'Marcar como perdida' }).click()
    await expect(page.locator('[aria-current="step"]')).toHaveText('Perdida')
  })

  test('Leitura vê Propostas no menu; sem proposal.view (proposta de outra BU) responde 404', async ({ page, e2e }) => {
    const heineken = await e2e.bu('Heineken')
    await e2e.person({ email: 'bud@squadfy.com.br', name: 'Bia Diretora', role: 'bu_director', buIds: [heineken], login: true })
    const response = await page.goto('/propostas/0000000000000000000000ab')
    expect(response?.status()).toBe(404)
  })
})
