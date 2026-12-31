import { useEffect, useRef, type RefObject } from 'react'
import { ALTURA, LARGURA, area, mapa, piso, type Direcao } from '../dominio/areas'
import { andar, lendariosAqui, vencido, type Jogo, type Passo } from '../dominio/jornada'
import { sprite } from '../api/pokeapi'
import { JOGADOR, ROUPAS, T, brilhoAgua, exclama, pessoa, pintar } from './desenho'

/** Mesma tela do portátil da época: 240 por 160, ampliada sem borrar. */
const W = 240, H = 160
const VEL = 175

interface Props { jogo: Jogo; parado: boolean; direcao: RefObject<Direcao | null>; aoPassar: (j: Jogo, p: Passo) => void; alerta: string | null }

export function Mapa(props: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const atual = useRef(props)
  useEffect(() => { atual.current = props })

  useEffect(() => {
    const c = ref.current?.getContext('2d')
    if (!c) return
    c.imageSmoothingEnabled = false
    const prontos = new Map<string, HTMLCanvasElement>()
    const chao = (id: string) => {
      let k = prontos.get(id)
      if (!k) { k = document.createElement('canvas'); k.width = LARGURA * T; k.height = ALTURA * T; pintar(k.getContext('2d')!, mapa(id)); prontos.set(id, k) }
      return k
    }
    const figuras = new Map<number, HTMLImageElement>()
    let anda: { de: [number, number]; t0: number; passo: Passo } | null = null, lado = 0, id = 0, espera = 0

    const quadro = (t: number) => {
      id = requestAnimationFrame(quadro)
      const { parado, direcao, aoPassar } = atual.current
      if (anda && t - anda.t0 >= VEL) { const p = anda.passo; anda = null; if (p.fez !== 'andou') { espera = t + 60; aoPassar(atual.current.jogo, p) } }
      if (!anda && !parado && t > espera && direcao.current) {
        const j = atual.current.jogo
        const r = andar(j, direcao.current, Math.random)
        if (r.jogo.x !== j.x || r.jogo.y !== j.y || r.jogo.area !== j.area) {
          const troca = r.jogo.area !== j.area
          const d = direcao.current
          anda = { de: troca ? [r.jogo.x + (d === 'esquerda' ? 1 : -1), r.jogo.y] : [j.x, j.y], t0: t, passo: r.passo }
          lado = 1 - lado
        } else if (r.passo.fez !== 'nada') espera = t + 300
        atual.current = { ...atual.current, jogo: r.jogo }
        aoPassar(r.jogo, anda ? { fez: 'andou' } : r.passo)
      }
      const j = atual.current.jogo, a = area(j.area)
      const f = anda ? Math.min(1, (t - anda.t0) / VEL) : 1
      const px = (anda ? anda.de[0] + (j.x - anda.de[0]) * f : j.x) * T, py = (anda ? anda.de[1] + (j.y - anda.de[1]) * f : j.y) * T
      const cx = Math.round(Math.max(0, Math.min(LARGURA * T - W, px - W / 2 + 8))), cy = Math.round(Math.max(0, Math.min(ALTURA * T - H, py - H / 2 + 8)))
      c.drawImage(chao(a.id), -cx, -cy)
      brilhoAgua(c, mapa(a.id), t, cx, cy)
      const gente = [
        ...a.treinadores.map((k, i) => ({ y: k.y * T, f: () => { pessoa(c, k.x * T - cx, k.y * T - cy, k.olha, 0, ROUPAS[(i + a.nome.length) % ROUPAS.length]!); if (atual.current.alerta === k.id || (!vencido(j, k.id) && Math.abs(k.x - j.x) + Math.abs(k.y - j.y) === 1)) exclama(c, k.x * T - cx, k.y * T - cy) } })),
        ...lendariosAqui(j, a).map((l) => ({ y: l.y * T, f: () => {
          let img = figuras.get(l.especie)
          if (!img) { img = new Image(); img.src = sprite(l.especie); figuras.set(l.especie, img) }
          if (img.complete && img.naturalWidth) c.drawImage(img, l.x * T - cx - 12, l.y * T - cy - 22 + Math.round(Math.sin(t / 400) * 1.5), 40, 40)
          else { c.fillStyle = '#fff'; c.beginPath(); c.arc(l.x * T - cx + 8, l.y * T - cy + 6, 7, 0, 7); c.fill() }
        } })),
        { y: py, f: () => pessoa(c, px - cx, py - cy, j.olha, anda && f < 0.7 ? 1 + lado : 0, JOGADOR, piso(a.id, j.x, j.y) === 'grama' && (!anda || f > 0.4)) },
      ].sort((x, y) => x.y - y.y)
      gente.forEach((g) => g.f())
    }
    id = requestAnimationFrame(quadro)
    return () => cancelAnimationFrame(id)
  }, [])

  return <canvas ref={ref} className="mapa" width={W} height={H} role="img" aria-label={`Mapa de ${area(props.jogo.area).nome}`} />
}
