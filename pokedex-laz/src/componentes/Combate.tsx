import { useEffect, useReducer, useRef, useState, type KeyboardEvent } from 'react'
import { ArrowLeft, FastForward } from 'lucide-react'
import { ativo, efeito, golpesAtuais, aparencia, obrigado, temGolpe, type Acao, type Batalha, type Evento, type L } from '../dominio/batalha'
import { especie, golpe, type Status, type Tipo } from '../dominio/dados'
import { machuca, vidaMax } from '../dominio/lutador'
import type { Lance } from '../dominio/sala'
import { gritar, tocar } from '../api/som'
import { SeloStatus, SeloTipo, Sprite, Vida } from './basicos'

interface Figura { especie: number; nome: string; i: number; hp: number; max: number; nivel: number; status: Status | null; some: boolean; caiu: boolean; k: number }
interface Visao { lados: [Figura, Figura]; texto: string; golpe: { lado: L; tipo: Tipo; fisico: boolean; dano: boolean; k: number } | null; ferido: { lado: L; k: number } | null }
interface Estado { b: Batalha; v: Visao; fila: Evento[]; atual: Evento | null; n: number; k: number }
type Passo = { p: 'avancar' } | { p: 'lance'; lance: Lance }

function figura(b: Batalha, l: L, i = b.lados[l].ativo, k = 0): Figura {
  const x = b.lados[l].time[i]!
  return { especie: x.especie, nome: especie(x.especie).nome, i, hp: x.hp, max: vidaMax(x), nivel: x.nivel, status: x.status, some: false, caiu: x.hp <= 0, k }
}
function aplicar(s: Estado, e: Evento, n: number): Visao {
  const v: Visao = { ...s.v, lados: [...s.v.lados], golpe: null, ferido: null }
  const muda = (l: L, f: Partial<Figura>) => { v.lados[l] = { ...v.lados[l], ...f } }
  switch (e.e) {
    case 'texto': v.texto = e.t; break
    case 'golpe': v.golpe = { lado: e.lado, tipo: e.tipo, fisico: e.fisico, dano: e.dano, k: n }; break
    case 'vida': if (e.tom === 'dano' && e.hp < v.lados[e.lado].hp) v.ferido = { lado: e.lado, k: n }; muda(e.lado, { hp: e.hp }); break
    case 'status': muda(e.lado, { status: e.status }); break
    case 'entra': v.lados[e.lado] = { ...figura(s.b, e.lado, e.i, n), hp: e.hp, status: e.status, caiu: false }; break
    case 'some': muda(e.lado, { some: e.some }); break
    case 'forma': muda(e.lado, { especie: e.especie, k: n }); break
    case 'desmaia': muda(e.lado, { caiu: true, status: null }); break
  }
  return v
}
function redutor(s: Estado, a: Passo): Estado {
  let base = s
  if (a.p === 'lance') {
    if (a.lance.k <= s.k) return s
    base = { ...s, k: a.lance.k, b: a.lance.batalha, fila: [...s.fila, ...a.lance.eventos] }
    /* Ainda contando o lance anterior: o novo entra na fila */
    if (s.atual) return base
  }
  const [e, ...fila] = base.fila
  if (!e) return { ...base, atual: null }
  return { ...base, fila, atual: e, v: aplicar(base, e, s.n + 1), n: s.n + 1 }
}
const tempo = (e: Evento) => ({ texto: 1050, golpe: 480, vida: 520, status: 120, entra: 650, some: 260, forma: 500, desmaia: 650 })[e.e]
function abertura(b: Batalha): Evento[] {
  const n = (l: L) => especie(ativo(b.lados[l]).especie).nome
  return [`${b.lados[1].nome} chamou ${n(1)}!`, `Vai, ${n(0)}!`].map((t) => ({ e: 'texto', t, outro: t }))
}

interface Props {
  inicial: Batalha
  /** Último turno resolvido, pelo computador ou pelo anfitrião da sala */
  lance: Lance | null
  aoAgir: (a: Acao) => void
  aoEntrar: (i: number) => void
  aoFim: () => void
  aoDesistir?: () => void
  /** Os dois lados jogam sozinhos: é a demonstração da página inicial */
  auto?: { pensar: (b: Batalha) => void }
}

export function Combate({ inicial, lance, aoAgir, aoEntrar, aoFim, aoDesistir, auto }: Props) {
  const [s, despachar] = useReducer(redutor, inicial, (b): Estado => {
    const [e, ...fila] = abertura(b)
    return { b, fila, atual: e!, n: 0, k: 0, v: { lados: [figura(b, 0), figura(b, 1)], texto: (e as { t: string }).t, golpe: null, ferido: null } }
  })
  const [painel, setPainel] = useState<'menu' | 'golpes' | 'time' | 'desistir'>('menu')
  const [enviado, setEnviado] = useState<number | null>(null)
  const [rapido, setRapido] = useState(false)
  const caixa = useRef<HTMLDivElement>(null)
  const { b, v, atual } = s
  const contando = !!atual

  useEffect(() => { if (lance) despachar({ p: 'lance', lance }) }, [lance])
  useEffect(() => {
    if (!atual) return
    const t = setTimeout(() => despachar({ p: 'avancar' }), tempo(atual) * (rapido ? 0.4 : 1))
    return () => clearTimeout(t)
  }, [atual, rapido])

  useEffect(() => {
    if (!atual || auto) return
    if (atual.e === 'golpe' && atual.dano) tocar('bate')
    if (atual.e === 'texto') { if (atual.t.startsWith('É super')) tocar('forte'); else if (atual.t.startsWith('Não foi muito')) tocar('fraco') }
    if (atual.e === 'vida' && atual.tom === 'cura') tocar('cura')
    if (atual.e === 'desmaia') tocar('desmaia')
    if (atual.e === 'entra') gritar(inicial.lados[atual.lado].time[atual.i]!.especie)
  }, [atual, auto, inicial])

  const pensar = auto?.pensar
  useEffect(() => {
    if (!pensar || contando) return
    const t = setTimeout(() => (b.fim ? aoFim() : pensar(b)), b.fim ? 1600 : 350)
    return () => clearTimeout(t)
  }, [pensar, contando, b, aoFim])

  /* Já mandei minha escolha e o turno ainda não voltou */
  const esperando = enviado === s.k
  const mandar = (f: () => void) => { setEnviado(s.k); setPainel('menu'); f() }
  const agir = (a: Acao) => mandar(() => aoAgir(a))
  const trocaObrigatoria = !contando && b.precisaTrocar[0] && !b.fim
  const outroEscolhe = !contando && !b.precisaTrocar[0] && b.precisaTrocar[1] && !b.fim
  const preso = !contando && !b.fim && !b.precisaTrocar[0] && obrigado(b.lados[0])
  const aberto = trocaObrigatoria ? 'time' : painel
  const livre = !contando && !auto && !esperando && !outroEscolhe
  useEffect(() => { if (livre) caixa.current?.querySelector<HTMLButtonElement>('.opcoes button:not(:disabled), .seguir')?.focus({ preventScroll: true }) }, [livre, aberto])

  function setas(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'Escape' && !trocaObrigatoria) { setPainel('menu'); return }
    if (!e.key.startsWith('Arrow')) return
    const bs = [...caixa.current!.querySelectorAll<HTMLButtonElement>('.opcoes button:not(:disabled)')]
    const i = bs.indexOf(document.activeElement as HTMLButtonElement)
    if (i < 0) return
    e.preventDefault()
    const colunas = getComputedStyle(bs[0]!.parentElement!).gridTemplateColumns.split(' ').length || 1
    bs[i + ({ ArrowRight: 1, ArrowLeft: -1, ArrowDown: colunas, ArrowUp: -colunas }[e.key] ?? 0)]?.focus()
  }
  const trocar = (i: number) => { if (trocaObrigatoria) mandar(() => aoEntrar(i)); else agir({ tipo: 'trocar', i }) }

  const [eu, ele] = v.lados
  const meuTime = b.lados[0].time, rival = b.lados[1].nome
  const nome = especie(ativo(b.lados[0]).especie).nome

  return (
    <div className={`combate${auto ? ' auto' : ''}`} ref={caixa} onKeyDown={auto ? undefined : setas}>
      <div className="cena" aria-hidden={!!auto}>
        <div className="base dele" /><div className="base meu" />
        <Lutando f={ele} l={1} v={v} /><Lutando f={eu} l={0} v={v} />
        <div className="placa dele">
          <b>{ele.nome} <SeloStatus s={ele.status} /></b><small>Nv. {ele.nivel}</small>
          <Vida hp={ele.hp} max={ele.max} />
          <Bolinhas time={b.lados[1].time} vista={ele} />
        </div>
        <div className="placa meu">
          <b>{eu.nome} <SeloStatus s={eu.status} /></b><small>Nv. {eu.nivel}</small>
          <Vida hp={eu.hp} max={eu.max} />
          <span className="numeros">{eu.hp} / {eu.max}</span>
          <Bolinhas time={meuTime} vista={eu} />
        </div>
        {v.golpe?.dano && <div key={v.golpe.k} className={`raio de-${v.golpe.lado} t-${v.golpe.tipo}`}>{Array.from({ length: 7 }, (_, i) => <i key={i} />)}</div>}
      </div>

      {auto ? <p className="fala" aria-hidden="true">{v.texto}</p> : (
        <div className="comandos">
          {contando ? (
            <button className="fala" onClick={() => despachar({ p: 'avancar' })} aria-live="polite">{v.texto}</button>
          ) : b.fim ? (
            <div className="acabou"><p className="fala">{v.texto}</p><button className="cheio seguir" onClick={aoFim}>Ver resultado</button></div>
          ) : aberto === 'desistir' ? (
            <div className="escolha"><p className="fala">Desistir conta como derrota. Tem certeza?</p><div className="opcoes quatro"><button onClick={() => setPainel('menu')}>Continuar lutando</button><button onClick={aoDesistir}>Desistir</button></div></div>
          ) : esperando || outroEscolhe ? (
            <div className="acabou"><p className="fala espera">Esperando {rival}{outroEscolhe ? ' chamar outro Pokémon' : ' escolher'}</p>{aoDesistir && <button className="voltar" onClick={() => setPainel('desistir')}>Desistir</button>}</div>
          ) : preso ? (
            <div className="acabou"><p className="fala">{nome} ainda está no meio do golpe.</p><button className="cheio seguir" onClick={() => agir({ tipo: 'golpe', i: 0 })}>Continuar</button></div>
          ) : aberto === 'menu' ? (
            <div className="escolha"><p className="fala">O que {nome} vai fazer?</p>
              <div className="opcoes quatro">
                <button onClick={() => (temGolpe(b.lados[0]) ? setPainel('golpes') : agir({ tipo: 'golpe', i: 0 }))}>Lutar</button>
                <button onClick={() => setPainel('time')} disabled={meuTime.filter((l) => l.hp > 0).length < 2}>Trocar</button>
                {aoDesistir && <button onClick={() => setPainel('desistir')}>Desistir</button>}
              </div>
            </div>
          ) : aberto === 'golpes' ? (
            <div className="escolha"><Voltar f={() => setPainel('menu')} />
              <div className="opcoes golpes">
                {golpesAtuais(b.lados[0]).map((g, i) => {
                  const m = golpe(g.id), ef = efeito(m, m.tipo, aparencia(b.lados[1]))
                  const dica = !machuca(g.id) || m.esp === 'transformar' ? '' : ef === 0 ? 'Sem efeito' : ef > 1 ? 'Super efetivo' : ef < 1 ? 'Pouco efetivo' : ''
                  return <button key={g.id} disabled={g.pp <= 0} onClick={() => agir({ tipo: 'golpe', i })} className={`borda-${m.tipo}`}>
                    <b>{m.nome}</b><span><SeloTipo tipo={m.tipo} pequeno /> PP {g.pp}/{m.pp}{m.poder ? `, força ${m.poder}` : ''}</span>{dica && <em>{dica}</em>}
                  </button>
                })}
              </div>
            </div>
          ) : (
            <div className="escolha">{trocaObrigatoria ? <p className="fala">Quem entra agora?</p> : <Voltar f={() => setPainel('menu')} />}
              <div className="opcoes time">
                {meuTime.map((l, i) => <button key={l.uid} disabled={l.hp <= 0 || i === b.lados[0].ativo} onClick={() => trocar(i)}><Sprite id={l.especie} /><b>{especie(l.especie).nome} <SeloStatus s={l.status} /></b><span>{l.hp}/{vidaMax(l)}</span><Vida hp={l.hp} max={vidaMax(l)} /></button>)}
              </div>
            </div>
          )}
          <button className={`icone turbo${rapido ? ' ligado' : ''}`} aria-pressed={rapido} onClick={() => setRapido(!rapido)} aria-label="Acelerar a batalha" title="Acelerar a batalha"><FastForward size={18} /></button>
        </div>
      )}
    </div>
  )
}

const Voltar = ({ f }: { f: () => void }) => <button className="voltar" onClick={f}><ArrowLeft size={16} /> Voltar</button>
const Bolinhas = ({ time, vista }: { time: { hp: number }[]; vista: Figura }) => {
  const de = time.filter((x, i) => (i === vista.i ? vista.hp : x.hp) > 0).length
  return <span className="bolinhas" role="img" aria-label={`${de} de ${time.length} em pé`}>{time.map((x, i) => <i key={i} className={(i === vista.i ? vista.hp : x.hp) > 0 ? '' : 'fora'} />)}</span>
}
function Lutando({ f, l, v }: { f: Figura; l: L; v: Visao }) {
  const ataca = v.golpe?.lado === l && (v.golpe.fisico || !v.golpe.dano), ferido = v.ferido?.lado === l
  return (
    <div className={`lutador ${l === 0 ? 'meu' : 'dele'}${f.caiu ? ' caiu' : ''}${f.some ? ' some' : ''}`}>
      <div key={`e${f.k}`} className="chega"><div key={ferido ? `f${v.ferido!.k}` : ataca ? `a${v.golpe!.k}` : 'q'} className={ferido ? 'ferido' : ataca ? (v.golpe!.dano ? 'avanca' : 'pulsa') : ''}><Sprite id={f.especie} costas={l === 0} animado /></div></div>
    </div>
  )
}
