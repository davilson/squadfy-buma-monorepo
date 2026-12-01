import { Writable } from 'node:stream'
import { describe, expect, it } from 'vitest'
import { createLogger } from '@/server/log'

function capture() {
  const lines: string[] = []
  const stream = new Writable({
    write(chunk, _enc, cb) {
      lines.push(String(chunk))
      cb()
    },
  })
  process.env.LOG_LEVEL = 'info'
  const logger = createLogger(stream)
  process.env.LOG_LEVEL = 'silent'
  return { logger, lines }
}

describe('log: salário e segredos nunca aparecem (regra crítica 4)', () => {
  it('mascara chaves sensíveis em qualquer profundidade e preserva o resto', () => {
    const { logger, lines } = capture()
    logger.info(
      { person: { name: 'Ana', salary: 1234567, salaryCents: 7654321 }, before: { benefitsCents: 999111 }, headers: { cookie: 'sid=abc', authorization: 'Bearer xyz' }, salary: 555444 },
      'teste',
    )
    const out = lines.join('')
    for (const leaked of ['1234567', '7654321', '999111', '555444', 'sid=abc', 'Bearer xyz']) expect(out).not.toContain(leaked)
    expect(out).toContain('Ana')
    expect(out).toContain('[redacted]')
  })

  it('erros mantêm mensagem e stack, mas props sensíveis são mascaradas', () => {
    const { logger, lines } = capture()
    const err = Object.assign(new Error('validation failed'), { salaryCents: 8888777 })
    logger.error({ err }, 'falhou')
    const out = lines.join('')
    expect(out).toContain('validation failed')
    expect(out).toContain('stack')
    expect(out).not.toContain('8888777')
  })
})

describe('log: valor de contrato do prestador nunca aparece (épico 002)', () => {
  it('mascara `contract` em qualquer profundidade', () => {
    const { logger, lines } = capture()
    logger.info({ plan: { fiscalYear: 2027, contract: [840011, 840011], items: [['abc']] } }, 'plano')
    const out = lines.join('')
    expect(out).not.toContain('840011')
    expect(out).toContain('2027')
    expect(out).toContain('[redacted]')
  })
})
