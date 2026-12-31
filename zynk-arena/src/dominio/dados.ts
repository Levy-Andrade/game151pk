import cruEspecies from '../dados/especies.json'
import cruGolpes from '../dados/golpes.json'
import cruTipos from '../dados/tipos.json'

export type Tipo = 'normal' | 'fighting' | 'flying' | 'poison' | 'ground' | 'rock' | 'bug' | 'ghost' | 'steel' | 'fire' | 'water' | 'grass' | 'electric' | 'psychic' | 'ice' | 'dragon' | 'dark'
export type Atributo = 'hp' | 'atq' | 'def' | 'eatq' | 'edef' | 'vel'
export type Estagio = Exclude<Atributo, 'hp'> | 'pre' | 'eva'
export type Status = 'par' | 'son' | 'con' | 'que' | 'ven'
export type Pedra = 'lua' | 'fogo' | 'trovao' | 'agua' | 'folha'
export interface Evolucao { para: number; nivel?: number; troca?: boolean; pedra?: Pedra }

export interface Especie {
  id: number
  nome: string
  tipos: Tipo[]
  /** hp, atq, def, eatq, edef, vel */
  base: number[]
  xp: number
  ritmo: number
  captura: number
  peso: number
  altura: number
  lendario?: boolean
  /** [nível, golpe], na ordem em que aprende no FireRed */
  aprende: [number, number][]
  mt?: number[]
  evolui?: Evolucao[]
}

export interface Golpe {
  nome: string
  tipo: Tipo
  poder: number | null
  pp: number
  precisao: number | null
  prioridade?: number
  esp?: string
  fatal?: boolean
  status?: Status | 'confuso' | 'preso' | 'semente'
  chance?: number
  recuo?: number
  altera?: [Estagio, number][]
  proprio?: boolean
  chanceAltera?: number
  dreno?: number
  cura?: number
  critico?: number
  vezes?: [number, number]
}

export const ESPECIES = cruEspecies as unknown as Especie[]
const GOLPES = cruGolpes as unknown as Record<string, Golpe>
const TABELA = cruTipos as unknown as Record<Tipo, Partial<Record<Tipo, number>>>
export const TIPOS = Object.keys(TABELA) as Tipo[]

/** Usado quando acaba o PP de todos os golpes. */
export const DEBATER = 165
GOLPES[DEBATER] = { nome: 'Struggle', tipo: 'normal', poder: 50, pp: 1, precisao: null, esp: 'debater', dreno: -25 }

export function especie(id: number): Especie {
  const e = ESPECIES[id - 1]
  if (!e) throw new Error(`Pokémon ${id} não existe em Kanto`)
  return e
}
export function golpe(id: number): Golpe {
  const g = GOLPES[id]
  if (!g) throw new Error(`Golpe ${id} não existe`)
  return g
}
export const IDS_GOLPES = Object.keys(GOLPES).map(Number)

export const NOME_TIPO: Record<Tipo, string> = {
  normal: 'Normal', fighting: 'Lutador', flying: 'Voador', poison: 'Veneno', ground: 'Terra', rock: 'Pedra', bug: 'Inseto', ghost: 'Fantasma', steel: 'Aço',
  fire: 'Fogo', water: 'Água', grass: 'Planta', electric: 'Elétrico', psychic: 'Psíquico', ice: 'Gelo', dragon: 'Dragão', dark: 'Sombrio',
}
export const NOME_ATRIBUTO: Record<Atributo | 'pre' | 'eva', string> = {
  hp: 'Vida', atq: 'Ataque', def: 'Defesa', eatq: 'Ataque especial', edef: 'Defesa especial', vel: 'Velocidade', pre: 'Precisão', eva: 'Evasão',
}
export const NOME_STATUS: Record<Status, string> = { par: 'paralisado', son: 'dormindo', con: 'congelado', que: 'queimado', ven: 'envenenado' }

/** Até a terceira geração, quem decide se o golpe é físico ou especial é o tipo dele. */
const FISICOS = new Set<Tipo>(['normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel'])
export const fisico = (t: Tipo) => FISICOS.has(t)

export const eficacia = (ataque: Tipo, defesa: Tipo[]) => defesa.reduce((v, d) => v * (TABELA[ataque][d] ?? 1), 1)

/** Quanto cada tipo de ataque machuca este Pokémon, do pior para o melhor. */
export const fraquezas = (tipos: Tipo[]) => TIPOS.map((t) => ({ tipo: t, vezes: eficacia(t, tipos) })).filter((x) => x.vezes !== 1).sort((a, b) => b.vezes - a.vezes)

export const antecessor = (id: number) => ESPECIES.find((e) => e.evolui?.some((v) => v.para === id))

/** Família completa, em etapas: [[133], [134, 135, 136]] */
export function familia(id: number): number[][] {
  let raiz = especie(id)
  for (let a = antecessor(raiz.id); a; a = antecessor(raiz.id)) raiz = a
  const etapas: number[][] = [[raiz.id]]
  for (;;) {
    const prox = etapas.at(-1)!.flatMap((x) => especie(x).evolui?.map((v) => v.para) ?? [])
    if (!prox.length) return etapas
    etapas.push(prox)
  }
}

export const semAcento = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
export const numero = (id: number) => `Nº ${String(id).padStart(3, '0')}`

export function procurar(texto: string, tipo: Tipo | '' = '') {
  const q = semAcento(texto).replace(/^n[ºo°]?\s*/, (m) => (/\d/.test(texto) ? '' : m))
  return ESPECIES.filter((e) => (!tipo || e.tipos.includes(tipo)) && (!q || semAcento(e.nome).includes(q) || (/^\d+$/.test(q) && e.id === Number(q))))
}
