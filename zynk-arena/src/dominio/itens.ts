import type { Pedra } from './dados'

export type Item = 'pokebola' | 'grande' | 'ultra' | 'mestra' | 'pocao' | 'super' | 'hiper' | 'cura' | 'reviver' | `pedra-${Pedra}`
export interface Ficha { nome: string; preco: number; efeito: string; bola?: number; vida?: number; pedra?: Pedra; insignias: number }

export const ITENS: Record<Item, Ficha> = {
  pokebola: { nome: 'Poké Ball', preco: 200, efeito: 'Captura Pokémon selvagens', bola: 1, insignias: 0 },
  grande: { nome: 'Great Ball', preco: 600, efeito: 'Captura com mais facilidade', bola: 1.5, insignias: 2 },
  ultra: { nome: 'Ultra Ball', preco: 1200, efeito: 'Captura com muito mais facilidade', bola: 2, insignias: 5 },
  mestra: { nome: 'Master Ball', preco: 0, efeito: 'Captura sem falhar', bola: 255, insignias: 99 },
  pocao: { nome: 'Potion', preco: 300, efeito: 'Recupera 20 de vida', vida: 20, insignias: 0 },
  super: { nome: 'Super Potion', preco: 700, efeito: 'Recupera 50 de vida', vida: 50, insignias: 2 },
  hiper: { nome: 'Hyper Potion', preco: 1200, efeito: 'Recupera 200 de vida', vida: 200, insignias: 4 },
  cura: { nome: 'Full Heal', preco: 600, efeito: 'Cura sono, veneno, queimadura e paralisia', insignias: 1 },
  reviver: { nome: 'Revive', preco: 1500, efeito: 'Traz de volta com metade da vida', insignias: 3 },
  'pedra-fogo': { nome: 'Fire Stone', preco: 2100, efeito: 'Evolui alguns Pokémon', pedra: 'fogo', insignias: 3 },
  'pedra-agua': { nome: 'Water Stone', preco: 2100, efeito: 'Evolui alguns Pokémon', pedra: 'agua', insignias: 3 },
  'pedra-trovao': { nome: 'Thunder Stone', preco: 2100, efeito: 'Evolui alguns Pokémon', pedra: 'trovao', insignias: 3 },
  'pedra-folha': { nome: 'Leaf Stone', preco: 2100, efeito: 'Evolui alguns Pokémon', pedra: 'folha', insignias: 3 },
  'pedra-lua': { nome: 'Moon Stone', preco: 2100, efeito: 'Evolui alguns Pokémon', pedra: 'lua', insignias: 3 },
}
export const TODOS_ITENS = Object.keys(ITENS) as Item[]
export type Bolsa = Partial<Record<Item, number>>
