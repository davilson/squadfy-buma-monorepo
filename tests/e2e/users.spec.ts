import { expect, test } from './fixtures/session'

test.describe('Usuários e acessos', () => {
  test('Diretoria geral convida, edita e desativa', async ({ page, e2e }) => {
    const heineken = await e2e.bu('Heineken')
    await e2e.bu('Outra BU')
    await e2e.person({ email: 'dg@squadfy.com.br', name: 'Dora Geral', role: 'general_director', login: true })

    await page.goto('/')
    // Primeiro item da navegação (ordem do protótipo): Cadastros e metas.
    await expect(page).toHaveURL(/\/cadastros\/tabela-referencia$/)
    await page.getByRole('link', { name: 'Usuários e acessos' }).click()
    await expect(page.getByRole('heading', { name: 'Usuários e acessos' })).toBeVisible()

    // Convidar
    await page.getByRole('button', { name: 'Convidar pessoa' }).click()
    const invite = page.getByRole('dialog', { name: 'Convidar pessoa' })
    await invite.getByLabel('E-mail').fill('nova@gmail.com')
    await invite.getByLabel('Heineken').check()
    await invite.getByRole('button', { name: 'Registrar convite' }).click()
    await expect(invite.getByText('Use uma conta Google do domínio da Squadfy.')).toBeVisible()
    await invite.getByLabel('E-mail').fill('nova@squadfy.com.br')
    await invite.getByRole('button', { name: 'Registrar convite' }).click()
    await expect(invite).toBeHidden()
    const row = page.getByTestId('user-row-nova@squadfy.com.br')
    await expect(row).toContainText('Convite pendente')
    await expect(row).toContainText('Heineken')

    // Editar acesso → Diretoria geral
    await row.getByRole('button', { name: /Ações para/ }).click()
    await page.getByRole('menuitem', { name: 'Editar acesso' }).click()
    const edit = page.getByRole('dialog', { name: 'Editar acesso' })
    await edit.getByLabel('Perfil').click()
    await page.getByRole('option', { name: 'Diretoria geral' }).click()
    await edit.getByRole('button', { name: 'Salvar acesso' }).click()
    await expect(edit).toBeHidden()
    await expect(row).toContainText('Diretoria geral')
    await expect(row).toContainText('Todas')

    // Desativar com confirmação de impacto
    await row.getByRole('button', { name: /Ações para/ }).click()
    await page.getByRole('menuitem', { name: 'Desativar acesso' }).click()
    const confirm = page.getByRole('alertdialog')
    await expect(confirm).toContainText('todas as sessões abertas são encerradas')
    await confirm.getByRole('button', { name: 'Desativar acesso' }).click()
    await expect(row).toContainText('Desativado')
    expect(heineken).toBeTruthy()
  })

  test('não é possível desativar a si mesmo', async ({ page, e2e }) => {
    await e2e.person({ email: 'dg@squadfy.com.br', name: 'Dora Geral', role: 'general_director', login: true })
    await page.goto('/usuarios')
    const me = page.getByTestId('user-row-dg@squadfy.com.br')
    await expect(me).toContainText('(você)')
    await me.getByRole('button', { name: /Ações para/ }).click()
    await expect(page.getByRole('menuitem', { name: 'Desativar acesso' })).toBeDisabled()
  })

  test('Diretor da BU não vê Usuários (nem pela URL)', async ({ page, e2e }) => {
    const bu = await e2e.bu('Heineken')
    await e2e.person({ email: 'bud@squadfy.com.br', name: 'Bia Diretora', role: 'bu_director', buIds: [bu], login: true })
    await page.goto('/')
    await expect(page.getByRole('navigation', { name: 'Principal' })).not.toContainText('Usuários e acessos')
    await expect(page.getByRole('link', { name: 'Agentes e auditoria' })).toBeVisible()
    const response = await page.goto('/usuarios')
    expect(response?.status()).toBe(404)
  })
})
