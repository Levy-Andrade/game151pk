/**
 * Conversa com a PokéAPI (https://pokeapi.co).
 * A política de uso pede para guardar o que já foi baixado: cada ficha é pedida
 * uma vez e fica salva no navegador, só com os campos que a tela mostra.
 */
const API = 'https://pokeapi.co/api/v2'
const IMG = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon'
/** Os 14 mais novos ainda não têm animação */
const PARADOS = new Set([990, 991, 992, 993, 994, 995, 1006, 1008, 1010, 1017, 1022, 1023, 1024, 1025])
/** Gigantamax sem animação de costas */
const SEM_COSTAS = new Set([10195, 10197, 10209, 10210, 10211, 10226])

export const sprite = (id: number, costas = false) => `${IMG}/${costas ? 'back/' : ''}${id}.png`
export const animacao = (id: number, costas = false) => (PARADOS.has(id) || id >= 10287 || (costas && SEM_COSTAS.has(id)) ? null : `${IMG}/other/showdown/${costas ? 'back/' : ''}${id}.gif`)
export const arte = (id: number) => `${IMG}/other/official-artwork/${id}.png`
export const grito = (id: number) => `https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/${id}.ogg`

export interface FichaApi { descricao: string; categoria: string; habitat: string; habilidades: string[]; arte: string; grito: string }

const HABITAT: Record<string, string> = { cave: 'Cavernas', forest: 'Florestas', grassland: 'Campos', mountain: 'Montanhas', rare: 'Lugares raros', 'rough-terrain': 'Terrenos difíceis', sea: 'Mar', urban: 'Cidades', 'waters-edge': 'Beira d’água' }
interface NomeLocal { language: { name: string } }
interface RespPokemon { abilities: { is_hidden: boolean; ability: { name: string } }[]; sprites: { other?: { 'official-artwork'?: { front_default?: string | null } } }; cries?: { latest?: string;  } }
interface RespEspecie { habitat: { name: string } | null; genera: (NomeLocal & { genus: string })[]; flavor_text_entries: (NomeLocal & { flavor_text: string })[] }

const chave = (id: number) => `pokedex-laz:api:${id}`
const pedidos = new Map<number, Promise<FichaApi>>()

async function pedir<T>(caminho: string): Promise<T> {
  const r = await fetch(`${API}/${caminho}`, { signal: AbortSignal.timeout(12000) })
  if (!r.ok) throw new Error(`A PokéAPI respondeu ${r.status}`)
  return r.json() as Promise<T>
}
export const titulo = (t: string) => t.split('-').map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ')

export function resumir(id: number, p: RespPokemon, e: RespEspecie): FichaApi {
  const en = e.flavor_text_entries.filter((x) => x.language.name === 'en')
  const texto = en.at(-1)?.flavor_text ?? ''
  return {
    descricao: texto.replace(/[\s\u00ad]+/g, ' ').trim(),
    categoria: e.genera.find((x) => x.language.name === 'en')?.genus ?? '',
    habitat: HABITAT[e.habitat?.name ?? ''] ?? 'Desconhecido',
    habilidades: p.abilities.filter((a) => !a.is_hidden).map((a) => titulo(a.ability.name)),
    arte: p.sprites.other?.['official-artwork']?.front_default ?? arte(id),
    grito: p.cries?.latest ?? grito(id),
  }
}

export function buscarFicha(id: number): Promise<FichaApi> {
  try { const salvo = localStorage.getItem(chave(id)); if (salvo) return Promise.resolve(JSON.parse(salvo) as FichaApi) } catch { /* sem armazenamento: pede de novo */ }
  let pedido = pedidos.get(id)
  if (!pedido) {
    pedido = Promise.all([pedir<RespPokemon>(`pokemon/${id}`), pedir<RespEspecie>(`pokemon-species/${id}`)]).then(([p, e]) => {
      const f = resumir(id, p, e)
      try { localStorage.setItem(chave(id), JSON.stringify(f)) } catch { /* cheio: segue sem guardar */ }
      return f
    }).finally(() => pedidos.delete(id))
    pedidos.set(id, pedido)
  }
  return pedido
}
/** Baixa antes as imagens de uma batalha. */
export const adiantar = (meus: number[], deles: number[]) => [...meus.map((x) => animacao(x, true) ?? sprite(x, true)), ...deles.map((x) => animacao(x) ?? sprite(x))].forEach((u) => { new Image().src = u })
