import { DEBATER, IDS_GOLPES, antecessor, especie, golpe, type Atributo, type Status } from './dados'
import type { Sorte } from './sorte'

export interface GolpeSabido { id: number; pp: number }
/** Um Pokémon de verdade, com nível, vida e golpes próprios. */
export interface Lutador {
  uid: string
  especie: number
  nivel: number
  hp: number
  status: Status | null
  /** Turnos que ainda vai dormir */
  sono: number
  golpes: GolpeSabido[]
}
export type Atributos = Record<Atributo, number>
/** O que o jogador escolhe ao montar o time */
export interface Membro { id: number; golpes: number[] }

const ORDEM: Atributo[] = ['hp', 'atq', 'def', 'eatq', 'edef', 'vel']

/** Todos têm os mesmos bônus de nascença, então ninguém ganha por sorte na criação. */
export function atributos(l: Pick<Lutador, 'especie' | 'nivel'>): Atributos {
  const { base, guarda } = especie(l.especie)
  return Object.fromEntries(ORDEM.map((a, i) => {
    const v = Math.floor(((2 * base[i]! + 31) * l.nivel) / 100)
    return [a, a === 'hp' ? (guarda ? 1 : v + l.nivel + 10) : v + 5]
  })) as Atributos
}
export const vidaMax = (l: Pick<Lutador, 'especie' | 'nivel'>) => atributos(l).hp

const MACHUCA = new Set(['nivel', 'fixo20', 'fixo40', 'metade', 'peso', 'massa', 'magnitude', 'desespero', 'aperta', 'bola', 'giro', 'revida', 'espelha', 'devolve', 'transformar'])
export const machuca = (id: number) => { const g = golpe(id); return !!g.poder || MACHUCA.has(g.esp ?? '') }

const INVESTIDA = 33
const SMEARGLE = 235
const listas = new Map<number, number[]>()
/** Tudo o que este Pokémon pode levar para a batalha. */
export function podeAprender(id: number): number[] {
  let l = listas.get(id)
  if (!l) {
    const e = especie(id)
    if (id === SMEARGLE) l = IDS_GOLPES.filter((g) => g !== DEBATER && golpe(g).esp !== 'transformar')
    else {
      l = [...new Set([...e.aprende.map(([, g]) => g), ...e.mt])]
      if (!l.some(machuca)) l = [...(podeAprenderAntes(id) ?? [INVESTIDA]), ...l]
    }
    listas.set(id, l)
  }
  return l
}
const podeAprenderAntes = (id: number) => { const a = antecessor(id); const l = a && podeAprender(a.id).filter(machuca).slice(0, 2); return l?.length ? l : undefined }

/** Quatro golpes prontos: ataques fortes de tipos diferentes e um de apoio. */
export function golpesSugeridos(id: number): number[] {
  const e = especie(id), todos = podeAprender(id)
  const forca = (g: number) => {
    const m = golpe(g)
    if (!m.poder) return machuca(g) ? 45 : 0
    const freio = ['recarrega', 'carrega', 'explode', 'surpresa', 'primeira', 'sacrificio', 'furia'].includes(m.esp ?? '') ? 0.55 : m.esp === 'sonho' ? 0.2 : m.proprio && m.altera?.some(([, v]) => v <= -2) ? 0.8 : 1
    const usa = m.esp === 'corpo' ? e.base[2]! : e.base[m.fis ? 1 : 3]!
    return Math.min(130, m.poder) * ((m.precisao ?? 100) / 100) * (m.vezes ? (m.vezes[0] + m.vezes[1]) / 2 : 1) * (e.tipos.includes(m.tipo) ? 1.5 : 1) * freio * (usa / 100)
  }
  const ordem = todos.filter(machuca).sort((a, b) => forca(b) - forca(a))
  const ataques: number[] = []
  for (const t of e.tipos) { const g = ordem.find((x) => golpe(x).tipo === t && golpe(x).poder); if (g) ataques.push(g) }
  for (const g of ordem) if (ataques.length < 3 && !ataques.some((x) => golpe(x).tipo === golpe(g).tipo)) ataques.push(g)
  const util = (g: number) => { const m = golpe(g); return m.status === 'son' ? 5 : m.altera?.some(([, v]) => v >= 2) || (m.proprio && (m.altera?.length ?? 0) > 1) ? 4.5 : m.cura ? 4 : m.status ? 3.5 : m.altera ? 1 : m.esp === 'proteger' ? 0.5 : 0 }
  const apoio = todos.filter((g) => !machuca(g)).sort((a, b) => util(b) - util(a))
  const escolha = [...ataques, ...apoio.filter((g) => util(g) >= 3).slice(0, 1)]
  for (const g of [...ordem, ...apoio]) if (escolha.length < 4 && !escolha.includes(g)) escolha.push(g)
  return escolha
}
export const membro = (id: number): Membro => ({ id, golpes: golpesSugeridos(id) })

export function criar(m: Membro, nivel: number, uid: string): Lutador {
  const l: Lutador = { uid, especie: m.id, nivel, hp: 0, status: null, sono: 0, golpes: m.golpes.map((g) => ({ id: g, pp: golpe(g).pp })) }
  l.hp = vidaMax(l)
  return l
}
export const montar = (time: Membro[], nivel: number): Lutador[] => time.map((m, i) => criar(m, nivel, `${i}-${m.id}`))
export const forcaTotal = (id: number) => especie(id).base.reduce((s, x) => s + x, 0)

export function sortearTime(n: number, total: number, sorte: Sorte): Membro[] {
  const ids = new Set<number>()
  while (ids.size < n) ids.add(1 + Math.floor(sorte() * total))
  return [...ids].map(membro)
}
