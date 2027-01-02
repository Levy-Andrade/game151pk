import { describe, expect, it } from 'vitest'
import { FAIXAS, acorde, altura, partitura, type Musica } from '../api/musica'
import type { Evento } from '../dominio/batalha'
import { TIPOS } from '../dominio/dados'
import { RANKS, cartaoOk, progresso, rankDe } from '../dominio/ranks'
import { cenarioDe } from './cenarios'
import { COR, Efeitos, estiloDe } from './efeitos'
import { encenar, tempo } from './roteiro'

describe('trilha', () => {
  it.each(Object.keys(FAIXAS) as Musica[])('%s: compassos certos e melodia dentro do acorde nos tempos fortes', (m) => {
    const f = FAIXAS[m], ac = f.acordes.split(' ')
    expect(f.voz).toHaveLength(ac.length)
    let dentro = 0, fortes = 0
    f.voz.forEach((c, i) => {
      const k = acorde(ac[i]!).map((n) => n % 12); let t = 0
      for (const x of c.split(' ')) { const [n, d] = x.split(':'), a = altura(n!); if (a !== null && t % 8 === 0) { fortes++; if (k.includes(a % 12)) dentro++ } t += Number(d) }
      expect(t, `compasso ${i + 1}`).toBe(16)
    })
    expect(dentro / fortes).toBeGreaterThan(0.7)
    const p = partitura(m); expect(p.total).toBe(ac.length * 16); expect(p.notas.every((n) => n.em >= 0 && n.em < p.total)).toBe(true)
  })
})
describe('roteiro', () => {
  const g = (nome: string): Evento => ({ e: 'golpe', lado: 0, tipo: 'normal', fisico: true, dano: true, nome, alvo: 'outro' }), v: Evento = { e: 'vida', lado: 1, hp: 3, tom: 'dano' }, t: Evento = { e: 'texto', t: 'a', outro: 'a' }
  it('golpe múltiplo acelera e a transformação ganha preparo', () => {
    const r = encenar([g('Fury Attack'), v, g('Fury Attack'), v, t, g('Fury Attack')]).filter((e) => e.e === 'golpe')
    expect(r.map((e) => !!e.rapido)).toEqual([false, true, false])
    const m: Evento = { e: 'mec', lado: 1, t: 'mega', especie: 10034, tera: null, hp: 1, max: 1 }
    expect(encenar([m]).map((e) => e.e)).toEqual(['prepara', 'mec']); expect(encenar([{ ...m, t: null }]).map((e) => e.e)).toEqual(['mec'])
    for (const e of encenar([g('x'), v, t, m])) expect(tempo(e)).toBeGreaterThan(0)
  })
})
it('todo golpe anima até o fim e limpa a tela', () => {
  const c = { fillStyle: '', fillRect: () => {}, clearRect: () => {} } as unknown as CanvasRenderingContext2D
  for (const tipo of TIPOS) for (const [nome, fisico] of [['x', false], ['Claw', true], ['Hyper Beam', false], ['Bite', true], ['Shadow Ball', false], ['Punch', true], ['Tackle', true]] as const) for (const especial of [undefined, 'z', 'max'] as const) {
    const e = new Efeitos(c); e.golpe({ lado: 1, tipo, fisico, dano: true, nome, alvo: 'outro', especial }); let max = 0
    for (let i = 0; i < 120; i++) { e.quadro(1 / 30); max = Math.max(max, e.sombra) }
    expect(e.ocioso, `${tipo} ${nome}`).toBe(true); expect(e.sombra).toBe(0); expect(COR[tipo]).toHaveLength(3)
    if (especial) expect(max).toBeGreaterThan(0.5)
  }
  expect(estiloDe('Earthquake', true)).toBe('tipo'); expect(estiloDe('Ice Beam', false)).toBe('raio'); expect(estiloDe('Double-Edge', true)).not.toBe('tipo')
  expect(cenarioDe(143)).toBe(cenarioDe(143))
})
it('posições sobem em ordem', () => {
  expect(rankDe(0).nome).toBe('Novato'); expect(rankDe(1000).nome).toBe('Bronze'); expect(rankDe(9999).nome).toBe('Lenda')
  for (let i = 1; i < RANKS.length; i++) expect(RANKS[i]!.de).toBeGreaterThan(RANKS[i - 1]!.de)
  expect(progresso(1000)).toMatchObject({ falta: 60 }); expect(progresso(9999).proximo).toBeNull()
  expect(cartaoOk({ nick: 'a', mascote: 9999, pontos: 1, vitorias: 0, derrotas: 0, sequencia: 0, posicao: null })).toBe(false)
})
