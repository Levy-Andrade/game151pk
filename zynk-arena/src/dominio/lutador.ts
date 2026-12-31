import { DEBATER, antecessor, especie, golpe, type Atributo, type Status } from './dados'
import type { Sorte } from './sorte'

export interface GolpeSabido { id: number; pp: number }

/** Um Pokémon de verdade: tem nível, vida e golpes próprios. */
export interface Lutador {
  uid: string
  especie: number
  nivel: number
  xp: number
  /** Sorte de nascença de cada atributo, de 0 a 31 */
  ivs: number[]
  hp: number
  status: Status | null
  /** Turnos que ainda vai dormir */
  sono: number
  golpes: GolpeSabido[]
}
export type Atributos = Record<Atributo, number>

const ORDEM: Atributo[] = ['hp', 'atq', 'def', 'eatq', 'edef', 'vel']

export function atributos(l: Pick<Lutador, 'especie' | 'nivel' | 'ivs'>): Atributos {
  const base = especie(l.especie).base
  return Object.fromEntries(ORDEM.map((a, i) => {
    const v = Math.floor(((2 * base[i]! + l.ivs[i]!) * l.nivel) / 100)
    return [a, a === 'hp' ? v + l.nivel + 10 : v + 5]
  })) as Atributos
}
export const vidaMax = (l: Pick<Lutador, 'especie' | 'nivel' | 'ivs'>) => atributos(l).hp

/** Experiência total para chegar a um nível. São os quatro ritmos que existem em Kanto. */
export function xpPara(ritmo: number, n: number): number {
  if (n <= 1) return 0
  const c = n ** 3
  return Math.floor(ritmo === 1 ? (5 * c) / 4 : ritmo === 2 ? c : ritmo === 3 ? (4 * c) / 5 : (6 * c) / 5 - 15 * n * n + 100 * n - 140)
}

const daEspecie = (id: number, nivel: number) => especie(id).aprende.filter(([n]) => n <= nivel).map(([, g]) => g)
export const machuca = (id: number) => { const g = golpe(id); return !!g.poder || ['nivel', 'fixo20', 'fixo40', 'metade', 'peso', 'magnitude', 'desespero', 'transformar'].includes(g.esp ?? '') }

/** Os quatro golpes mais novos, sempre com pelo menos um ataque. */
export function golpesDoNivel(id: number, nivel: number): number[] {
  const todos = [...new Set(daEspecie(id, nivel).reverse())]
  let quatro = todos.slice(0, 4)
  if (!quatro.some(machuca)) {
    const antes = antecessor(id)
    const ataque = todos.find(machuca) ?? especie(id).mt?.[0] ?? (antes ? daEspecie(antes.id, nivel).findLast(machuca) : undefined) ?? daEspecie(id, 100).find(machuca)
    if (ataque) quatro = [ataque, ...quatro.slice(0, 3)]
  }
  return quatro.reverse()
}
/** Seleção para a batalha livre: prefere ataques fortes e de tipos diferentes. */
export function melhoresGolpes(id: number, nivel: number): number[] {
  const e = especie(id)
  const linha = [e.id, antecessor(id)?.id].filter((x) => x !== undefined)
  const sabe = [...new Set([...linha.flatMap((x) => daEspecie(x, nivel)), ...(e.mt ?? [])])]
  const todos = sabe.some(machuca) ? sabe : [...golpesDoNivel(id, nivel), ...sabe.filter((g) => !golpesDoNivel(id, nivel).includes(g))]
  const forca = (g: number) => {
    const m = golpe(g)
    if (!m.poder) return machuca(g) ? 40 : 0
    const freio = ['recarrega', 'carrega', 'explode'].includes(m.esp ?? '') ? 0.5 : m.esp === 'sonho' ? 0.2 : 1
    return m.poder * ((m.precisao ?? 100) / 100) * (m.vezes ? (m.vezes[0] + m.vezes[1]) / 2 : 1) * (e.tipos.includes(m.tipo) ? 1.5 : 1) * freio
  }
  const ataques: number[] = []
  for (const g of todos.filter(machuca).sort((a, b) => forca(b) - forca(a))) {
    if (ataques.length < 3 && !ataques.some((x) => golpe(x).tipo === golpe(g).tipo)) ataques.push(g)
  }
  const util = (g: number) => { const m = golpe(g); return (m.status === 'son' ? 5 : m.status ? 4 : m.cura ? 4 : m.altera?.some(([, v]) => v >= 2) ? 3 : m.altera ? 1 : 0) }
  const apoio = todos.filter((g) => !machuca(g)).sort((a, b) => util(b) - util(a))
  const escolha = [...ataques, ...apoio.slice(0, 1)]
  for (const g of [...todos.filter(machuca).sort((a, b) => forca(b) - forca(a)), ...apoio]) if (escolha.length < 4 && !escolha.includes(g)) escolha.push(g)
  return escolha.length ? escolha : [DEBATER]
}

let contador = 0
export function criar(id: number, nivel: number, sorte: Sorte, golpes = golpesDoNivel(id, nivel)): Lutador {
  const ivs = Array.from({ length: 6 }, () => Math.floor(sorte() * 32))
  const l: Lutador = {
    uid: `${id}-${Date.now().toString(36)}-${(contador++).toString(36)}${Math.floor(sorte() * 1e6).toString(36)}`,
    especie: id, nivel, xp: xpPara(especie(id).ritmo, nivel), ivs, hp: 0, status: null, sono: 0,
    golpes: golpes.map((g) => ({ id: g, pp: golpe(g).pp })),
  }
  l.hp = vidaMax(l)
  return l
}

export const curar = (l: Lutador): Lutador => ({ ...l, hp: vidaMax(l), status: null, sono: 0, golpes: l.golpes.map((g) => ({ ...g, pp: golpe(g.id).pp })) })

/** Muda de espécie mantendo o dano que já tinha levado. */
export function evoluir(l: Lutador, para: number): Lutador {
  const novo = { ...l, especie: para }
  return { ...novo, hp: l.hp <= 0 ? 0 : Math.max(1, vidaMax(novo) - (vidaMax(l) - l.hp)) }
}
export const golpesNovos = (id: number, nivel: number) => especie(id).aprende.filter(([n]) => n === nivel).map(([, g]) => g)

/** Quem evoluía por troca no original evolui no nível 36: aqui se joga sozinho. */
export const NIVEL_TROCA = 36
export function evolucaoPronta(l: Lutador) {
  return especie(l.especie).evolui?.find((v) => (v.nivel && l.nivel >= v.nivel) || (v.troca && l.nivel >= NIVEL_TROCA))?.para
}
