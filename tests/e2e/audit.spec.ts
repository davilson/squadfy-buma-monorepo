import { ObjectId } from 'mongodb'
import { expect, test } from './fixtures/session'

test.describe('Agentes e auditoria', () => {
  test('convite aparece na auditoria com origem Tela, e o filtro Agente o esconde', async ({ page, e2e }) => {
    const heineken = await e2e.bu('Heineken')
    await e2e.person({ email: 'dg@squadfy.com.br', name: 'Dora Geral', role: 'general_director', login: true })

    await page.goto('/agentes/auditoria')
    await expect(page.getByText('Nenhum evento registrado ainda')).toBeVisible()

    await page.goto('/usuarios')
    await page.getByRole('button', { name: 'Convidar pessoa' }).click()
    const invite = page.getByRole('dialog', { name: 'Convidar pessoa' })
    await invite.getByLabel('E-mail').fill('bia@squadfy.com.br')
    await invite.getByLabel('Heineken').check()
    await invite.getByRole('button', { name: 'Registrar convite' }).click()
    await expect(invite).toBeHidden()

    await page.getByRole('link', { name: 'Agentes e auditoria' }).click()
    const table = page.getByRole('table')
    await expect(table).toContainText('Convidou usuário')
    await expect(table).toContainText('dg@squadfy.com.br')
    await expect(table.getByText('Tela', { exact: true })).toBeVisible()
    await expect(table).toContainText('bia@squadfy.com.br')

    await page.getByRole('radio', { name: 'Tela' }).click()
    await expect(page).toHaveURL(/origin=screen/)
    await expect(table).toContainText('Convidou usuário')

    await page.getByRole('radio', { name: 'Agente' }).click()
    await expect(page).toHaveURL(/origin=agent/)
    await expect(page.getByText('Nenhum evento com esses filtros')).toBeVisible()
    expect(heineken).toBeTruthy()
  })

  test('Diretor da BU só vê eventos das suas BUs', async ({ page, e2e }) => {
    const mine = await e2e.bu('Heineken')
    const other = await e2e.bu('Outra BU')
    await e2e.person({ email: 'bud@squadfy.com.br', name: 'Bia Diretora', role: 'bu_director', buIds: [mine], login: true })
    const base = { at: new Date(), actorId: null, actorEmail: 'dg@squadfy.com.br', origin: 'screen', mcpClient: null, entity: 'user_profile', entityId: 'x', before: null, requestId: 'req-e2e-0001', idempotencyKey: null }
    await e2e.db.collection('audit_events').insertMany([
      { ...base, action: 'user.invite', buIds: [new ObjectId(mine)], after: { email: 'visivel@squadfy.com.br' } },
      { ...base, action: 'user.invite', buIds: [new ObjectId(other)], after: { email: 'oculto@squadfy.com.br' } },
    ])
    await page.goto('/agentes/auditoria')
    await expect(page.getByRole('table')).toContainText('visivel@squadfy.com.br')
    await expect(page.getByRole('table')).not.toContainText('oculto@squadfy.com.br')
  })
})
