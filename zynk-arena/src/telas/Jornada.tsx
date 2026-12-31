import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Backpack, HeartPulse } from 'lucide-react'
import { especie, golpe } from '../dominio/dados'
import { AREAS, area, posicaoArea, type Direcao, type Treinador } from '../dominio/areas'
import { iniciar, type Batalha } from '../dominio/batalha'
import { GINASIOS, type Lider } from '../dominio/lideres'
import { ITENS, type Item } from '../dominio/itens'
import { criar, evoluir, vidaMax, type Lutador } from '../dominio/lutador'
import {
  INICIAIS, aVenda, adversario, aprender, cheioDeVida, comecar, comprar, concluir, curarTime, evoluiComPedra, evoluirNoTime, gastar, guardar, interagir, paraFrente, pendencias,
  retirar, selvagem, timeDe, usarNoTime, ver, type Jogo, type Origem, type Passo, type Pendencia,
} from '../dominio/jornada'
import { lojaJogo } from '../dominio/guardado'
import { adiantar, sprite } from '../api/pokeapi'
import { gritar, tocar } from '../api/som'
import { Combate } from '../componentes/Combate'
import { Janela, SeloStatus, SeloTipo, Sprite, Vida } from '../componentes/basicos'
import { Mapa } from '../componentes/Mapa'

type Fala = { t: string; depois?: () => void; sim?: string; nao?: string }

export function Jornada() {
  const jogo = lojaJogo.useValor()
  return jogo ? <Mundo jogo={jogo} /> : <Inicio />
}

function Inicio() {
  const [nome, setNome] = useState(''), [rival, setRival] = useState('')
  const [inicial, setInicial] = useState<number | null>(null)
  return (
    <main className="pagina inicio">
      <header className="topo-pagina"><h1>Escolha seu primeiro Pokémon</h1><p>Ele começa no nível 5 e vai com você até a Liga. Seu progresso fica salvo neste navegador.</p></header>
      <form onSubmit={(e) => { e.preventDefault(); if (inicial) { lojaJogo.gravar(comecar(nome, rival, inicial, Math.random)); scrollTo(0, 0) } }}>
        <div className="iniciais" role="radiogroup" aria-label="Primeiro Pokémon">
          {INICIAIS.map((id) => <label key={id} className={`de-${especie(id).tipos[0]}`}><input type="radio" name="inicial" checked={inicial === id} onChange={() => { setInicial(id); gritar(id) }} /><Sprite id={id} /><b>{especie(id).nome}</b><span className="selos">{especie(id).tipos.map((t) => <SeloTipo key={t} tipo={t} pequeno />)}</span></label>)}
        </div>
        <div className="nomes">
          <label>Seu nome<input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={12} autoComplete="off" required placeholder="Ex.: Levy" /></label>
          <label>Nome do seu rival<input value={rival} onChange={(e) => setRival(e.target.value)} maxLength={12} autoComplete="off" placeholder="Ex.: Azul" /></label>
        </div>
        <button className="cheio" disabled={!inicial}>{inicial ? `Começar com ${especie(inicial).nome}` : 'Escolha um Pokémon'}</button>
      </form>
    </main>
  )
}

function Mundo({ jogo }: { jogo: Jogo }) {
  const [luta, setLuta] = useState<{ b: Batalha; origem: Origem; esperteza: number; n: number } | null>(null)
  const [entrando, setEntrando] = useState(false)
  const [fala, setFala] = useState<Fala | null>(null)
  const [aberto, setAberto] = useState<'time' | 'bolsa' | 'centro' | null>(null)
  const [fila, setFila] = useState<Pendencia[]>([])
  const [alerta, setAlerta] = useState<string | null>(null)
  const direcao = useRef<Direcao | null>(null)
  const a = area(jogo.area)
  const parado = !!(luta || fala || aberto || fila.length || entrando)

  const comecarLuta = useCallback((j: Jogo, time: Lutador[], nome: string, origem: Origem, esperteza: number) => {
    direcao.current = null
    const solto = origem.tipo === 'selvagem' || origem.tipo === 'lendario'
    const b = iniciar({ nome: j.nome, time: j.time }, { nome, time }, { selvagem: solto, progride: true })
    adiantar([...time.map((l) => sprite(l.especie)), ...j.time.map((l) => sprite(l.especie, true))])
    lojaJogo.gravar(ver(j, time[0]!.especie))
    tocar('encontro')
    setEntrando(true)
    setTimeout(() => { setEntrando(false); setAlerta(null); setLuta((x) => ({ b, origem, esperteza, n: (x?.n ?? 0) + 1 })) }, 750)
  }, [])

  const enfrentar = useCallback((j: Jogo, t: Treinador) => {
    setAlerta(t.id)
    setFala({ t: `${t.nome}: ${t.fala}`, depois: () => comecarLuta(j, timeDe(t.time, Math.random), t.nome, { tipo: 'treinador', id: t.id, premio: t.premio }, 0.75) })
  }, [comecarLuta])
  const desafiar = useCallback((j: Jogo) => {
    const l: Lider | null = adversario(j, area(j.area))
    if (!l) return
    const feito = j.insignias.includes(l.id)
    setFala({
      t: feito ? `${l.nome}: Quer lutar de novo?` : `${l.nome}: ${l.fala}`, sim: 'Lutar', nao: 'Agora não',
      depois: () => comecarLuta(j, timeDe(l.time, Math.random), l.nome, { tipo: 'lider', lider: l }, 0.95),
    })
  }, [comecarLuta])

  const reagir = useCallback((j: Jogo, p: Passo | { fez: 'pescar' } | { fez: 'conversa'; t: string }) => {
    switch (p.fez) {
      case 'encontro': comecarLuta(j, [selvagem(area(j.area), 'grama', Math.random)], '', { tipo: 'selvagem' }, 0.25); break
      case 'treinador': direcao.current = null; enfrentar(j, p.treinador); break
      case 'centro': direcao.current = null; setAberto('centro'); break
      case 'ginasio': direcao.current = null; desafiar(j); break
      case 'barrado': direcao.current = null; setFala({ t: p.motivo }); break
      case 'conversa': setFala({ t: p.t }); break
      case 'lendario': setFala({ t: `${especie(p.especie).nome} está bem na sua frente. É a única chance de capturar.`, sim: 'Encarar', nao: 'Me preparar antes', depois: () => comecarLuta(j, [criar(p.especie, p.nivel, Math.random)], '', { tipo: 'lendario', especie: p.especie }, 0.8) }); break
      case 'pescar':
        setFala({ t: 'Você jogou a linha…', depois: () => (Math.random() < 0.75 ? comecarLuta(j, [selvagem(area(j.area), 'agua', Math.random)], '', { tipo: 'selvagem' }, 0.25) : setFala({ t: 'Nada mordeu a isca. Tente de novo.' })) }); break
      case 'mudou': tocar('menu'); break
    }
  }, [comecarLuta, enfrentar, desafiar])

  const aoPassar = useCallback((j: Jogo, p: Passo) => {
    if (j !== lojaJogo.ler()) lojaJogo.gravar(j)
    if (p.fez === 'andou') tocar('passo')
    reagir(j, p)
  }, [reagir])
  const acao = useCallback(() => reagir(lojaJogo.ler()!, interagir(lojaJogo.ler()!)), [reagir])

  useEffect(() => {
    const t: Record<string, Direcao> = { ArrowUp: 'cima', ArrowDown: 'baixo', ArrowLeft: 'esquerda', ArrowRight: 'direita', w: 'cima', s: 'baixo', a: 'esquerda', d: 'direita' }
    const desce = (e: KeyboardEvent) => {
      if (parado || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input, select, textarea')) return
      const d = t[e.key.length === 1 ? e.key.toLowerCase() : e.key]
      if (d) { e.preventDefault(); direcao.current = d; return }
      if ((e.target as HTMLElement).closest('button, a')) return
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) acao() }
    }
    const sobe = (e: KeyboardEvent) => { if (t[e.key.length === 1 ? e.key.toLowerCase() : e.key] === direcao.current) direcao.current = null }
    const larga = () => { direcao.current = null }
    addEventListener('keydown', desce); addEventListener('keyup', sobe); addEventListener('blur', larga)
    return () => { removeEventListener('keydown', desce); removeEventListener('keyup', sobe); removeEventListener('blur', larga) }
  }, [parado, acao])

  function terminou(b: Batalha) {
    const { origem } = luta!
    const r = concluir(lojaJogo.ler()!, b, origem)
    lojaJogo.gravar(r.jogo)
    setLuta(null)
    setFila(b.fim === 'derrota' ? pendencias(b).filter((p) => p.tipo === 'aprender') : pendencias(b))
    if (r.aviso) setFala({ t: r.aviso })
  }
  const resolver = (j: Jogo, mais: Pendencia[] = []) => { lojaJogo.gravar(j); setFila((f) => [...mais, ...f.slice(1)]) }

  if (luta) return (
    <main className="pagina em-luta"><div className="portatil">
      <Combate key={luta.n} batalha={luta.b} esperteza={luta.esperteza} bolsa={jogo.bolsa} aoGastar={(i) => lojaJogo.mudar((j) => (j ? { ...j, bolsa: gastar(j.bolsa, i) } : j))} aoFim={terminou} />
    </div></main>
  )

  const lider = adversario(jogo, a)
  const pendente = !fala ? fila[0] : undefined
  const quem = pendente && jogo.time.find((l) => l.uid === pendente.uid)
  return (
    <main className="mundo">
      <div className="portatil">
        <div className="tela">
          <Mapa jogo={jogo} parado={parado} direcao={direcao} aoPassar={aoPassar} alerta={alerta} />
          <p className="lugar" key={a.id}>{a.nome}</p>
          {entrando && <div className="cortina" />}
          {fala && <Dialogo fala={fala} fechar={() => { setFala(null); setAlerta(null) }} />}
        </div>
        <Controle direcao={direcao} acao={() => { if (!parado) acao() }} />
      </div>
      <aside className="lateral">
        <div className="treinador"><h1>{jogo.nome}</h1><p>₽ {jogo.dinheiro.toLocaleString('pt-BR')}</p><p>{jogo.pegos.length} de 151 capturados</p></div>
        <ul className="insignias" aria-label={`${jogo.insignias.length} de 8 insígnias`}>{GINASIOS.map((g) => <li key={g.id} className={jogo.insignias.includes(g.id) ? `tem t-${g.tipo}` : ''} title={`Insígnia ${g.insignia}`} />)}</ul>
        <p className="meta">{jogo.campeao ? (jogo.pegos.length === 151 ? 'Pokédex completa. Você é uma lenda!' : 'Campeão da Liga! Agora falta completar a Pokédex.') : a.lider === 'liga' ? `Próximo desafio: ${lider!.nome}, na Liga.` : a.lider && !jogo.insignias.includes(a.lider) ? `Vença ${lider!.nome} no ginásio de ${a.nome} para seguir.` : `Siga pela estrada até ${AREAS[posicaoArea(a.id) + 1]?.nome}.`}</p>
        <ul className="meu-time">{jogo.time.map((l) => <li key={l.uid}><Resumo l={l} /></li>)}</ul>
        <div className="acoes"><button className="vazado" onClick={() => setAberto('time')}><HeartPulse size={18} /> Time</button><button className="vazado" onClick={() => setAberto('bolsa')}><Backpack size={18} /> Bolsa</button></div>
        <details className="ajuda"><summary>Como jogar</summary><ul><li>Ande com as setas, WASD ou o direcional. Espaço ou o botão A conversa, pesca e entra.</li><li>Na grama alta aparecem Pokémon selvagens. De frente para a água, aperte A para pescar.</li><li>O prédio roxo com a cruz verde cura o time, vende itens e guarda Pokémon. O prédio escuro com a estrela é o ginásio.</li></ul>
          <button className="ligacao perigo" onClick={() => setFala({ t: 'Apagar esta jornada e começar outra? Não dá para desfazer.', sim: 'Apagar jornada', nao: 'Continuar jogando', depois: () => lojaJogo.gravar(null) })}>Apagar jornada</button></details>
      </aside>
      {aberto === 'time' && <Time jogo={jogo} fechar={() => setAberto(null)} />}
      {aberto === 'bolsa' && <Bolsa jogo={jogo} fechar={() => setAberto(null)} evoluir={(p) => { setAberto(null); setFila([p]) }} />}
      {aberto === 'centro' && <Centro jogo={jogo} fechar={() => setAberto(null)} />}
      {pendente?.tipo === 'evoluir' && quem && <Evolucao key={pendente.uid + pendente.para} l={quem} para={pendente.para} sim={() => { const r = evoluirNoTime(jogo, pendente.uid, pendente.para); resolver(r.jogo, r.mais) }} nao={() => resolver(jogo)} />}
      {pendente?.tipo === 'aprender' && quem && <Aprender key={pendente.uid + pendente.golpe} l={quem} id={pendente.golpe} escolher={(i) => resolver(i === null ? jogo : aprender(jogo, pendente.uid, pendente.golpe, i))} />}
    </main>
  )
}

function Dialogo({ fala, fechar }: { fala: Fala; fechar: () => void }) {
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => ref.current?.focus({ preventScroll: true }), [fala])
  const segue = () => { fechar(); fala.depois?.() }
  return (
    <div className="dialogo" role="dialog" aria-label="Conversa"><p aria-live="polite">{fala.t}</p>
      <div><button ref={ref} className="cheio" onClick={segue}>{fala.sim ?? 'Continuar'}</button>{fala.nao && <button className="vazado" onClick={fechar}>{fala.nao}</button>}</div>
    </div>
  )
}

function Controle({ direcao, acao }: { direcao: { current: Direcao | null }; acao: () => void }) {
  const segura = (d: Direcao) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); direcao.current = d },
    onPointerUp: () => { direcao.current = null }, onPointerCancel: () => { direcao.current = null }, onLostPointerCapture: () => { direcao.current = null },
    onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(), tabIndex: -1,
  })
  return (
    <div className="controle">
      <div className="cruz">
        <button {...segura('cima')} className="c-cima" aria-label="Andar para cima"><ArrowUp /></button><button {...segura('esquerda')} className="c-esquerda" aria-label="Andar para a esquerda"><ArrowLeft /></button>
        <button {...segura('direita')} className="c-direita" aria-label="Andar para a direita"><ArrowRight /></button><button {...segura('baixo')} className="c-baixo" aria-label="Andar para baixo"><ArrowDown /></button>
      </div>
      <button className="botao-a" onClick={acao} aria-label="Ação: conversar, pescar ou entrar">A</button>
    </div>
  )
}

function Resumo({ l, children }: { l: Lutador; children?: ReactNode }) {
  return <div className={`resumo${l.hp <= 0 ? ' fora' : ''}`}><Sprite id={l.especie} /><div><b>{especie(l.especie).nome} <SeloStatus s={l.status} /></b><small>Nv. {l.nivel}, {l.hp}/{vidaMax(l)}</small><Vida hp={l.hp} max={vidaMax(l)} /></div>{children}</div>
}

function Time({ jogo, fechar }: { jogo: Jogo; fechar: () => void }) {
  return (
    <Janela titulo="Seu time" aoFechar={fechar} larga>
      <ul className="lista-time">{jogo.time.map((l, i) => (
        <li key={l.uid}><Resumo l={l}>{i > 0 ? <button className="vazado" onClick={() => lojaJogo.gravar(paraFrente(jogo, l.uid))}>Colocar na frente</button> : <span className="nota">Entra primeiro</span>}</Resumo>
          <ul className="golpes-lista">{l.golpes.map((g) => <li key={g.id}><SeloTipo tipo={golpe(g.id).tipo} pequeno /><span lang="en">{golpe(g.id).nome}</span><small>PP {g.pp}/{golpe(g.id).pp}</small></li>)}</ul></li>))}</ul>
    </Janela>
  )
}

function Bolsa({ jogo, fechar, evoluir: pedirEvolucao }: { jogo: Jogo; fechar: () => void; evoluir: (p: Pendencia) => void }) {
  const [item, setItem] = useState<Item | null>(null)
  const itens = (Object.entries(jogo.bolsa) as [Item, number][]).filter(([, n]) => n > 0)
  const escolhido = item && jogo.bolsa[item] ? item : null
  const serve = (l: Lutador) => { const f = ITENS[escolhido!]; return f.pedra ? !!evoluiComPedra(l, f.pedra) : !!usarNoTime(jogo, escolhido!, l.uid) }
  return (
    <Janela titulo={escolhido ? `Usar ${ITENS[escolhido].nome} em quem?` : 'Bolsa'} aoFechar={fechar}>
      {!escolhido ? (itens.length ? <ul className="itens">{itens.map(([i, n]) => <li key={i}><div><b>{ITENS[i].nome} × {n}</b><small>{ITENS[i].efeito}</small></div>{ITENS[i].bola ? <span className="nota">Use na batalha</span> : <button className="vazado" onClick={() => setItem(i)}>Usar</button>}</li>)}</ul> : <p>Sua bolsa está vazia. Compre itens no Centro Pokémon.</p>)
        : <><ul className="escolher-quem">{jogo.time.map((l) => <li key={l.uid}><button disabled={!serve(l)} onClick={() => { const r = usarNoTime(jogo, escolhido, l.uid); if (!r) return; lojaJogo.gravar(r.jogo); tocar('cura'); if (r.pendente) pedirEvolucao(r.pendente) }}><Resumo l={l} /></button></li>)}</ul>
          {!jogo.time.some(serve) && <p className="nota">Não faria efeito em ninguém do time agora.</p>}<button className="ligacao" onClick={() => setItem(null)}>Voltar para a bolsa</button></>}
    </Janela>
  )
}

function Centro({ jogo, fechar }: { jogo: Jogo; fechar: () => void }) {
  const [aba, setAba] = useState<'curar' | 'loja' | 'pc'>('curar')
  const inteiro = jogo.time.every(cheioDeVida) && jogo.time.every((l) => l.golpes.every((g) => g.pp === golpe(g.id).pp))
  return (
    <Janela titulo={`Centro Pokémon de ${area(jogo.area).nome}`} aoFechar={fechar} larga>
      <div className="abas" role="group" aria-label="Serviços">{([['curar', 'Curar'], ['loja', 'Loja'], ['pc', `PC (${jogo.caixa.length})`]] as const).map(([k, n]) => <button key={k} aria-pressed={aba === k} onClick={() => setAba(k)}>{n}</button>)}</div>
      {aba === 'curar' && <><p>{inteiro ? 'Seu time está em perfeita forma. Volte sempre!' : 'Bem-vindo! Vamos cuidar dos seus Pokémon?'}</p><ul className="meu-time">{jogo.time.map((l) => <li key={l.uid}><Resumo l={l} /></li>)}</ul>
        <button className="cheio" disabled={inteiro} onClick={() => { lojaJogo.gravar(curarTime(jogo)); tocar('cura') }}>{inteiro ? 'Time curado' : 'Curar o time'}</button></>}
      {aba === 'loja' && <><p>Você tem <b>₽ {jogo.dinheiro.toLocaleString('pt-BR')}</b>. Novas insígnias liberam mais itens.</p><ul className="itens">{aVenda(jogo).map((i) => <li key={i}><div><b>{ITENS[i].nome}</b><small>{ITENS[i].efeito}. Você tem {jogo.bolsa[i] ?? 0}.</small></div><span>₽ {ITENS[i].preco.toLocaleString('pt-BR')}</span>
        {[1, 5].map((n) => <button key={n} className="vazado" disabled={jogo.dinheiro < ITENS[i].preco * n} onClick={() => { lojaJogo.gravar(comprar(jogo, i, n)); tocar('menu') }} aria-label={`Comprar ${n} ${ITENS[i].nome}`}>Comprar {n}</button>)}</li>)}</ul></>}
      {aba === 'pc' && <div className="pc"><section><h3>No time ({jogo.time.length} de 6)</h3><ul>{jogo.time.map((l) => <li key={l.uid}><Resumo l={l}><button className="vazado" disabled={guardar(jogo, l.uid) === jogo} onClick={() => lojaJogo.gravar(guardar(jogo, l.uid))}>Guardar</button></Resumo></li>)}</ul></section>
        <section><h3>Guardados</h3>{jogo.caixa.length ? <ul>{jogo.caixa.map((l) => <li key={l.uid}><Resumo l={l}><button className="vazado" disabled={jogo.time.length >= 6} onClick={() => lojaJogo.gravar(retirar(jogo, l.uid))}>Levar</button></Resumo></li>)}</ul> : <p>Quando o time estiver cheio, os próximos capturados vêm para cá.</p>}</section></div>}
    </Janela>
  )
}

function Evolucao({ l, para, sim, nao }: { l: Lutador; para: number; sim: () => void; nao: () => void }) {
  const [fase, setFase] = useState<'antes' | 'virando' | 'depois'>('antes')
  useEffect(() => { if (fase !== 'virando') return; tocar('evolui'); const t = setTimeout(() => { setFase('depois'); gritar(para) }, 2400); return () => clearTimeout(t) }, [fase, para])
  const de = especie(l.especie).nome, novo = especie(para).nome
  return (
    <Janela titulo={fase === 'depois' ? `${de} evoluiu para ${novo}!` : `${de} está evoluindo!`}>
      <div className={`evolucao ${fase}`}><Sprite id={l.especie} className="de" /><Sprite id={para} className="para" /></div>
      {fase === 'depois' ? <><p>A vida máxima foi de {vidaMax(l)} para {vidaMax(evoluir(l, para))}.</p><button className="cheio" onClick={sim}>Continuar</button></> : <div className="acoes"><button className="cheio" disabled={fase !== 'antes'} onClick={() => setFase('virando')}>Evoluir</button><button className="vazado" disabled={fase !== 'antes'} onClick={nao}>Agora não</button></div>}
    </Janela>
  )
}

function Aprender({ l, id, escolher }: { l: Lutador; id: number; escolher: (i: number | null) => void }) {
  const g = golpe(id)
  const linha = (x: number) => { const m = golpe(x); return <><b lang="en">{m.nome}</b><SeloTipo tipo={m.tipo} pequeno /><small>{m.poder ? `Força ${m.poder}` : 'Sem dano direto'}, PP {m.pp}</small></> }
  return (
    <Janela titulo={`${especie(l.especie).nome} quer aprender ${g.nome}`}>
      <div className="golpe-novo">{linha(id)}</div>
      <p>Ele já sabe quatro golpes. Qual vai esquecer?</p>
      <ul className="esquecer">{l.golpes.map((x, i) => <li key={x.id}><button onClick={() => escolher(i)}>{linha(x.id)}</button></li>)}</ul>
      <button className="ligacao" onClick={() => escolher(null)}>Não aprender {g.nome}</button>
    </Janela>
  )
}
