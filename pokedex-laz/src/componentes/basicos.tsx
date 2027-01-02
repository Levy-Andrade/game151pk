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
