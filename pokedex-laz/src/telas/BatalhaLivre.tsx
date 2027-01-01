import { useState } from 'react'
import { Link } from 'react-router-dom'
import { iniciar, jogar, melhorTroca, substituir, type Acao, type Batalha } from '../dominio/batalha'
import { especie } from '../dominio/dados'
import { pensar } from '../dominio/ia'
import { membro, montar } from '../dominio/lutador'
import type { Lance } from '../dominio/sala'
import { CAMPEOES, TAMANHOS, atual, lojaEscolha, lojaPlacar, lojaTimes, rivalSurpresa, type Escolha, type Time } from '../dominio/times'
import { adiantar } from '../api/pokeapi'
import { tocar } from '../api/som'
import { Combate } from '../componentes/Combate'
import { Sprite } from '../componentes/basicos'

/** Fila do time, com quem entra destacado. */
export function Escalacao({ time, n }: { time: Time; n: number }) {
  return <ul className="escalacao">{time.membros.map((m, i) => <li key={m.id} className={i < n ? '' : 'fora'}><Sprite id={m.id} /><span>{especie(m.id).nome}</span></li>)}</ul>
}
export function EscolherTime({ n, children }: { n: number; children?: React.ReactNode }) {
  const times = lojaTimes.useValor(), time = atual(times)
  return (
    <div className="meu-lado">
      <label>Seu time <select value={time.id} onChange={(e) => lojaTimes.mudar((t) => ({ ...t, atual: e.target.value }))}>{times.lista.map((x) => <option key={x.id} value={x.id}>{x.nome} ({x.membros.length})</option>)}</select></label>
      {time.membros.length ? <Escalacao time={time} n={n} /> : <p>Este time está vazio.</p>}
      {time.membros.length < n ? <p className="aviso">Faltam {n - time.membros.length} para {n} contra {n}. <Link to="/times">Completar time</Link></p> : <p className="nota">{n < time.membros.length ? `Entram os ${n === 1 ? 'primeiro da fila' : `${n} primeiros`}. ` : ''}<Link to="/times">Mudar ordem e golpes</Link></p>}
      {children}
    </div>
  )
}
export function Formato({ tamanho, nivel, muda }: { tamanho: 1 | 3 | 6; nivel: 50 | 100; muda: (x: { tamanho: 1 | 3 | 6; nivel: 50 | 100 }) => void }) {
  return <>
    <fieldset><legend>Formato</legend>{TAMANHOS.map((n) => <button type="button" key={n} aria-pressed={tamanho === n} onClick={() => muda({ tamanho: n, nivel })}>{n} contra {n}</button>)}</fieldset>
    <fieldset><legend>Nível</legend>{([50, 100] as const).map((n) => <button type="button" key={n} aria-pressed={nivel === n} onClick={() => muda({ tamanho, nivel: n })}>{n}</button>)}</fieldset>
  </>
}

export function BatalhaLivre() {
  const c = lojaEscolha.useValor(), placar = lojaPlacar.useValor(), times = lojaTimes.useValor(), time = atual(times)
  const [luta, setLuta] = useState<{ n: number; inicial: Batalha; lance: Lance | null } | null>(null)
  const [fim, setFim] = useState<Batalha | null>(null)
  const muda = (f: Partial<Escolha>) => lojaEscolha.gravar({ ...c, ...f })
  const pronto = time.membros.length >= c.tamanho
  const outroTime = times.lista.find((x) => `time:${x.id}` === c.rival && x.membros.length >= c.tamanho)
  const campeao = CAMPEOES.find((x) => x.id === c.rival)

  function lutar() {
    const meus = time.membros.slice(0, c.tamanho)
    const deles = campeao ? campeao.time.slice(0, c.tamanho).map(membro) : outroTime ? outroTime.membros.slice(0, c.tamanho) : rivalSurpresa(meus, Math.random)
    adiantar(meus.map((m) => m.id), deles.map((m) => m.id))
    tocar('comeca')
    setFim(null)
    setLuta((l) => ({ n: (l?.n ?? 0) + 1, lance: null, inicial: iniciar({ nome: 'Você', time: montar(meus, c.nivel) }, { nome: campeao?.nome ?? outroTime?.nome ?? 'Rival', time: montar(deles, c.nivel) }) }))
    scrollTo(0, 0)
  }
  const contar = (f: (b: Batalha) => ReturnType<typeof jogar>) => setLuta((l) => (l ? { ...l, lance: { k: (l.lance?.k ?? 0) + 1, ...f(l.lance?.batalha ?? l.inicial) } } : l))
  function agir(a: Acao) {
    const b = luta!.lance?.batalha ?? luta!.inicial
    const r = jogar(b, a, pensar(b, 1, Math.random, 0.92), Math.random)
    /* Só o computador perdeu alguém: ele já chama o próximo no mesmo lance */
    if (r.batalha.precisaTrocar[1] && !r.batalha.precisaTrocar[0]) { const s = substituir(r.batalha, [null, melhorTroca(r.batalha, 1)]); contar(() => ({ batalha: s.batalha, eventos: [...r.eventos, ...s.eventos] })) } else contar(() => r)
  }
  const entrar = (i: number) => { const b = luta!.lance!.batalha; const r = substituir(b, [i, b.precisaTrocar[1] ? melhorTroca(b, 1) : null]); contar(() => r) }
  function acabou(venceu: boolean) {
    lojaPlacar.mudar((p) => (venceu ? { ...p, vitorias: p.vitorias + 1 } : { ...p, derrotas: p.derrotas + 1 }))
    if (venceu) tocar('vence')
    const b = luta!.lance?.batalha ?? luta!.inicial
    setFim({ ...b, fim: venceu ? 'vitoria' : 'derrota' })
  }

  if (luta) return (
    <main className="pagina em-luta">
      {fim ? (
        <div className="resultado">
          <h1>{fim.fim === 'vitoria' ? 'Você venceu!' : 'Não foi desta vez'}</h1>
          <p>{fim.fim === 'vitoria' ? `Batalha vencida em ${fim.turno - 1} ${fim.turno === 2 ? 'turno' : 'turnos'}.` : 'Veja as fraquezas do rival e tente outra ordem ou outros golpes.'} Placar: {placar.vitorias} {placar.vitorias === 1 ? 'vitória' : 'vitórias'} e {placar.derrotas} {placar.derrotas === 1 ? 'derrota' : 'derrotas'}.</p>
          <ul>{fim.lados[0].time.map((l) => <li key={l.uid} className={l.hp <= 0 ? 'fora' : ''}><Sprite id={l.especie} />{especie(l.especie).nome}</li>)}</ul>
          <div className="acoes"><button className="cheio" onClick={lutar}>Lutar de novo</button><button className="vazado" onClick={() => setLuta(null)}>Mudar a batalha</button></div>
        </div>
      ) : <div className="portatil"><Combate key={luta.n} inicial={luta.inicial} lance={luta.lance} aoAgir={agir} aoEntrar={entrar} aoFim={() => acabou(luta.lance?.batalha.fim === 'vitoria')} aoDesistir={() => acabou(false)} /></div>}
    </main>
  )

  return (
    <main className="pagina">
      <header className="topo-pagina"><h1>Contra o computador</h1><p>Teste seu time antes de desafiar alguém.</p></header>
      <div className="ajustes"><Formato tamanho={c.tamanho} nivel={c.nivel} muda={muda} /></div>
      <div className="confronto">
        <EscolherTime n={c.tamanho} />
        <strong aria-hidden="true">vs</strong>
        <div className="meu-lado">
          <label>Rival <select value={c.rival} onChange={(e) => muda({ rival: e.target.value })}><option value="surpresa">Surpresa</option><optgroup label="Campeões">{CAMPEOES.map((x) => <option key={x.id} value={x.id}>{x.nome}, de {x.regiao}</option>)}</optgroup><optgroup label="Seus times">{times.lista.map((x) => <option key={x.id} value={`time:${x.id}`} disabled={x.membros.length < c.tamanho}>{x.nome}</option>)}</optgroup></select></label>
          {campeao ? <><Escalacao time={{ id: '', nome: '', membros: campeao.time.map((id) => ({ id, golpes: [] })) }} n={c.tamanho} /><p className="nota">Time inspirado nos jogos.</p></> : outroTime ? <Escalacao time={outroTime} n={c.tamanho} /> : <p>Sorteado entre todas as regiões, com força parecida com a do seu time.</p>}
        </div>
      </div>
      <button className="cheio grande" disabled={!pronto} onClick={lutar}>{pronto ? 'Começar batalha' : 'Complete seu time para lutar'}</button>
    </main>
  )
}
