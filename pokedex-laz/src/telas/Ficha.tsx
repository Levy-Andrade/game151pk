import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Minus, Plus, Volume2 } from 'lucide-react'
import { ESPECIES, NOME_ATRIBUTO, REGIOES, antecessor, especie, familia, fraquezas, golpe, numero, type Atributo } from '../dominio/dados'
import { alternar, atual, lojaTimes, mudarAtual } from '../dominio/times'
import { arte, buscarFicha, type FichaApi } from '../api/pokeapi'
import { gritar } from '../api/som'
import { SeloTipo, Sprite } from '../componentes/basicos'
import { ComoEvolui, OndeEncontrar } from '../componentes/Onde'

const kg = (n: number) => n.toLocaleString('pt-BR')

export function Ficha() {
  const { id: param } = useParams()
  const id = Number(param)
  const existe = Number.isInteger(id) && id >= 1 && id <= ESPECIES.length
  return existe ? <Folha key={id} id={id} /> : <main className="pagina"><h1>Esse número não existe</h1><p>A Pokédex vai do 1 ao {ESPECIES.length}.</p><Link className="cheio" to="/pokedex">Ver a Pokédex</Link></main>
}

function Folha({ id }: { id: number }) {
  const e = especie(id), time = atual(lojaTimes.useValor())
  const noTime = time.membros.some((m) => m.id === id), cheio = time.membros.length >= 6
  const [api, setApi] = useState<FichaApi | null>(null)
  const [erro, setErro] = useState(false)
  const [tentativa, setTentativa] = useState(0)
  const [semArte, setSemArte] = useState(false)
  useEffect(() => {
    let vivo = true
    buscarFicha(id).then((f) => { if (vivo) { setApi(f); setErro(false) } }, () => { if (vivo) setErro(true) })
    return () => { vivo = false }
  }, [id, tentativa])
  const fr = fraquezas(e.tipos), fam = familia(id)
  return (
    <main className={`pagina ficha de-${e.tipos[0]}`}>
      <nav className="vizinhos" aria-label="Outros Pokémon">
        <Link to="/pokedex">Pokédex</Link>
        <span>{id > 1 && <Link to={`/pokedex/${id - 1}`}><ChevronLeft size={18} />{especie(id - 1).nome}</Link>}{id < ESPECIES.length && <Link to={`/pokedex/${id + 1}`}>{especie(id + 1).nome}<ChevronRight size={18} /></Link>}</span>
      </nav>
      <div className="retrato">
        {semArte ? <Sprite id={id} className="grande" /> : <img src={api?.arte ?? arte(id)} alt={e.nome} width={475} height={475} onError={() => setSemArte(true)} />}
      </div>
      <div className="dados">
        <small>{numero(id)}, {REGIOES[e.ger - 1]!.nome}{e.raro && `, ${e.raro}`}</small>
        <h1>{e.nome}</h1>
        <div className="selos">{e.tipos.map((t) => <SeloTipo key={t} tipo={t} />)}</div>
        <div className="da-api" aria-live="polite">
          {api ? <><p lang="en">{api.descricao}</p><dl><div><dt>Categoria</dt><dd lang="en">{api.categoria}</dd></div><div><dt>Habitat</dt><dd>{api.habitat}</dd></div><div><dt>Habilidade</dt><dd lang="en">{api.habilidades.join(' ou ')}</dd></div><div><dt>Altura e peso</dt><dd>{kg(e.altura)} m, {kg(e.peso)} kg</dd></div></dl></>
            : erro ? <p>A PokéAPI não respondeu. O resto da ficha funciona sem ela. <button className="ligacao" onClick={() => { setErro(false); setTentativa(tentativa + 1) }}>Tentar de novo</button></p>
              : <p className="carregando">Consultando a PokéAPI…</p>}
        </div>
        <div className="acoes">
          <button className="cheio" disabled={!noTime && cheio} onClick={() => lojaTimes.mudar((t) => mudarAtual(t, (x) => alternar(x, id)))}>{noTime ? <><Minus size={18} /> Tirar de {time.nome}</> : cheio ? `${time.nome} está cheio` : <><Plus size={18} /> Pôr em {time.nome}</>}</button>
          <button className="vazado" onClick={() => gritar(id, api?.grito, true)}><Volume2 size={18} /> Ouvir</button>
        </div>
      </div>
      <OndeEncontrar id={id} />
      <section className="evolucao-ficha"><h2>Como evolui</h2>
        {fam.length === 1 ? <p>{e.nome} não evolui nem veio de outro.</p> : <div className="familia">{fam.map((etapa, i) => <ul key={i}>{etapa.map((x) => { const v = i ? fam[i - 1]!.flatMap((y) => especie(y).evolui ?? []).find((y) => y.para === x) : undefined; return <li key={x}>{v && <small>{v.como}</small>}<Link to={`/pokedex/${x}`} aria-current={x === id ? 'page' : undefined}><Sprite id={x} /><b>{especie(x).nome}</b></Link></li> })}</ul>)}</div>}
        <ComoEvolui id={id} de={antecessor(id)?.id} para={e.evolui?.map((v) => v.para) ?? []} />
      </section>
      <section><h2>Atributos</h2>
        <table className="barras"><tbody>{(['hp', 'atq', 'def', 'eatq', 'edef', 'vel'] as Atributo[]).map((a, i) => <tr key={a}><th scope="row">{NOME_ATRIBUTO[a]}</th><td>{e.base[i]}</td><td><i style={{ width: `${Math.min(100, (e.base[i]! / 180) * 100)}%` }} /></td></tr>)}</tbody></table>
      </section>
      <section><h2>Ao receber ataques</h2>
        {([['Sofre mais com', (v: number) => v > 1], ['Resiste a', (v: number) => v < 1 && v > 0], ['Não é afetado por', (v: number) => v === 0]] as const).map(([n, f]) => { const l = fr.filter((x) => f(x.vezes)); return l.length > 0 && <div key={n} className="linha"><h3>{n}</h3><ul className="selos">{l.map((x) => <li key={x.tipo}><SeloTipo tipo={x.tipo} />{x.vezes !== 0 && <small>×{x.vezes.toLocaleString('pt-BR')}</small>}</li>)}</ul></div> })}
      </section>
      <section className="aprende"><h2>Golpes que aprende subindo de nível</h2>
        <table><thead><tr><th>Nível</th><th>Golpe</th><th>Tipo</th><th>Força</th><th>PP</th></tr></thead><tbody>{e.aprende.map(([n, g], i) => { const m = golpe(g); return <tr key={i}><td>{n || 'Ao evoluir'}</td><td lang="en">{m.nome}</td><td><SeloTipo tipo={m.tipo} pequeno /></td><td>{m.poder ?? '–'}</td><td>{m.pp}</td></tr> })}</tbody></table>
        <p className="nota">Com máquinas, aprende mais {e.mt.length}. Veja todos ao montar o time.</p>
      </section>
    </main>
  )
}
