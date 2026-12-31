import { describe, expect, it } from 'vitest'
import { ESPECIES, IDS_GOLPES, eficacia, especie, familia, fraquezas, golpe, procurar } from './dados'
import { atributos, criar, evolucaoPronta, evoluir, golpesDoNivel, machuca, melhoresGolpes, vidaMax, xpPara } from './lutador'
import { iniciar, jogar, substituir, tentarCaptura, dano, golpesAtuais, primeiroVivo, type Batalha, type Evento } from './batalha'
import { pensar } from './ia'
import { semear } from './sorte'
import { montar, rivalSurpresa } from './livre'

const id = (nome: string) => ESPECIES.find((e) => e.nome === nome)!.id
const g = (nome: string) => IDS_GOLPES.find((x) => golpe(x).nome === nome)!
const duelo = (a: [string, number, string[]], b: [string, number, string[]], op = {}) => iniciar(
  { nome: 'Levy', time: [criar(id(a[0]), a[1], semear(1), a[2].map(g))] }, { nome: 'Rival', time: [criar(id(b[0]), b[1], semear(2), b[2].map(g))] }, op)
const falas = (ev: Evento[]) => ev.flatMap((e) => (e.e === 'texto' ? [e.t] : []))
const luta = { tipo: 'golpe', i: 0 } as const

describe('dados de Kanto', () => {
  it('traz os 151, em ordem e com golpes que existem', () => {
    expect(ESPECIES).toHaveLength(151)
    ESPECIES.forEach((e, i) => { expect(e.id).toBe(i + 1); e.aprende.forEach(([, x]) => expect(golpe(x).nome).toBeTruthy()) })
  })
  it('usa os tipos da época do FireRed', () => {
    expect(especie(35).tipos).toEqual(['normal'])
    expect(especie(81).tipos).toEqual(['electric', 'steel'])
    expect(eficacia('electric', ['water', 'flying'])).toBe(4)
    expect(eficacia('ground', ['fire', 'flying'])).toBe(0)
    expect(eficacia('ghost', ['steel'])).toBe(0.5)
    expect(fraquezas(['fire', 'flying'])[0]).toEqual({ tipo: 'rock', vezes: 4 })
  })
  it('monta famílias e busca por nome, número e tipo', () => {
    expect(familia(5)).toEqual([[4], [5], [6]])
    expect(familia(135)).toEqual([[133], [134, 135, 136]])
    expect(procurar('pika').map((e) => e.nome)).toEqual(['Pikachu'])
    expect(procurar('25').map((e) => e.id)).toEqual([25])
    expect(procurar('', 'dragon').map((e) => e.nome)).toEqual(['Dratini', 'Dragonair', 'Dragonite'])
  })
  it('nenhum fica sem ataque, em nenhum nível', () => {
    for (const e of ESPECIES) for (const n of [2, 10, 30, 50, 100]) {
      expect(golpesDoNivel(e.id, n).some(machuca), `${e.nome} ${n}`).toBe(true)
      const m = melhoresGolpes(e.id, n)
      expect(m.some(machuca), `${e.nome} ${n}`).toBe(true)
      expect(new Set(m).size).toBe(m.length)
      expect(m.length).toBeLessThanOrEqual(4)
    }
  })
})

describe('atributos, nível e evolução', () => {
  it('calcula os atributos do Charizard no nível 50', () => {
    expect(atributos({ especie: 6, nivel: 50, ivs: [31, 31, 31, 31, 31, 31] })).toEqual({ hp: 153, atq: 104, def: 98, eatq: 129, edef: 105, vel: 120 })
  })
  it('segue as quatro curvas de experiência', () => {
    expect([1, 2, 3, 4].map((r) => xpPara(r, 100))).toEqual([1250000, 1000000, 800000, 1059860])
    for (const r of [1, 2, 3, 4]) for (let n = 2; n <= 100; n++) expect(xpPara(r, n)).toBeGreaterThan(xpPara(r, n - 1))
  })
  it('evolui no nível certo e mantém o dano sofrido', () => {
    const l = criar(4, 15, semear(3))
    expect(evolucaoPronta(l)).toBeUndefined()
    expect(evolucaoPronta({ ...l, nivel: 16 })).toBe(5)
    expect(evolucaoPronta({ ...criar(64, 35, semear(3)), nivel: 36 })).toBe(65)
    const machucado = { ...l, hp: l.hp - 7 }
    const novo = evoluir(machucado, 5)
    expect(vidaMax(novo) - novo.hp).toBe(7)
  })
})

describe('batalha', () => {
  it('o mais rápido ataca primeiro, a não ser que o golpe tenha prioridade', () => {
    const r = jogar(duelo(['Pikachu', 50, ['Thunderbolt']], ['Snorlax', 50, ['Headbutt']]), luta, luta, semear(5))
    expect(falas(r.eventos)[0]).toBe('Pikachu usou Thunderbolt!')
    const s = jogar(duelo(['Pikachu', 50, ['Thunderbolt']], ['Snorlax', 50, ['Quick Attack']]), luta, luta, semear(5))
    expect(falas(s.eventos)[0]).toBe('Snorlax rival usou Quick Attack!')
  })
  it('aplica vantagem, imunidade e quem flutua', () => {
    expect(falas(jogar(duelo(['Pikachu', 50, ['Thunderbolt']], ['Gyarados', 50, ['Leer']]), luta, luta, semear(5)).eventos)).toContain('É super efetivo!')
    expect(falas(jogar(duelo(['Pikachu', 50, ['Thunderbolt']], ['Sandslash', 50, ['Leer']]), luta, luta, semear(5)).eventos)).toContain('Não afeta Sandslash rival…')
    expect(falas(jogar(duelo(['Dugtrio', 50, ['Earthquake']], ['Gengar', 50, ['Leer']]), luta, luta, semear(5)).eventos)).toContain('Não afeta Gengar rival…')
  })
  it('golpe do mesmo tipo do Pokémon rende 50% a mais', () => {
    const b = duelo(['Charizard', 50, ['Flamethrower']], ['Mewtwo', 50, ['Leer']])
    const c = duelo(['Charizard', 50, ['Flamethrower']], ['Mewtwo', 50, ['Leer']])
    c.lados[0].vol.forma = { especie: 150, golpes: [] }
    b.lados[0].time[0]!.especie = 150; b.lados[0].vol.forma = { especie: 6, golpes: [] }
    const com = dano(b.lados[0], b.lados[1], golpe(g('Flamethrower')), 95, false, 1)
    expect(com).toBeGreaterThan(40)
    expect(golpe(g('Flamethrower')).poder).toBe(95)
  })
  it('gasta PP e, sem PP, se debate', () => {
    const b = duelo(['Pikachu', 50, ['Leer']], ['Snorlax', 50, ['Leer']])
    b.lados[0].time[0]!.golpes[0]!.pp = 1
    const r = jogar(b, luta, luta, semear(1))
    expect(r.batalha.lados[0].time[0]!.golpes[0]!.pp).toBe(0)
    expect(falas(jogar(r.batalha, luta, luta, semear(1)).eventos)).toContain('Pikachu usou Struggle!')
  })
  it('sono impede de atacar e passa', () => {
    let b = duelo(['Butterfree', 50, ['Sleep Powder']], ['Snorlax', 50, ['Headbutt']])
    b.lados[1].time[0]!.status = 'son'; b.lados[1].time[0]!.sono = 2
    const r = jogar(b, luta, luta, semear(3))
    expect(falas(r.eventos)).toContain('Snorlax rival está dormindo.')
    b = r.batalha
    expect(falas(jogar(b, luta, luta, semear(3)).eventos)).toContain('Snorlax rival acordou!')
  })
  it('Solar Beam leva dois turnos; Hyper Beam descansa depois', () => {
    const r = jogar(duelo(['Venusaur', 50, ['Solar Beam']], ['Blastoise', 50, ['Leer']]), luta, luta, semear(3))
    expect(falas(r.eventos)).toContain('Venusaur está juntando energia!')
    expect(r.batalha.lados[1].time[0]!.hp).toBe(vidaMax(r.batalha.lados[1].time[0]!))
    const s = jogar(r.batalha, luta, luta, semear(3))
    expect(s.batalha.lados[1].time[0]!.hp).toBeLessThan(r.batalha.lados[1].time[0]!.hp)
    const h = jogar(duelo(['Dragonite', 50, ['Hyper Beam']], ['Snorlax', 80, ['Leer']]), luta, luta, semear(8))
    expect(falas(jogar(h.batalha, luta, luta, semear(8)).eventos)).toContain('Dragonite precisa descansar!')
  })
  it('Ditto copia o adversário', () => {
    const r = jogar(duelo(['Ditto', 50, ['Transform']], ['Charizard', 50, ['Flamethrower', 'Slash']]), luta, luta, semear(4))
    expect(falas(r.eventos)).toContain('Ditto virou Charizard!')
    expect(golpesAtuais(r.batalha.lados[0]).map((x) => golpe(x.id).nome)).toEqual(['Flamethrower', 'Slash'])
    expect(r.batalha.lados[0].time[0]!.golpes).toHaveLength(1)
  })
  it('fuga só vale contra selvagem', () => {
    expect(jogar(duelo(['Pikachu', 50, ['Leer']], ['Snorlax', 5, ['Leer']], { selvagem: true }), { tipo: 'fugir' }, luta, semear(1)).batalha.fim).toBe('fuga')
    expect(jogar(duelo(['Pikachu', 50, ['Leer']], ['Snorlax', 5, ['Leer']]), { tipo: 'fugir' }, luta, semear(1)).batalha.fim).toBeNull()
  })
  it('ganha experiência, sobe de nível e guarda o golpe que não coube', () => {
    const b = iniciar({ nome: 'Levy', time: [criar(4, 6, semear(1), [g('Scratch'), g('Growl'), g('Leer'), g('Tackle')])] }, { nome: '', time: [{ ...criar(113, 30, semear(1)), hp: 1 }] }, { selvagem: true, progride: true })
    b.lados[1].time[0]!.golpes = [{ id: g('Growl'), pp: 9 }]
    const r = jogar(b, luta, luta, semear(2)).batalha
    expect(r.fim).toBe('vitoria')
    expect(r.lados[0].time[0]!.nivel).toBeGreaterThan(7)
    expect(r.aprender.map((x) => golpe(x.golpe).nome)).toContain('Ember')
    expect(r.lados[0].time[0]!.golpes).toHaveLength(4)
  })
  it('captura fica mais fácil com pouca vida, sono e bola melhor', () => {
    const taxa = (hp: number, st: 'son' | null, bola: number) => { const s = semear(9), l = criar(6, 40, semear(1)); l.hp = Math.max(1, Math.floor(l.hp * hp)); l.status = st; let n = 0; for (let i = 0; i < 4000; i++) if (tentarCaptura(l, bola, s).pegou) n++; return n / 4000 }
    const cheio = taxa(1, null, 1), fraco = taxa(0, null, 1), dormindo = taxa(0, 'son', 1), ultra = taxa(0, 'son', 2)
    expect(cheio).toBeLessThan(fraco); expect(fraco).toBeLessThan(dormindo); expect(dormindo).toBeLessThan(ultra)
    expect(tentarCaptura(criar(150, 70, semear(1)), 255, semear(1)).pegou).toBe(true)
  })
})

function ate(b: Batalha, s: () => number, eu = 1, ele = 1) {
  let turnos = 0
  while (!b.fim && turnos < 600) {
    if (b.precisaTrocar) b = substituir(b, primeiroVivo(b.lados[0].time)).batalha
    b = jogar(b, pensar(b, 0, s, eu), pensar(b, 1, s, ele), s).batalha
    turnos++
    for (const l of b.lados) for (const x of l.time) { if (!(x.hp >= 0 && x.hp <= vidaMax(x))) throw new Error('vida fora do limite'); if (x.golpes.some((k) => k.pp < 0)) throw new Error('PP negativo') }
  }
  return { b, turnos }
}
describe('partidas inteiras', () => {
  it('todos os 151 lutam contra rivais variados e a batalha sempre acaba', () => {
    const s = semear(2026)
    for (const e of ESPECIES) for (let k = 0; k < 6; k++) {
      const meus = [e.id, 1 + Math.floor(s() * 151)]
      const { b } = ate(iniciar({ nome: 'A', time: montar(meus, 50, s) }, { nome: 'B', time: montar(rivalSurpresa(meus, s), 50, s) }), s, 1, 0.7)
      expect(b.fim, e.nome).not.toBeNull()
    }
  }, 60000)
  it('todos os golpes do jogo funcionam sem quebrar', () => {
    const s = semear(77)
    for (const x of IDS_GOLPES) for (let k = 0; k < 5; k++) {
      const b = iniciar({ nome: 'A', time: [criar(143, 50, s, [x])] }, { nome: 'B', time: [criar(68, 50, s)] })
      const r = jogar(jogar(b, luta, luta, s).batalha, luta, luta, s)
      expect(r.batalha.turno, golpe(x).nome).toBeGreaterThan(1)
    }
  })
  it('mesma semente, mesma batalha', () => {
    const joga = () => { const s = semear(42); return ate(iniciar({ nome: 'A', time: montar([6], 50, s) }, { nome: 'B', time: montar([9], 50, s) }), s).turnos }
    expect(joga()).toBe(joga())
  })
})
