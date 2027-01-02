import type { Tipo } from '../dominio/dados'
import type { TipoMec } from '../dominio/mecanicas'
import { bola, type Ctx } from './cenarios'

/**
 * Animações dos golpes e das transformações, em 320 x 190 pixels.
 * O estilo sai do nome do golpe (raio, esfera, corte, mordida, soco) e, se não houver, do tipo.
 */
export const W = 320
export const H = 190
type Lado = 0 | 1
const ONDE: [[number, number], [number, number]] = [[77, 132], [243, 64]]
const PE: [[number, number], [number, number]] = [[77, 178], [243, 97]]
/** Escuro, médio, claro */
export const COR: Record<Tipo, [string, string, string]> = {
  normal: ['#8d8799', '#d8d2e6', '#ffffff'], fighting: ['#a32d22', '#f0693f', '#ffd9a0'], flying: ['#5f86dd', '#a9c6ff', '#ffffff'], poison: ['#6d2396', '#c05be8', '#f2b8ff'], ground: ['#7a4e22', '#d09a4c', '#f6dd9a'], rock: ['#5f4e2c', '#a98d56', '#e0cb95'],
  bug: ['#4f7a12', '#a5d32f', '#ecff8f'], ghost: ['#2d1d66', '#7a55d8', '#d0b6ff'], steel: ['#65748f', '#b9c6dd', '#ffffff'], fire: ['#d8321c', '#ff8a2b', '#ffe56b'], water: ['#1c56c8', '#4aa4ff', '#c4f0ff'], grass: ['#1f8a42', '#58d266', '#d4ff9a'],
  electric: ['#e0a100', '#ffe23d', '#ffffff'], psychic: ['#c22a78', '#ff73b4', '#ffd6ec'], ice: ['#3a9fd0', '#93e8fa', '#ffffff'], dragon: ['#3b2bd0', '#7c6bff', '#9ff5ff'], dark: ['#120a1c', '#54406b', '#b08fd6'], fairy: ['#e066ac', '#ffaddd', '#ffffff'],
}
export type Estilo = 'raio' | 'esfera' | 'corte' | 'mordida' | 'soco' | 'contato' | 'tipo'
export function estiloDe(nome: string, fisico: boolean): Estilo {
  if (/beam|cannon|ray\b|laser|gun|pump|burst|breath|blast/i.test(nome) && !fisico) return 'raio'
  if (/ball|sphere|bomb|pulse|orb|focus/i.test(nome)) return 'esfera'
  if (/claw|slash|cut|blade|scissor|razor|sword|edge|wing|air s/i.test(nome)) return 'corte'
  if (/fang|bite|crunch|jaw/i.test(nome)) return 'mordida'
  if (/punch|fist|kick|chop|combat|hammer|arm/i.test(nome)) return 'soco'
  return fisico && !/quake|throw|slide|tomb|leaf|seed|needle|missile|shard|stone|rock|earth|bone|gunk|petal|icicle/i.test(nome) ? 'contato' : 'tipo'
}
interface Grao { x: number; y: number; vx: number; vy: number; g: number; n: number; v: number; cores: string[]; s: number; f: 'q' | 'folha' | 'estrela' | 'bolha' | 'caco' }
interface Ato { de: number; dur: number; f: (p: number, dt: number) => void }
export interface Golpe { lado: Lado; tipo: Tipo; fisico: boolean; dano: boolean; nome: string; alvo: 'eu' | 'outro'; especial?: 'z' | 'max'; rapido?: boolean }

export class Efeitos {
  private c: Ctx
  private graos: Grao[] = []
  private atos: Ato[] = []
  private agora = 0
  /** Escurece o cenário atrás dos Pokémon, de 0 a 1, com esta cor */
  sombra = 0
  corSombra = '#05020d'
  /** Pedidos que a tela atende: tremer e clarear */
  aoTremer: (forca: number) => void = () => {}
  constructor(c: Ctx) { this.c = c }
  get ocioso() { return !this.atos.length && !this.graos.length }
  limpar() { this.atos = []; this.graos = []; this.sombra = 0 }

  /* ---------- Peças ---------- */
  private ato(de: number, dur: number, f: Ato['f']) { this.atos.push({ de: this.agora + de, dur, f }) }
  private uma(de: number, f: () => void) { let foi = false; this.ato(de, 0.02, () => { if (!foi) { foi = true; f() } }) }
  private px(cor: string, x: number, y: number, w: number, h = w) { this.c.fillStyle = cor; this.c.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h)) }
  private solta(n: number, x: number, y: number, v: number, cores: string[], o: Partial<Grao> = {}, esp = 4) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, k = v * (0.35 + Math.random() * 0.65); this.graos.push({ x: x + (Math.random() - 0.5) * esp, y: y + (Math.random() - 0.5) * esp, vx: Math.cos(a) * k, vy: Math.sin(a) * k, g: 0, n: 0, v: 0.35 + Math.random() * 0.35, cores, s: 2 + Math.floor(Math.random() * 3), f: 'q', ...o }) }
  }
  private anel(de: number, dur: number, x: number, y: number, r0: number, r1: number, cor: string, esp = 2, ach = 1) {
    this.ato(de, dur, (p) => { const r = r0 + (r1 - r0) * p, n = Math.max(12, Math.round(r * 3.2)); for (let i = 0; i < n; i++) { if (p > 0.6 && (i + Math.round(p * 20)) % 3 === 0) continue; const a = (i / n) * 6.283; this.px(cor, x + Math.cos(a) * r, y + Math.sin(a) * r * ach, esp) } })
  }
  private zigue(x0: number, y0: number, x1: number, y1: number, cor: string, esp: number, amp: number) {
    const n = Math.max(5, Math.round(Math.hypot(x1 - x0, y1 - y0) / 11)); let ax = x0, ay = y0
    for (let i = 1; i <= n; i++) { const t = i / n, bx = x0 + (x1 - x0) * t + (i < n ? (Math.random() - 0.5) * amp : 0), by = y0 + (y1 - y0) * t + (i < n ? (Math.random() - 0.5) * amp * 0.5 : 0); this.risco(ax, ay, bx, by, cor, esp); ax = bx; ay = by }
  }
  private risco(x0: number, y0: number, x1: number, y1: number, cor: string, esp: number) { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1; for (let i = 0; i <= n; i++) this.px(cor, x0 + ((x1 - x0) * i) / n - esp / 2, y0 + ((y1 - y0) * i) / n - esp / 2, esp) }
  private escurece(de: number, dur: number, max: number, cor = '#05020d') { this.ato(de, dur, (p) => { this.corSombra = cor; this.sombra = Math.max(this.sombra, max * Math.min(1, p * 6, (1 - p) * 5)) }) }
  private estrela(x: number, y: number, r: number, cor: string, dentro: string) {
    for (const [k, q] of [[cor, r], [dentro, r * 0.55]] as const) for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.39, m = i % 2 ? q : q * 0.62; for (let j = 0; j < m; j++) { const s = Math.max(1, (1 - j / m) * q * 0.5); this.px(k, x + Math.cos(a) * j - s / 2, y + Math.sin(a) * j - s / 2, s) } }
  }
  private batida(de: number, x: number, y: number, k: [string, string, string], forca: number) {
    this.uma(de, () => { this.solta(Math.round(10 * forca), x, y, 110 * forca, [k[2], k[1], k[0]]); this.aoTremer(forca) })
    this.ato(de, 0.16, (p) => this.estrela(x, y, (12 + 12 * forca) * (0.5 + p * 0.5), k[1], '#ffffff'))
    this.anel(de, 0.3, x, y, 6, 26 + 14 * forca, k[2])
  }
  /** Assinatura de cada tipo no ponto de impacto. */
  private marca(de: number, x: number, y: number, tipo: Tipo, n: number) {
    const k = COR[tipo], cores = [k[2], k[1], k[0]]
    this.uma(de, () => {
      if (tipo === 'fire') this.solta(n * 2, x, y + 10, 46, ['#ffffff', k[2], k[1], k[0], '#4a1a18'], { g: -130, v: 0.6 }, 26)
      else if (tipo === 'water') this.solta(n * 2, x, y, 95, cores, { g: 260, f: 'bolha' }, 12)
      else if (tipo === 'grass' || tipo === 'bug') this.solta(n * 1.5, x, y, 80, cores, { g: 40, v: 0.8, f: 'folha' }, 18)
      else if (tipo === 'ice' || tipo === 'steel' || tipo === 'rock' || tipo === 'ground') this.solta(n * 1.5, x, y, 100, cores, { g: 250, v: 0.6, f: 'caco' }, 14)
      else if (tipo === 'fairy' || tipo === 'psychic') this.solta(n, x, y, 62, cores, { g: -18, v: 0.9, f: 'estrela' }, 34)
      else if (tipo === 'poison' || tipo === 'ghost' || tipo === 'dark') this.solta(n * 1.5, x, y + 6, 34, cores, { g: -62, v: 0.9, f: 'bolha' }, 32)
      else this.solta(n * 1.5, x, y, 105, cores)
    })
    if (tipo === 'electric') this.ato(de, 0.35, () => { for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28; this.zigue(x, y, x + Math.cos(a) * 34, y + Math.sin(a) * 28, i ? k[1] : '#ffffff', 1, 12) } })
    if (tipo === 'ice') this.ato(de, 0.5, (p) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283, r = Math.min(1, p * 4) * 19; this.risco(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r, p > 0.8 ? k[1] : '#ffffff', 2); for (const b of [-0.6, 0.6]) this.risco(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, x + Math.cos(a) * r * 0.6 + Math.cos(a + b) * 6, y + Math.sin(a) * r * 0.6 + Math.sin(a + b) * 6, k[1], 1) } })
  }

  /* ---------- Golpes ---------- */
  golpe(g: Golpe) {
    const o: Lado = g.lado ? 0 : 1, [x0, y0] = ONDE[g.lado], [x1, y1] = ONDE[o], k = COR[g.tipo], d = g.rapido ? 0.5 : 1
    if (!g.dano) { this.apoio(g.alvo === 'eu' ? g.lado : o, g.alvo === 'eu', g.tipo); return }
    if (g.especial) { this.forte(g); return }
    const estilo = estiloDe(g.nome, g.fisico), fim = 0.55 * d
    if (g.tipo === 'ghost' || g.tipo === 'dark' || g.tipo === 'psychic' || estilo === 'raio') this.escurece(0, 0.9 * d, 0.45)
    switch (estilo) {
      case 'contato': this.batida(0.2 * d, x1, y1, k, 1); this.marca(0.22 * d, x1, y1, g.tipo, 12); return
      case 'soco': for (let i = 0; i < 3; i++) this.batida((0.16 + i * 0.13) * d, x1 + [-14, 13, 0][i]!, y1 + [-10, 2, 8][i]!, k, i === 2 ? 1.1 : 0.55); this.marca(0.44 * d, x1, y1, g.tipo, 12); return
      case 'corte':
        for (let i = 0; i < 3; i++) this.ato((0.18 + i * 0.1) * d, 0.28, (p) => { const q = Math.min(1, p * 2.4), a = Math.max(0, p * 2 - 1), dx = (i - 1) * 13, s = i % 2 ? -1 : 1; for (let t = a; t < q; t += 0.015) { const e = 5 * Math.sin(t * 3.14) + 1; this.px(k[1], x1 + dx + s * (28 - t * 56) - e / 2, y1 - 30 + t * 60 - e / 2, e); this.px('#ffffff', x1 + dx + s * (28 - t * 56), y1 - 30 + t * 60, Math.max(1, e / 2)) } })
        this.uma(0.3 * d, () => this.aoTremer(0.7)); this.marca(0.34 * d, x1, y1, g.tipo, 12); return
      case 'mordida':
        this.ato(0.1, 0.5 * d, (p) => { const f = p < 0.45 ? 34 * (1 - p / 0.45) : 0; if (p > 0.85) return; for (const s of [-1, 1]) for (let i = -3; i <= 3; i++) { const a = 15 - Math.abs(i) * 2; for (let j = 0; j < a; j++) { const m = (1 - j / a) * 5; this.px(j < 3 ? k[1] : '#ffffff', x1 + i * 9 - m / 2, y1 + s * (f + 13 - j) - (s < 0 ? 1 : 0), m, 1) } } })
        this.batida(0.33 * d, x1, y1, k, 0.9); this.marca(0.36 * d, x1, y1, g.tipo, 14); return
      case 'esfera':
        this.ato(0, 0.34 * d, (p) => { const r = 3 + p * 9; if (Math.random() < 0.8) { const a = Math.random() * 6.28; this.graos.push({ x: x0 + Math.cos(a) * 30, y: y0 + Math.sin(a) * 30, vx: -Math.cos(a) * 130, vy: -Math.sin(a) * 130, g: 0, n: 0, v: 0.2, cores: [k[2], k[1]], s: 2, f: 'q' }) } this.esfera(x0, y0, r, k, p) })
        this.ato(0.34 * d, 0.24 * d, (p) => { const x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p - Math.sin(p * 3.14) * 14; this.solta(2, x, y, 20, [k[1], k[0]], { v: 0.25 }); this.esfera(x, y, 12, k, p) })
        this.batida(0.58 * d, x1, y1, k, 1.1); this.marca(0.6 * d, x1, y1, g.tipo, 16); return
      case 'raio': this.feixe(0.1, 0.62 * d, x0, y0, x1, y1, k, 9, g.tipo); this.batida(0.3 * d, x1, y1, k, 0.9); this.marca(0.45 * d, x1, y1, g.tipo, 16); return
    }
    /* Pelo tipo */
    const voa = (n: number, f: Grao['f'], amp: number, s = 3) => { for (let i = 0; i < n; i++) this.ato(i * 0.02 * d, 0.38 * d, (p) => { const q = p * p * (3 - 2 * p), a = Math.sin(p * 9 + i * 2) * amp * (1 - p); this.forma(f, x0 + (x1 - x0) * q + a * 0.5, y0 + (y1 - y0) * q + a, s, k[(i + Math.round(p * 6)) % 3]!, p * 9 + i) }) }
    switch (g.tipo) {
      case 'fire': this.ato(0, 0.55 * d, (p) => { for (let i = 0; i < 9; i++) { const t = Math.random(), e = 6 + t * 30; if (t < p * 2.6) this.graos.push({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t + (Math.random() - 0.5) * e, vx: (x1 - x0) * 0.5, vy: (y1 - y0) * 0.5 - 18, g: -50, n: 0, v: 0.28, cores: ['#ffffff', k[2], k[1], k[0]], s: 5 + Math.round(t * 8), f: 'q' }) } }); break
      case 'water': for (let i = 0; i < 26; i++) this.ato(i * 0.014 * d, 0.34 * d, (p) => { const q = p, arco = Math.sin(p * 3.14) * 26; this.forma('bolha', x0 + (x1 - x0) * q, y0 + (y1 - y0) * q - arco + Math.sin(i * 2) * 5, 3 + (i % 3), k[(i % 2) + 1]!, 0) }); break
      case 'electric': for (const t of [0.05, 0.25, 0.42]) { this.ato(t * d, 0.13, () => { const x = x1 + (t - 0.25) * 60; this.zigue(x + 20, -4, x1, y1 + 14, k[1], 4, 30); this.zigue(x + 20, -4, x1, y1 + 14, '#ffffff', 2, 26) }); this.uma(t * d, () => this.aoTremer(0.5)) } break
      case 'grass': voa(30, 'folha', 30, 7); break
      case 'bug': voa(34, 'q', 24, 4); break
      case 'ice': voa(22, 'caco', 14, 8); break
      case 'poison': voa(22, 'bolha', 26, 6); break
      case 'fairy': voa(22, 'estrela', 32, 5); break
      case 'steel': voa(18, 'caco', 9, 9); break
      case 'rock': for (let i = 0; i < 9; i++) this.ato((i * 0.05) * d, 0.26 * d, (p) => { const s = 7 + (i % 4) * 2, x = x1 + (((i * 37) % 61) - 30); this.pedra(x, p * p * (y1 + 26 + (i % 3) * 4) - 8, s, k) }); this.uma(0.3 * d, () => this.aoTremer(1)); break
      case 'ground': this.uma(0.05, () => this.aoTremer(1.3)); this.ato(0.05, 0.5 * d, () => { if (Math.random() < 0.7) this.solta(2, x1 + (Math.random() - 0.5) * 70, PE[o][1], 12, [k[2], k[1], k[0]], { vy: -120 - Math.random() * 90, g: 330, v: 0.6, s: 4, f: 'caco' }) }); this.anel(0.05, 0.5 * d, PE[o][0], PE[o][1], 10, 74, k[1], 3, 0.25); break
      case 'flying': for (let i = 0; i < 5; i++) this.ato(i * 0.06 * d, 0.36 * d, (p) => { const x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p + Math.sin(i * 2) * 12; for (let a = -1.1; a < 1.1; a += 0.09) this.px(Math.abs(a) < 0.6 ? '#ffffff' : k[1], x + Math.cos(a) * 15 * (g.lado ? -1 : 1), y + Math.sin(a) * 15, 2) }); break
      case 'psychic': for (let i = 0; i < 5; i++) this.anel(i * 0.09 * d, 0.34 * d, x1, y1, 46, 5, k[i % 3]!, 2); break
      case 'ghost': case 'dark': for (let i = 0; i < 7; i++) this.ato(0, 0.5 * d, (p) => { const a = (i / 7) * 6.28 + p * 6, r = 48 * (1 - p); this.esfera(x1 + Math.cos(a) * r, y1 + Math.sin(a) * r * 0.8, 4 + p * 3, k, p) }); break
      case 'dragon': this.feixe(0.05, 0.5 * d, x0, y0, x1, y1, k, 5, 'dragon'); break
      case 'fighting': for (let i = 0; i < 4; i++) this.batida((0.1 + i * 0.1) * d, x1 + Math.cos(i * 2) * 16, y1 + Math.sin(i * 2) * 14, k, 0.6); break
      default: for (let i = 0; i < 4; i++) this.ato(i * 0.08 * d, 0.34 * d, (p) => { const x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p, r = 7 + p * 12; for (let a = 0; a < 6.28; a += 0.2) this.px(i % 2 ? '#ffffff' : k[1], x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r, 2) })
    }
    this.batida(fim, x1, y1, k, 0.9); this.marca(fim, x1, y1, g.tipo, 16)
  }
  /** Golpe Z e golpe Max: coluna de energia, feixe largo e explosão. */
  private forte(g: Golpe) {
    const o: Lado = g.lado ? 0 : 1, [x0, y0] = ONDE[g.lado], [x1, y1] = ONDE[o], k = COR[g.tipo], max = g.especial === 'max'
    this.escurece(0, 1.75, 0.72, max ? '#25040f' : '#05020d')
    this.ato(0, 0.6, (p) => { for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28, r = 70; this.graos.push({ x: x0 + Math.cos(a) * r, y: y0 + Math.sin(a) * r, vx: -Math.cos(a) * 190, vy: -Math.sin(a) * 190, g: 0, n: 0, v: 0.34, cores: [k[2], k[1]], s: 3, f: 'q' }) } this.esfera(x0, y0 - 8, 4 + p * 15, k, p) })
    for (let i = 0; i < 3; i++) this.anel(i * 0.18, 0.3, x0, y0, 52, 8, k[i % 3]!, 2)
    if (max && ['ground', 'rock', 'ice', 'grass', 'steel'].includes(g.tipo)) for (let i = 0; i < 9; i++) this.ato(0.62 + i * 0.05, 0.9 - i * 0.05, (p) => { const q = Math.min(1, p * 5), a = (30 + ((i * 17) % 26)) * q, x = x1 - 44 + i * 11; for (let j = 0; j < a; j++) { const m = Math.min(1, j / 9) * 6; this.px(k[1], x - m, PE[o][1] + 8 - a + j, m * 2, 1); this.px(k[2], x - m, PE[o][1] + 8 - a + j, m, 1); this.px(k[0], x + m - 1, PE[o][1] + 8 - a + j, 1, 1) } })
    else this.feixe(0.6, 0.7, x0, y0, x1, y1, k, max ? 20 : 16, g.tipo)
    for (let i = 0; i < 4; i++) { const t = 0.72 + i * 0.16; this.batida(t, x1 + [0, -20, 18, 0][i]!, y1 + [0, 10, -12, 0][i]!, k, i === 3 ? 1.9 : 1); this.marca(t, x1, y1, g.tipo, 12) }
    for (let i = 0; i < 3; i++) this.anel(1.2 + i * 0.07, 0.5, x1, y1, 10, 120 - i * 20, i % 2 ? '#ffffff' : k[1], 3)
  }
  private feixe(de: number, dur: number, x0: number, y0: number, x1: number, y1: number, k: [string, string, string], esp: number, tipo: Tipo) {
    this.ato(de, dur, (p) => {
      const q = Math.min(1, p * 4), e = esp * (p > 0.8 ? (1 - p) * 5 : 1) * (0.85 + Math.random() * 0.3), n = 60
      for (const [cor, m] of [[k[0], 1.5], [k[1], 1], ['#ffffff', 0.45]] as const) for (let i = 0; i <= n * q; i++) { const t = i / n, o = tipo === 'dragon' ? Math.sin(t * 16 + p * 20) * 9 * (cor === '#ffffff' ? 0 : cor === k[0] ? 1 : -1) : Math.sin(t * 22 - p * 34) * 1.5, s = Math.max(1, e * m * (0.7 + t * 0.5)); this.px(cor, x0 + (x1 - x0) * t - s / 2, y0 + (y1 - y0) * t + o - s / 2, s) }
      if (q === 1) this.solta(2, x1, y1, 90, [k[2], k[1]], { v: 0.3 })
    })
  }
  private esfera(x: number, y: number, r: number, k: [string, string, string], p: number) { bola(this.c, k[0], x, y, r + (Math.round(p * 20) % 2)); bola(this.c, k[1], x, y, r * 0.78); bola(this.c, k[2], x - r * 0.2, y - r * 0.25, r * 0.42); this.px('#ffffff', x - r * 0.35, y - r * 0.45, Math.max(1, r * 0.2)) }
  private pedra(x: number, y: number, s: number, k: [string, string, string]) { bola(this.c, k[0], x, y, s, s * 0.85); bola(this.c, k[1], x - 1, y - 1, s * 0.76, s * 0.6); this.px(k[2], x - s * 0.5, y - s * 0.5, s * 0.5, 2); this.px(k[0], x + 1, y, 2, s * 0.4) }
  private apoio(l: Lado, proprio: boolean, tipo: Tipo) {
    const [x, y] = ONDE[l], k = COR[tipo], pe = PE[l][1]
    for (let i = 0; i < 3; i++) this.anel(i * 0.13, 0.45, x, proprio ? pe - i * 16 : y, proprio ? 44 : 8, proprio ? 30 : 46, k[(i % 2) + 1]!, 2, proprio ? 0.28 : 1)
    this.ato(0, 0.6, () => { if (Math.random() < 0.6) this.graos.push({ x: x + (Math.random() - 0.5) * 74, y: proprio ? pe : y - 34, vx: 0, vy: proprio ? -85 : 62, g: 0, n: 0, v: 0.65, cores: [k[2], k[1], k[0]], s: 3, f: tipo === 'fairy' || proprio ? 'estrela' : 'bolha' }) })
  }

  /* ---------- Transformações: `preparar` cobre o Pokémon, `revelar` mostra a forma nova ---------- */
  preparar(l: Lado, t: TipoMec, tipo: Tipo | null) {
    const [x, y] = ONDE[l], pe = PE[l][1], k = COR[tipo ?? 'dragon']
    this.escurece(0, 1.7, 0.75, t === 'dina' ? '#2b0413' : '#05020d')
    if (t === 'mega') {
      const arco = ['#ff5f9e', '#ffb84a', '#fff06a', '#5dea9a', '#5ab4ff', '#b06bff']
      this.ato(0, 1.45, (p) => { for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28, r = 88; this.graos.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * 0.8, vx: -Math.cos(a) * 210 - Math.sin(a) * 90, vy: -Math.sin(a) * 170 + Math.cos(a) * 90, g: 0, n: 0, v: 0.38, cores: ['#ffffff', arco[Math.floor(Math.random() * 6)]!], s: 3, f: 'q' }) }
        const r = 54 * Math.min(1, Math.max(0, p - 0.2) * 1.5); if (r > 2) { arco.forEach((cor, i) => { const q = r - i * (r / 8); bola(this.c, cor, x + Math.sin(p * 20 + i) * 2, y, q, q * 0.95) }); bola(this.c, '#ffffff', x - r * 0.2, y - r * 0.2, r * 0.26 + p * 6); for (let i = 0; i < 6; i++) { const a = p * 9 + i, m = r * (0.5 + ((i * 7) % 5) / 10); this.risco(x + Math.cos(a) * m, y + Math.sin(a) * m, x + Math.cos(a + 0.5) * m * 1.1, y + Math.sin(a + 0.5) * m * 1.1, '#ffffff', 1) } } })
    } else if (t === 'tera') {
      this.ato(0, 1.5, (p) => { for (let i = 0; i < 9; i++) { const q = Math.min(1, Math.max(0, p * 2.2 - Math.abs(i - 4) * 0.16)), a = (96 - Math.abs(i - 4) * 15) * q, cx = x - 48 + i * 12; for (let j = 0; j < a; j++) { const m = Math.min(1, j / 13) * 7; this.px(k[1], cx - m, pe + 6 - a + j, m * 2, 1); this.px(k[2], cx - m, pe + 6 - a + j, m * 0.8, 1); this.px(k[0], cx + m - 2, pe + 6 - a + j, 2, 1) } if (q === 1 && Math.sin(p * 30 + i * 2) > 0.7) this.forma('estrela', cx, pe - a * 0.7, 5, '#ffffff', 0) } if (Math.random() < 0.5) this.solta(1, x + (Math.random() - 0.5) * 100, pe, 8, ['#ffffff', k[2]], { vy: -95, v: 0.8, f: 'estrela' }) })
    } else if (t === 'dina') {
      this.ato(0, 1.6, (p) => { for (let i = 0; i < 9; i++) { const a = p * 2.4 + i * 0.7, r = 62; bola(this.c, i % 2 ? '#a3103f' : '#5d0828', x + Math.cos(a) * r, (l ? 6 : 52) + Math.sin(a) * 8, 15 * Math.min(1, p * 3), 7 * Math.min(1, p * 3)) } if (Math.random() < 0.22) this.zigue(x + (Math.random() - 0.5) * 90, l ? 6 : 52, x + (Math.random() - 0.5) * 40, pe, '#ff6a9a', 2, 24)
        for (let i = 0; i < 2; i++) this.graos.push({ x: x + (Math.random() - 0.5) * 84, y: pe, vx: 0, vy: -120, g: 0, n: 0, v: 0.7, cores: ['#ffd0e0', '#ff4a80', '#a3103f'], s: 3, f: 'q' }) })
      for (const q of [0.5, 0.9, 1.25]) this.uma(q, () => this.aoTremer(0.9))
    } else {
      this.ato(0, 1.4, (p) => { for (let i = 0; i < 3; i++) { const r = 20 + i * 15 + Math.sin(p * 12 + i) * 4, a = p * 4 * (i % 2 ? -1 : 1); for (let j = 0; j < 4; j++) { const b = a + (j * 3.1416) / 2; this.risco(x + Math.cos(b) * r, y + Math.sin(b) * r, x + Math.cos(b + 1.5708) * r, y + Math.sin(b + 1.5708) * r, ['#ffffff', '#ffe56b', '#ffae2b'][i]!, 2) } } for (let i = 0; i < 2; i++) this.graos.push({ x: x + (Math.random() - 0.5) * 80, y: pe + 4, vx: 0, vy: -170, g: 0, n: 0, v: 0.6, cores: ['#ffffff', '#ffe56b', '#ff9a2b'], s: 3, f: 'q' }) })
    }
  }
  revelar(l: Lado, t: TipoMec, tipo: Tipo | null) {
    const [x, y] = ONDE[l], k = COR[tipo ?? 'dragon'], cores = t === 'mega' ? ['#ffffff', '#ff8be0', '#8fe6ff', '#b06bff'] : t === 'dina' ? ['#ffd0e0', '#ff2f6d', '#7a0c33'] : t === 'z' ? ['#ffffff', '#ffe56b', '#ff9a2b'] : ['#ffffff', k[2], k[1], k[0]]
    this.uma(0, () => { this.solta(t === 'z' ? 22 : 46, x, y, 190, cores, { v: 0.8, g: t === 'tera' ? 190 : 0, f: t === 'tera' ? 'caco' : t === 'mega' ? 'estrela' : 'q', s: 4 }, 30); this.aoTremer(t === 'dina' ? 1.8 : 1) })
    for (let i = 0; i < 3; i++) this.anel(i * 0.09, 0.55, x, t === 'dina' ? PE[l][1] : y, 8, 110, cores[i % cores.length]!, 3, t === 'dina' ? 0.3 : 1)
  }
  /** Clarão de quando o Pokémon entra em campo. */
  entrada(l: Lado) {
    const [x, y] = ONDE[l]
    this.ato(0, 0.34, (p) => { bola(this.c, '#ffffff', x, y + 10, 34 * (1 - p), 40 * (1 - p)) })
    this.uma(0.04, () => this.solta(22, x, y + 14, 130, ['#ffffff', '#d9c6ff', '#8b4dff'], { f: 'estrela', v: 0.6 }, 20)); this.anel(0.05, 0.4, PE[l][0], PE[l][1], 10, 66, '#ffffff', 2, 0.26)
  }
  cura(l: Lado) { const [x] = ONDE[l]; this.ato(0, 0.5, () => { if (Math.random() < 0.6) this.graos.push({ x: x + (Math.random() - 0.5) * 66, y: PE[l][1], vx: 0, vy: -90, g: 0, n: 0, v: 0.7, cores: ['#ffffff', '#9dffc4', '#3ecf7a'], s: 4, f: 'estrela' }) }) }

  private forma(f: Grao['f'], x: number, y: number, s: number, cor: string, r: number) {
    if (f === 'folha') { const a = Math.sin(r) * s; this.px(cor, x - a, y, Math.abs(a) * 2 + 1, 2); this.px(cor, x - a / 2, y - 1, Math.abs(a) + 1, 1) }
    else if (f === 'estrela') { this.px(cor, x - s, y, s * 2 + 1, 1); this.px(cor, x, y - s, 1, s * 2 + 1); this.px(cor, x - 1, y - 1, 3) }
    else if (f === 'bolha') { bola(this.c, cor, x, y, s); if (s > 2) this.px('#ffffff', x - s / 2, y - s / 2, 1) }
    else if (f === 'caco') { for (let i = 0; i < s; i++) this.px(i < s / 2 ? '#ffffff' : cor, x - i / 2, y - s + i * 2, i + 1, 2) }
    else this.px(cor, x - s / 2, y - s / 2, s)
  }
  quadro(dt: number) {
    this.c.clearRect(0, 0, W, H); this.sombra = 0
    /* Passos curtos, para não pular nada quando o aparelho engasga */
    this.agora += dt
    for (const a of this.atos) { const p = (this.agora - a.de) / a.dur; if (p >= 0 && p < 1) a.f(p, dt); else if (p >= 1 && a.dur === 0.02) a.f(1, dt) }
    this.atos = this.atos.filter((a) => this.agora < a.de + a.dur)
    this.graos = this.graos.filter((g) => (g.n += dt) < g.v).slice(-500)
    for (const g of this.graos) { g.vy += g.g * dt; g.x += g.vx * dt; g.y += g.vy * dt; const q = g.n / g.v; this.forma(g.f, g.x, g.y, Math.max(1, Math.round(g.s * (1 - q * 0.7))), g.cores[Math.min(g.cores.length - 1, Math.floor(q * g.cores.length))]!, g.n * 12 + g.x) }
  }
}
