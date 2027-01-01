import { useState, type ReactNode } from 'react'
import { Search } from 'lucide-react'
import { NOME_TIPO, REGIOES, TIPOS, numero, procurar, type Especie, type Tipo } from '../dominio/dados'
import { lojaJogo, temNoJogo } from '../dominio/onde'
import { SeloTipo, Sprite } from './basicos'
import { EscolherJogo } from './Onde'

export interface Filtro { texto: string; tipo: Tipo | ''; ger: number }
export function Filtros({ f, muda, children }: { f: Filtro; muda: (f: Filtro) => void; children?: ReactNode }) {
  return (
    <div className="filtros">
      <label className="busca"><Search size={18} aria-hidden="true" /><input type="search" value={f.texto} onChange={(e) => muda({ ...f, texto: e.target.value })} placeholder="Ex.: Pikachu ou 25" aria-label="Procurar por nome ou número" /></label>
      <label className="campo">Região <select value={f.ger} onChange={(e) => muda({ ...f, ger: Number(e.target.value) })}><option value={0}>Todas</option>{REGIOES.map((r) => <option key={r.ger} value={r.ger}>{r.nome}</option>)}</select></label>
      <label className="campo">Tipo <select value={f.tipo} onChange={(e) => muda({ ...f, tipo: e.target.value as Tipo | '' })}><option value="">Todos</option>{TIPOS.map((t) => <option key={t} value={t}>{NOME_TIPO[t]}</option>)}</select></label>
      {children}
    </div>
  )
}
export const SEM_FILTRO: Filtro = { texto: '', tipo: '', ger: 0 }

/** Grade com busca, usada na Pokédex e para montar times. */
export function Grade({ filtro, muda, miuda, porJogo, celula }: { filtro: Filtro; muda: (f: Filtro) => void; miuda?: boolean; porJogo?: boolean; celula: (e: Especie, miolo: ReactNode, classe: string) => ReactNode }) {
  const escolhido = lojaJogo.useValor(), jogo = porJogo ? escolhido : -1
  const lista = procurar(filtro.texto, filtro.tipo, filtro.ger).filter((e) => jogo < 0 || temNoJogo(e.id, jogo))
  const limpar = () => { muda(SEM_FILTRO); if (porJogo) lojaJogo.gravar(-1) }
  return (
    <>
      <Filtros f={filtro} muda={muda}>{porJogo && <EscolherJogo />}</Filtros>
      <p className="nota" aria-live="polite">{lista.length} Pokémon{jogo >= 0 && ' que dá para conseguir neste jogo sem trocar com outra pessoa'}</p>
      {lista.length === 0 && <p className="vazio">Nenhum Pokémon com esse filtro. <button className="ligacao" onClick={limpar}>Limpar filtros</button></p>}
      <ul className={`grade${miuda ? ' miuda' : ''}`}>
        {lista.map((e) => <li key={e.id}>{celula(e, <><small>{numero(e.id)}</small><Sprite id={e.id} /><b>{e.nome}</b>{!miuda && <span className="selos">{e.tipos.map((t) => <SeloTipo key={t} tipo={t} pequeno />)}</span>}</>, `celula de-${e.tipos[0]}`)}</li>)}
      </ul>
    </>
  )
}
export const useFiltro = (ger = 0) => useState<Filtro>({ ...SEM_FILTRO, ger })
