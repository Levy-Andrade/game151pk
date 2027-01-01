import { Link, useSearchParams } from 'react-router-dom'
import { REGIOES, TIPOS, type Tipo } from '../dominio/dados'
import { Grade, type Filtro } from '../componentes/Escolher'

export function Pokedex() {
  const [q, setQ] = useSearchParams()
  const ger = Number(q.get('regiao')) || 0
  const tipo = (TIPOS as string[]).includes(q.get('tipo') ?? '') ? (q.get('tipo') as Tipo) : ''
  const filtro: Filtro = { texto: q.get('busca') ?? '', tipo, ger }
  /* O filtro fica no endereço: voltar da ficha mantém a busca, e dá para compartilhar */
  const muda = (f: Filtro) => setQ({ ...(f.texto && { busca: f.texto }), ...(f.ger && { regiao: String(f.ger) }), ...(f.tipo && { tipo: f.tipo }) }, { replace: true })
  return (
    <main className="pagina">
      <header className="topo-pagina"><h1>{REGIOES.find((r) => r.ger === ger)?.nome ?? 'Pokédex'}</h1><p>Toque em um Pokémon para ver onde encontrar, como evolui, fraquezas e golpes. Escolha o seu jogo para ver só o que aparece nele.</p></header>
      <Grade porJogo filtro={filtro} muda={muda} celula={(e, miolo, classe) => <Link to={`/pokedex/${e.id}`} className={classe}>{miolo}</Link>} />
    </main>
  )
}
