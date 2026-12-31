import { criarLoja } from '../dominio/loja'
import { grito } from './pokeapi'

/** Efeitos gerados na hora, sem usar nenhum áudio dos jogos. Os gritos vêm da PokéAPI. */
export type Efeito = 'passo' | 'bate' | 'forte' | 'fraco' | 'cura' | 'desmaia' | 'nivel' | 'bola' | 'pegou' | 'encontro' | 'menu' | 'evolui'
export const lojaSom = criarLoja<boolean>('zynk-arena:som', () => false, (v): v is boolean => typeof v === 'boolean')
let audio: AudioContext | null = null

const NOTAS: Record<Efeito, [number, number, OscillatorType, number][]> = {
  passo: [[140, 110, 'square', 0.04]], menu: [[700, 900, 'square', 0.05]], bate: [[220, 70, 'sawtooth', 0.16]], forte: [[340, 50, 'sawtooth', 0.28]], fraco: [[150, 110, 'square', 0.1]],
  cura: [[440, 660, 'triangle', 0.14], [660, 990, 'triangle', 0.2]], desmaia: [[330, 60, 'triangle', 0.5]], bola: [[260, 180, 'square', 0.08]], encontro: [[300, 900, 'square', 0.1], [900, 300, 'square', 0.1], [300, 900, 'square', 0.14]],
  nivel: [[523, 523, 'square', 0.1], [659, 659, 'square', 0.1], [784, 784, 'square', 0.1], [1046, 1046, 'square', 0.22]], pegou: [[392, 392, 'square', 0.14], [523, 523, 'square', 0.14], [784, 784, 'square', 0.34]],
  evolui: [[262, 523, 'triangle', 0.3], [330, 660, 'triangle', 0.3], [392, 1046, 'triangle', 0.5]],
}
export function tocar(e: Efeito) {
  if (!lojaSom.ler() || typeof AudioContext === 'undefined') return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume()
  let t = audio.currentTime
  for (const [de, ate, forma, dur] of NOTAS[e]) {
    const o = audio.createOscillator(), g = audio.createGain()
    o.type = forma
    o.frequency.setValueAtTime(de, t)
    o.frequency.exponentialRampToValueAtTime(ate, t + dur)
    g.gain.setValueAtTime(0.07, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + dur)
    o.connect(g).connect(audio.destination)
    o.start(t); o.stop(t + dur)
    t += dur * 0.9
  }
}
/** O botão da ficha toca sempre; na batalha, só com o som ligado. */
export function gritar(id: number, url = grito(id), sempre = false) {
  if (!sempre && !lojaSom.ler()) return
  const a = new Audio(url)
  a.volume = 0.35
  void a.play().catch(() => { /* navegador sem suporte a OGG */ })
}
