import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Search } from 'lucide-react'
import { NOME_TIPO, TIPOS, numero, procurar, type Tipo } from '../dominio/dados'
import { lojaJogo } from '../dominio/guardado'
import { SeloTipo, Sprite } from '../componentes/basicos'

export function Filtros({ texto, setTexto, tipo, setTipo }: { texto: string; setTexto: (t: string) => void; tipo: Tipo | ''; setTipo: (t: Tipo | '') => void }) {
  return (
    <div className="filtros">
      <label className="busca"><Search size={18} aria-hidden="true" /><input type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ex.: Pikachu ou 25" aria-label="Procurar por nome ou número" /></label>
      <label className="campo-tipo">Tipo <select value={tipo} onChange={(e) => setTipo(e.target.value as Tipo | '')}><option value="">Todos</option>{TIPOS.filter((t) => t !== 'dark').map((t) => <option key={t} value={t}>{NOME_TIPO[t]}</option>)}</select></label>
    </div>
  )
}

export function Pokedex() {
  const jogo = lojaJogo.useValor()
  const [texto, setTexto] = useState('')
  const [tipo, setTipo] = useState<Tipo | ''>('')
  const [so, setSo] = useState<'todos' | 'pegos' | 'faltam'>('todos')
  const lista = procurar(texto, tipo).filter((e) => so === 'todos' || !jogo || jogo.pegos.includes(e.id) === (so === 'pegos'))
  return (
    <main className="pagina">
      <header className="topo-pagina">
        <h1>Pokédex</h1>
        {jogo ? <p>{jogo.nome} capturou <b>{jogo.pegos.length}</b> de 151 e já viu {jogo.vistos.length}.</p> : <p>Os 151 de Kanto. Comece uma jornada para marcar os que você capturar.</p>}
      </header>
      <Filtros {...{ texto, setTexto, tipo, setTipo }} />
      {jogo && <div className="abas" role="group" aria-label="Mostrar">{([['todos', 'Todos'], ['pegos', 'Capturados'], ['faltam', 'Faltam']] as const).map(([k, n]) => <button key={k} aria-pressed={so === k} onClick={() => setSo(k)}>{n}</button>)}</div>}
      {lista.length === 0 && <p className="vazio">Nenhum Pokémon com esse filtro. <button className="ligacao" onClick={() => { setTexto(''); setTipo(''); setSo('todos') }}>Limpar filtros</button></p>}
      <ul className="grade">
        {lista.map((e) => (
          <li key={e.id}><Link to={`/pokedex/${e.id}`} className={`celula de-${e.tipos[0]}`}>
            <small>{numero(e.id)}</small>{jogo?.pegos.includes(e.id) && <span className="pego" title="Capturado">capturado</span>}
            <Sprite id={e.id} /><b>{e.nome}</b><span className="selos">{e.tipos.map((t) => <SeloTipo key={t} tipo={t} pequeno />)}</span>
          </Link></li>
        ))}
      </ul>
    </main>
  )
}
