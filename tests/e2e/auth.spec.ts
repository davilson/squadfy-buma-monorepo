import { expect, test } from './fixtures/session'

test.describe('autenticação', () => {
  test('sem sessão, qualquer tela leva ao login', async ({ page }) => {
    await page.goto('/usuarios')
    await expect(page).toHaveURL(/\/login$/)
    await expect(page.getByRole('button', { name: 'Entrar com Google' })).toBeVisible()
  })

  test('perfil desativado volta ao login com a mensagem certa', async ({ page, e2e }) => {
    await e2e.person({ email: 'off@squadfy.com.br', name: 'Pessoa Off', role: 'general_director', status: 'deactivated', login: true })
    await page.goto('/')
    await expect(page).toHaveURL(/\/login\?error=profile_deactivated/)
    await expect(page.getByRole('main').getByRole('alert')).toContainText('Seu acesso foi desativado')
  })

  test('erro desconhecido do login mostra mensagem genérica, sem detalhe técnico', async ({ page }) => {
    await page.goto('/login?error=unable_to_create_user')
    await expect(page.getByRole('main').getByRole('alert')).toContainText('Não foi possível entrar')
    await expect(page.getByRole('main').getByRole('alert')).not.toContainText('unable_to_create_user')
  })

  test('sair encerra a sessão', async ({ page, e2e }) => {
    const bu = await e2e.bu('Heineken')
    await e2e.person({ email: 'bud@squadfy.com.br', name: 'Bia Diretora', role: 'bu_director', buIds: [bu], login: true })
    await page.goto('/')
    await page.getByRole('button', { name: 'Menu do usuário' }).click()
    await page.getByRole('menuitem', { name: 'Sair' }).click()
    await expect(page).toHaveURL(/\/login$/)
    await page.goto('/agentes/auditoria')
    await expect(page).toHaveURL(/\/login$/)
  })
})
