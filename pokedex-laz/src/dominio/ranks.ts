export interface Cartao { nick: string; mascote: number; pontos: number; vitorias: number; derrotas: number; sequencia: number; posicao: number | null }
export interface Rank { nome: string; de: number; cor: string; sombra: string; pontas: number }
export const RANKS: Rank[] = [
  { nome: 'Novato', de: 0, cor: '#b6abc9', sombra: '#6d6285', pontas: 0 },
  { nome: 'Bronze', de: 950, cor: '#e09a5f', sombra: '#8a4a22', pontas: 1 },
  { nome: 'Prata', de: 1060, cor: '#e4ebf7', sombra: '#7f8cab', pontas: 2 },
  { nome: 'Ouro', de: 1160, cor: '#ffd84a', sombra: '#b07a10', pontas: 3 },
  { nome: 'Platina', de: 1280, cor: '#8ff5e0', sombra: '#2a8f8a', pontas: 4 },
  { nome: 'Diamante', de: 1420, cor: '#7cc0ff', sombra: '#2b56c4', pontas: 5 },
  { nome: 'Mestre', de: 1580, cor: '#c48bff', sombra: '#5b2fb8', pontas: 6 },
  { nome: 'Lenda', de: 1760, cor: '#ff8be0', sombra: '#a3205f', pontas: 8 },
]
export const rankDe = (p: number) => RANKS.findLast((r) => p >= r.de)!
/** Quanto falta para o próximo; no último, a barra fica cheia. */
export function progresso(p: number) { const r = rankDe(p), q = RANKS[RANKS.indexOf(r) + 1]; return q ? { proximo: q, falta: q.de - p, parte: (p - r.de) / (q.de - r.de) } : { proximo: null, falta: 0, parte: 1 } }
export function cartaoOk(v: unknown): v is Cartao { const c = v as Cartao; return !!c && typeof c.nick === 'string' && c.nick.length <= 12 && Number.isInteger(c.mascote) && c.mascote >= 1 && c.mascote <= 1025 && [c.pontos, c.vitorias, c.derrotas, c.sequencia].every((n) => Number.isInteger(n) && n >= 0) && (c.posicao === null || Number.isInteger(c.posicao)) }
