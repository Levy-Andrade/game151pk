import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { especie } from '../dominio/dados'
import { JOGOS, buscarOnde, lojaJogo, type Encontro, type NoJogo, type Onde } from '../dominio/onde'
import { Sprite } from './basicos'

export function EscolherJogo({ rotulo = 'Jogo' }: { rotulo?: string }) {
  const jogo = lojaJogo.useValor()
  return <label className="campo">{rotulo} <select value={jogo} onChange={(e) => lojaJogo.gravar(Number(e.target.value))}><option value={-1}>Todos</option>{JOGOS.map((j, i) => <option key={j.nome} value={i}>{j.nome} ({j.ano})</option>)}</select></label>
}

/** "Como evolui" e "Onde encontrar", jogo por jogo. */
export function OndeEncontrar({ id }: { id: number }) {
  const [o, setO] = useState<Onde | null>(null), [erro, setErro] = useState(false), [vez, setVez] = useState(0)
  const jogo = lojaJogo.useValor()
  useEffect(() => {
    let vivo = true
    buscarOnde(id).then((x) => { if (vivo) { setO(x); setErro(false) } }, () => { if (vivo) setErro(true) })
    return () => { vivo = false }
  }, [id, vez])
  const e = especie(id)
  return (
    <section className="onde" aria-live="polite">
      <div className="onde-topo"><h2>Onde encontrar {e.nome}</h2><EscolherJogo rotulo="Estou jogando" /></div>
      {erro ? <p>Não deu para carregar os locais. <button className="ligacao" onClick={() => { setErro(false); setVez(vez + 1) }}>Tentar de novo</button></p>
        : !o ? <p className="espera">Procurando nos jogos</p>
          : jogo >= 0 ? <UmJogo key={jogo} id={id} o={o} jogo={jogo} /> : <Todos id={id} o={o} />}
    </section>
  )
}

function Todos({ id, o }: { id: number; o: Onde }) {
  return <>
    {o.jogos.length ? <p>Dá para conseguir em {o.jogos.length} {o.jogos.length === 1 ? 'jogo' : 'jogos'}. Toque em um para ver os detalhes.</p> : <p>Não dá para conseguir sozinho em nenhum jogo da lista: costuma vir por evento, distribuição ou transferência.</p>}
    <ul className="jogos">{o.jogos.map((x) => <li key={x.jogo}><details><summary><b>{JOGOS[x.jogo]!.nome}</b><small>{JOGOS[x.jogo]!.ano}</small><span>{x.resumo}</span></summary><Detalhe id={id} x={x} /></details></li>)}</ul>
    {o.soTroca.length > 0 && <p className="nota">Existe, mas só por troca, transferência ou evento em: {o.soTroca.map((i) => JOGOS[i]!.nome).join(', ')}.</p>}
  </>
}
function UmJogo({ id, o, jogo }: { id: number; o: Onde; jogo: number }) {
  const x = o.jogos.find((k) => k.jogo === jogo), nome = JOGOS[jogo]!.nome
  if (x) return <div className="um-jogo"><h3>{nome}</h3><Detalhe id={id} x={x} /></div>
  return <div className="um-jogo"><h3>{nome}</h3><p>{o.soTroca.includes(jogo) ? `Neste jogo, ${especie(id).nome} só vem por troca, transferência ou evento.` : `${especie(id).nome} não existe neste jogo.`}</p>
    {o.jogos.length > 0 && <p>Dá para conseguir em {o.jogos.slice(0, 4).map((k) => JOGOS[k.jogo]!.nome).join(', ')}{o.jogos.length > 4 ? ` e mais ${o.jogos.length - 4}` : ''}. <button className="ligacao" onClick={() => lojaJogo.gravar(-1)}>Ver todos os jogos</button></p>}</div>
}

const PRIMEIROS = 8
function Detalhe({ id, x }: { id: number; x: NoJogo }) {
  const [tudo, setTudo] = useState(false)
  if (x.vemDe) {
    const de = especie(x.vemDe.id)
    return <p className="vem-de"><Sprite id={de.id} /><span>{x.vemDe.jeito === 'evolui' ? <>Não aparece na natureza. Consiga <Link to={`/pokedex/${de.id}`}>{de.nome}</Link> e evolua.</> : <>Não aparece na natureza. Deixe <Link to={`/pokedex/${de.id}`}>{de.nome}</Link> na creche para ter um ovo de {especie(id).nome}.</>}</span></p>
  }
  const lista = tudo ? x.encontros : x.encontros.slice(0, PRIMEIROS)
  const comChance = x.encontros.some((k) => k.chance)
  return <>
    <table className="locais"><thead><tr><th>Lugar</th><th>Como</th><th>Nível</th>{comChance && <th>Chance</th>}</tr></thead>
      <tbody>{lista.map((k, i) => <tr key={i}><td><b lang="en">{k.lugar}</b>{k.parte && <small lang="en">{k.parte}</small>}<Marcas k={k} /></td><td>{k.metodo}{k.quando && <small>{k.quando}</small>}</td><td data-rotulo="Nível">{k.nivel}</td>{comChance && <td data-rotulo="Chance">{k.chance || '–'}</td>}</tr>)}</tbody></table>
    {x.encontros.length > PRIMEIROS && <button className="ligacao" onClick={() => setTudo(!tudo)}>{tudo ? 'Mostrar menos' : `Mostrar mais ${x.encontros.length - PRIMEIROS}`}</button>}
  </>
}
const Marcas = ({ k }: { k: Encontro }) => (k.versao || k.forma || k.expansao ? <span className="marcas">{k.versao && <i>Só em {k.versao}</i>}{k.forma && <i>Forma de {k.forma}</i>}{k.expansao && <i>{k.expansao}</i>}</span> : null)

/** Jeitos de chegar até este Pokémon evoluindo. */
export function ComoEvolui({ id, de, para }: { id: number; de?: number; para: number[] }) {
  const alvos = [...(de ? [id] : []), ...para]
  const [l, setL] = useState<Record<number, Onde>>({})
  const chave = alvos.join()
  useEffect(() => { let vivo = true; for (const x of chave.split(',').filter(Boolean).map(Number)) buscarOnde(x).then((o) => { if (vivo) setL((a) => ({ ...a, [x]: o })) }, () => {}); return () => { vivo = false } }, [chave])
  if (!alvos.length) return null
  return <ul className="como-evolui">{alvos.map((x) => <li key={x}>
    <p>{x === id ? <><Link to={`/pokedex/${de}`}>{especie(de!).nome}</Link> evolui para <b>{especie(x).nome}</b></> : <><b>{especie(id).nome}</b> evolui para <Link to={`/pokedex/${x}`}>{especie(x).nome}</Link></>}</p>
    <ul>{l[x]?.evolucoes.map((k, i) => <li key={i}>{k.texto}.{k.forma && <i>Forma de {k.forma}</i>}{k.jogos && <small>{k.jogos}</small>}</li>)}</ul></li>)}</ul>
}
