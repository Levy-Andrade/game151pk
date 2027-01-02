import type { Evento, L } from '../dominio/batalha'
import type { Tipo } from '../dominio/dados'
import type { TipoMec } from '../dominio/mecanicas'

/** O que a tela conta: os eventos da batalha e as cenas que só existem para animar. */
export type Cena =
  | Exclude<Evento, { e: 'golpe' }>
  | (Extract<Evento, { e: 'golpe' }> & { rapido?: boolean })
  | { e: 'versus' }
  /** Antes de mudar de forma: cobre o Pokémon */
  | { e: 'prepara'; lado: L; t: TipoMec; tipo: Tipo | null }

export function encenar(eventos: Evento[]): Cena[] {
  const r: Cena[] = []
  let antes: Extract<Evento, { e: 'golpe' }> | null = null
  for (const e of eventos) {
    if (e.e === 'mec' && e.t) r.push({ e: 'prepara', lado: e.lado, t: e.t, tipo: e.tera })
    if (e.e === 'golpe') {
      /* Golpe que acerta várias vezes: só o primeiro leva a animação inteira */
      r.push(antes && antes.lado === e.lado && antes.nome === e.nome && e.dano ? { ...e, rapido: true } : e)
      antes = e
    } else { r.push(e); if (e.e === 'texto') antes = null }
  }
  return r
}
export function tempo(e: Cena): number {
  switch (e.e) {
    case 'versus': return 2000
    case 'texto': return 1050
    case 'golpe': return !e.dano ? 650 : e.especial ? 1750 : e.rapido ? 420 : 880
    case 'prepara': return 1420
    case 'mec': return e.t === 'z' ? 500 : 950
    case 'vida': return 560
    case 'status': return 120
    case 'entra': return 750
    case 'some': return 260
    case 'forma': return 500
    case 'desmaia': return 700
  }
}
