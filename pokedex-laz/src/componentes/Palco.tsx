import { useEffect, useRef } from 'react'
import { montarCenario, type NomeCenario } from '../cena/cenarios'
import { Efeitos, H, W } from '../cena/efeitos'

export const calmo = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** Cenário atrás dos Pokémon e efeitos na frente, no mesmo relógio. */
export function Palco({ cenario, aoMontar, ritmo, aoTremer }: { cenario: NomeCenario; aoMontar: (e: Efeitos | null) => void; ritmo: number; aoTremer: (f: number) => void }) {
  const atras = useRef<HTMLCanvasElement>(null), frente = useRef<HTMLCanvasElement>(null), passo = useRef(ritmo), treme = useRef(aoTremer)
  useEffect(() => { passo.current = ritmo; treme.current = aoTremer })
  useEffect(() => {
    const a = atras.current?.getContext('2d'), f = frente.current?.getContext('2d')
    if (!a || !f) return
    const pinta = montarCenario(cenario, W, H, true), parado = calmo(), e = new Efeitos(f)
    e.aoTremer = (x) => treme.current(x)
    aoMontar(e)
    let id = 0, antes = performance.now(), t = Math.random() * 40, sujo = true
    const quadro = (agora: number) => {
      id = requestAnimationFrame(quadro)
      const dt = Math.min(0.05, (agora - antes) / 1000)
      if (agora - antes < 30) return
      antes = agora; t += parado ? 0 : dt
      if (!e.ocioso || sujo) { e.quadro(dt * passo.current); sujo = !e.ocioso }
      if (parado && e.sombra === 0 && !sujo) { if (id % 30) return }
      pinta(a, t)
      if (e.sombra > 0.02) { a.globalAlpha = e.sombra; a.fillStyle = e.corSombra; a.fillRect(0, 0, W, H); a.globalAlpha = 1 }
    }
    pinta(a, t)
    id = requestAnimationFrame(quadro)
    return () => { cancelAnimationFrame(id); aoMontar(null) }
  }, [cenario, aoMontar])
  return <><canvas ref={atras} className="cenario" width={W} height={H} aria-hidden="true" /><canvas ref={frente} className="efeitos" width={W} height={H} aria-hidden="true" /></>
}

/** Paisagem de largura livre: abertura e fundo das páginas. */
export function Paisagem({ cenario, escala = 3, horizonte = 0.62, className, lento }: { cenario: NomeCenario; escala?: number; horizonte?: number; className: string; lento?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const k = ref.current, c = k?.getContext('2d')
    if (!k || !c) return
    let pinta: ReturnType<typeof montarCenario> | null = null, id = 0, antes = 0, t = 20, lar = 0
    const mede = () => { const r = k.getBoundingClientRect(), w = Math.max(80, Math.ceil(r.width / escala)), h = Math.max(60, Math.ceil(r.height / escala)); if (w === lar && Math.abs(h - k.height) < 30) return; lar = w; k.width = w; k.height = h; pinta = montarCenario(cenario, w, h, false, horizonte); pinta(c, t) }
    const parado = calmo(), pausa = lento ? 90 : 45
    const quadro = (agora: number) => { id = requestAnimationFrame(quadro); if (agora - antes < pausa) return; t += Math.min(0.1, (agora - antes) / 1000); antes = agora; pinta?.(c, t) }
    mede(); addEventListener('resize', mede)
    if (!parado) id = requestAnimationFrame(quadro)
    return () => { cancelAnimationFrame(id); removeEventListener('resize', mede) }
  }, [cenario, escala, horizonte, lento])
  return <canvas ref={ref} className={className} aria-hidden="true" />
}
