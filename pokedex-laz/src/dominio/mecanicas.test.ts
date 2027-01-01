import { describe, expect, it } from 'vitest'
import { FORMAS, TOTAL, especie, golpe, IDS_GOLPES } from './dados'
import { acaoValida, ativo, efeito, golpePrevisto, iniciar, jogar, substituir, tiposDe, type Batalha } from './batalha'
import { pensar } from './ia'
import { melhorTroca } from './batalha'
import { atributos, membro, montar, sortearTime, vidaMax, type Membro } from './lutador'
import { darMec, distribuir, gigaDe, golpeMax, mecValida, megasDe, semRepetir, type Mec } from './mecanicas'
import { membrosValidos } from './times'
import { semear } from './sorte'

const g = (nome: string) => IDS_GOLPES.find((x) => golpe(x).nome === nome)!
const com = (id: number, golpes: string[], mec?: Mec): Membro => ({ id, golpes: golpes.map(g), ...(mec && { mec }) })
const luta = (a: Membro[], b: Membro[]) => iniciar({ nome: 'A', time: montar(a, 50) }, { nome: 'B', time: montar(b, 50) })
const usar = { tipo: 'golpe', i: 0, mec: true } as const, bate = { tipo: 'golpe', i: 0 } as const
const meio = () => 0.5

describe('montagem', () => {
  it('no máximo um de cada no time, e só o que o Pokémon pode ter', () => {
    const t = [{ ...membro(6), mec: { t: 'mega', forma: 10035 } }, { ...membro(9), mec: { t: 'mega', forma: 10036 } }] as Membro[]
    expect(membrosValidos([t[0]])).toBe(true); expect(membrosValidos(t)).toBe(false)
    expect(mecValida(25, { t: 'mega', forma: 10035 })).toBe(false); expect(mecValida(888, { t: 'dina' })).toBe(false); expect(mecValida(1, { t: 'dina', giga: true })).toBe(false)
    expect(mecValida(1, { t: 'tera', tipo: 'xx' })).toBe(false); expect(mecValida(1, { t: 'z' }, [g('Growl')])).toBe(false)
    const r = darMec(t.slice(0, 1).concat(membro(9)), 9, { t: 'mega', forma: 10036 })
    expect(r[0]!.mec).toBeUndefined(); expect(r[1]!.mec).toEqual({ t: 'mega', forma: 10036 })
  })
  it('a divisão automática é sempre válida', () => {
    const s = semear(3)
    for (let i = 0; i < 400; i++) { const t = distribuir(sortearTime(6, TOTAL, s)); expect(semRepetir(t) && membrosValidos(t)).toBe(true); expect(t.filter((m) => m.mec).length).toBeGreaterThanOrEqual(3) }
  })
  it('formas completas', () => { for (const f of FORMAS) { expect(f.base).toHaveLength(6); expect(f.tipos.length).toBeGreaterThan(0); expect(f.nome).not.toContain('undefined') } expect(megasDe(6)).toHaveLength(2); expect(gigaDe(25)!.nome).toBe('Pikachu Gigantamax') })
})
describe('em batalha', () => {
  it('Mega muda tipo e atributos até o fim, mesmo depois de trocar, e só uma vez', () => {
    let b = luta([com(6, ['Flamethrower'], { t: 'mega', forma: 10034 }), membro(1)], [com(143, ['Headbutt']), membro(4)])
    const antes = atributos(ativo(b.lados[0]))
    b = jogar(b, usar, bate, meio).batalha
    expect(tiposDe(b.lados[0])).toEqual(['fire', 'dragon']); expect(atributos(ativo(b.lados[0])).atq).toBeGreaterThan(antes.atq); expect(vidaMax(ativo(b.lados[0]))).toBe(antes.hp)
    expect(acaoValida(b, 0, usar)).toBe(false)
    b = jogar(b, { tipo: 'trocar', i: 1 }, bate, meio).batalha
    expect(b.lados[0].time[0]!.virou).toBe(10034)
  })
  it('Dynamax dobra a vida, dura três turnos e volta', () => {
    let b = luta([com(143, ['Headbutt', 'Rest'], { t: 'dina', giga: true })], [com(208, ['Harden'])])
    const m = vidaMax(ativo(b.lados[0]))
    expect(golpePrevisto(b.lados[0], g('Headbutt'), true).nome).toBe('G-Max Replenish'); expect(golpePrevisto(b.lados[0], g('Rest'), true).nome).toBe('Max Guard')
    b = jogar(b, usar, bate, meio).batalha
    expect([ativo(b.lados[0]).hp, vidaMax(ativo(b.lados[0]))]).toEqual([m * 2, m * 2])
    b = jogar(b, bate, bate, meio).batalha; expect(ativo(b.lados[0]).dina).toBe(1)
    b = jogar(b, bate, bate, meio).batalha
    expect([ativo(b.lados[0]).hp, vidaMax(ativo(b.lados[0])), ativo(b.lados[0]).virou]).toEqual([m, m, undefined])
  })
  it('trocar encerra o Dynamax', () => {
    let b = luta([com(143, ['Headbutt'], { t: 'dina' }), membro(1)], [com(242, ['Growl'])]); const m = vidaMax(ativo(b.lados[0]))
    b = jogar(b, usar, bate, meio).batalha; b = jogar(b, { tipo: 'trocar', i: 1 }, bate, meio).batalha
    expect(b.lados[0].time[0]).toMatchObject({ hp: m, dina: 0 })
  })
  it('Terastal troca a defesa por um tipo só', () => {
    let b = luta([com(6, ['Flamethrower'], { t: 'tera', tipo: 'grass' })], [com(143, ['Growl'])])
    expect(efeito(golpe(g('Rock Slide')), b.lados[0])).toBe(4)
    b = jogar(b, usar, bate, meio).batalha
    expect(efeito(golpe(g('Rock Slide')), b.lados[0])).toBe(1); expect(efeito(golpe(g('Ice Beam')), b.lados[0])).toBe(2)
  })
  it('Golpe Z bate mais forte, uma vez, e passa fraco pela proteção', () => {
    const dano = (x: Batalha) => vidaMax(ativo(x.lados[1])) - ativo(x.lados[1]).hp
    const t = () => luta([com(25, ['Thunderbolt', 'Growl'], { t: 'z' })], [com(143, ['Growl', 'Protect'])])
    const normal = jogar(t(), bate, bate, meio).batalha, z = jogar(t(), usar, bate, meio), seguro = jogar(t(), usar, { tipo: 'golpe', i: 1 }, meio).batalha
    expect(dano(z.batalha)).toBeGreaterThan(dano(normal) * 1.5); expect(z.eventos.some((e) => e.e === 'texto' && e.t.includes('Gigavolt Havoc'))).toBe(true)
    expect(dano(seguro)).toBeGreaterThan(0); expect(dano(seguro)).toBeLessThan(dano(normal))
    expect(acaoValida(z.batalha, 0, usar)).toBe(false); expect(acaoValida(t(), 0, { tipo: 'golpe', i: 1, mec: true })).toBe(false)
  })
  it('todo golpe G-Max troca o golpe Max do próprio tipo', () => { for (const f of FORMAS.filter((x) => x.mec === 'giga')) expect(IDS_GOLPES.some((i) => golpeMax(golpe(i), true, f.de).nome.startsWith('G-Max')), f.nome).toBe(true) })
  it('batalhas inteiras acabam, sem passar dos limites, e o computador usa os quatro', () => {
    const s = semear(11), usos: Record<string, number> = {}
    for (let k = 0; k < 400; k++) {
      let b = luta(distribuir(sortearTime(6, TOTAL, s)), distribuir(sortearTime(6, TOTAL, s))), n = 0
      while (!b.fim && n++ < 600) {
        const r = b.precisaTrocar[0] || b.precisaTrocar[1] ? substituir(b, [melhorTroca(b, 0), melhorTroca(b, 1)]) : jogar(b, pensar(b, 0, s), pensar(b, 1, s), s)
        b = r.batalha
        for (const e of r.eventos) if (e.e === 'mec' && e.t) usos[`${k}-${e.lado}-${e.t}`] = (usos[`${k}-${e.lado}-${e.t}`] ?? 0) + 1
        for (const l of b.lados) for (const x of l.time) if (!(x.hp >= 0 && x.hp <= vidaMax(x))) throw new Error(`vida ${x.hp} ${especie(x.especie).nome}`)
      }
      expect(b.fim).not.toBeNull()
    }
    expect(Object.values(usos).every((x) => x === 1)).toBe(true)
    for (const t of ['mega', 'dina', 'tera', 'z']) expect(Object.keys(usos).filter((x) => x.endsWith(t)).length, t).toBeGreaterThan(100)
  }, 90000)
})
