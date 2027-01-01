import { useEffect, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { NOME_TIPO, especie, type Status, type Tipo } from '../dominio/dados'
import { animacao, sprite } from '../api/pokeapi'

export function SeloTipo({ tipo, pequeno }: { tipo: Tipo; pequeno?: boolean }) {
  return <span className={`tipo t-${tipo}${pequeno ? ' pequeno' : ''}`}>{NOME_TIPO[tipo]}</span>
}

/** Imagem da PokéAPI. Animada, se houver; se nada carregar, mostra a inicial na cor do tipo e o jogo segue. */
export function Sprite({ id, costas, animado, className = '' }: { id: number; costas?: boolean; animado?: boolean; className?: string }) {
  const [falhou, setFalhou] = useState<string[]>([])
  const e = especie(id)
  const src = [animado ? animacao(id, costas) : null, sprite(id, costas)].find((x) => x && !falhou.includes(x))
  if (!src) return <span className={`sprite sem-imagem t-${e.tipos[0]} ${className}`} role="img" aria-label={e.nome}>{e.nome[0]}</span>
  return <img key={src} className={`sprite${src.endsWith('gif') ? ' gif' : ''} ${className}`} src={src} alt={e.nome} width={96} height={96} loading={animado ? 'eager' : 'lazy'} draggable={false} onError={() => setFalhou([...falhou, src])} />
}

const SIGLA: Record<Status, [string, string]> = { par: ['PAR', 'Paralisado'], son: ['SON', 'Dormindo'], con: ['CON', 'Congelado'], que: ['QUE', 'Queimado'], ven: ['VEN', 'Envenenado'] }
export const SeloStatus = ({ s }: { s: Status | null }) => (s ? <abbr className={`status s-${s}`} title={SIGLA[s][1]}>{SIGLA[s][0]}</abbr> : null)

export function Vida({ hp, max }: { hp: number; max: number }) {
  const f = Math.max(0, Math.min(1, hp / max))
  return <span className="vida" role="meter" aria-label="Vida" aria-valuemin={0} aria-valuemax={max} aria-valuenow={hp}><i className={f > 0.5 ? 'bem' : f > 0.2 ? 'meio' : 'mal'} style={{ width: `${f * 100}%` }} /></span>
}

export function Janela({ titulo, aoFechar, children, larga }: { titulo: string; aoFechar?: () => void; children: ReactNode; larga?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal() }, [])
  return (
    <dialog ref={ref} className={`janela${larga ? ' larga' : ''}`} aria-label={titulo} onCancel={(e) => { e.preventDefault(); aoFechar?.() }} onClick={(e) => { if (e.target === e.currentTarget) aoFechar?.() }}>
      <div className="miolo">
        <header><h2>{titulo}</h2>{aoFechar && <button className="icone" onClick={aoFechar} aria-label="Fechar"><X size={20} /></button>}</header>
        {children}
      </div>
    </dialog>
  )
}

/** Vaga-lumes em pixel no fundo de todas as telas. */
export function Fundo() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current, x = c?.getContext('2d')
    if (!c || !x) return
    const parado = matchMedia('(prefers-reduced-motion: reduce)').matches
    const cores = ['#8b4dff', '#5dea9a', '#ffffff', '#5b2fb8']
    const luzes = Array.from({ length: 46 }, (_, i) => ({ x: (i * 137.5) % 1000 / 1000, y: (i * 71.3) % 1000 / 1000, v: 0.004 + (i % 7) * 0.0016, f: i, c: cores[i % 4]!, t: 1 + (i % 3) }))
    let id = 0, antes = 0
    const mede = () => { c.width = Math.ceil(innerWidth / 3); c.height = Math.ceil(innerHeight / 3); if (parado) quadro(0) }
    const quadro = (t: number) => {
      if (!parado) id = requestAnimationFrame(quadro)
      if (t - antes < 50 && t) return
      const d = Math.min(0.1, (t - antes) / 1000); antes = t
      x.clearRect(0, 0, c.width, c.height)
      for (const l of luzes) {
        l.y -= l.v * d * 6; if (l.y < 0) l.y = 1
        x.globalAlpha = 0.06 + 0.26 * Math.max(0, Math.sin(t / 900 + l.f))
        x.fillStyle = l.c
        x.fillRect(Math.round((l.x + Math.sin(t / 2600 + l.f) * 0.012) * c.width), Math.round(l.y * c.height), l.t, l.t)
      }
    }
    mede(); addEventListener('resize', mede)
    if (!parado) id = requestAnimationFrame(quadro)
    return () => { cancelAnimationFrame(id); removeEventListener('resize', mede) }
  }, [])
  return <canvas ref={ref} className="fundo" aria-hidden="true" />
}
