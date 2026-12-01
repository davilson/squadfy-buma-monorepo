import type { Page } from '@playwright/test'
import { expect, test } from './fixtures/session'

/** A página nunca rola na horizontal: só a grade rola (QA de design, rodada 1, pendência 1). */
async function expectNoPageOverflow(page: Page) {
  await page.locator('.registry-scroll').first().waitFor()
  const { scroll, viewport } = await page.evaluate(async () => {
    // Rola cada grade até dezembro: é aí que o texto oculto das células escapava do contêiner.
    for (const el of Array.from(document.querySelectorAll<HTMLElement>('.registry-scroll'))) el.scrollLeft = el.scrollWidth
    await new Promise((r) => requestAnimationFrame(() => r(null)))
    return { scroll: document.documentElement.scrollWidth, viewport: window.innerWidth }
  })
  expect(scroll).toBeLessThanOrEqual(viewport)
}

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
    await page.getByRole('tab', { name: 'Grade anual' }).click()
    await expectNoPageOverflow(page)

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

test.describe('Cadastros · Itens de custo e Prestadores', () => {
  test('custo do prestador: caso de referência da planilha (R$ 11.600,00/mês) e contrato oculto para o Gestor', async ({ page, e2e }) => {
    test.setTimeout(120_000)
    const heineken = await e2e.bu('Heineken')
    await e2e.person({ email: 'dg@squadfy.com.br', name: 'Dora Geral', role: 'general_director', login: true })

    await page.goto('/cadastros/cargos')
    await page.getByRole('button', { name: 'Novo cargo' }).click()
    await page.getByRole('dialog', { name: 'Novo cargo' }).getByLabel('Cargo').fill('Eng. de dados')
    await page.getByRole('button', { name: 'Cadastrar cargo' }).click()
    await expect(page.getByText('Cargo cadastrado.')).toBeVisible()

    // Itens de custo (2027) e preços por pessoa
    await page.goto('/cadastros/itens?ano=2027')
    for (const [name, type] of [
      ['Ferramentas', 'Ferramenta'],
      ['Caju', 'Benefício'],
    ] as const) {
      await page.getByRole('button', { name: 'Novo item' }).click()
      const dialog = page.getByRole('dialog', { name: 'Novo item' })
      await dialog.getByLabel('Nome').fill(name)
      await dialog.getByLabel('Tipo').click()
      await page.getByRole('option', { name: type }).click()
      await dialog.getByRole('button', { name: 'Cadastrar item' }).click()
      await expect(dialog).toBeHidden()
    }
    await expect(page.getByText('Sem preço em 2027')).toHaveCount(2)
    await page.getByRole('main').getByRole('button', { name: 'Editar preços' }).click()
    for (const [name, value] of [
      ['Ferramentas', '2.000,00'],
      ['Caju', '500,00'],
    ] as const) {
      const jan = page.getByLabel(`${name}, janeiro de 2027, em reais`)
      await jan.fill(value)
      await jan.press('Control+Shift+ArrowRight')
    }
    await page.getByRole('button', { name: 'Salvar' }).click()
    await expect(page.getByText('Grade salva.')).toBeVisible()
    await expectNoPageOverflow(page)

    // Prestador
    await page.getByRole('link', { name: 'Prestadores' }).click()
    // Diretoria geral vê todas as BUs: o vazio não cita uma BU específica.
    await expect(page.getByText('Nenhum prestador cadastrado', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Novo prestador' }).click()
    const form = page.getByRole('dialog', { name: 'Novo prestador' })
    await form.getByLabel('Nome').fill('Ana Souza')
    await form.getByLabel('Cargo').click()
    await page.getByRole('option', { name: 'Eng. de dados · Pleno' }).click()
    await form.getByRole('button', { name: 'Cadastrar prestador' }).click()
    await expect(page).toHaveURL(/\/cadastros\/prestadores\/[a-f0-9]{24}\?ano=2027/)
    await expect(page.getByText('Ana Souza não tem plano em 2027')).toBeVisible()

    // Plano: contrato R$ 8.400 × 12 + itens R$ 2.500/mês → R$ 11.600,00 (prévia)
    await page.getByRole('button', { name: 'Preencher plano' }).click()
    const jan = page.getByLabel('Contrato, janeiro de 2027, em reais')
    await jan.fill('8.400,00')
    await jan.press('Control+Shift+ArrowRight')
    for (const item of ['Ferramentas (ferramenta)', 'Caju (benefício)']) {
      await page.getByRole('combobox').filter({ hasText: 'Adicionar item' }).click()
      await page.getByRole('option', { name: item }).click()
    }
    await expect(page.getByText('Prévia, não salva')).toBeVisible()
    await expect(page.getByText('R$ 11.600,00')).toBeVisible()
    await page.getByRole('button', { name: 'Salvar' }).click()
    const confirm = page.getByRole('alertdialog')
    await expect(confirm).toContainText('passa a ser R$ 11.600,00')
    await confirm.getByRole('button', { name: 'Salvar revisão 1' }).click()
    await expect(page.getByText('Grade salva · revisão 1.')).toBeVisible()
    await expect(page.getByText('R$ 72,50')).toBeVisible()
    await expectNoPageOverflow(page)
    // KPI numa linha só (pendência 2): a altura do valor é a de uma linha (40px)
    const kpi = page.getByText('R$ 11.600,00', { exact: true })
    expect((await kpi.boundingBox())!.height).toBeLessThanOrEqual(40)
    const planUrl = page.url()

    // Gestor (vê cadastros da BU, não vê salário): o valor nem chega à página
    await e2e.person({ email: 'gestor@squadfy.com.br', name: 'Gil Gestor', role: 'bu_director', buIds: [heineken], login: true })
    await e2e.db.collection('user_profiles').updateOne({ email: 'gestor@squadfy.com.br' }, { $set: { role: 'manager' } })
    await page.goto(planUrl)
    await expect(page.getByText('Seu perfil não dá acesso a valores de contrato. Mostrando apenas ferramentas e benefícios.')).toBeVisible()
    await expect(page.getByText('Custo mensal (diluído)')).toHaveCount(0)
    const html = await page.content()
    expect(html).not.toContain('840000')
    expect(html).not.toContain('8.400,00')
    expect(html).not.toContain('11.600')
  })
})

test.describe('Cadastros · Clientes', () => {
  test('Diretoria geral cadastra cliente com contato; CNPJ inválido e duplicado têm mensagem própria', async ({ page, e2e }) => {
    await e2e.person({ email: 'dg@squadfy.com.br', name: 'Dora Geral', role: 'general_director', login: true })
    await page.goto('/cadastros/clientes')
    await expect(page.getByText('Nenhum cliente cadastrado')).toBeVisible()
    await page.getByRole('button', { name: 'Novo cliente' }).click()
    let sheet = page.getByRole('dialog', { name: 'Novo cliente' })
    await sheet.getByLabel('Nome', { exact: true }).fill('Heineken Brasil')
    await sheet.getByLabel('Razão social').fill('Heineken Brasil Ltda.')
    await sheet.getByLabel('CNPJ').fill('11222333000182')
    await sheet.getByLabel('CNPJ').blur()
    await expect(sheet.getByText('CNPJ inválido. Confira os 14 dígitos.')).toBeVisible()
    await sheet.getByLabel('CNPJ').fill('11222333000181')
    await expect(sheet.getByLabel('CNPJ')).toHaveValue('11.222.333/0001-81')
    await sheet.getByRole('button', { name: 'Adicionar contato' }).click()
    await sheet.getByLabel('Nome', { exact: true }).nth(1).fill('Ana Compras')
    await sheet.getByRole('button', { name: 'Cadastrar cliente' }).click()
    await expect(page.getByText('Cliente cadastrado.')).toBeVisible()
    const row = page.getByRole('row', { name: /Heineken Brasil/ })
    await expect(row).toContainText('11.222.333/0001-81')
    await expect(row).toContainText('Ana Compras')

    await page.getByRole('button', { name: 'Novo cliente' }).click()
    sheet = page.getByRole('dialog', { name: 'Novo cliente' })
    await sheet.getByLabel('Nome', { exact: true }).fill('Outro')
    await sheet.getByLabel('Razão social').fill('Outro Ltda.')
    await sheet.getByLabel('CNPJ').fill('11222333000181')
    await sheet.getByRole('button', { name: 'Cadastrar cliente' }).click()
    await expect(sheet.getByText('Já existe um cliente com este CNPJ: Heineken Brasil.')).toBeVisible()
  })
})
