/**
 * Cenários em pixel, desenhados por código. Nenhuma imagem dos jogos é usada.
 * Cada um tem duas camadas paradas (fundo e frente) e, entre elas e por cima, o que se mexe.
 */
export type Ctx = CanvasRenderingContext2D
export interface Cenario {
  nome: string
  /** Céu e o que fica longe */
  fundo: (c: Ctx, w: number, h: number, y: number) => void
  /** Nuvens, mar, holofotes: atrás do chão */
  longe?: (c: Ctx, w: number, h: number, y: number, t: number) => void
  /** Chão e árvores. `y` é a linha do horizonte */
  frente: (c: Ctx, w: number, h: number, y: number) => void
  /** Folhas, neve, brasas: na frente de tudo */
  perto?: (c: Ctx, w: number, h: number, y: number, t: number) => void
  /** Cores da base onde o Pokémon pisa: claro, médio, sombra */
  base: [string, string, string]
}

export const acaso = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296 }
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number]

/** Degradê pontilhado, como nos portáteis antigos. */
function degrade(c: Ctx, x0: number, y0: number, w: number, h: number, cores: string[]) {
  if (w < 1 || h < 1) return
  const img = c.createImageData(w, h), k = cores.map(rgb)
  for (let y = 0; y < h; y++) {
    const t = (y / h) * (k.length - 1), i = Math.floor(t), f = t - i
    for (let x = 0; x < w; x++) {
      const q = k[(BAYER[(y & 3) * 4 + (x & 3)]! + 0.5) / 16 < f ? i + 1 : i]!, p = (y * w + x) * 4
      img.data[p] = q[0]; img.data[p + 1] = q[1]; img.data[p + 2] = q[2]; img.data[p + 3] = 255
    }
  }
  const o = document.createElement('canvas'); o.width = w; o.height = h
  o.getContext('2d')!.putImageData(img, 0, 0)
  c.drawImage(o, x0, y0)
}
const caixa = (c: Ctx, cor: string, x: number, y: number, w: number, h: number) => { c.fillStyle = cor; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)) }
/** Bola de pixels, sem borda suave. */
export function bola(c: Ctx, cor: string, x: number, y: number, rx: number, ry = rx) {
  c.fillStyle = cor
  for (let j = Math.ceil(-ry); j <= ry; j++) { const m = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry)))); if (m > 0) c.fillRect(Math.round(x) - m, Math.round(y) + j, m * 2, 1) }
}
/** Linha de montanhas: soma de ondas, com a encosta iluminada. */
function serra(c: Ctx, w: number, base: number, alto: number, s: number, cor: string, luz?: string, ponta = 1, neve?: string) {
  const r = acaso(s), f = [r() * 9, r() * 9, r() * 9]
  const em = (x: number) => { const a = Math.abs(Math.sin(x / 47 + f[0]!)), b = Math.abs(Math.sin(x / 23 + f[1]!)), d = Math.sin(x / 7 + f[2]!); return alto * ((1 - a) * 0.62 + (1 - b) * 0.3 + d * 0.04 + 0.08) * ponta }
  for (let x = 0; x < w; x++) {
    const a = em(x), y = Math.round(base - a)
    caixa(c, cor, x, y, 1, a + 2)
    if (luz && em(x + 2) < a) caixa(c, luz, x, y, 1, a * 0.45 + ((x * 7) % 5))
    if (neve && a > alto * 0.5) caixa(c, neve, x, y, 1, (a - alto * 0.5) * 0.7 + ((x * 5) % 4))
  }
}
function pinheiro(c: Ctx, x: number, y: number, h: number, cor: string, luz: string, neve?: string) {
  caixa(c, '#3b2418', x - 1, y - h * 0.15, 2, h * 0.15)
  for (let i = 0; i < 3; i++) {
    const t = y - h * 0.12 - i * h * 0.26, a = h * 0.36, l = h * (0.3 - i * 0.07)
    for (let j = 0; j < a; j++) { const m = Math.ceil((l * j) / a), yy = Math.round(t - a + j); caixa(c, cor, x - m, yy, m * 2 + 1, 1); caixa(c, neve && j < a * 0.55 ? neve : luz, x - m, yy, Math.max(1, m * 0.7), 1) }
  }
}
function copa(c: Ctx, x: number, y: number, r: number, cores: [string, string, string]) {
  caixa(c, '#4a2f1e', x - r * 0.14, y - r * 0.5, r * 0.28 + 1, r * 0.55); const k = y - r * 1.15
  bola(c, cores[0], x, k, r, r * 0.82); bola(c, cores[1], x - r * 0.18, k - r * 0.14, r * 0.74, r * 0.58); bola(c, cores[2], x - r * 0.34, k - r * 0.34, r * 0.34, r * 0.24)
}
/** Chão em faixas que alargam para perto, com tufos. */
function chao(c: Ctx, w: number, h: number, y: number, cores: string[], tufo: string[], s: number, n = 90) {
  degrade(c, 0, y, w, h - y, cores)
  const r = acaso(s)
  for (let i = 0; i < (n * w) / 320; i++) { const p = r() ** 1.5, yy = y + 4 + p * (h - y - 6), t = 1 + Math.round(p * 2), x = r() * w, cor = tufo[Math.floor(r() * tufo.length)]!; caixa(c, cor, x, yy, t, 1); caixa(c, cor, x + t, yy - t, 1, t); if (p > 0.4) caixa(c, cor, x - 1, yy - t + 1, 1, t) }
}
function nuvem(c: Ctx, x: number, y: number, e: number, clara: string, sombra: string) {
  for (const [dx, dy, r] of [[0, 0, 7], [9, -3, 9], [20, 0, 8], [30, 2, 5], [-8, 2, 5]] as const) bola(c, sombra, x + dx * e, y + dy * e + 2, r * e, r * e * 0.62)
  for (const [dx, dy, r] of [[0, 0, 6], [9, -3, 8], [20, 0, 7], [30, 2, 4], [-8, 2, 4]] as const) bola(c, clara, x + dx * e, y + dy * e, r * e, r * e * 0.55)
}
const nuvens = (clara: string, sombra: string, n = 4) => (c: Ctx, w: number, _h: number, y: number, t: number) => { for (let i = 0; i < n + w / 200; i++) { const e = 0.6 + ((i * 37) % 10) / 14, v = 2 + e * 3, l = w + 90; nuvem(c, ((i * 131 + t * v) % l) - 45, y * (0.14 + ((i * 53) % 40) / 90), e, clara, sombra) } }
/** Coisinhas que flutuam pela tela inteira. */
const chuva = (cores: string[], n: number, vx: number, vy: number, onda: number, tam = 1) => (c: Ctx, w: number, h: number, _y: number, t: number) => {
  for (let i = 0; i < (n * w) / 320; i++) {
    const a = (i * 0.618034) % 1, b = (i * 0.754877) % 1, v = 0.6 + ((i * 7) % 10) / 12, W = w + 20, H = h + 20
    const x = ((((a * W + t * vx * v + Math.sin(t * 1.3 + i) * onda) % W) + W) % W) - 10, y = ((((b * H + t * vy * v) % H) + H) % H) - 10, s = tam + (i % 3 === 0 ? 1 : 0)
    caixa(c, cores[i % cores.length]!, x, y, s, Math.sin(t * 4 + i) > 0 ? s : Math.max(1, s - 1))
  }
}
function estrelas(c: Ctx, w: number, y: number, t: number, n = 60) { for (let i = 0; i < (n * w) / 320; i++) { const b = Math.sin(t * (0.6 + (i % 5) * 0.3) + i * 2); if (b > -0.5) caixa(c, b > 0.6 ? '#ffffff' : '#9a86d6', ((i * 0.618034) % 1) * w, ((i * 0.754877) % 1) * y * 0.86, 1, 1) } }

export const CENARIOS = {
  campo: {
    nome: 'Campo aberto', base: ['#9be06a', '#6cc24a', '#3d8f3a'],
    fundo: (c, w, _h, y) => { degrade(c, 0, 0, w, y + 2, ['#3f8fe8', '#6fb6f5', '#a9dcfb', '#e4f6fb']); bola(c, '#fff3c0', w * 0.82, y * 0.3, 11); bola(c, '#fffbe6', w * 0.82, y * 0.3, 8) },
    longe: nuvens('#ffffff', '#c9e3f5'),
    frente: (c, w, h, y) => {
      serra(c, w, y + 1, y * 0.5, 4, '#7fa9d8', '#98bfe6'); serra(c, w, y + 2, y * 0.26, 9, '#4f9a5b', '#68b36a', 1.1)
      for (let i = 0; i < w / 13; i++) copa(c, i * 13 + ((i * 5) % 7), y + 3, 6 + ((i * 3) % 4), ['#2f7a3d', '#449a49', '#6cbb58'])
      chao(c, w, h, y, ['#7ccf58', '#68bd4c', '#57ab46', '#489940'], ['#3f8f3c', '#98e070', '#b8f08a'], 3)
      const r = acaso(8); for (let i = 0; i < w / 9; i++) { const x = r() * w, yy = y + 8 + r() * (h - y - 12), k = ['#ffffff', '#ffd84a', '#ff9fc4'][i % 3]!; caixa(c, k, x - 1, yy, 3, 1); caixa(c, k, x, yy - 1, 1, 3); caixa(c, '#f5a623', x, yy, 1, 1) }
    },
    perto: chuva(['#ffffff', '#ffd1e3', '#d7f5a5'], 14, 9, 5, 6),
  },
  floresta: {
    nome: 'Floresta fechada', base: ['#6fa85a', '#4b8546', '#2a5a33'],
    fundo: (c, w, _h, y) => { degrade(c, 0, 0, w, y + 2, ['#123a2c', '#1f5b3f', '#3d8a55', '#9fd489']); const r = acaso(2); for (let i = 0; i < w / 15; i++) { const x = r() * w, l = 3 + r() * 4; caixa(c, '#1b4b36', x, 0, l, y + 3); caixa(c, '#2a6446', x, 0, 1, y + 3) } },
    longe: (c, w, _h, y, t) => { for (let i = 0; i < 4 + w / 160; i++) { const x = ((i * 83) % w) + Math.sin(t / 3 + i) * 5, a = 0.1 + 0.07 * Math.sin(t / 2 + i * 2); c.globalAlpha = a; c.fillStyle = '#eaffb0'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 14, 0); c.lineTo(x - 16, y + 30); c.lineTo(x - 42, y + 30); c.fill() } c.globalAlpha = 1 },
    frente: (c, w, h, y) => {
      chao(c, w, h, y, ['#4f8a45', '#417a3e', '#336838', '#285532'], ['#234d2e', '#6fae57', '#86c566'], 5, 120)
      const r = acaso(12); for (let i = 0; i < w / 44; i++) { const x = i * 44 + r() * 20, l = 8 + r() * 5; caixa(c, '#3d2a1f', x, 0, l, y + 8); caixa(c, '#5b4030', x + 1, 0, 2, y + 6); caixa(c, '#2a1c15', x + l - 2, 0, 2, y + 8); for (let k = 0; k < 7; k++) caixa(c, '#2a1c15', x + 3 + (k % 3), 6 + k * 13, 3, 1); bola(c, '#2f6b36', x + l / 2, y + 8, l, 3) }
      for (let i = 0; i < w / 9; i++) { const x = r() * w; bola(c, ['#1d4a2e', '#27603a', '#337645'][i % 3]!, x, r() * 11 - 2, 9 + r() * 8, 5 + r() * 6) }
      for (let i = 0; i < 7; i++) { const x = r() * w, yy = y + 10 + r() * (h - y - 14); caixa(c, '#f3e6cf', x, yy - 2, 2, 3); bola(c, '#d8455a', x + 1, yy - 3, 3, 2); caixa(c, '#ffffff', x, yy - 4, 1, 1) }
    },
    perto: chuva(['#a6e36a', '#dff58a', '#6cc24a'], 18, -7, 11, 12),
  },
  praia: {
    nome: 'Praia', base: ['#ffeeb8', '#f2d489', '#cda55c'],
    fundo: (c, w, _h, y) => { degrade(c, 0, 0, w, Math.round(y * 0.72) + 2, ['#2f7fe0', '#5aa9f2', '#9fd6fa', '#dff4fb']); bola(c, '#fff6c9', w * 0.2, y * 0.28, 12) },
    longe: (c, w, h, y, t) => {
      nuvens('#ffffff', '#cfe6f5', 3)(c, w, h, y * 0.7, t); const m = Math.round(y * 0.72)
      degrade2(c, w, m, y - m + 6)
      for (let i = 0; i < w / 5; i++) { const p = (i * 0.618034) % 1, yy = m + 2 + p * (y - m), x = (((i * 0.754877) % 1) * w + Math.sin(t + i) * 5 + w) % w; if (Math.sin(t * 2 + i * 1.7) > 0) caixa(c, '#d9f7ff', x, yy, 3 + p * 6, 1) }
      const q = y + 1 + Math.sin(t * 0.9) * 3; for (let x = 0; x < w; x += 2) caixa(c, '#ffffff', x, q + Math.sin(x / 9 + t) * 2, 2, 2)
    },
    frente: (c, w, h, y) => {
      for (let x = 0; x < w * 0.42; x++) { const q = 1 - x / (w * 0.42), a = y * 0.26 * q ** 0.6 * (0.8 + 0.2 * Math.sin(x / 9)); caixa(c, '#4d8f7a', x, y * 0.73 - a, 1, a); caixa(c, '#6fb592', x, y * 0.73 - a, 1, a * 0.35 + (x % 3)) }
      degrade(c, 0, y + 7, w, h - y - 7, ['#e8c77e', '#f5dc9a', '#f0d188', '#dfbb70'])
      const r = acaso(6); for (let i = 0; i < w / 3; i++) caixa(c, ['#d3ac62', '#fff3c9'][i % 2]!, r() * w, y + 10 + r() * (h - y), 2, 1)
      for (let i = 0; i < 6; i++) { const x = r() * w, yy = y + 14 + r() * (h - y - 20); bola(c, ['#ff9fb0', '#ffffff', '#c7a6ff'][i % 3]!, x, yy, 3, 2); caixa(c, '#b57a8a', x - 1, yy, 1, 2) }
      const p = w * 0.94; for (let i = 0; i < 46; i++) caixa(c, i % 5 ? '#8a5a34' : '#6b4326', p - Math.sin(i / 20) * 9, y + 12 - i, 4, 1)
      for (const [a, b] of [[-26, 6], [-22, -7], [-8, -14], [10, -12], [20, 3], [-4, 11]] as const) for (let k = 0; k < 12; k++) bola(c, k % 3 ? '#2f9a55' : '#52bd6a', p - 7 + (a * k) / 12, y - 34 + (b * k) / 12 + (k * k) / 26, 3, 2)
    },
  },
  caverna: {
    nome: 'Caverna de cristal', base: ['#a98fe0', '#7a5fc0', '#44327e'],
    fundo: (c, w, _h, y) => { degrade(c, 0, 0, w, y + 2, ['#0c0820', '#1b1240', '#33235f', '#4d3a85']); serra(c, w, y + 2, y * 0.7, 31, '#271a50', '#34246a') },
    frente: (c, w, h, y) => {
      const r = acaso(33); for (let x = 0; x < w; x += 7) { const a = 10 + r() * y * 0.42; for (let j = 0; j < a; j++) { const m = Math.ceil((1 - j / a) * 6); caixa(c, '#1a1138', x - m, j, m * 2, 1); caixa(c, '#2c1f5a', x - m, j, 1, 1) } }
      chao(c, w, h, y, ['#4d3a85', '#3f2f72', '#332660', '#281d4e'], ['#1f163f', '#6a54ab'], 7, 70)
      for (let i = 0; i < w / 26; i++) { const x = r() * w, a = 9 + r() * 15, k = [['#63e6ff', '#c8f8ff', '#2a9cc4'], ['#ff8be0', '#ffd6f5', '#b0489a'], ['#a98bff', '#e2d7ff', '#6a45d0']][i % 3]!; for (let j = 0; j < a; j++) { const m = Math.ceil(Math.min(1, j / (a * 0.3)) * 3); caixa(c, k[0]!, x - m, y + 5 - a + j, m * 2, 1); caixa(c, k[1]!, x - m, y + 5 - a + j, m, 1); caixa(c, k[2]!, x + m - 1, y + 5 - a + j, 1, 1) } }
    },
    perto: (c, w, h, y, t) => { for (let i = 0; i < w / 22; i++) { const b = Math.sin(t * 1.4 + i * 2.1); if (b > 0.5) { const x = ((i * 0.618034) % 1) * w, yy = y * 0.5 + ((i * 0.754877) % 1) * (h - y * 0.5); caixa(c, '#ffffff', x - 1, yy, 3, 1); caixa(c, '#ffffff', x, yy - 1, 1, 3) } } for (let i = 0; i < 4; i++) { const q = (t * 0.5 + i * 0.27) % 1; caixa(c, '#8fe6ff', w * (0.14 + i * 0.25), q * q * (y + 20), 1, 3) } },
  },
  neve: {
    nome: 'Serra nevada', base: ['#ffffff', '#d7e8fb', '#93b4de'],
    fundo: (c, w, _h, y) => { degrade(c, 0, 0, w, y + 2, ['#4a5fb0', '#7f95d6', '#b9c8ef', '#f0e4f2']) },
    longe: nuvens('#eef2ff', '#a9b9e2', 3),
    frente: (c, w, h, y) => {
      serra(c, w, y + 1, y * 0.8, 15, '#6377b5', '#7f93cc', 1, '#ffffff'); serra(c, w, y + 2, y * 0.3, 18, '#8fa5d8', '#aebfe8', 1, '#f4f8ff')
      const r = acaso(19); for (let i = 0; i < w / 12; i++) pinheiro(c, r() * w, y + 4 + r() * 4, 18 + r() * 18, '#25506a', '#397088', '#f4faff')
      chao(c, w, h, y + 3, ['#dbe8fa', '#eaf2fd', '#f6faff', '#dfeafa'], ['#b9cfee', '#ffffff'], 4, 50)
    },
    perto: chuva(['#ffffff', '#ffffff', '#dfeaff'], 70, -9, 24, 9),
  },
  vulcao: {
    nome: 'Cratera', base: ['#8a5a5a', '#5d3a40', '#2f1c24'],
    fundo: (c, w, _h, y) => { degrade(c, 0, 0, w, y + 2, ['#1c0a1a', '#4a1426', '#a3302a', '#ff9340']) },
    longe: (c, w, _h, y, t) => { for (let i = 0; i < 5 + w / 200; i++) { const q = (t * 0.06 + i * 0.21) % 1; c.globalAlpha = 0.5 * (1 - q); bola(c, '#3a1420', w * 0.62 + Math.sin(i * 3 + t / 4) * 20 * q - q * 60, y * 0.34 - q * y * 0.4, 8 + q * 22, 5 + q * 12) } c.globalAlpha = 1 },
    frente: (c, w, h, y) => {
      for (let j = 0; j < y * 0.72; j++) { const m = 9 + j * 1.05 + ((j * 7) % 4); caixa(c, '#3a1822', w * 0.62 - m, y * 0.3 + j, m * 2, 1); caixa(c, '#54232c', w * 0.62 - m, y * 0.3 + j, m * 0.6, 1) }
      for (let j = 0; j < y * 0.6; j++) { caixa(c, j % 7 ? '#ff7a2e' : '#ffd35a', w * 0.62 + Math.sin(j / 7) * 5 - 2, y * 0.3 + j, 4, 1); if (j > 20) caixa(c, '#ff5a2a', w * 0.62 + 12 + Math.sin(j / 5) * 4 + j / 4, y * 0.3 + j, 2, 1) }
      serra(c, w, y + 2, y * 0.22, 41, '#2a121c', '#43202a', 1.2)
      chao(c, w, h, y, ['#4a2a30', '#3d2229', '#301a22', '#24131a'], ['#1b0d13', '#6b3f42'], 9, 80)
      const r = acaso(44); for (let i = 0; i < w / 24; i++) { let x = r() * w, yy = y + 6 + r() * (h - y - 12); for (let k = 0; k < 14; k++) { caixa(c, '#ff6a2a', x, yy, 3, 1); caixa(c, '#ffc24a', x + 1, yy, 1, 1); x += r() * 5 - 1; yy += r() * 2 - 0.8 } }
    },
    perto: chuva(['#ffb347', '#ff6a2a', '#ffe08a'], 26, 6, -20, 8),
  },
  cidade: {
    nome: 'Cidade à noite', base: ['#8d6bff', '#5b36c9', '#2b1670'],
    fundo: (c, w, _h, y) => { degrade(c, 0, 0, w, y + 2, ['#0a0518', '#1a0d3c', '#3a1f7a', '#7a48c8']); bola(c, '#f4ecff', w * 0.8, y * 0.28, 13); bola(c, '#d8c6f5', w * 0.8 + 4, y * 0.28 - 3, 3); bola(c, '#d8c6f5', w * 0.8 - 4, y * 0.28 + 4, 2) },
    longe: (c, w, h, y, t) => { estrelas(c, w, y * 0.7, t); nuvens('#4a2c8f', '#35206e', 2)(c, w, h, y, t * 0.6); const q = (t * 0.13) % 1.6; if (q < 0.25) for (let k = 0; k < 9; k++) caixa(c, k < 3 ? '#ffffff' : '#a48be0', w * (0.15 + q * 2) - k * 2, y * (0.1 + q * 0.9) - k, 2, 1) },
    frente: (c, w, h, y) => {
      const r = acaso(50); for (const [cor, alto, janela] of [['#2a1660', 0.62, 0.1], ['#1a0d42', 0.42, 0.3]] as const) for (let x = -4; x < w;) { const l = 12 + r() * 18, a = y * alto * (0.5 + r() * 0.5); caixa(c, cor, x, y - a, l, a + 4); if (r() > 0.6) caixa(c, cor, x + l / 2, y - a - 7, 1, 7); for (let j = 4; j < a - 3; j += 5) for (let i = 3; i < l - 3; i += 4) if (r() < janela) caixa(c, ['#ffd978', '#9ff5ff', '#ff9fdc'][Math.floor(r() * 3)]!, x + i, y - a + j, 2, 2); x += l + r() * 3 }
      degrade(c, 0, y, w, h - y, ['#3b2290', '#2e1a74', '#22125a', '#180c42'])
      c.strokeStyle = '#6a45d8'; c.lineWidth = 1
      for (let i = 1; i < 9; i++) caixa(c, '#5233b4', 0, y + ((i * i) / 64) * (h - y), w, 1)
      for (let i = -12; i <= 12; i++) { for (let j = 0; j < h - y; j++) caixa(c, '#5233b4', w / 2 + i * (w / 26) * (1 + (j / (h - y)) * 2.4), y + j, 1, 1) }
    },
    perto: (c, w, h, y, t) => { for (let i = 0; i < w / 20; i++) { const x = ((i * 0.618034) % 1) * w + Math.sin(t * 0.7 + i) * 8, yy = y * 0.7 + ((i * 0.754877) % 1) * (h - y * 0.7) + Math.cos(t * 0.5 + i) * 5; if (Math.sin(t * 2 + i) > 0.2) caixa(c, i % 3 ? '#c9b0ff' : '#5dea9a', x, yy, 1, 1) } },
  },
  estadio: {
    nome: 'Estádio', base: ['#ffffff', '#cdb8ff', '#6a45d8'],
    fundo: (c, w, _h, y) => { degrade(c, 0, 0, w, y + 2, ['#08040f', '#160a30', '#2a1458']); for (let i = 0; i < 4; i++) caixa(c, '#34206a', 0, y * (0.36 + i * 0.16), w, 2) },
    longe: (c, w, _h, y, t) => {
      for (let f = 0; f < 4; f++) for (let x = (f % 2) * 3; x < w; x += 6) { const s = (x * 7 + f * 13) % 11, pula = Math.sin(t * 5 + s) > 0.55 ? 1 : 0, yy = y * (0.36 + f * 0.16) - 4 - pula; caixa(c, ['#ff9f6b', '#8fe6ff', '#c9a6ff', '#ffe08a', '#7df0b0'][s % 5]!, x, yy, 3, 4); caixa(c, ['#f2c9a0', '#8a5a3c', '#e8b58a'][s % 3]!, x, yy - 2, 3, 2) }
      for (let i = 0; i < 5; i++) { const q = Math.sin(t * 3.1 + i * 9) > 0.96; if (q) bola(c, '#ffffff', ((i * 0.618) % 1) * w, y * (0.4 + ((i * 0.37) % 0.4)), 2) }
      for (let i = 0; i < 4; i++) { const x = w * (0.1 + i * 0.27), a = Math.sin(t * 0.6 + i * 1.6) * 0.5; c.globalAlpha = 0.13; c.fillStyle = i % 2 ? '#c9a6ff' : '#ffffff'; c.beginPath(); c.moveTo(x - 2, 0); c.lineTo(x + 2, 0); c.lineTo(x + Math.sin(a) * 150 + 26, y + 60); c.lineTo(x + Math.sin(a) * 150 - 26, y + 60); c.fill(); c.globalAlpha = 1; caixa(c, '#ffffff', x - 3, 0, 6, 3) }
    },
    frente: (c, w, h, y) => {
      caixa(c, '#1c0d40', 0, y - 9, w, 11); for (let x = 0; x < w; x += 40) { caixa(c, x % 80 ? '#5dea9a' : '#8b4dff', x + 2, y - 7, 36, 6); caixa(c, '#ffffff', x + 6, y - 5, 12 + (x % 14), 1) }
      degrade(c, 0, y + 2, w, h - y - 2, ['#4b3390', '#5b40a8', '#4a3192', '#37226f'])
      for (const k of [1, 0.96]) { c.fillStyle = k === 1 ? '#e6dbff' : '#543aa0'; for (let j = -1; j <= 1; j += 0.004) { const m = Math.sqrt(1 - j * j); for (const s of [-1, 1]) c.fillRect(Math.round(w / 2 + s * m * w * 0.34), Math.round(y + (h - y) * 0.5 + j * (h - y) * 0.36 * k), 2, 1) } if (k < 1) break }
      for (let x = 0; x < w; x++) caixa(c, '#e6dbff', x, y + (h - y) * (0.66 - (x / w) * 0.32), 1, 1)
    },
    perto: chuva(['#ffd84a', '#ff7db0', '#8fe6ff', '#5dea9a'], 12, 4, 13, 12, 2),
  },
} satisfies Record<string, Cenario>
export type NomeCenario = keyof typeof CENARIOS
const SORTEAVEIS: NomeCenario[] = ['campo', 'floresta', 'praia', 'caverna', 'neve', 'vulcao', 'cidade']
/** Mesmo cenário para os dois jogadores: sai da soma dos números dos Pokémon. */
export const cenarioDe = (soma: number): NomeCenario => SORTEAVEIS[soma % SORTEAVEIS.length]!

/** Mar: poucas cores, para poder redesenhar a cada quadro. */
function degrade2(c: Ctx, w: number, y: number, h: number) { const k = ['#1f6fc4', '#2b86d4', '#3a9fe0', '#5bbfe8', '#8edcf0']; k.forEach((cor, i) => caixa(c, cor, 0, y + (i * h) / k.length, w, h / k.length + 1)) }

/** Guarda as camadas paradas e devolve uma função que pinta um instante. */
export function montarCenario(nome: NomeCenario, w: number, h: number, bases: boolean, horizonte = 0.4) {
  const e: Cenario = CENARIOS[nome], y = Math.round(h * horizonte)
  const camada = (f: (c: Ctx) => void) => { const k = document.createElement('canvas'); k.width = w; k.height = h; const c = k.getContext('2d'); if (c) f(c); return k }
  const fundo = camada((c) => e.fundo(c, w, h, y))
  const frente = camada((c) => {
    e.frente(c, w, h, y)
    if (bases) for (const [x, yy, rx, ry] of [[243, 97, 62, 13], [77, 180, 84, 17]] as const) { bola(c, e.base[2], x, yy + 4, rx, ry); bola(c, e.base[1], x, yy, rx, ry); bola(c, e.base[0], x, yy - 1, rx - 7, ry - 4); bola(c, e.base[1], x, yy, rx - 16, ry - 7) }
  })
  return (c: Ctx, t: number) => { c.drawImage(fundo, 0, 0); e.longe?.(c, w, h, y, t); c.drawImage(frente, 0, 0) ; e.perto?.(c, w, h, y, t) }
}
