import { useCallback, useEffect, useReducer, useRef, useState, type KeyboardEvent } from 'react'
import { ArrowLeft, FastForward } from 'lucide-react'
import { ativo, efeito, golpesAtuais, aparencia, jogar, obrigado, substituir, temGolpe, type Acao, type Batalha, type Evento, type L } from '../dominio/batalha'
import { especie, golpe, type Status, type Tipo } from '../dominio/dados'
import { pensar } from '../dominio/ia'
import { ITENS, type Bolsa, type Item } from '../dominio/itens'
import { vidaMax, xpPara } from '../dominio/lutador'
import { gritar, tocar } from '../api/som'
import { SeloStatus, SeloTipo, Sprite, Vida } from './basicos'

interface Figura { especie: number; nome: string; i: number; hp: number; max: number; nivel: number; xp: number; status: Status | null; some: boolean; caiu: boolean; k: number }
interface Visao { lados: [Figura, Figura]; texto: string; golpe: { lado: L; tipo: Tipo; fisico: boolean; dano: boolean; k: number } | null; ferido: { lado: L; k: number } | null; bola: { item: Item; balancos: number; pegou: boolean; k: number } | null }
interface Estado { b: Batalha; v: Visao; fila: Evento[]; atual: Evento | null; n: number }
type Passo = { p: 'avancar' } | { p: 'jogar'; b: Batalha; eventos: Evento[] }

function figura(b: Batalha, l: L, i = b.lados[l].ativo, k = 0): Figura {
  const x = b.lados[l].time[i]!
  return { especie: x.especie, nome: especie(x.especie).nome, i, hp: x.hp, max: vidaMax(x), nivel: x.nivel, xp: x.xp, status: x.status, some: false, caiu: x.hp <= 0, k }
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
    case 'xp': if (e.i === v.lados[0].i) { const l = s.b.lados[0].time[e.i]!; muda(0, { nivel: e.nivel, xp: e.xp, hp: e.hp, max: vidaMax({ ...l, nivel: e.nivel }) }) } break
    case 'bola': v.bola = { item: e.bola, balancos: e.balancos, pegou: e.pegou, k: n }; break
  }
  if (e.e === 'texto' && v.bola && !v.bola.pegou) v.bola = null
  return v
}
function redutor(s: Estado, a: Passo): Estado {
  const base = a.p === 'jogar' ? { ...s, b: a.b, fila: a.eventos } : s
  const [e, ...fila] = base.fila
  if (!e) return { ...base, atual: null }
  return { ...base, fila, atual: e, v: aplicar(base, e, s.n + 1), n: s.n + 1 }
}
const tempo = (e: Evento) => ({ texto: 1050, golpe: 480, vida: 520, status: 120, entra: 650, some: 260, forma: 500, desmaia: 650, xp: 280, bola: 0 }[e.e] || (e.e === 'bola' ? 900 + e.balancos * 620 : 300))
function abertura(b: Batalha): Evento[] {
  const n = (l: L) => especie(ativo(b.lados[l]).especie).nome
  return [{ e: 'texto', t: b.selvagem ? `Um ${n(1)} selvagem apareceu!` : `${b.lados[1].nome} quer batalhar e chamou ${n(1)}!` }, { e: 'texto', t: `Vai, ${n(0)}!` }]
}

interface Props {
  batalha: Batalha
  esperteza: number
  bolsa?: Bolsa
  aoGastar?: (item: Item) => void
  aoFim?: (b: Batalha) => void
  /** Os dois lados jogam sozinhos: é a demonstração da página inicial */
  auto?: boolean
}

export function Combate({ batalha, esperteza, bolsa, aoGastar, aoFim, auto }: Props) {
  const [s, despachar] = useReducer(redutor, batalha, (b): Estado => {
    const [e, ...fila] = abertura(b)
    return { b, fila, atual: e!, n: 0, v: { lados: [figura(b, 0), figura(b, 1)], texto: (e as { t: string }).t, golpe: null, ferido: null, bola: null } }
  })
  const [painel, setPainel] = useState<'menu' | 'golpes' | 'time' | 'bolsa' | { alvo: Item }>('menu')
  const [rapido, setRapido] = useState(false)
  const caixa = useRef<HTMLDivElement>(null)
  const { b, v, atual } = s
  const contando = !!atual

  useEffect(() => {
    if (!atual) return
    const t = setTimeout(() => despachar({ p: 'avancar' }), tempo(atual) * (rapido ? 0.4 : 1))
    return () => clearTimeout(t)
  }, [atual, rapido])

  useEffect(() => {
    if (!atual || auto) return
    if (atual.e === 'golpe' && atual.dano) tocar('bate')
    if (atual.e === 'texto') { if (atual.t.startsWith('É super')) tocar('forte'); else if (atual.t.startsWith('Não foi muito')) tocar('fraco'); else if (atual.t.includes('subiu para o nível')) tocar('nivel') }
    if (atual.e === 'vida' && atual.tom === 'cura') tocar('cura')
    if (atual.e === 'desmaia') tocar('desmaia')
    if (atual.e === 'bola') tocar('bola')
    if (atual.e === 'texto' && atual.t.includes('foi capturado')) tocar('pegou')
    if (atual.e === 'entra') gritar(batalha.lados[atual.lado].time[atual.i]!.especie)
  }, [atual, auto, batalha])

  const agir = useCallback((ac: Acao) => {
    const r = jogar(b, ac, pensar(b, 1, Math.random, esperteza), Math.random)
    setPainel('menu')
    despachar({ p: 'jogar', b: r.batalha, eventos: r.eventos })
  }, [b, esperteza])

  useEffect(() => {
    if (!auto || contando) return
    const t = setTimeout(() => {
      if (b.fim) aoFim?.(b)
      else if (b.precisaTrocar) { const r = substituir(b, b.lados[0].time.findIndex((x) => x.hp > 0)); despachar({ p: 'jogar', b: r.batalha, eventos: r.eventos }) } else agir(pensar(b, 0, Math.random, 0.8))
    }, b.fim ? 1600 : 350)
    return () => clearTimeout(t)
  }, [auto, contando, b, agir, aoFim])

  const trocaObrigatoria = !contando && b.precisaTrocar && !b.fim
  const preso = !contando && !b.fim && !b.precisaTrocar && obrigado(b.lados[0])
  const aberto = trocaObrigatoria ? 'time' : painel
  const chave = typeof aberto === 'string' ? aberto : 'alvo'
  useEffect(() => { if (!contando && !auto) caixa.current?.querySelector<HTMLButtonElement>('.opcoes button:not(:disabled), .seguir')?.focus({ preventScroll: true }) }, [contando, auto, chave])

  function setas(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'Escape' && !trocaObrigatoria) { setPainel(chave === 'alvo' ? 'bolsa' : 'menu'); return }
    if (!e.key.startsWith('Arrow')) return
    const bs = [...caixa.current!.querySelectorAll<HTMLButtonElement>('.opcoes button:not(:disabled)')]
    const i = bs.indexOf(document.activeElement as HTMLButtonElement)
    if (i < 0) return
    e.preventDefault()
    const colunas = getComputedStyle(bs[0]!.parentElement!).gridTemplateColumns.split(' ').length || 1
    bs[i + ({ ArrowRight: 1, ArrowLeft: -1, ArrowDown: colunas, ArrowUp: -colunas }[e.key] ?? 0)]?.focus()
  }
  const trocar = (i: number) => {
    if (!trocaObrigatoria) { agir({ tipo: 'trocar', i }); return }
    const r = substituir(b, i)
    setPainel('menu')
    despachar({ p: 'jogar', b: r.batalha, eventos: r.eventos })
  }
  function usar(item: Item, alvo: number) {
    aoGastar?.(item)
    agir({ tipo: 'item', item, alvo })
  }

  const [eu, ele] = v.lados
  const meuTime = b.lados[0].time
  const itens = (Object.entries(bolsa ?? {}) as [Item, number][]).filter(([i, n]) => n > 0 && !ITENS[i].pedra && (b.selvagem || !ITENS[i].bola))
  const e = especie(eu.especie)
  const ritmo = especie(meuTime[eu.i]!.especie).ritmo
  const pisoXp = xpPara(ritmo, eu.nivel), tetoXp = xpPara(ritmo, Math.min(100, eu.nivel + 1))

  return (
    <div className={`combate${auto ? ' auto' : ''}`} ref={caixa} onKeyDown={auto ? undefined : setas}>
      <div className="cena" aria-hidden={auto}>
        <div className="base dele" /><div className="base meu" />
        <Lutando f={ele} l={1} v={v} /><Lutando f={eu} l={0} v={v} />
        <div className="placa dele">
          <b>{ele.nome} <SeloStatus s={ele.status} /></b><small>Nv. {ele.nivel}</small>
          <Vida hp={ele.hp} max={ele.max} />
          {!b.selvagem && <Bolinhas time={b.lados[1].time} vista={ele} />}
        </div>
        <div className="placa meu">
          <b>{eu.nome} <SeloStatus s={eu.status} /></b><small>Nv. {eu.nivel}</small>
          <Vida hp={eu.hp} max={eu.max} />
          <span className="numeros">{eu.hp} / {eu.max}</span>
          {b.progride && eu.nivel < 100 && <span className="xp" title="Experiência até o próximo nível"><i style={{ width: `${Math.max(0, Math.min(100, ((eu.xp - pisoXp) / (tetoXp - pisoXp)) * 100))}%` }} /></span>}
          {meuTime.length > 1 && <Bolinhas time={meuTime} vista={eu} />}
        </div>
        {v.golpe?.dano && <div key={v.golpe.k} className={`raio de-${v.golpe.lado} t-${v.golpe.tipo}`}>{Array.from({ length: 7 }, (_, i) => <i key={i} />)}</div>}
        {v.bola && <div key={v.bola.k} className={`lance b-${v.bola.item} n-${v.bola.balancos}${v.bola.pegou ? ' pegou' : ''}`}><i /></div>}
      </div>

      {auto ? <p className="fala" aria-hidden="true">{v.texto}</p> : (
        <div className="comandos">
          {contando ? (
            <button className="fala" onClick={() => despachar({ p: 'avancar' })} aria-live="polite">{v.texto}</button>
          ) : b.fim ? (
            <div className="acabou"><p className="fala">{v.texto}</p><button className="cheio seguir" onClick={() => aoFim?.(b)}>Continuar</button></div>
          ) : preso ? (
            <div className="acabou"><p className="fala">{e.nome} ainda está no meio do golpe.</p><button className="cheio seguir" onClick={() => agir({ tipo: 'golpe', i: 0 })}>Continuar</button></div>
          ) : aberto === 'menu' ? (
            <div className="escolha"><p className="fala">O que {e.nome} vai fazer?</p>
              <div className="opcoes quatro">
                <button onClick={() => (temGolpe(b.lados[0]) ? setPainel('golpes') : agir({ tipo: 'golpe', i: 0 }))}>Lutar</button>
                {bolsa && <button onClick={() => setPainel('bolsa')}>Bolsa</button>}
                <button onClick={() => setPainel('time')} disabled={meuTime.length < 2}>Pokémon</button>
                {b.selvagem ? <button onClick={() => agir({ tipo: 'fugir' })}>Fugir</button> : !bolsa && <button onClick={() => aoFim?.({ ...b, fim: 'derrota' })}>Desistir</button>}
              </div>
            </div>
          ) : aberto === 'golpes' ? (
            <div className="escolha"><Voltar f={() => setPainel('menu')} />
              <div className="opcoes golpes">
                {golpesAtuais(b.lados[0]).map((g, i) => {
                  const m = golpe(g.id), alvo = aparencia(b.lados[1]), ef = efeito(m, m.tipo, alvo)
                  const dica = !m.poder && !m.esp ? '' : !m.poder && !['nivel', 'fixo20', 'fixo40', 'metade', 'peso', 'magnitude', 'desespero'].includes(m.esp!) ? '' : ef === 0 ? 'Sem efeito' : ef > 1 && !m.esp?.startsWith('fixo') ? 'Super efetivo' : ef < 1 ? 'Pouco efetivo' : ''
                  return <button key={g.id} disabled={g.pp <= 0} onClick={() => agir({ tipo: 'golpe', i })} className={`borda-${m.tipo}`}>
                    <b>{m.nome}</b><span><SeloTipo tipo={m.tipo} pequeno /> PP {g.pp}/{m.pp}{m.poder ? `, força ${m.poder}` : ''}</span>{dica && <em>{dica}</em>}
                  </button>
                })}
              </div>
            </div>
          ) : aberto === 'bolsa' ? (
            <div className="escolha"><Voltar f={() => setPainel('menu')} />
              {itens.length ? <div className="opcoes golpes">{itens.map(([i, n]) => <button key={i} onClick={() => (ITENS[i].bola ? usar(i, 0) : setPainel({ alvo: i }))}><b>{ITENS[i].nome} × {n}</b><span>{ITENS[i].efeito}</span></button>)}</div> : <p className="fala">Sua bolsa não tem nada para usar agora.</p>}
            </div>
          ) : (
            <div className="escolha">{!trocaObrigatoria && <Voltar f={() => setPainel(chave === 'alvo' ? 'bolsa' : 'menu')} />}
              {trocaObrigatoria && <p className="fala">Quem entra agora?</p>}
              <div className="opcoes time">
                {meuTime.map((l, i) => {
                  const item = typeof aberto === 'object' ? aberto.alvo : null
                  const pode = item ? (item === 'reviver' ? l.hp <= 0 : l.hp > 0 && (item === 'cura' ? !!l.status : l.hp < vidaMax(l))) : l.hp > 0 && i !== b.lados[0].ativo
                  return <button key={l.uid} disabled={!pode} onClick={() => (item ? usar(item, i) : trocar(i))}><Sprite id={l.especie} /><b>{especie(l.especie).nome} <SeloStatus s={l.status} /></b><span>Nv. {l.nivel}, {l.hp}/{vidaMax(l)}</span><Vida hp={l.hp} max={vidaMax(l)} /></button>
                })}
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
  const naBola = l === 1 && !!v.bola
  return (
    <div className={`lutador ${l === 0 ? 'meu' : 'dele'}${f.caiu ? ' caiu' : ''}${f.some ? ' some' : ''}${naBola ? ' na-bola' : ''}`}>
      <div key={`e${f.k}`} className="chega"><div key={ferido ? `f${v.ferido!.k}` : ataca ? `a${v.golpe!.k}` : 'q'} className={ferido ? 'ferido' : ataca ? (v.golpe!.dano ? 'avanca' : 'pulsa') : ''}><Sprite id={f.especie} costas={l === 0} /></div></div>
    </div>
  )
}
