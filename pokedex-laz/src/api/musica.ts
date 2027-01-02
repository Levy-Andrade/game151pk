/**
 * Trilha original no estilo dos portáteis antigos: duas vozes quadradas, baixo triangular e ruído.
 * Composta para este projeto; nenhuma melodia dos jogos é usada.
 * Notas: `nota:duração`, em semicolcheias. `-` é pausa. Cada compasso soma 16.
 */
export type Musica = 'menu' | 'batalha' | 'duelo' | 'vitoria'
interface Faixa { bpm: number; volta: boolean; acordes: string; voz: string[]; baixo: 'pulsa' | 'anda' | 'calmo'; bateria: 'forte' | 'leve' | 'nada'; arpejo: number }
export const FAIXAS: Record<Musica, Faixa> = {
  menu: {
    bpm: 104, volta: true, baixo: 'calmo', bateria: 'leve', arpejo: 2, acordes: 'C Am F G Em Am F G C Am Dm G F G C C',
    voz: ['e5:4 g5:4 c6:6 b5:2', 'a5:8 e5:4 c5:4', 'f5:4 a5:4 c6:4 a5:4', 'g5:12 -:4', 'g5:4 b5:4 e6:6 d6:2', 'c6:8 a5:4 e5:4', 'f5:4 g5:4 a5:4 c6:4', 'b5:8 d5:4 g5:4', 'e5:2 g5:2 c6:4 e6:4 d6:2 c6:2', 'a5:6 c6:2 e6:8', 'd6:4 a5:4 f5:4 a5:4', 'b5:4 g5:4 d5:8', 'a5:4 c6:4 f6:6 e6:2', 'd6:4 b5:4 g5:4 b5:4', 'c6:12 g5:4', 'c5:8 -:8'],
  },
  batalha: {
    bpm: 168, volta: true, baixo: 'pulsa', bateria: 'forte', arpejo: 1, acordes: 'Am Am F G Am Am Dm E F G C Am F G E E',
    voz: ['a4:2 c5:2 e5:4 d5:2 c5:2 b4:2 c5:2', 'a4:4 e5:2 a5:2 g5:4 e5:4', 'f5:4 e5:2 c5:2 a4:4 c5:4', 'd5:4 b4:2 d5:2 g5:6 -:2', 'a4:2 c5:2 e5:4 d5:2 c5:2 b4:2 c5:2', 'e5:4 a5:4 b5:4 c6:4', 'd6:4 a5:4 f5:4 a5:4', 'g#5:6 b5:2 e5:4 g#5:4', 'a5:6 c6:2 a5:4 f5:4', 'b5:6 d6:2 b5:4 g5:4', 'c6:4 g5:4 e5:4 g5:4', 'a5:8 e5:4 c5:4', 'f5:2 a5:2 c6:4 a5:2 f5:2 c5:4', 'g5:2 b5:2 d6:4 b5:2 g5:2 d5:4', 'e5:4 g#5:4 b5:4 d6:4', 'e6:8 -:2 b5:2 g#5:2 e5:2'],
  },
  duelo: {
    bpm: 182, volta: true, baixo: 'anda', bateria: 'forte', arpejo: 1, acordes: 'Em C D Bm Em C Am B Em Em C D Am Em C B',
    voz: ['e5:3 g5:3 b5:4 a5:2 g5:4', 'c6:6 b5:2 g5:4 e5:4', 'd5:3 f#5:3 a5:4 b5:2 a5:4', 'f#5:8 d5:4 b4:4', 'e5:3 g5:3 b5:4 e6:6', 'e6:4 c6:4 g5:4 c6:4', 'a5:4 c6:4 e6:4 c6:4', 'b5:6 d#6:2 f#6:8', 'e6:2 b5:2 g5:2 b5:2 e6:4 g6:4', 'f#6:3 e6:3 d6:2 b5:8', 'c6:2 e6:2 g6:4 e6:4 c6:4', 'd6:2 f#6:2 a6:4 f#6:4 d6:4', 'c6:4 a5:4 e5:4 a5:4', 'b5:4 g5:4 e5:4 g5:4', 'c6:4 e6:4 g6:4 e6:4', 'd#6:4 f#6:4 b5:6 -:2'],
  },
  vitoria: {
    bpm: 150, volta: false, baixo: 'calmo', bateria: 'leve', arpejo: 2, acordes: 'C F G C',
    voz: ['g4:2 c5:2 e5:2 g5:4 e5:2 g5:4', 'a5:4 c6:2 a5:2 f6:8', 'd6:3 b5:3 g5:2 b5:4 d6:4', 'e6:4 c6:4 c6:8'],
  },
}
const SEMI: Record<string, number> = { c: 0, 'c#': 1, d: 2, 'd#': 3, e: 4, f: 5, 'f#': 6, g: 7, 'g#': 8, a: 9, 'a#': 10, b: 11 }
/** Número da nota, como no MIDI; null é pausa. */
export function altura(n: string): number | null { if (n === '-') return null; const m = /^([a-g]#?)(\d)$/.exec(n); if (!m) throw new Error(`nota ${n}`); return SEMI[m[1]!]! + 12 * (Number(m[2]) + 1) }
export function acorde(a: string): number[] { const menor = a.endsWith('m'), r = SEMI[a.replace('m', '').toLowerCase()]!; return [r, r + (menor ? 3 : 4), r + 7] }
export interface Nota { em: number; dur: number; n: number; v: 'voz' | 'arpejo' | 'baixo' | 'bumbo' | 'caixa' | 'prato' }
/** A música inteira em semicolcheias: fácil de testar e de agendar. */
export function partitura(m: Musica): { notas: Nota[]; total: number } {
  const f = FAIXAS[m], notas: Nota[] = [], ac = f.acordes.split(' ')
  ac.forEach((a, i) => {
    const t0 = i * 16, k = acorde(a), raiz = k[0]! + 36
    let t = t0
    for (const x of f.voz[i]!.split(' ')) { const [n, d] = x.split(':') as [string, string], p = altura(n); if (p !== null) notas.push({ em: t, dur: Number(d), n: p, v: 'voz' }); t += Number(d) }
    for (let j = 0; j < 16; j += f.arpejo) notas.push({ em: t0 + j, dur: f.arpejo, n: 60 + k[[0, 1, 2, 1][(j / f.arpejo) % 4]!]!, v: 'arpejo' })
    if (f.baixo === 'pulsa') for (let j = 0; j < 16; j += 2) notas.push({ em: t0 + j, dur: 2, n: raiz + (j % 4 ? 12 : 0), v: 'baixo' })
    else if (f.baixo === 'anda') [0, 0, 12, 0, 7, 0, 12, 7].forEach((q, j) => notas.push({ em: t0 + j * 2, dur: 2, n: raiz + q, v: 'baixo' }))
    else for (const [j, q] of [[0, 0], [6, 7], [8, 12], [14, 7]] as const) notas.push({ em: t0 + j, dur: j % 8 ? 2 : 5, n: raiz + q, v: 'baixo' })
    if (f.bateria !== 'nada') for (let j = 0; j < 16; j += 2) { if (j === 0 || j === 8 || (f.bateria === 'forte' && (j === 6 || (j === 14 && i % 4 === 3)))) notas.push({ em: t0 + j, dur: 1, n: 0, v: 'bumbo' }); if (j === 4 || j === 12) { if (f.bateria === 'forte' || j === 12) notas.push({ em: t0 + j, dur: 1, n: 0, v: 'caixa' }) } if (f.bateria === 'forte' || j % 4 === 0) notas.push({ em: t0 + j, dur: 1, n: 0, v: 'prato' }) }
  })
  return { notas: notas.sort((a, b) => a.em - b.em), total: ac.length * 16 }
}

const hz = (n: number) => 440 * 2 ** ((n - 69) / 12)
const ondas = new WeakMap<BaseAudioContext, { q: PeriodicWave; f: PeriodicWave; r: AudioBuffer }>()
/** Onda quadrada com largura variável e ruído, guardados por contexto. */
export function timbres(a: BaseAudioContext) {
  let o = ondas.get(a)
  if (!o) {
    const pulso = (l: number) => { const n = 24, re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++) { re[i] = (2 / (i * Math.PI)) * Math.sin(i * Math.PI * l) } return a.createPeriodicWave(re, im) }
    const r = a.createBuffer(1, a.sampleRate, a.sampleRate), d = r.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    o = { q: pulso(0.5), f: pulso(0.25), r }; ondas.set(a, o)
  }
  return o
}
export function tocarNota(a: BaseAudioContext, saida: AudioNode, x: Nota, t: number, semi: number) {
  const k = timbres(a), g = a.createGain(), d = x.dur * semi
  g.connect(saida)
  if (x.v === 'bumbo' || x.v === 'caixa' || x.v === 'prato') {
    const dur = x.v === 'prato' ? 0.035 : x.v === 'caixa' ? 0.11 : 0.12
    g.gain.setValueAtTime(x.v === 'bumbo' ? 0.5 : x.v === 'caixa' ? 0.2 : 0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur)
    if (x.v === 'bumbo') { const o = a.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.1); o.connect(g); o.start(t); o.stop(t + dur) } else { const s = a.createBufferSource(), f = a.createBiquadFilter(); s.buffer = k.r; f.type = 'highpass'; f.frequency.value = x.v === 'prato' ? 7000 : 1500; s.connect(f).connect(g); s.start(t, Math.random() * 0.5); s.stop(t + dur) }
    return
  }
  const o = a.createOscillator(), v = x.v === 'voz' ? 0.2 : x.v === 'baixo' ? 0.34 : 0.055, fim = t + d * (x.v === 'arpejo' ? 0.7 : 0.92)
  if (x.v === 'baixo') o.type = 'triangle'; else o.setPeriodicWave(x.v === 'voz' ? k.f : k.q)
  o.frequency.setValueAtTime(hz(x.n), t)
  /* Vibrato leve nas notas longas */
  if (x.v === 'voz' && d > 0.3) for (let q = 0.22; q < d; q += 0.05) o.frequency.linearRampToValueAtTime(hz(x.n + Math.sin(q * 34) * 0.16), t + q)
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.setTargetAtTime(v * 0.62, t + 0.03, 0.09); g.gain.setTargetAtTime(0.0001, fim, 0.018)
  o.connect(g); o.start(t); o.stop(fim + 0.12)
}

/** Toca em laço, agendando um pouco à frente para não falhar. */
export class Tocador {
  private a: AudioContext
  private saida: GainNode | null = null
  private relogio = 0
  tocando: Musica | null = null
  constructor(a: AudioContext) { this.a = a }
  parar(em = 0.25) { clearInterval(this.relogio); this.tocando = null; const s = this.saida; this.saida = null; if (s) { s.gain.setTargetAtTime(0, this.a.currentTime, em / 3); setTimeout(() => s.disconnect(), em * 1000 + 200) } }
  tocar(m: Musica, aoAcabar?: () => void) {
    if (this.tocando === m) return
    this.parar()
    const s = this.a.createGain(), { notas, total } = partitura(m), f = FAIXAS[m], semi = 60 / f.bpm / 4
    s.gain.value = m === 'menu' ? 0.2 : 0.26; s.connect(this.a.destination)
    this.saida = s; this.tocando = m
    const t0 = this.a.currentTime + 0.12; let i = 0, volta = 0
    const agenda = () => {
      const ate = this.a.currentTime + 0.5
      for (;;) {
        if (i >= notas.length) { if (!f.volta) { clearInterval(this.relogio); setTimeout(() => { if (this.saida === s) { this.tocando = null; aoAcabar?.() } }, Math.max(0, (t0 + total * semi - this.a.currentTime) * 1000)); return } i = 0; volta++ }
        const x = notas[i]!, t = t0 + (volta * total + x.em) * semi
        if (t > ate) return
        /* Aba parada por muito tempo: pula o que já passou */
        if (t >= this.a.currentTime - 0.05) tocarNota(this.a, s, x, t, semi)
        i++
      }
    }
    agenda(); this.relogio = window.setInterval(agenda, 120)
  }
}
