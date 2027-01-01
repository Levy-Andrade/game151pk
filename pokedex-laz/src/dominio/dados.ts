import cruEspecies from '../dados/especies.json'
import cruGolpes from '../dados/golpes.json'
import cruTipos from '../dados/tipos.json'
import cruFormas from '../dados/formas.json'

export type Tipo = 'normal' | 'fighting' | 'flying' | 'poison' | 'ground' | 'rock' | 'bug' | 'ghost' | 'steel' | 'fire' | 'water' | 'grass' | 'electric' | 'psychic' | 'ice' | 'dragon' | 'dark' | 'fairy'
export type Atributo = 'hp' | 'atq' | 'def' | 'eatq' | 'edef' | 'vel'
export type Estagio = Exclude<Atributo, 'hp'> | 'pre' | 'eva'
export type Status = 'par' | 'son' | 'con' | 'que' | 'ven'
export interface Evolucao { para: number; como: string }

export interface Especie {
  id: number
  nome: string
  tipos: Tipo[]
  /** hp, atq, def, eatq, edef, vel */
  base: number[]
  /** Geração em que apareceu, de 1 a 9 */
  ger: number
  peso: number
  altura: number
  raro?: 'lendário' | 'mítico'
  flutua?: boolean
  guarda?: boolean
  /** [nível, golpe] no jogo mais novo em que aparece; nível 0 é ao evoluir */
  aprende: [number, number][]
  mt: number[]
  evolui?: Evolucao[]
}

export interface Golpe {
  nome: string
  tipo: Tipo
  poder: number | null
  pp: number
  precisao: number | null
  /** Físico usa Ataque e Defesa; sem isto, é especial */
  fis?: boolean
  prioridade?: number
  esp?: string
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
  /** Golpe Z ou golpe Max, criado na hora a partir de um golpe comum */
  especial?: 'z' | 'max'
  /** Efeito próprio de um golpe G-Max */
  gmax?: 'residuo' | 'telas' | 'cura' | 'varre' | 'limpa' | 'foco' | 'sorteia'
}

export const ESPECIES = cruEspecies as unknown as Especie[]
const GOLPES = cruGolpes as unknown as Record<string, Golpe>
const TABELA = cruTipos as unknown as Record<Tipo, Partial<Record<Tipo, number>>>
export const TIPOS = Object.keys(TABELA) as Tipo[]

/** Usado quando acaba o PP de todos os golpes. */
export const DEBATER = 165
GOLPES[DEBATER] = { nome: 'Struggle', tipo: 'normal', poder: 50, pp: 1, precisao: null, fis: true, esp: 'debater', dreno: -25 }

/** Mega ou Gigantamax: muda tipo, atributos e aparência durante a batalha */
export interface Forma extends Especie { de: number; mec: 'mega' | 'giga' }
export const FORMAS = (cruFormas as unknown as Forma[]).map((f): Forma => ({ ...f, ger: ESPECIES[f.de - 1]!.ger, altura: 0, aprende: [], mt: [] }))
const POR_ID = new Map<number, Especie>(FORMAS.map((f) => [f.id, f]))

export function especie(id: number): Especie {
  const e = ESPECIES[id - 1] ?? POR_ID.get(id)
  if (!e) throw new Error(`Pokémon ${id} não existe`)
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
  fire: 'Fogo', water: 'Água', grass: 'Planta', electric: 'Elétrico', psychic: 'Psíquico', ice: 'Gelo', dragon: 'Dragão', dark: 'Sombrio', fairy: 'Fada',
}
export const NOME_ATRIBUTO: Record<Atributo | 'pre' | 'eva', string> = {
  hp: 'Vida', atq: 'Ataque', def: 'Defesa', eatq: 'Ataque especial', edef: 'Defesa especial', vel: 'Velocidade', pre: 'Precisão', eva: 'Evasão',
}
export const NOME_STATUS: Record<Status, string> = { par: 'paralisado', son: 'dormindo', con: 'congelado', que: 'queimado', ven: 'envenenado' }

export const REGIOES = [
  { ger: 1, nome: 'Kanto' }, { ger: 2, nome: 'Johto' }, { ger: 3, nome: 'Hoenn' }, { ger: 4, nome: 'Sinnoh' }, { ger: 5, nome: 'Unova' },
  { ger: 6, nome: 'Kalos' }, { ger: 7, nome: 'Alola' }, { ger: 8, nome: 'Galar e Hisui' }, { ger: 9, nome: 'Paldea' },
]
export const TOTAL = ESPECIES.length

export const eficacia = (ataque: Tipo, defesa: Tipo[]) => defesa.reduce((v, d) => v * (TABELA[ataque][d] ?? 1), 1)

/** Quanto cada tipo de ataque machuca este Pokémon, do pior para o melhor. */
export const fraquezas = (tipos: Tipo[]) => TIPOS.map((t) => ({ tipo: t, vezes: eficacia(t, tipos) })).filter((x) => x.vezes !== 1).sort((a, b) => b.vezes - a.vezes)

const ANTES = new Map(ESPECIES.flatMap((e) => (e.evolui ?? []).map((v) => [v.para, e] as const)))
export const antecessor = (id: number) => ANTES.get(id)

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
export const numero = (id: number) => `Nº ${String(id).padStart(4, '0')}`

export function procurar(texto: string, tipo: Tipo | '' = '', ger = 0) {
  const q = semAcento(texto).replace(/^n[ºo°]?\s*/, (m) => (/\d/.test(texto) ? '' : m))
  return ESPECIES.filter((e) => (!ger || e.ger === ger) && (!tipo || e.tipos.includes(tipo)) && (!q || semAcento(e.nome).includes(q) || (/^\d+$/.test(q) && e.id === Number(q))))
}
