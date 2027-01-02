import { useCallback, useEffect, useReducer, useRef, useState, type KeyboardEvent } from 'react'
import { ArrowLeft, FastForward, Sparkles } from 'lucide-react'
import { ativo, efeito, golpePrevisto, golpesAtuais, obrigado, podeAtivar, temGolpe, temMec, type Acao, type Batalha, type Evento, type L } from '../dominio/batalha'
import { NOME_TIPO, especie, type Status, type Tipo } from '../dominio/dados'
import { machuca, vidaMax } from '../dominio/lutador'
import { nomeMec, type TipoMec } from '../dominio/mecanicas'
import type { Lance } from '../dominio/sala'
import type { Cartao } from '../dominio/ranks'
import { gritar, somGolpe, somPoder, tocar, trilha, voltarAoMenu } from '../api/som'
import { cenarioDe, type NomeCenario } from '../cena/cenarios'
import type { Efeitos } from '../cena/efeitos'
import { encenar, tempo, type Cena } from '../cena/roteiro'
import { Insignia } from './Insignia'
import { Palco, calmo } from './Palco'
import { SeloStatus, SeloTipo, Sprite, Vida } from './basicos'

interface Figura { especie: number; tera: Tipo | null; dina: boolean; nome: string; i: number; hp: number; max: number; nivel: number; status: Status | null; some: boolean; caiu: boolean; k: number }
interface Visao { lados: [Figura, Figura]; texto: string; golpe: { lado: L; fisico: boolean; dano: boolean; faixa: string | null; tipo: Tipo; k: number } | null; ferido: { lado: L; k: number } | null; poder: { lado: L; t: TipoMec; fase: 'prepara' | 'revela'; k: number } | null; versus: boolean }
interface Estado { b: Batalha; v: Visao; fila: Cena[]; atual: Cena | null; n: number; k: number }
type Passo = { p: 'avancar' } | { p: 'lance'; lance: Lance }

function figura(b: Batalha, l: L, i = b.lados[l].ativo, k = 0): Figura {
  const x = b.lados[l].time[i]!
  return { especie: x.virou ?? x.especie, tera: x.tera ?? null, dina: !!x.dina, nome: especie(x.especie).nome, i, hp: x.hp, max: vidaMax(x), nivel: x.nivel, status: x.status, some: false, caiu: x.hp <= 0, k }
}
function aplicar(s: Estado, e: Cena, n: number): Visao {
  const v: Visao = { ...s.v, lados: [...s.v.lados], golpe: null, ferido: null, poder: null, versus: false }
  const muda = (l: L, f: Partial<Figura>) => { v.lados[l] = { ...v.lados[l], ...f } }
  switch (e.e) {
    case 'texto': v.texto = e.t; break
    case 'golpe': v.golpe = { lado: e.lado, tipo: e.tipo, fisico: e.fisico, dano: e.dano, faixa: e.especial ? e.nome : null, k: n }; break
    case 'vida': if (e.tom === 'dano' && e.hp < v.lados[e.lado].hp) v.ferido = { lado: e.lado, k: n }; muda(e.lado, { hp: e.hp }); break
    case 'status': muda(e.lado, { status: e.status }); break
    case 'entra': v.lados[e.lado] = { ...figura(s.b, e.lado, e.i, n), especie: e.especie, tera: e.tera, dina: false, hp: e.hp, max: e.max, status: e.status, caiu: false }; break
    case 'some': muda(e.lado, { some: e.some }); break
    case 'forma': muda(e.lado, { especie: e.especie, k: n }); break
    case 'prepara': v.poder = { lado: e.lado, t: e.t, fase: 'prepara', k: n }; break
    case 'mec': muda(e.lado, { especie: e.especie, tera: e.tera, hp: e.hp, max: e.max, ...(e.t === 'dina' ? { dina: true } : e.t === null ? { dina: false } : {}) }); if (e.t) v.poder = { lado: e.lado, t: e.t, fase: 'revela', k: n }; break
    case 'desmaia': muda(e.lado, { caiu: true, dina: false, status: null }); break
  }
  return v
}
function redutor(s: Estado, a: Passo): Estado {
  let base = s
  if (a.p === 'lance') {
    if (a.lance.k <= s.k) return s
    base = { ...s, k: a.lance.k, b: a.lance.batalha, fila: [...s.fila, ...encenar(a.lance.eventos)] }
    /* Ainda contando o lance anterior: o novo entra na fila */
    if (s.atual) return base
  }
  const [e, ...fila] = base.fila
  if (!e) return { ...base, atual: null }
  return { ...base, fila, atual: e, v: aplicar(base, e, s.n + 1), n: s.n + 1 }
}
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
  cenario?: NomeCenario
  musica?: 'batalha' | 'duelo'
  /** Cadastros dos dois, para a apresentação */
  cartoes?: [Cartao | null, Cartao | null]
}

export function Combate({ inicial, lance, aoAgir, aoEntrar, aoFim, aoDesistir, auto, cenario, musica = 'batalha', cartoes }: Props) {
  const [s, despachar] = useReducer(redutor, inicial, (b): Estado => {
    const falas = abertura(b)
    const [e, ...fila]: Cena[] = auto ? falas : [{ e: 'versus' }, ...falas]
    return { b, fila, atual: e!, n: 0, k: 0, v: { lados: [figura(b, 0), figura(b, 1)], texto: (falas[0] as { t: string }).t, golpe: null, ferido: null, poder: null, versus: !auto } }
  })
  const [painel, setPainel] = useState<'menu' | 'golpes' | 'time' | 'desistir'>('menu')
  const [armado, setArmado] = useState(false)
  const [enviado, setEnviado] = useState<number | null>(null)
  const [rapido, setRapido] = useState(false)
  const caixa = useRef<HTMLDivElement>(null), cena = useRef<HTMLDivElement>(null), fx = useRef<Efeitos | null>(null)
  const lugar = cenario ?? cenarioDe(inicial.lados.reduce((x, l) => x + l.time.reduce((y, p) => y + p.especie, 0), 0))
  const montado = useCallback((e: Efeitos | null) => { fx.current = e }, [])
  const tremer = useCallback((f: number) => { if (!calmo()) cena.current?.animate?.([0, 1, -0.8, 0.6, -0.4, 0].map((x, i) => ({ transform: `translate(${x * f * 5}px, ${(i % 2 ? 1 : -1) * f * 3 * (x ? 1 : 0)}px)` })), { duration: 260, easing: 'steps(5)' }) }, [])
  const { b, v, atual } = s
  const contando = !!atual

  useEffect(() => { if (lance) despachar({ p: 'lance', lance }) }, [lance])
  useEffect(() => {
    if (!atual) return
    const t = setTimeout(() => despachar({ p: 'avancar' }), tempo(atual) * (rapido ? 0.4 : 1))
    return () => clearTimeout(t)
  }, [atual, rapido])

  useEffect(() => {
    if (!atual) return
    const e = fx.current, ritmo = rapido ? 2.5 : 1
    if (atual.e === 'golpe') e?.golpe(atual)
    if (atual.e === 'prepara') e?.preparar(atual.lado, atual.t, atual.tipo)
    if (atual.e === 'mec' && atual.t) e?.revelar(atual.lado, atual.t, atual.tera)
    if (atual.e === 'entra') e?.entrada(atual.lado)
    if (atual.e === 'vida' && atual.tom === 'cura') e?.cura(atual.lado)
    if (auto) return
    if (atual.e === 'versus') tocar('comeca')
    if (atual.e === 'golpe') somGolpe(atual.tipo, atual.dano, atual.rapido ? ritmo * 2 : ritmo, !!atual.especial)
    if (atual.e === 'prepara') somPoder(atual.t, 'prepara')
    if (atual.e === 'mec' && atual.t) somPoder(atual.t, 'revela')
    if (atual.e === 'texto') { if (atual.t.startsWith('É super')) tocar('forte'); else if (atual.t.startsWith('Não foi muito')) tocar('fraco') }
    if (atual.e === 'vida' && atual.tom === 'cura') tocar('cura')
    if (atual.e === 'desmaia') tocar('desmaia')
    if (atual.e === 'entra') { tocar('entra'); gritar(inicial.lados[atual.lado].time[atual.i]!.especie) }
  }, [atual]) // eslint-disable-line react-hooks/exhaustive-deps
  const mudo = !!auto, ganhou = b.fim === 'vitoria' && !contando
  useEffect(() => { if (mudo) return; trilha(musica); return voltarAoMenu }, [mudo, musica])
  useEffect(() => { if (!mudo && ganhou) trilha('vitoria') }, [mudo, ganhou])

  const pensar = auto?.pensar
  useEffect(() => {
    if (!pensar || contando) return
    const t = setTimeout(() => (b.fim ? aoFim() : pensar(b)), b.fim ? 1600 : 350)
    return () => clearTimeout(t)
  }, [pensar, contando, b, aoFim])

  /* Já mandei minha escolha e o turno ainda não voltou */
  const esperando = enviado === s.k
  const mandar = (f: () => void) => { setEnviado(s.k); setPainel('menu'); setArmado(false); f() }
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
  const poder = temMec(b.lados[0]) ? ativo(b.lados[0]).mec! : null, comPoder = armado && !!poder

  return (
    <div className={`combate${auto ? ' auto' : ''}`} ref={caixa} onKeyDown={auto ? undefined : setas}>
      <div className="cena" ref={cena} aria-hidden={!!auto}>
        <Palco key={lugar} cenario={lugar} aoMontar={montado} ritmo={rapido ? 2.5 : 1} aoTremer={tremer} />
        <Lutando f={ele} l={1} v={v} /><Lutando f={eu} l={0} v={v} />
        <div className="placa dele">
          <b>{ele.nome} <SeloStatus s={ele.status} /><SeloPoder f={ele} /></b><small>Nv. {ele.nivel}</small>
          <Vida hp={ele.hp} max={ele.max} />
          <Bolinhas time={b.lados[1].time} vista={ele} />
        </div>
        <div className="placa meu">
          <b>{eu.nome} <SeloStatus s={eu.status} /><SeloPoder f={eu} /></b><small>Nv. {eu.nivel}</small>
          <Vida hp={eu.hp} max={eu.max} />
          <span className="numeros">{eu.hp} / {eu.max}</span>
          <Bolinhas time={meuTime} vista={eu} />
        </div>
        {v.golpe?.faixa && <p key={v.golpe.k} className={`faixa-golpe t-${v.golpe.tipo}`} lang="en">{v.golpe.faixa}</p>}
        {v.versus && <Versus b={b} cartoes={cartoes} />}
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
            <div className="escolha"><div className="linha-poder"><Voltar f={() => setPainel('menu')} />{poder && <button className="usar-poder" aria-pressed={comPoder} onClick={() => setArmado(!armado)}><Sparkles size={16} /> {comPoder ? `Com ${nomeMec(poder)}` : `Usar ${nomeMec(poder)}`}{poder.t === 'tera' ? ` (${NOME_TIPO[poder.tipo]})` : ''}</button>}</div>
              <div className="opcoes golpes">
                {golpesAtuais(b.lados[0]).map((g, i) => {
                  const m = golpePrevisto(b.lados[0], g.id, comPoder), ef = efeito(m, b.lados[1])
                  const dica = !machuca(g.id) || m.esp === 'transformar' ? '' : ef === 0 ? 'Sem efeito' : ef > 1 ? 'Super efetivo' : ef < 1 ? 'Pouco efetivo' : ''
                  return <button key={g.id} disabled={g.pp <= 0 || (comPoder && !podeAtivar(b.lados[0], i))} onClick={() => agir({ tipo: 'golpe', i, ...(comPoder && { mec: true as const }) })} className={`borda-${m.tipo}`}>
                    <b>{m.nome}</b><span><SeloTipo tipo={m.tipo} pequeno /> PP {g.pp}/{m.pp}{m.poder ? `, força ${m.poder}` : ''}</span>{dica && <em>{dica}</em>}
                  </button>
                })}
              </div>
            </div>
          ) : (
            <div className="escolha">{trocaObrigatoria ? <p className="fala">Quem entra agora?</p> : <Voltar f={() => setPainel('menu')} />}
              <div className="opcoes time">
                {meuTime.map((l, i) => <button key={l.uid} disabled={l.hp <= 0 || i === b.lados[0].ativo} onClick={() => trocar(i)}><Sprite id={l.virou ?? l.especie} /><b>{especie(l.especie).nome} <SeloStatus s={l.status} /></b><span>{l.hp}/{vidaMax(l)}{l.mec ? `, ${nomeMec(l.mec)}${l.usou ? ' (já usou)' : ''}` : ''}</span><Vida hp={l.hp} max={vidaMax(l)} /></button>)}
              </div>
            </div>
          )}
          <button className={`icone turbo${rapido ? ' ligado' : ''}`} aria-pressed={rapido} onClick={() => setRapido(!rapido)} aria-label="Acelerar a batalha" title="Acelerar a batalha"><FastForward size={18} /></button>
        </div>
      )}
    </div>
  )
}

function SeloPoder({ f }: { f: Figura }) {
  const forma = f.especie > 10000 ? especie(f.especie).nome : ''
  const t = f.dina ? (forma ? 'Giga' : 'Dyna') : forma.startsWith('Mega') ? 'Mega' : forma ? 'Primitivo' : ''
  return <>{t && <abbr className="status s-poder">{t}</abbr>}{f.tera && <abbr className={`status s-tera t-${f.tera}`} title="Terastal">{NOME_TIPO[f.tera]}</abbr>}</>
}
function Versus({ b, cartoes }: { b: Batalha; cartoes?: [Cartao | null, Cartao | null] }) {
  return <div className="versus">{([0, 1] as const).map((l) => { const c = cartoes?.[l]; return <div key={l} className={l ? 'dele' : 'meu'}><Sprite id={c?.mascote ?? ativo(b.lados[l]).especie} /><div><b>{b.lados[l].nome}</b>{c && <span><Insignia pontos={c.pontos} /> {c.pontos} pontos</span>}</div></div> })}<strong>VS</strong></div>
}
const Voltar = ({ f }: { f: () => void }) => <button className="voltar" onClick={f}><ArrowLeft size={16} /> Voltar</button>
const Bolinhas = ({ time, vista }: { time: { hp: number }[]; vista: Figura }) => {
  const de = time.filter((x, i) => (i === vista.i ? vista.hp : x.hp) > 0).length
  return <span className="bolinhas" role="img" aria-label={`${de} de ${time.length} em pé`}>{time.map((x, i) => <i key={i} className={(i === vista.i ? vista.hp : x.hp) > 0 ? '' : 'fora'} />)}</span>
}
function Lutando({ f, l, v }: { f: Figura; l: L; v: Visao }) {
  const ataca = v.golpe?.lado === l && !v.golpe.faixa && (v.golpe.fisico || !v.golpe.dano), poder = v.poder?.lado === l ? v.poder.fase : '', ferido = v.ferido?.lado === l
  return (
    <div className={`lutador ${l === 0 ? 'meu' : 'dele'}${f.caiu ? ' caiu' : ''}${f.some ? ' some' : ''}${poder ? ` ${poder}` : ''}${f.dina ? ' dina' : ''}${f.tera ? ` tera t-${f.tera}` : ''}`}>
      <div key={`e${f.k}`} className="chega"><div key={ferido ? `f${v.ferido!.k}` : ataca ? `a${v.golpe!.k}` : 'q'} className={ferido ? 'ferido' : ataca ? (v.golpe!.dano ? 'avanca' : 'pulsa') : ''}><Sprite id={f.especie} costas={l === 0} animado /></div></div>
    </div>
  )
}
