export type Sorte = () => number

/** Sorteio que se repete com a mesma semente: é o que permite testar uma batalha inteira. */
export function semear(semente: number): Sorte {
  let s = semente >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const escolha = <T,>(lista: readonly T[], sorte: Sorte): T => lista[Math.floor(sorte() * lista.length)]!
export const entre = (a: number, b: number, sorte: Sorte) => a + Math.floor(sorte() * (b - a + 1))
