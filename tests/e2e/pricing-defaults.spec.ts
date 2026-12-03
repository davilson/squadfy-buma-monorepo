import { expect, test } from './fixtures/session'

/** Cadastros › Precificação (epic-003, T8): padrões de alíquota e markup por ano fiscal. */
test.describe('Cadastros · Precificação', () => {
  test('Diretoria geral define os padrões de 2027, vê a margem equivalente e cria 2028', async ({ page, e2e }) => {
    await e2e.bu('Heineken')
    await e2e.person({ email: 'dg@squadfy.com.br', name: 'Dora Geral', role: 'general_director', login: true })

    await page.goto('/cadastros/precificacao?ano=2027')
    await expect(page.getByRole('link', { name: 'Precificação' })).toHaveAttribute('aria-current', 'page')
    await expect(page.getByText('2027 ainda não tem padrões de precificação.')).toBeVisible()
    await expect(page.getByText('usam imposto de 20% e markup de 50%')).toBeVisible()

    await page.getByRole('button', { name: 'Editar padrões' }).click()
    await expect(page.getByLabel('Alíquota de imposto, em porcentagem')).toBeFocused()

    // Validação: imposto de 100% e markup negativo
    await page.getByLabel('Alíquota de imposto, em porcentagem').fill('100')
    await page.getByLabel('Markup padrão de Squad, em porcentagem').click()
    await expect(page.getByText('Informe um imposto menor que 100%.').first()).toBeVisible()
    await page.getByLabel('Alíquota de imposto, em porcentagem').fill('18')

    // Margem equivalente acompanha o markup digitado
    await page.getByLabel('Markup padrão de Infra e cloud, em porcentagem').fill('25')
    await expect(page.getByRole('row', { name: /Infra e cloud/ })).toContainText('20,0%')

    await expect(page.getByText('2 alterações')).toBeVisible()
    await page.getByRole('button', { name: 'Salvar' }).click()
    await expect(page.getByText('Padrões salvos.')).toBeVisible()
    await expect(page.getByText(/Revisão 1 · Dora Geral/)).toBeVisible()
    // Depois de salvar, o foco volta para "Editar padrões" (o formulário remonta com a revisão nova)
    await expect(page.getByRole('button', { name: 'Editar padrões' })).toBeFocused()
    await expect(page.getByRole('row', { name: /Squad/ })).toContainText('33,3%')

    // Markup acima de 1.000% é recusado no campo
    await page.getByRole('button', { name: 'Editar padrões' }).click()
    await page.getByLabel('Markup padrão de Squad, em porcentagem').fill('2000')
    await page.getByLabel('Markup padrão de Infra e cloud, em porcentagem').click()
    await expect(page.getByText('Informe um markup de até 1.000%.').first()).toBeVisible()
    await page.getByRole('button', { name: 'Descartar alterações' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: /Descartar/ }).click()

    await page.getByRole('button', { name: 'Criar 2028 a partir de 2027' }).click()
    await page.getByRole('dialog', { name: 'Criar 2028 a partir de 2027' }).getByRole('button', { name: 'Criar 2028' }).click()
    await expect(page).toHaveURL(/ano=2028/)
    await expect(page.getByRole('heading', { name: 'Padrões de 2028' })).toBeVisible()
    await expect(page.getByText('18,0%')).toBeVisible()
  })

  test('Diretor da BU vê os padrões sem editar', async ({ page, e2e }) => {
    const heineken = await e2e.bu('Heineken')
    await e2e.person({ email: 'bud@squadfy.com.br', name: 'Bia Diretora', role: 'bu_director', buIds: [heineken], login: true })

    await page.goto('/cadastros/precificacao?ano=2027')
    await expect(page.getByText('Somente a Diretoria geral edita os padrões de precificação.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Editar padrões' })).toHaveCount(0)
  })
})
