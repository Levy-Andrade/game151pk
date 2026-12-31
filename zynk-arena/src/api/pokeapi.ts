/**
 * Conversa com a PokéAPI (https://pokeapi.co).
 * A política de uso pede para guardar o que já foi baixado: cada ficha é pedida
 * uma vez e fica salva no navegador, só com os campos que a tela mostra.
 */
const API = 'https://pokeapi.co/api/v2'
const IMG = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon'
const VERSAO = 'versions/generation-iii/firered-leafgreen'

export const sprite = (id: number, costas = false) => `${IMG}/${VERSAO}/${costas ? 'back/' : ''}${id}.png`
export const arte = (id: number) => `${IMG}/other/official-artwork/${id}.png`
export const spriteItem = (nome: string) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${nome}.png`
export const grito = (id: number) => `https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/legacy/${id}.ogg`

export interface FichaApi { descricao: string; categoria: string; habitat: string; habilidades: string[]; arte: string; grito: string }

const HABITAT: Record<string, string> = { cave: 'Cavernas', forest: 'Florestas', grassland: 'Campos', mountain: 'Montanhas', rare: 'Lugares raros', 'rough-terrain': 'Terrenos difíceis', sea: 'Mar', urban: 'Cidades', 'waters-edge': 'Beira d’água' }
interface NomeLocal { language: { name: string } }
interface RespPokemon { abilities: { is_hidden: boolean; ability: { name: string } }[]; sprites: { other?: { 'official-artwork'?: { front_default?: string | null } } }; cries?: { latest?: string; legacy?: string | null } }
interface RespEspecie { habitat: { name: string } | null; genera: (NomeLocal & { genus: string })[]; flavor_text_entries: (NomeLocal & { flavor_text: string; version: { name: string } })[] }

const chave = (id: number) => `zynk-arena:api:2:${id}`
const pedidos = new Map<number, Promise<FichaApi>>()

async function pedir<T>(caminho: string): Promise<T> {
  const r = await fetch(`${API}/${caminho}`, { signal: AbortSignal.timeout(12000) })
  if (!r.ok) throw new Error(`A PokéAPI respondeu ${r.status}`)
  return r.json() as Promise<T>
}
export const titulo = (t: string) => t.split('-').map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ')

export function resumir(id: number, p: RespPokemon, e: RespEspecie): FichaApi {
  const en = e.flavor_text_entries.filter((x) => x.language.name === 'en')
  const texto = (en.find((x) => x.version.name === 'firered') ?? en[0])?.flavor_text ?? ''
  return {
    descricao: texto.replace(/[\s\u00ad]+/g, ' ').trim(),
    categoria: e.genera.find((x) => x.language.name === 'en')?.genus ?? '',
    habitat: HABITAT[e.habitat?.name ?? ''] ?? 'Desconhecido',
    habilidades: p.abilities.filter((a) => !a.is_hidden).map((a) => titulo(a.ability.name)),
    arte: p.sprites.other?.['official-artwork']?.front_default ?? arte(id),
    grito: p.cries?.legacy ?? p.cries?.latest ?? grito(id),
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
export const adiantar = (urls: string[]) => urls.forEach((u) => { new Image().src = u })
