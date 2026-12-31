import type { Direcao, Piso } from '../dominio/areas'

/** Arte do mapa, toda desenhada em código em blocos de 16 por 16 pixels. */
export const T = 16
type C = CanvasRenderingContext2D
const r = (c: C, cor: string, x: number, y: number, w: number, h: number) => { c.fillStyle = cor; c.fillRect(x, y, w, h) }
const acaso = (x: number, y: number, n = 0) => { const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453; return v - Math.floor(v) }

const SOLO = '#b7a0e6', SOLO2 = '#a78ddd', CLARO = '#e9e0fa', CLARO2 = '#d6c8f2'

function solo(c: C, x: number, y: number, i: number, j: number) {
  r(c, SOLO, x, y, T, T)
  for (let k = 0; k < 3; k++) r(c, SOLO2, x + Math.floor(acaso(i, j, k) * 14), y + Math.floor(acaso(j, i, k) * 14), 2, 1)
}
export function pintar(c: C, mapa: Piso[][]) {
  mapa.forEach((linha, j) => linha.forEach((p, i) => {
    const x = i * T, y = j * T
    solo(c, x, y, i, j)
    if (p === 'trilha') {
      r(c, CLARO, x, y, T, T)
      for (let k = 0; k < 3; k++) r(c, CLARO2, x + Math.floor(acaso(i, j, k) * 13), y + Math.floor(acaso(j, i, k) * 14), 3, 1)
      if (mapa[j - 1]?.[i] && !['trilha', 'porta-centro', 'porta-ginasio'].includes(mapa[j - 1]![i]!)) r(c, CLARO2, x, y, T, 2)
      if (mapa[j + 1]?.[i] !== 'trilha') r(c, CLARO2, x, y + 14, T, 2)
    }
    if (p === 'grama') {
      r(c, '#2f9d6c', x, y, T, T)
      for (const [a, b] of [[1, 1], [9, 1], [5, 8], [13, 8], [-3, 8]] as const) {
        r(c, '#5dea9a', x + Math.max(0, a), y + b + 1, a < 0 ? 1 : 2, 5); r(c, '#43c884', x + Math.max(0, a + 2), y + b, 2, 6); if (a + 4 < 16) r(c, '#1d7450', x + Math.max(0, a + 4), y + b + 3, 2, 4)
      }
    }
    if (p === 'flor') for (const [a, b, cor] of [[2, 3, '#ffffff'], [9, 2, '#8b4dff'], [5, 10, '#5dea9a'], [11, 10, '#ffffff']] as const) { r(c, cor, x + a, y + b, 4, 1); r(c, cor, x + a + 1, y + b - 1, 2, 3); r(c, '#3a1f78', x + a + 1, y + b, 2, 1) }
    if (p === 'pedra') { r(c, '#5a4a7d', x + 1, y + 4, 14, 11); r(c, '#8b7ab3', x + 2, y + 3, 11, 8); r(c, '#b3a5d3', x + 3, y + 3, 6, 3); r(c, '#43345f', x + 3, y + 13, 11, 2) }
    if (p === 'agua') {
      r(c, '#4a45d6', x, y, T, T)
      if (mapa[j - 1]?.[i] !== 'agua') { r(c, '#8d73c9', x, y, T, 3); r(c, '#2f2a9c', x, y + 3, T, 2) }
      if (mapa[j]?.[i - 1] !== 'agua') r(c, '#8d73c9', x, y, 2, T)
      if (mapa[j]?.[i + 1] !== 'agua') r(c, '#8d73c9', x + 14, y, 2, T)
      if (mapa[j + 1]?.[i] !== 'agua') r(c, '#8d73c9', x, y + 14, T, 2)
    }
    if (p === 'arvore') {
      r(c, '#8069b8', x + 1, y + 13, 14, 3); r(c, '#2a1450', x + 6, y + 11, 4, 5)
      r(c, '#2b1560', x + 1, y + 2, 14, 10); r(c, '#2b1560', x + 3, y, 10, 13); r(c, '#48289a', x + 2, y + 2, 12, 7); r(c, '#48289a', x + 4, y + 1, 8, 10); r(c, '#6b43cf', x + 4, y + 2, 6, 3); r(c, '#6b43cf', x + 3, y + 4, 3, 2)
    }
  }))
  mapa.forEach((linha, j) => linha.forEach((p, i) => { if ((p === 'centro' || p === 'ginasio') && mapa[j - 1]?.[i] !== p && linha[i - 1] !== p) predio(c, i * T, j * T, p) }))
}
function predio(c: C, x: number, y: number, tipo: 'centro' | 'ginasio') {
  const g = tipo === 'ginasio'
  r(c, 'rgba(43,21,96,.35)', x + 2, y + 46, 80, 4)
  r(c, g ? '#241046' : '#5b2fb8', x, y + 2, 80, 24); r(c, g ? '#3a1f78' : '#8b4dff', x + 2, y, 76, 20)
  for (let i = 0; i < 7; i++) r(c, g ? '#4d2c9c' : '#a673ff', x + 4 + i * 11, y + 3, 7, 14)
  r(c, '#2a1450', x, y + 24, 80, 3)
  r(c, '#ffffff', x + 3, y + 27, 74, 21); r(c, '#d6c8f2', x + 3, y + 43, 74, 5)
  for (const a of [8, 58]) { r(c, '#2a1450', x + a, y + 30, 14, 10); r(c, g ? '#5dea9a' : '#8fb4ff', x + a + 1, y + 31, 12, 8); r(c, '#ffffff', x + a + 2, y + 32, 3, 3) }
  r(c, '#2a1450', x + 32, y + 29, 16, 19); r(c, g ? '#5dea9a' : '#8b4dff', x + 34, y + 31, 5, 17); r(c, g ? '#5dea9a' : '#8b4dff', x + 41, y + 31, 5, 17)
  r(c, '#ffffff', x + 32, y + 6, 16, 14)
  if (g) { r(c, '#241046', x + 39, y + 8, 2, 10); r(c, '#241046', x + 35, y + 11, 10, 2); r(c, '#241046', x + 37, y + 14, 6, 2) } else { r(c, '#5dea9a', x + 38, y + 8, 4, 10); r(c, '#5dea9a', x + 35, y + 11, 10, 4) }
}
export function brilhoAgua(c: C, mapa: Piso[][], t: number, x0: number, y0: number) {
  mapa.forEach((l, j) => l.forEach((p, i) => { if (p !== 'agua') return; const f = Math.floor(t / 420 + acaso(i, j) * 4) % 4; if (f < 2) r(c, '#8c8bff', i * T - x0 + 3 + f * 3, j * T - y0 + 7 + Math.floor(acaso(j, i) * 4), 5, 1) }))
}

export interface Roupa { cabelo: string; bone?: string; camisa: string; calca: string; pele: string }
export const JOGADOR: Roupa = { cabelo: '#1a0b33', bone: '#5dea9a', camisa: '#8b4dff', calca: '#1a0b33', pele: '#f1c8a4' }
export const ROUPAS: Roupa[] = [
  { cabelo: '#5b2a17', camisa: '#ffffff', calca: '#3a1f78', pele: '#e0aa80' }, { cabelo: '#17101f', bone: '#ffffff', camisa: '#2f9d6c', calca: '#2a1450', pele: '#8a5636' },
  { cabelo: '#e8d7ff', camisa: '#241046', calca: '#8b4dff', pele: '#f1c8a4' }, { cabelo: '#2a1450', bone: '#4a45d6', camisa: '#e9e0fa', calca: '#4a45d6', pele: '#b87c54' },
]
export function pessoa(c: C, x: number, y: number, olha: Direcao, quadro: number, v: Roupa, naGrama = false) {
  x = Math.round(x); y = Math.round(y) - 4
  const lado = olha === 'esquerda' || olha === 'direita', costas = olha === 'cima'
  r(c, 'rgba(43,21,96,.35)', x + 3, y + 18, 10, 2)
  const pe = quadro === 1 ? [0, -2] : quadro === 2 ? [-2, 0] : [0, 0]
  if (!naGrama) { r(c, v.calca, x + 4, y + 14, 3, 5 + pe[0]!); r(c, v.calca, x + 9, y + 14, 3, 5 + pe[1]!) }
  r(c, v.camisa, x + 3, y + 9, 10, 6); r(c, v.pele, x + 2, y + 10, 2, 4); r(c, v.pele, x + 12, y + 10, 2, 4)
  if (costas && v === JOGADOR) r(c, '#ffffff', x + 5, y + 9, 6, 5)
  r(c, v.cabelo, x + 2, y + 1, 12, 9); if (!costas) r(c, v.pele, lado ? (olha === 'direita' ? x + 6 : x + 3) : x + 4, y + 5, lado ? 7 : 8, 5)
  if (!costas) { if (lado) r(c, '#1a0b33', olha === 'direita' ? x + 10 : x + 5, y + 6, 1, 2); else { r(c, '#1a0b33', x + 5, y + 6, 1, 2); r(c, '#1a0b33', x + 10, y + 6, 1, 2) } }
  if (v.bone) { r(c, v.bone, x + 2, y, 12, 4); if (!costas) r(c, v.bone, olha === 'esquerda' ? x : olha === 'direita' ? x + 6 : x + 3, y + 3, 10, 2) }
  if (naGrama) for (const a of [1, 5, 9, 12]) { r(c, '#43c884', x + a, y + 13, 2, 6); r(c, '#5dea9a', x + a, y + 13, 1, 4) }
}
export function exclama(c: C, x: number, y: number) { r(c, '#ffffff', x + 4, y - 18, 9, 11); r(c, '#ffffff', x + 7, y - 7, 3, 2); r(c, '#5b2fb8', x + 7, y - 16, 3, 5); r(c, '#5b2fb8', x + 7, y - 10, 3, 2) }
