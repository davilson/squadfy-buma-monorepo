import { beforeEach, describe, expect, it } from 'vitest'
import { clientsService } from '@/server/services/clients'
import { actorFrom, bu, profile, resetDb } from '../setup/factories'

beforeEach(resetDb)

const gd = async () => actorFrom(await profile({ role: 'general_director' }))
const base = { name: 'Heineken', legalName: 'Heineken Brasil Ltda.', cnpj: '11.222.333/0001-81' }

describe('clientsService', () => {
  it('cadastra com CNPJ normalizado e devolve formatado, com contatos', async () => {
    const actor = await gd()
    await clientsService.create(actor, {
      ...base,
      contacts: [{ name: 'Ana', email: 'ANA@hnk.com', phone: '', role: 'Compras' }],
    })
    const { clients } = await clientsService.list(actor)
    expect(clients[0]).toMatchObject({
      cnpj: '11.222.333/0001-81',
      contacts: [{ name: 'Ana', email: 'ana@hnk.com', phone: null, role: 'Compras' }],
    })
  })

  it('CNPJ inválido → invalid_cnpj; duplicado → duplicate_cnpj com o nome do cliente', async () => {
    const actor = await gd()
    await expect(
      clientsService.create(actor, { ...base, cnpj: '11.222.333/0001-82' }),
    ).rejects.toMatchObject({ code: 'invalid_cnpj' })
    await clientsService.create(actor, base)
    await expect(
      clientsService.create(actor, { ...base, name: 'Outro', cnpj: '11222333000181' }),
    ).rejects.toMatchObject({
      code: 'duplicate_cnpj',
      details: { clientName: 'Heineken' },
    })
  })

  it('arquivado libera o CNPJ', async () => {
    const actor = await gd()
    const id = await clientsService.create(actor, base)
    await clientsService.archive(actor, { id, version: 0 })
    await expect(clientsService.create(actor, base)).resolves.toBeTruthy()
  })

  it('Diretor da BU edita; Leitura não vê', async () => {
    const heineken = await bu('Heineken')
    const bud = actorFrom(await profile({ role: 'bu_director', buIds: [heineken] }))
    await expect(clientsService.create(bud, base)).resolves.toBeTruthy()
    const viewer = actorFrom(await profile({ role: 'viewer', buIds: [heineken] }))
    await expect(clientsService.list(viewer)).rejects.toMatchObject({ code: 'forbidden' })
  })
})
