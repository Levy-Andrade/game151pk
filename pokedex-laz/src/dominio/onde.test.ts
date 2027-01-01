import { expect, it } from 'vitest'
import { ESPECIES } from './dados'
import { JOGOS, buscarOnde, temNoJogo } from './onde'

const id = (nome: string) => ESPECIES.find((e) => e.nome === nome)!.id
const jogo = (nome: string) => JOGOS.findIndex((j) => j.nome === nome)
const em = async (nome: string, j: string) => (await buscarOnde(id(nome))).jogos.find((x) => x.jogo === jogo(j))

it('bate com fatos conhecidos dos jogos', async () => {
  expect((await em('Mewtwo', 'Red e Blue'))!.encontros).toMatchObject([{ lugar: 'Cerulean Cave', nivel: '70', metodo: 'Encontro único' }])
  expect((await em('Pikachu', 'Red e Blue'))!.encontros.map((x) => x.lugar)).toContain('Viridian Forest')
  expect((await em('Feebas', 'Emerald'))!.encontros[0]!.lugar).toBe('Route 119')
  expect((await em('Gastly', 'Crystal'))!.encontros.every((x) => x.quando === 'de noite')).toBe(true)
  expect((await em('Scyther', 'Red e Blue'))!.encontros.every((x) => x.versao === 'Red')).toBe(true)
  expect((await em('Rowlet', 'Legends: Arceus'))!.encontros.some((x) => x.metodo === 'Presente' && x.nivel === '5')).toBe(true)
  expect((await em('Larvitar', 'Scarlet e Violet'))!.encontros.every((x) => x.versao === 'Scarlet')).toBe(true)
  expect((await em('Ekans', 'Red e Blue'))!.encontros.every((x) => x.versao === 'Red')).toBe(true); expect((await em('Sandshrew', 'Red e Blue'))!.encontros.every((x) => x.versao === 'Blue')).toBe(true)
  expect((await em('Zacian', 'Sword e Shield'))!.encontros[0]!.versao).toBe('Sword')
  expect((await em('Morpeko', 'Scarlet e Violet'))!.encontros.every((x) => x.versao === 'Violet')).toBe(true)
  expect((await em('Mewtwo', 'Legends: Z-A'))!.encontros[0]!.lugar).toBe('Lysandre Labs')
  expect((await em('Dialga', 'Brilliant Diamond e Shining Pearl'))!.encontros[0]!.versao).toBe('Brilliant Diamond')
})
it('quem não aparece na natureza mostra de onde vem', async () => {
  expect((await em('Charizard', 'Red e Blue'))!.vemDe).toEqual({ id: id('Charmeleon'), jeito: 'evolui' })
  expect((await buscarOnde(id('Mew'))).soTroca).toContain(jogo('Red e Blue'))
  expect(await em('Koraidon', 'Sword e Shield')).toBeUndefined()
})
it('explica as evoluções', async () => {
  const t = async (n: string) => (await buscarOnde(id(n))).evolucoes.map((e) => e.texto)
  expect(await t('Charizard')).toEqual(['No nível 36']); expect(await t('Escavalier')).toEqual(['Por troca com um Shelmet'])
  expect(await t('Umbreon')).toContain('Subindo de nível, com amizade alta, de noite'); expect(await t('Bulbasaur')).toEqual([])
  expect((await buscarOnde(id('Milotic'))).evolucoes.find((e) => e.texto.includes('Prism Scale'))!.jogos).toContain('Black e White')
})
it('os 1025 têm dados legíveis, e o filtro por jogo concorda com a ficha', async () => {
  expect(JOGOS).toHaveLength(24)
  for (const e of ESPECIES) {
    const o = await buscarOnde(e.id)
    JOGOS.forEach((_, i) => expect(temNoJogo(e.id, i), `${e.nome} ${i}`).toBe(o.jogos.some((x) => x.jogo === i)))
    for (const x of o.jogos) for (const k of x.encontros) {
      expect(`${k.lugar}${k.metodo}${k.nivel}${k.parte}${k.quando}`, e.nome).not.toMatch(/undefined|null|NaN/)
      const [a, b = a] = k.nivel.split(' a ').map(Number)
      expect(k.lugar && k.metodo && a! >= 0 && b! >= a! && b! <= 100, `${e.nome} ${k.lugar} ${k.nivel}`).toBeTruthy()
      if (k.chance) expect(parseInt(k.chance)).toBeLessThanOrEqual(100)
    }
    if (e.evolui) for (const v of e.evolui) expect((await buscarOnde(v.para)).evolucoes.length, e.nome).toBeGreaterThan(0)
  }
}, 60000)
