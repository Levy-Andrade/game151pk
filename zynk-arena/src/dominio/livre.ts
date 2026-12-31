import { ESPECIES, especie } from './dados'
import { criar, melhoresGolpes, type Lutador } from './lutador'
import type { Sorte } from './sorte'

export const forca = (id: number) => especie(id).base.reduce((s, x) => s + x, 0)

export const montar = (ids: number[], nivel: number, sorte: Sorte): Lutador[] => ids.map((id) => criar(id, nivel, sorte, melhoresGolpes(id, nivel)))

/** Rival surpresa: sorteia Pokémon de força parecida com os seus, sem repetir. */
export function rivalSurpresa(meus: number[], sorte: Sorte): number[] {
  const usados = new Set<number>()
  return meus.map((id) => {
    const alvo = forca(id)
    for (let folga = 40; ; folga += 40) {
      const perto = ESPECIES.filter((e) => e.id !== id && !usados.has(e.id) && Math.abs(forca(e.id) - alvo) <= folga)
      if (perto.length < 4 && folga < 700) continue
      const x = perto[Math.floor(sorte() * perto.length)]!.id
      usados.add(x)
      return x
    }
  })
}
