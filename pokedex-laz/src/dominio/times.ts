import { ESPECIES, TOTAL } from './dados'
import { criarLoja } from './loja'
import { forcaTotal, membro, podeAprender, type Membro } from './lutador'
import { distribuir, mecValida, semRepetir } from './mecanicas'
import type { Sorte } from './sorte'

export interface Time { id: string; nome: string; membros: Membro[] }
export interface Times { atual: string; lista: Time[] }
export const MAX_TIMES = 12

export function membroValido(v: unknown): v is Membro {
  const m = v as Membro
  return !!m && Number.isInteger(m.id) && m.id >= 1 && m.id <= TOTAL && Array.isArray(m.golpes) && m.golpes.length >= 1 && m.golpes.length <= 4 && new Set(m.golpes).size === m.golpes.length && m.golpes.every((g) => podeAprender(m.id).includes(g)) && (m.mec === undefined || mecValida(m.id, m.mec, m.golpes))
}
/** Vale para o que está salvo e para o time que chega do outro jogador. */
export const membrosValidos = (v: unknown, min = 0): v is Membro[] => Array.isArray(v) && v.length >= min && v.length <= 6 && v.every(membroValido) && new Set(v.map((m) => (m as Membro).id)).size === v.length && semRepetir(v as Membro[])

const PRONTOS: [string, number[]][] = [['Clássicos', [6, 25, 143, 94, 130, 149]], ['Paldea', [908, 911, 914, 959, 1007, 1008]]]
export const lojaTimes = criarLoja<Times>('pokedex-laz:times', () => ({ atual: 't0', lista: PRONTOS.map(([nome, ids], i) => ({ id: `t${i}`, nome, membros: distribuir(ids.map(membro)) })) }),
  (v): v is Times => { const t = v as Times; return !!t && Array.isArray(t.lista) && t.lista.length > 0 && t.lista.every((x) => typeof x.id === 'string' && typeof x.nome === 'string' && membrosValidos(x.membros)) && t.lista.some((x) => x.id === t.atual) })

export const atual = (t: Times) => t.lista.find((x) => x.id === t.atual)!
export const mudarAtual = (t: Times, f: (x: Time) => Time): Times => ({ ...t, lista: t.lista.map((x) => (x.id === t.atual ? f(x) : x)) })
export function novoTime(t: Times, nome = `Time ${t.lista.length + 1}`): Times {
  if (t.lista.length >= MAX_TIMES) return t
  const id = `t${Date.now().toString(36)}`
  return { atual: id, lista: [...t.lista, { id, nome, membros: [] }] }
}
export function apagarTime(t: Times, id: string): Times {
  const lista = t.lista.filter((x) => x.id !== id)
  return lista.length ? { lista, atual: t.atual === id ? lista[0]!.id : t.atual } : t
}
/** Põe no time; se já está, tira. Com seis, não muda. */
export function alternar(x: Time, id: number): Time {
  if (x.membros.some((m) => m.id === id)) return { ...x, membros: x.membros.filter((m) => m.id !== id) }
  return x.membros.length < 6 ? { ...x, membros: [...x.membros, membro(id)] } : x
}
export function mover(x: Time, de: number, para: number): Time {
  if (para < 0 || para >= x.membros.length) return x
  const m = [...x.membros]
  m.splice(para, 0, ...m.splice(de, 1))
  return { ...x, membros: m }
}

/** Rival surpresa: Pokémon de força parecida com os seus, sem repetir. */
export function rivalSurpresa(meus: Membro[], sorte: Sorte): Membro[] {
  const usados = new Set(meus.map((m) => m.id))
  return meus.map((m) => {
    for (let folga = 30; ; folga += 40) {
      const perto = ESPECIES.filter((e) => !usados.has(e.id) && Math.abs(forcaTotal(e.id) - forcaTotal(m.id)) <= folga)
      if (perto.length < 6 && folga < 900) continue
      const x = perto[Math.floor(sorte() * perto.length)]!.id
      usados.add(x)
      return membro(x)
    }
  })
}
/** Times inspirados nos campeões de cada região, do mais forte para o apoio. */
export const CAMPEOES: { id: string; nome: string; regiao: string; time: number[] }[] = [
  { id: 'red', nome: 'Red', regiao: 'Kanto', time: [25, 6, 143, 3, 9, 131] },
  { id: 'lance', nome: 'Lance', regiao: 'Johto', time: [149, 6, 130, 142, 148, 230] },
  { id: 'steven', nome: 'Steven', regiao: 'Hoenn', time: [376, 306, 227, 344, 346, 348] },
  { id: 'cynthia', nome: 'Cynthia', regiao: 'Sinnoh', time: [445, 448, 350, 468, 407, 442] },
  { id: 'iris', nome: 'Iris', regiao: 'Unova', time: [612, 635, 306, 131, 567, 621] },
  { id: 'diantha', nome: 'Diantha', regiao: 'Kalos', time: [282, 706, 697, 701, 699, 711] },
  { id: 'kukui', nome: 'Kukui', regiao: 'Alola', time: [727, 745, 628, 462, 143, 38] },
  { id: 'leon', nome: 'Leon', regiao: 'Galar', time: [6, 887, 681, 612, 537, 815] },
  { id: 'geeta', nome: 'Geeta', regiao: 'Paldea', time: [970, 983, 956, 713, 976, 673] },
]
export interface Escolha { tamanho: 1 | 3 | 6; nivel: 50 | 100; rival: string; mecanicas: boolean }
export const TAMANHOS = [1, 3, 6] as const
export const lojaEscolha = criarLoja<Escolha>('pokedex-laz:escolha', () => ({ tamanho: 3, nivel: 50, rival: 'surpresa', mecanicas: true }), (v): v is Escolha => { const e = v as Escolha; return !!e && [1, 3, 6].includes(e.tamanho) && [50, 100].includes(e.nivel) && typeof e.rival === 'string' && typeof e.mecanicas === 'boolean' })
export interface Placar { vitorias: number; derrotas: number }
export const lojaPlacar = criarLoja<Placar>('pokedex-laz:placar', () => ({ vitorias: 0, derrotas: 0 }), (v): v is Placar => Number.isFinite((v as Placar)?.vitorias) && Number.isFinite((v as Placar)?.derrotas))
