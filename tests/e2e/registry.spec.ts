import { expect, test } from './fixtures/session'

/** Cadastros e metas (épico 002). Dados fictícios — ADR-011 pendente. */
test.describe('Cadastros · BUs e metas', () => {
  test('Diretoria geral define a meta 2027, salva revisão e cria 2028 a partir de 2027', async ({ page, e2e }) => {
    await e2e.bu('Heineken')
    await e2e.person({ email: 'dg@squadfy.com.br', name: 'Dora Geral', role: 'general_director', login: true })

    await page.goto('/cadastros/bus?ano=2027')
    await expect(page.getByRole('heading', { name: 'Cadastros e metas' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'BUs e metas' })).toHaveAttribute('aria-current', 'page')
    await expect(page.getByText('Nenhuma meta para Heineken em 2027')).toBeVisible()

    // Empty state: um único CTA laranja ("Editar metas")
    await page.getByRole('button', { name: 'Editar metas' }).click()
    // Em edição o ano não pode ser trocado (perderia o rascunho) e o foco vai para a meta de margem
    await expect(page.getByRole('combobox', { name: 'Ano fiscal' })).toBeDisabled()
    await expect(page.getByLabel('Meta de margem (%)')).toBeFocused()
    await page.getByRole('button', { name: 'Distribuir valor anual igualmente' }).click()
    await page.getByLabel('Valor anual').fill('9.000.000,00')
    await page.getByRole('button', { name: 'Distribuir valor' }).click()
    await expect(page.getByLabel('Receita (meta, sem imposto), janeiro de 2027, em reais, alterado nesta edição')).toHaveValue('750.000,00')
    await page.getByLabel('Meta de margem (%)').fill('35')

    // Célula inválida bloqueia o salvamento com mensagem própria
    const mar = page.getByLabel(/Receita \(meta, sem imposto\), março de 2027/)
    await mar.fill('abc')
    await expect(page.getByRole('button', { name: /Receita \(meta, sem imposto\) · mar\/27: use um número/ })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Salvar' })).toBeDisabled()
    await mar.fill('800.000,00')
    // Preencher até dezembro (Ctrl+Shift+→)
    await mar.press('Control+Shift+ArrowRight')
    await expect(page.getByLabel(/Receita \(meta, sem imposto\), dezembro de 2027/)).toHaveValue('800.000,00')

    // Só um botão default visível no modo edição: Salvar
    await expect(page.getByRole('button', { name: 'Editar metas' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Salvar' }).click()
    await expect(page.getByText('Metas salvas · revisão 1.')).toBeVisible()
    await expect(page.getByText(/Revisão 1 · Dora Geral/)).toBeVisible()
    await expect(page.getByText('R$ 9.500.000')).toBeVisible()

    // Criar 2028 a partir de 2027
    await page.getByRole('button', { name: 'Criar 2028 a partir de 2027' }).click()
    const dialog = page.getByRole('dialog', { name: 'Criar 2028 a partir de 2027' })
    await expect(dialog).toContainText('iguais às de 2027. 2027 não muda.')
    await dialog.getByRole('button', { name: 'Criar 2028' }).click()
    await expect(page).toHaveURL(/ano=2028/)
    await expect(page.getByRole('heading', { name: 'Metas 2028' })).toBeVisible()
    await expect(page.getByText('R$ 9.500.000')).toBeVisible()
  })

  test('Diretor da BU vê a meta da própria BU sem botões de edição', async ({ page, e2e }) => {
    const heineken = await e2e.bu('Heineken')
    await e2e.person({ email: 'bud@squadfy.com.br', name: 'Bia Diretora', role: 'bu_director', buIds: [heineken], login: true })

    await page.goto('/cadastros/bus?ano=2027')
    await expect(page.getByText('Somente a Diretoria geral edita metas e a tabela de referência.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Editar metas' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Nova BU' })).toHaveCount(0)
  })

  test('Leitura não acessa Cadastros (404)', async ({ page, e2e }) => {
    const heineken = await e2e.bu('Heineken')
    // Perfil Leitura não é atribuível pela tela; aqui vai direto no banco.
    const p = await e2e.person({ email: 'gd@squadfy.com.br', name: 'Gil', role: 'bu_director', buIds: [heineken], login: true })
    await e2e.db.collection('user_profiles').updateOne({ email: p.email }, { $set: { role: 'viewer' } })
    const response = await page.goto('/cadastros/bus')
    expect(response?.status()).toBe(404)
  })
})

test.describe('Cadastros · Cargos e Tabela de referência', () => {
  test('Diretoria geral cadastra cargos, preenche a tabela 2027 e salva com confirmação de impacto', async ({ page, e2e }) => {
    await e2e.person({ email: 'dg@squadfy.com.br', name: 'Dora Geral', role: 'general_director', login: true })

    // Cargos
    await page.goto('/cadastros/cargos')
    await page.getByRole('button', { name: 'Novo cargo' }).click()
    let dialog = page.getByRole('dialog', { name: 'Novo cargo' })
    await dialog.getByLabel('Cargo').fill('Dev')
    await dialog.getByRole('button', { name: 'Cadastrar cargo' }).click()
    await expect(page.getByText('Cargo cadastrado.')).toBeVisible()
    await page.getByRole('button', { name: 'Novo cargo' }).click()
    dialog = page.getByRole('dialog', { name: 'Novo cargo' })
    await dialog.getByLabel('Cargo').fill('dev')
    await dialog.getByRole('button', { name: 'Cadastrar cargo' }).click()
    await expect(dialog.getByText('Já existe dev · Pleno. Escolha outro nível ou edite o cargo existente.')).toBeVisible()
    await dialog.getByRole('button', { name: 'Cancelar' }).click()

    // Tabela de referência: ano vazio → Preencher grade
    await page.getByRole('link', { name: 'Tabela de referência' }).click()
    await page.getByRole('combobox', { name: 'Ano fiscal' }).click()
    await page.getByRole('option', { name: '2027' }).click()
    await expect(page.getByText('Nenhum preço de referência para 2027')).toBeVisible()
    await page.getByRole('button', { name: 'Preencher grade' }).click()
    const jan = page.getByLabel('Dev, janeiro de 2027, em reais')
    await expect(jan).toBeFocused()
    await jan.fill('24.000,00')
    await jan.press('Control+Shift+ArrowRight')
    await page.getByRole('button', { name: 'Salvar' }).click()
    const confirm = page.getByRole('alertdialog')
    await expect(confirm).toContainText('passa a valer com 12 células alteradas em 1 cargo. Propostas já enviadas mantêm os valores congelados.')
    await confirm.getByRole('button', { name: 'Salvar revisão 1' }).click()
    await expect(page.getByText('Grade salva · revisão 1.')).toBeVisible()

    // Resumo do mês: preço/hora = mês ÷ 160
    await page.getByRole('tab', { name: 'Resumo do mês' }).click()
    const row = page.getByRole('row', { name: /Dev/ })
    await expect(row).toContainText('R$ 150,00')
    await expect(row).toContainText('R$ 24.000,00')
    await expect(page.getByText(/Revisão 1 · Dora Geral/)).toBeVisible()
  })

  test('Diretor da BU vê a tabela sem editar', async ({ page, e2e }) => {
    const heineken = await e2e.bu('Heineken')
    await e2e.person({ email: 'bud@squadfy.com.br', name: 'Bia', role: 'bu_director', buIds: [heineken], login: true })
    await page.goto('/cadastros/cargos')
    await expect(page.getByRole('button', { name: 'Novo cargo' })).toBeVisible()
    await page.getByRole('link', { name: 'Tabela de referência' }).click()
    await expect(page.getByText('Nenhum cargo cadastrado')).toBeVisible()
  })
})
