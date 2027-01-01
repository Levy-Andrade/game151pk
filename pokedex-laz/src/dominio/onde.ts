import cru from '../dados/jogos.json'
import { especie } from './dados'
import { criarLoja } from './loja'

export interface Jogo { nome: string; ano: number; versoes: string[] }
export const JOGOS = cru.lista as Jogo[]
/** Um bit por jogo em que dá para conseguir o Pokémon sem trocar com outra pessoa. */
const TEM = cru.tem as number[]
export const temNoJogo = (id: number, jogo: number) => ((TEM[id - 1]! >> jogo) & 1) === 1

/** lugar, método, nível mínimo e máximo, chance, condição, versão, parte do lugar, forma, expansão */
type Cru = [number, number, number, number, number, number?, number?, (string | 0)?, (string | 0)?, (string | 0)?]
type Derivado = [1 | 2, number]
export interface FichaCrua { j: [number, Cru[] | Derivado][]; t?: number[]; e?: [string, string, number[]?][] }
export interface Nomes { lugares: string[]; modos: string[]; conds: string[] }

export interface Encontro { lugar: string; parte: string; metodo: string; nivel: string; chance: string; quando: string; versao: string; forma: string; expansao: string }
export interface NoJogo { jogo: number; encontros: Encontro[]; resumo: string; vemDe?: { id: number; jeito: 'evolui' | 'ovo' } }
export interface Onde { jogos: NoJogo[]; soTroca: number[]; evolucoes: { texto: string; forma: string; jogos: string }[] }

const juntar = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`)
const ePresente = (m: string) => /Presente|Ovo|Fóssil|Troca/.test(m)

function resumir(l: Encontro[]) {
  const lugares = [...new Set(l.filter((x) => !ePresente(x.metodo)).map((x) => x.lugar))]
  if (!lugares.length) return l[0]!.metodo
  return lugares.length <= 2 ? juntar(lugares) : `${lugares[0]} e mais ${lugares.length - 1} lugares`
}
export function ler(f: FichaCrua, n: Nomes): Onde {
  return {
    jogos: f.j.map(([jogo, x]) => {
      if (typeof x[0] === 'number') {
        const [tipo, id] = x as Derivado
        return { jogo, encontros: [], resumo: tipo === 1 ? `Evoluindo ${especie(id).nome}` : `Ovo de ${especie(id).nome}`, vemDe: { id, jeito: tipo === 1 ? 'evolui' as const : 'ovo' as const } }
      }
      const encontros = (x as Cru[]).map(([lugar, metodo, min, max, chance, cond = -1, versao = -1, parte, forma, expansao]) => ({
        lugar: n.lugares[lugar]!, parte: parte || '', metodo: n.modos[metodo]!, nivel: min === max ? `${min}` : `${min} a ${max}`, chance: chance ? `${chance}%` : '',
        quando: cond >= 0 ? n.conds[cond]! : '', versao: versao >= 0 ? JOGOS[jogo]!.versoes[versao]! : '', forma: forma || '', expansao: expansao || '',
      }))
      return { jogo, encontros, resumo: resumir(encontros) }
    }),
    soTroca: f.t ?? [],
    evolucoes: (f.e ?? []).map(([texto, forma, jogos]) => ({ texto, forma, jogos: jogos ? juntar(jogos.map((i) => JOGOS[i]!.nome)) : '' })),
  }
}

/* Cada geração é um arquivo à parte, baixado só quando alguém abre uma ficha dela */
const arquivos = import.meta.glob<{ default: unknown }>('../dados/onde/*.json')
const guardados = new Map<string, Promise<unknown>>()
function abrir(nome: string | number) {
  const c = `../dados/onde/${nome}.json`
  if (!guardados.has(c)) guardados.set(c, arquivos[c]!().then((m) => m.default, (e: unknown) => { guardados.delete(c); throw e }))
  return guardados.get(c)!
}
export async function buscarOnde(id: number): Promise<Onde> {
  const [nomes, ger] = await Promise.all([abrir('nomes'), abrir(especie(id).ger)])
  return ler((ger as Record<string, FichaCrua>)[id]!, nomes as Nomes)
}

/** O jogo que a pessoa está jogando agora; -1 mostra todos. Vale para a Pokédex e para as fichas. */
export const lojaJogo = criarLoja<number>('pokedex-laz:jogo', () => -1, (v): v is number => Number.isInteger(v) && (v as number) >= -1 && (v as number) < JOGOS.length)
