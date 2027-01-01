import { describe, expect, it } from 'vitest'
import { DEBATER, ESPECIES, IDS_GOLPES, REGIOES, TOTAL, eficacia, especie, familia, fraquezas, golpe, procurar } from './dados'
import { atributos, criar, golpesSugeridos, machuca, membro, montar, podeAprender, sortearTime, vidaMax } from './lutador'
import { acaoValida, dano, espelhar, golpesAtuais, iniciar, jogar, melhorTroca, substituir, type Batalha, type Evento } from './batalha'
import { pensar } from './ia'
import { semear, type Sorte } from './sorte'
import { CAMPEOES, membrosValidos, rivalSurpresa } from './times'

const id = (nome: string) => ESPECIES.find((e) => e.nome === nome)!.id
const g = (nome: string) => IDS_GOLPES.find((x) => golpe(x).nome === nome)!
type Lado = [string, string[]]
const duelo = (...lados: [Lado, Lado]) => { const [a, b] = lados.map(([n, gs]) => [criar({ id: id(n), golpes: gs.map(g) }, 50, n)]); return iniciar({ nome: 'Levy', time: a! }, { nome: 'Ana', time: b! }) }
const falas = (ev: Evento[]) => ev.flatMap((e) => (e.e === 'texto' ? [e.t] : []))
const luta = { tipo: 'golpe', i: 0 } as const
const jogo = (b: Batalha, n = 5) => jogar(b, luta, luta, semear(n))

describe('dados', () => {
  it('traz os 1025, de Kanto a Paldea, na ordem', () => {
    expect(TOTAL).toBe(1025)
    ESPECIES.forEach((e, i) => { expect(e.id).toBe(i + 1); [...e.aprende.map(([, x]) => x), ...e.mt].forEach((x) => expect(golpe(x).nome).toBeTruthy()) })
    expect(REGIOES.map((r) => ESPECIES.filter((e) => e.ger === r.ger).length)).toEqual([151, 100, 135, 107, 156, 72, 88, 96, 120])
    expect(especie(1007).nome).toBe('Koraidon'); expect(especie(1024).nome).toBe('Terapagos')
  })
  it('usa a tabela de tipos atual', () => {
    expect(eficacia('fairy', ['dragon'])).toBe(2); expect(eficacia('dragon', ['fairy'])).toBe(0); expect(eficacia('ghost', ['steel'])).toBe(1)
    expect(especie(35).tipos).toEqual(['fairy']); expect(fraquezas(['fire', 'flying'])[0]).toEqual({ tipo: 'rock', vezes: 4 })
  })
  it('monta famílias e busca por nome, número, tipo e região', () => {
    expect(familia(5)).toEqual([[4], [5], [6]]); expect(familia(700)[1]).toHaveLength(8)
    expect(procurar('pikachu').map((e) => e.id)).toEqual([25]); expect(procurar('1025').map((e) => e.nome)).toEqual(['Pecharunt'])
    expect(procurar('', 'dragon', 1).map((e) => e.nome)).toEqual(['Dratini', 'Dragonair', 'Dragonite'])
  })
  it('todos têm ao menos um ataque e uma sugestão válida', () => {
    for (const e of ESPECIES) {
      expect(podeAprender(e.id).some(machuca), e.nome).toBe(true)
      const s = golpesSugeridos(e.id)
      expect(s.some(machuca), e.nome).toBe(true)
      expect(membrosValidos([{ id: e.id, golpes: s }]), e.nome).toBe(true)
    }
  })
  it('recusa times inventados', () => {
    expect(membrosValidos([{ id: 25, golpes: [g('Hydro Pump')] }])).toBe(false)
    expect(membrosValidos([membro(25), membro(25)])).toBe(false); expect(membrosValidos([{ id: 9999, golpes: [33] }])).toBe(false)
    expect(membrosValidos([{ id: 25, golpes: [] }])).toBe(false); expect(membrosValidos('x')).toBe(false)
    for (const c of CAMPEOES) expect(new Set(c.time).size, c.nome).toBe(6)
  })
})

describe('batalha', () => {
  it('calcula atributos; Shedinja tem 1 de vida e só cai para golpe super efetivo', () => {
    expect(atributos({ especie: 6, nivel: 50 })).toEqual({ hp: 153, atq: 104, def: 98, eatq: 129, edef: 105, vel: 120 })
    expect(vidaMax({ especie: id('Shedinja'), nivel: 100 })).toBe(1)
    expect(falas(jogo(duelo(['Pikachu', ['Thunderbolt']], ['Shedinja', ['Scratch']])).eventos)).toContain('Não afeta Shedinja rival…')
    expect(jogo(duelo(['Charizard', ['Flamethrower']], ['Shedinja', ['Scratch']])).batalha.fim).toBe('vitoria')
  })
  it('velocidade e prioridade decidem quem começa', () => {
    expect(falas(jogo(duelo(['Pikachu', ['Thunderbolt']], ['Snorlax', ['Headbutt']])).eventos)[0]).toBe('Pikachu usou Thunderbolt!')
    expect(falas(jogo(duelo(['Pikachu', ['Thunderbolt']], ['Snorlax', ['Quick Attack']])).eventos)[0]).toBe('Snorlax rival usou Quick Attack!')
  })
  it('vantagem, imunidade, quem flutua e Freeze-Dry', () => {
    expect(falas(jogo(duelo(['Pikachu', ['Thunderbolt']], ['Gyarados', ['Leer']])).eventos)).toContain('É super efetivo!')
    expect(falas(jogo(duelo(['Garchomp', ['Earthquake']], ['Hydreigon', ['Leer']])).eventos)).toContain('Não afeta Hydreigon rival…')
    expect(falas(jogo(duelo(['Lapras', ['Freeze-Dry']], ['Blastoise', ['Leer']])).eventos)).toContain('É super efetivo!')
  })
  it('golpe físico usa Ataque; especial usa Ataque especial; Body Press usa Defesa', () => {
    const b = duelo(['Machamp', ['Close Combat']], ['Snorlax', ['Leer']]), d = (n: string) => dano(b.lados[0], b.lados[1], { ...golpe(g(n)), tipo: 'normal' }, 80, false, 1)
    expect(d('Close Combat')).toBeGreaterThan(d('Flamethrower') * 1.8)
    const c = duelo(['Shuckle', ['Body Press']], ['Mew', ['Leer']])
    expect(dano(c.lados[0], c.lados[1], golpe(g('Body Press')), 80, false, 1)).toBeGreaterThan(dano(c.lados[0], c.lados[1], { ...golpe(g('Body Press')), esp: undefined }, 80, false, 1) * 5)
  })
  it('Solar Beam leva dois turnos, Hyper Beam descansa e Toxic piora', () => {
    const r = jogo(duelo(['Venusaur', ['Solar Beam']], ['Blastoise', ['Leer']]))
    expect(falas(r.eventos)).toContain('Venusaur está juntando energia!')
    expect(jogo(r.batalha).batalha.lados[1].time[0]!.hp).toBeLessThan(r.batalha.lados[1].time[0]!.hp)
    const h = jogo(duelo(['Dragonite', ['Hyper Beam']], ['Steelix', ['Leer']]))
    expect(falas(jogo(h.batalha).eventos)).toContain('Dragonite precisa descansar!')
    let b = duelo(['Gengar', ['Toxic']], ['Snorlax', ['Leer']]); const perdas: number[] = []
    for (let i = 0; i < 4; i++) { const antes = b.lados[1].time[0]!.hp; b = jogo(b, 3).batalha; perdas.push(antes - b.lados[1].time[0]!.hp) }
    expect(perdas[1]!).toBeGreaterThan(perdas[0]!); expect(perdas[3]!).toBeGreaterThan(perdas[1]!)
  })
  it('Counter devolve em dobro; Fake Out só vale no primeiro turno; Sucker Punch falha contra golpe de apoio', () => {
    const r = jogo(duelo(['Snorlax', ['Headbutt']], ['Wobbuffet', ['Counter']]))
    const levou = 142 + 125 - r.batalha.lados[1].time[0]!.hp
    expect(vidaMax(r.batalha.lados[0].time[0]!) - r.batalha.lados[0].time[0]!.hp).toBeGreaterThan(20); expect(levou).toBeGreaterThan(0)
    const f = jogo(duelo(['Meowth', ['Fake Out']], ['Snorlax', ['Leer']]))
    expect(falas(jogo(f.batalha).eventos)).toContain('Mas não funcionou!')
    expect(falas(jogo(duelo(['Absol', ['Sucker Punch']], ['Snorlax', ['Leer']])).eventos)).toContain('Mas não funcionou!')
    expect(jogo(duelo(['Absol', ['Sucker Punch']], ['Snorlax', ['Headbutt']])).batalha.lados[1].time[0]!.hp).toBeLessThan(vidaMax({ especie: 143, nivel: 50 }))
  })
  it('sem PP, se debate; Ditto copia', () => {
    const b = duelo(['Pikachu', ['Leer']], ['Snorlax', ['Leer']])
    b.lados[0].time[0]!.golpes[0]!.pp = 0
    expect(falas(jogo(b).eventos)).toContain('Pikachu usou Struggle!')
    const r = jogo(duelo(['Ditto', ['Transform']], ['Shuckle', ['Leer']]))
    expect(falas(r.eventos)).toContain('Ditto virou Shuckle!'); expect(golpesAtuais(r.batalha.lados[0]).map((x) => golpe(x.id).nome)).toEqual(['Leer'])
  })
  it('explosão que derruba os dois últimos: perde quem explodiu', () => {
    const b = duelo(['Electrode', ['Explosion']], ['Pikachu', ['Leer']])
    b.lados[1].time[0]!.hp = 1
    expect(jogo(b).batalha.fim).toBe('derrota')
  })
  it('o espelho mostra a mesma batalha do outro lado', () => {
    const r = jogo(duelo(['Pikachu', ['Thunderbolt']], ['Gyarados', ['Leer']])), v = espelhar(r.batalha, r.eventos)
    expect(falas(v.eventos)[0]).toBe('Pikachu rival usou Thunderbolt!'); expect(falas(r.eventos)[0]).toBe('Pikachu usou Thunderbolt!')
    expect(v.batalha.lados[1]).toEqual(r.batalha.lados[0]); expect(espelhar(v.batalha, v.eventos)).toEqual(r)
  })
  it('recusa ação impossível', () => {
    const b = duelo(['Pikachu', ['Thunderbolt']], ['Gyarados', ['Leer']])
    expect([luta, { tipo: 'golpe', i: 7 }, { tipo: 'trocar', i: 0 }, { tipo: 'trocar', i: 3 }, { tipo: 'x', i: 0 }, null].map((a) => acaoValida(b, 1, a))).toEqual([true, false, false, false, false, false])
  })
})

function ate(b: Batalha, s: Sorte) {
  let n = 0
  while (!b.fim && n++ < 700) {
    if (b.precisaTrocar[0] || b.precisaTrocar[1]) b = substituir(b, [melhorTroca(b, 0), melhorTroca(b, 1)]).batalha
    b = jogar(b, pensar(b, 0, s), pensar(b, 1, s, 0.8), s).batalha
    for (const l of b.lados) for (const x of l.time) if (!(x.hp >= 0 && x.hp <= vidaMax(x)) || x.golpes.some((k) => k.pp < 0)) throw new Error('estado impossível')
  }
  return { b, n }
}
describe('partidas inteiras', () => {
  it('os 1025 lutam e a batalha sempre acaba', () => {
    const s = semear(2026)
    let turnos = 0
    for (const e of ESPECIES) for (let k = 0; k < 2; k++) {
      const meus = [membro(e.id), ...sortearTime(1, TOTAL, s).filter((m) => m.id !== e.id)]
      const { b, n } = ate(iniciar({ nome: 'A', time: montar(meus, 50) }, { nome: 'B', time: montar(rivalSurpresa(meus, s), 50) }), s)
      expect(b.fim, e.nome).not.toBeNull(); turnos += n
    }
    expect(turnos / 2050).toBeLessThan(40)
  }, 120000)
  it('todos os golpes funcionam sem quebrar', () => {
    const s = semear(77)
    for (const x of IDS_GOLPES) if (x !== DEBATER) for (let k = 0; k < 4; k++) {
      const b = iniciar({ nome: 'A', time: [criar({ id: 235, golpes: [x] }, 50, 'a')] }, { nome: 'B', time: [criar(membro(68), 50, 'b')] })
      const r = jogar(jogar(b, luta, luta, s).batalha, luta, luta, s)
      expect(r.batalha.turno, golpe(x).nome).toBeGreaterThan(1)
      expect(JSON.stringify(r.eventos)).not.toMatch(/undefined|NaN|‹/)
    }
  })
})
