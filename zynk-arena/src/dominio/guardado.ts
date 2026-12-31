import { criarLoja } from './loja'
import { jogoValido, type Jogo } from './jornada'

export const lojaJogo = criarLoja<Jogo | null>('zynk-arena:jornada', () => null, jogoValido)

export interface Escolha { meus: number[]; tamanho: 1 | 3 | 6; nivel: number; rival: string; deles: number[] }
export const NIVEIS = [10, 25, 50, 75, 100]
const ids = (v: unknown): v is number[] => Array.isArray(v) && v.length <= 6 && v.every((x) => Number.isInteger(x) && x >= 1 && x <= 151)
export const lojaEscolha = criarLoja<Escolha>('zynk-arena:escolha', () => ({ meus: [6], tamanho: 1, nivel: 50, rival: 'escolher', deles: [25] }),
  (v): v is Escolha => { const e = v as Escolha; return !!e && ids(e.meus) && ids(e.deles) && [1, 3, 6].includes(e.tamanho) && NIVEIS.includes(e.nivel) && typeof e.rival === 'string' })

export interface Placar { vitorias: number; derrotas: number }
export const lojaPlacar = criarLoja<Placar>('zynk-arena:placar', () => ({ vitorias: 0, derrotas: 0 }), (v): v is Placar => Number.isFinite((v as Placar)?.vitorias) && Number.isFinite((v as Placar)?.derrotas))
