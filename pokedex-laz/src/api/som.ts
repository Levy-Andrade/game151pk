import type { Tipo } from '../dominio/dados'
import type { TipoMec } from '../dominio/mecanicas'
import { criarLoja } from '../dominio/loja'
import { Tocador, timbres, type Musica } from './musica'
import { grito } from './pokeapi'

/** Efeitos gerados na hora, sem usar nenhum áudio dos jogos. Os gritos vêm da PokéAPI. */
export type Efeito = 'forte' | 'fraco' | 'cura' | 'desmaia' | 'comeca' | 'menu' | 'entra' | 'sobe' | 'sumiu'
export interface Som { musica: boolean; efeitos: boolean }
export const lojaSom = criarLoja<Som>('pokedex-laz:som2', () => ({ musica: true, efeitos: true }), (v): v is Som => typeof (v as Som)?.musica === 'boolean' && typeof (v as Som)?.efeitos === 'boolean')
let audio: AudioContext | null = null
let tocador: Tocador | null = null
let querida: Musica | null = null

function contexto() {
  if (typeof AudioContext === 'undefined') return null
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume().catch(() => { /* ainda sem toque na tela */ })
  return audio
}
/** O navegador só libera som depois do primeiro toque ou tecla. */
let liberado = false
export function esperarToque() {
  const libera = () => { liberado = true; for (const e of ['pointerdown', 'keydown'] as const) removeEventListener(e, libera); acertarMusica() }
  for (const e of ['pointerdown', 'keydown'] as const) addEventListener(e, libera)
  document.addEventListener('visibilitychange', () => { if (!audio) return; if (document.hidden) void audio.suspend(); else void audio.resume() })
}
function acertarMusica() {
  if (!liberado) return
  if (!lojaSom.ler().musica || !querida) { tocador?.parar(); return }
  const a = contexto()
  if (!a) return
  tocador ??= new Tocador(a)
  tocador.tocar(querida, () => { querida = 'menu'; acertarMusica() })
}
export function trilha(m: Musica) { if (querida === m) return; querida = m; acertarMusica() }
/** A fanfarra de vitória toca até o fim antes de voltar ao menu. */
export function voltarAoMenu() { if (querida !== 'vitoria') trilha('menu') }
export function mudarSom(f: Partial<Som>) { lojaSom.mudar((s) => ({ ...s, ...f })); acertarMusica() }

const pronto = () => (liberado && lojaSom.ler().efeitos ? contexto() : null)
function tom(a: AudioContext, t: number, de: number, ate: number, forma: OscillatorType, dur: number, v = 0.09) {
  const o = a.createOscillator(), g = a.createGain()
  o.type = forma; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, ate), t + dur)
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur)
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur)
}
function chiado(a: AudioContext, t: number, de: number, ate: number, tipo: BiquadFilterType, dur: number, v = 0.16, q = 1) {
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain()
  s.buffer = timbres(a).r; s.loop = true; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(de, t); f.frequency.exponentialRampToValueAtTime(ate, t + dur)
  g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(v, t + dur * 0.15); g.gain.exponentialRampToValueAtTime(0.001, t + dur)
  s.connect(f).connect(g).connect(a.destination); s.start(t, Math.random() * 0.5); s.stop(t + dur)
}
const NOTAS: Record<Efeito, [number, number, OscillatorType, number][]> = {
  menu: [[700, 900, 'square', 0.05]], forte: [[340, 50, 'sawtooth', 0.28]], fraco: [[150, 110, 'square', 0.1]], cura: [[440, 660, 'triangle', 0.14], [660, 990, 'triangle', 0.2]], desmaia: [[420, 50, 'square', 0.55]],
  comeca: [[300, 900, 'square', 0.1], [900, 300, 'square', 0.1], [300, 900, 'square', 0.14]], entra: [[1200, 300, 'square', 0.08], [500, 1400, 'triangle', 0.16]], sumiu: [[900, 200, 'triangle', 0.2]],
  sobe: [[523, 523, 'square', 0.09], [659, 659, 'square', 0.09], [784, 784, 'square', 0.09], [1046, 1046, 'square', 0.28]],
}
export function tocar(e: Efeito) { const a = pronto(); if (!a) return; let t = a.currentTime; for (const [de, ate, f, d] of NOTAS[e]) { tom(a, t, de, ate, f, d, 0.07); t += d * 0.9 } }

/** Cada tipo tem o seu som; o impacto vem por cima. */
export function somGolpe(tipo: Tipo, dano: boolean, ritmo: number, grande: boolean) {
  const a = pronto()
  if (!a) return
  const t = a.currentTime, d = (grande ? 1.1 : 0.5) / ritmo
  if (!dano) { tom(a, t, 500, 1100, 'triangle', 0.3, 0.07); tom(a, t + 0.12, 700, 1500, 'triangle', 0.3, 0.06); return }
  switch (tipo) {
    case 'fire': chiado(a, t, 400, 1800, 'lowpass', d, 0.3); break
    case 'water': chiado(a, t, 900, 2600, 'bandpass', d, 0.3, 2); tom(a, t, 300, 700, 'sine', d, 0.06); break
    case 'electric': for (let i = 0; i < 7; i++) tom(a, t + (i * d) / 7, 1500 + Math.random() * 1800, 200, 'sawtooth', d / 8, 0.06); break
    case 'ice': for (let i = 0; i < 5; i++) tom(a, t + (i * d) / 5, 2400 + i * 260, 1900, 'triangle', d / 4, 0.06); break
    case 'grass': case 'bug': for (let i = 0; i < 4; i++) chiado(a, t + (i * d) / 4, 5200, 1800, 'bandpass', d / 4, 0.2, 3); break
    case 'flying': chiado(a, t, 500, 4200, 'bandpass', d, 0.3, 4); break
    case 'ground': case 'rock': chiado(a, t, 260, 70, 'lowpass', d * 1.5, 0.6); break
    case 'psychic': case 'fairy': for (let i = 0; i < 3; i++) tom(a, t + i * 0.07, 600 + i * 300, 1600 + i * 300, 'sine', d, 0.05); break
    case 'ghost': case 'dark': tom(a, t, 260, 60, 'sawtooth', d, 0.08); tom(a, t, 274, 64, 'sine', d, 0.1); break
    case 'dragon': tom(a, t, 110, 420, 'sawtooth', d, 0.08); chiado(a, t, 300, 1400, 'lowpass', d, 0.2); break
    case 'poison': for (let i = 0; i < 5; i++) tom(a, t + (i * d) / 5, 200 + Math.random() * 120, 520, 'sine', d / 6, 0.09); break
    case 'steel': tom(a, t, 1900, 1500, 'square', d * 0.7, 0.05); tom(a, t, 2710, 2100, 'triangle', d, 0.06); break
    default: tom(a, t, 220, 90, 'square', d * 0.5, 0.06)
  }
  const b = t + (grande ? 0.8 : 0.45) / ritmo
  tom(a, b, 200, 42, 'square', 0.18, 0.13); chiado(a, b, 2400, 200, 'lowpass', grande ? 0.7 : 0.2, 0.34)
}
export function somPoder(t: TipoMec, fase: 'prepara' | 'revela') {
  const a = pronto()
  if (!a) return
  const x = a.currentTime
  if (fase === 'revela') { chiado(a, x, 3200, 120, 'lowpass', 0.9, 0.4); tom(a, x, t === 'dina' ? 90 : 300, 30, 'square', 0.5, 0.12); for (let i = 0; i < 4; i++) tom(a, x + i * 0.06, [784, 988, 1175, 1568][i]!, [784, 988, 1175, 1568][i]!, 'triangle', 0.4, 0.05); return }
  if (t === 'dina') { tom(a, x, 45, 120, 'sawtooth', 1.5, 0.14); chiado(a, x, 90, 500, 'lowpass', 1.5, 0.4) } else { tom(a, x, 180, t === 'z' ? 1400 : 1100, 'sawtooth', 1.4, 0.05); tom(a, x, 360, 2200, 'triangle', 1.4, 0.06); if (t === 'tera') for (let i = 0; i < 10; i++) tom(a, x + i * 0.13, 1600 + ((i * 7) % 5) * 260, 1500, 'triangle', 0.2, 0.05) }
}
/** O botão da ficha toca sempre; na batalha, só com os efeitos ligados. */
export function gritar(id: number, url = grito(id), sempre = false) {
  if (!sempre && !(liberado && lojaSom.ler().efeitos)) return
  const a = new Audio(url)
  a.volume = 0.32
  void a.play().catch(() => { /* navegador sem suporte a OGG */ })
}
