import { useState } from 'react'
import { Shuffle, X } from 'lucide-react'
import { especie, numero, procurar, type Tipo } from '../dominio/dados'
import { iniciar, type Batalha } from '../dominio/batalha'
import { GINASIOS, LIGA } from '../dominio/lideres'
import { montar, rivalSurpresa } from '../dominio/livre'
import { NIVEIS, lojaEscolha, lojaPlacar, type Escolha } from '../dominio/guardado'
import { Combate } from '../componentes/Combate'
import { Sprite } from '../componentes/basicos'
import { adiantar, sprite } from '../api/pokeapi'
import { Filtros } from './Pokedex'

const LIDERES = [...GINASIOS, ...LIGA]
const sorteio = (n: number, fora: number[] = []) => { const s = new Set(fora); const l: number[] = []; while (l.length < n) { const x = 1 + Math.floor(Math.random() * 151); if (!s.has(x)) { s.add(x); l.push(x) } } return l }

export function BatalhaLivre() {
  const c = lojaEscolha.useValor(), placar = lojaPlacar.useValor()
  const [luta, setLuta] = useState<{ n: number; b: Batalha } | null>(null)
  const [fim, setFim] = useState<Batalha | null>(null)
  const [lado, setLado] = useState<'meus' | 'deles'>('meus')
  const [texto, setTexto] = useState('')
  const [tipo, setTipo] = useState<Tipo | ''>('')
  const muda = (f: Partial<Escolha>) => lojaEscolha.gravar({ ...c, ...f })
  const alvo = c.rival === 'escolher' ? lado : 'meus'
  const lista = c[alvo], cheio = lista.length >= c.tamanho
  const pronto = c.meus.length === c.tamanho && (c.rival !== 'escolher' || c.deles.length === c.tamanho)

  function tocarEm(id: number) {
    if (lista.includes(id)) { muda({ [alvo]: lista.filter((x) => x !== id) }); return }
    const nova = cheio ? [...lista.slice(0, -1), id] : [...lista, id]
    muda({ [alvo]: nova })
    if (alvo === 'meus' && c.rival === 'escolher' && nova.length === c.tamanho && c.deles.length < c.tamanho) setLado('deles')
  }
  function lutar() {
    const l = LIDERES.find((x) => x.id === c.rival)
    const deles = l ? [...l.time].sort((a, b) => b[1] - a[1]).slice(0, c.tamanho).map(([x]) => x).reverse() : c.rival === 'surpresa' ? rivalSurpresa(c.meus, Math.random) : c.deles
    adiantar([...c.meus.map((x) => sprite(x, true)), ...deles.map((x) => sprite(x))])
    setFim(null)
    setLuta((a) => ({ n: (a?.n ?? 0) + 1, b: iniciar({ nome: 'Você', time: montar(c.meus, c.nivel, Math.random) }, { nome: l?.nome ?? 'Rival', time: montar(deles, c.nivel, Math.random) }) }))
    scrollTo(0, 0)
  }
  function acabou(b: Batalha) {
    lojaPlacar.mudar((p) => (b.fim === 'vitoria' ? { ...p, vitorias: p.vitorias + 1 } : { ...p, derrotas: p.derrotas + 1 }))
    setFim(b)
  }

  if (luta) return (
    <main className="pagina em-luta">
      {fim ? (
        <div className="resultado">
          <h1>{fim.fim === 'vitoria' ? 'Você venceu!' : 'Não foi desta vez'}</h1>
          <p>{fim.fim === 'vitoria' ? `Batalha vencida em ${fim.turno - 1} ${fim.turno === 2 ? 'turno' : 'turnos'}.` : 'Olhe a vantagem de tipo do rival e tente outro time.'} Placar: {placar.vitorias} vitórias e {placar.derrotas} derrotas.</p>
          <ul>{fim.lados[0].time.map((l) => <li key={l.uid} className={l.hp <= 0 ? 'fora' : ''}><Sprite id={l.especie} />{especie(l.especie).nome}</li>)}</ul>
          <div className="acoes"><button className="cheio" onClick={lutar}>Lutar de novo</button><button className="vazado" onClick={() => setLuta(null)}>Trocar o time</button></div>
        </div>
      ) : <div className="portatil"><Combate key={luta.n} batalha={luta.b} esperteza={0.9} aoFim={acabou} /></div>}
    </main>
  )

  return (
    <main className="pagina livre">
      <header className="topo-pagina"><h1>Batalha livre</h1><p>Escolha qualquer um dos 151. Todos lutam no mesmo nível, com os melhores golpes que aprendem.</p></header>
      <div className="ajustes">
        <fieldset><legend>Formato</legend>{([1, 3, 6] as const).map((n) => <button key={n} aria-pressed={c.tamanho === n} onClick={() => muda({ tamanho: n, meus: c.meus.slice(0, n), deles: c.deles.slice(0, n) })}>{n} contra {n}</button>)}</fieldset>
        <label>Nível <select value={c.nivel} onChange={(e) => muda({ nivel: Number(e.target.value) })}>{NIVEIS.map((n) => <option key={n}>{n}</option>)}</select></label>
        <label>Rival <select value={c.rival} onChange={(e) => { muda({ rival: e.target.value }); setLado('meus') }}><option value="escolher">Eu escolho</option><option value="surpresa">Surpresa</option><optgroup label="Líderes de ginásio">{GINASIOS.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}</optgroup><optgroup label="Elite dos Quatro">{LIGA.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}</optgroup></select></label>
      </div>
      <div className="confronto">
        <Time titulo="Seu time" ids={c.meus} n={c.tamanho} ativo={alvo === 'meus'} escolher={c.rival === 'escolher' ? () => setLado('meus') : undefined} tirar={(id) => muda({ meus: c.meus.filter((x) => x !== id) })} sortear={() => muda({ meus: sorteio(c.tamanho) })} />
        <strong aria-hidden="true">vs</strong>
        {c.rival === 'escolher' ? <Time titulo="Rival" ids={c.deles} n={c.tamanho} ativo={alvo === 'deles'} escolher={() => setLado('deles')} tirar={(id) => muda({ deles: c.deles.filter((x) => x !== id) })} sortear={() => muda({ deles: sorteio(c.tamanho) })} />
          : <div className="escalacao"><h2>{LIDERES.find((l) => l.id === c.rival)?.nome ?? 'Rival surpresa'}</h2><p>{c.rival === 'surpresa' ? 'Sorteado na hora, com força parecida com a do seu time.' : 'Usa o time do FireRed, no nível que você escolheu.'}</p></div>}
      </div>
      <div className="barra-lutar"><button className="cheio" disabled={!pronto} onClick={lutar}>{pronto ? 'Começar batalha' : `Escolha ${c.tamanho} ${c.meus.length < c.tamanho ? 'para o seu time' : 'para o rival'}`}</button></div>
      <h2 className="escolhendo">{alvo === 'meus' ? 'Escolha para o seu time' : 'Escolha para o rival'}</h2>
      <Filtros {...{ texto, setTexto, tipo, setTipo }} />
      <ul className="grade miuda">{procurar(texto, tipo).map((e) => <li key={e.id}><button className={`celula de-${e.tipos[0]}`} aria-pressed={lista.includes(e.id)} onClick={() => tocarEm(e.id)}><small>{numero(e.id)}</small><Sprite id={e.id} /><b>{e.nome}</b></button></li>)}</ul>
    </main>
  )
}
function Time({ titulo, ids, n, ativo, escolher, tirar, sortear }: { titulo: string; ids: number[]; n: number; ativo: boolean; escolher?: () => void; tirar: (id: number) => void; sortear: () => void }) {
  return (
    <div className={`escalacao${ativo && escolher ? ' ativo' : ''}`}>
      <h2>{escolher ? <button aria-pressed={ativo} onClick={escolher}>{titulo}</button> : titulo}<button className="icone" onClick={sortear} aria-label={`Sortear ${titulo.toLowerCase()}`} title="Sortear"><Shuffle size={17} /></button></h2>
      <ul>{Array.from({ length: n }, (_, i) => ids[i]).map((id, i) => <li key={i}>{id ? <button onClick={() => tirar(id)} aria-label={`Tirar ${especie(id).nome}`}><Sprite id={id} /><span>{especie(id).nome}</span><X size={14} /></button> : <span className="vaga">Vaga</span>}</li>)}</ul>
    </div>
  )
}
