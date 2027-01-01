import { useState } from 'react'
import { ArrowLeft, ArrowRight, Plus, Sparkles, Trash2, X } from 'lucide-react'
import { NOME_TIPO, TIPOS, TOTAL, eficacia, especie, golpe, semAcento, type Tipo } from '../dominio/dados'
import { golpesSugeridos, podeAprender, sortearTime, type Membro } from '../dominio/lutador'
import { MECS, NOME_MEC, SOBRE_MEC, darMec, distribuir, gigaDe, mecValida, megasDe, nomeMec, podeDina, type Mec } from '../dominio/mecanicas'
import { MAX_TIMES, alternar, apagarTime, atual, lojaTimes, mover, mudarAtual, novoTime, type Time } from '../dominio/times'
import { Janela, SeloTipo, Sprite } from '../componentes/basicos'
import { Grade, useFiltro } from '../componentes/Escolher'

const mudar = (f: (x: Time) => Time) => lojaTimes.mudar((t) => mudarAtual(t, f))

export function Times() {
  const times = lojaTimes.useValor(), time = atual(times)
  const [filtro, setFiltro] = useFiltro()
  const [editando, setEditando] = useState<number | null>(null)
  const [apagando, setApagando] = useState(false)
  const [poder, setPoder] = useState<number | null>(null)
  const alvo = time.membros.find((m) => m.id === editando), dono = time.membros.find((m) => m.id === poder)
  /* Tipos que machucam pelo menos três do time e que quase ninguém segura */
  const perigos = TIPOS.map((t) => ({ t, sofre: time.membros.filter((m) => eficacia(t, especie(m.id).tipos) > 1).length, segura: time.membros.filter((m) => eficacia(t, especie(m.id).tipos) < 1).length })).filter((x) => x.sofre >= 3 && x.sofre > x.segura)
  return (
    <main className="pagina">
      <header className="topo-pagina"><h1>Seus times</h1><p>Até seis Pokémon por time. Em 1 contra 1 e 3 contra 3, entram os primeiros da fila.</p></header>
      <div className="abas" role="group" aria-label="Time">
        {times.lista.map((x) => <button key={x.id} aria-pressed={x.id === time.id} onClick={() => lojaTimes.mudar((t) => ({ ...t, atual: x.id }))}>{x.nome}</button>)}
        {times.lista.length < MAX_TIMES && <button className="novo" onClick={() => lojaTimes.mudar((t) => novoTime(t))}><Plus size={16} /> Novo time</button>}
      </div>
      <section className="equipe">
        <div className="cabeca">
          <label>Nome do time<input value={time.nome} maxLength={16} onChange={(e) => mudar((x) => ({ ...x, nome: e.target.value }))} onBlur={() => { if (!time.nome.trim()) mudar((x) => ({ ...x, nome: 'Sem nome' })) }} /></label>
          <button className="vazado" onClick={() => mudar((x) => ({ ...x, membros: distribuir(sortearTime(6, TOTAL, Math.random)) }))}>Sortear seis</button>
          <button className="vazado" disabled={!time.membros.length} onClick={() => mudar((x) => ({ ...x, membros: distribuir(x.membros) }))}><Sparkles size={16} /> Repartir poderes</button>
          {times.lista.length > 1 && <button className="icone" onClick={() => setApagando(true)} aria-label={`Apagar ${time.nome}`} title="Apagar time"><Trash2 size={18} /></button>}
        </div>
        <p className="poderes-time">{MECS.map((t) => { const q = time.membros.find((m) => m.mec?.t === t); return <span key={t} className={q ? 'tem' : ''}><b>{NOME_MEC[t]}</b> {q ? especie(q.id).nome : 'livre'}</span> })}</p>
        <ol className="membros">
          {Array.from({ length: 6 }, (_, i) => time.membros[i]).map((m, i) => (m ? <Cartao key={m.id} m={m} i={i} n={time.membros.length} editar={() => setEditando(m.id)} energizar={() => setPoder(m.id)} /> : <li key={`v${i}`} className="vaga">Vaga</li>))}
        </ol>
        {perigos.length > 0 && <p className="perigos">Cuidado com {perigos.map((x) => <SeloTipo key={x.t} tipo={x.t} pequeno />)} Metade do time ou mais sofre com esses tipos.</p>}
      </section>
      <h2 className="escolhendo">{time.membros.length < 6 ? 'Toque para pôr no time' : 'Time completo. Toque em alguém do time para tirar'}</h2>
      <Grade filtro={filtro} muda={setFiltro} miuda celula={(e, miolo, classe) => { const dentro = time.membros.some((m) => m.id === e.id); return <button className={classe} aria-pressed={dentro} disabled={!dentro && time.membros.length >= 6} onClick={() => mudar((x) => alternar(x, e.id))}>{miolo}</button> }} />
      {alvo && <Golpes m={alvo} fechar={() => setEditando(null)} />}
      {dono && <Poderes m={dono} time={time} fechar={() => setPoder(null)} />}
      {apagando && <Janela titulo={`Apagar ${time.nome}?`} aoFechar={() => setApagando(false)}><p>Não dá para desfazer.</p><div className="acoes"><button className="cheio" onClick={() => { lojaTimes.mudar((t) => apagarTime(t, time.id)); setApagando(false) }}>Apagar time</button><button className="vazado" onClick={() => setApagando(false)}>Manter</button></div></Janela>}
    </main>
  )
}

function Cartao({ m, i, n, editar, energizar }: { m: Membro; i: number; n: number; editar: () => void; energizar: () => void }) {
  const e = especie(m.id)
  return (
    <li className={`cartao de-${e.tipos[0]}`}>
      <div className="quem"><Sprite id={m.id} /><div><b>{e.nome}</b><span className="selos">{e.tipos.map((t) => <SeloTipo key={t} tipo={t} pequeno />)}</span></div>
        <button className="icone" onClick={() => mudar((x) => alternar(x, m.id))} aria-label={`Tirar ${e.nome}`}><X size={16} /></button></div>
      <ul className="golpes-lista">{m.golpes.map((g) => <li key={g} className={`de-${golpe(g).tipo}`} lang="en">{golpe(g).nome}</li>)}</ul>
      <button className={`botao-poder${m.mec ? ' tem' : ''}`} onClick={energizar}><Sparkles size={16} /> {m.mec ? `${nomeMec(m.mec)}${m.mec.t === 'tera' ? `: ${NOME_TIPO[m.mec.tipo]}` : ''}` : 'Dar um poder especial'}</button>
      <div className="pe"><button className="vazado" onClick={editar}>Escolher golpes</button>
        <span><button className="icone" disabled={i === 0} onClick={() => mudar((x) => mover(x, i, i - 1))} aria-label={`Mover ${e.nome} para antes`}><ArrowLeft size={18} /></button><button className="icone" disabled={i === n - 1} onClick={() => mudar((x) => mover(x, i, i + 1))} aria-label={`Mover ${e.nome} para depois`}><ArrowRight size={18} /></button></span></div>
    </li>
  )
}

const ALVO: Record<string, string> = { par: 'Pode paralisar', son: 'Faz dormir', con: 'Pode congelar', que: 'Pode queimar', ven: 'Pode envenenar', confuso: 'Pode confundir', preso: 'Prende e machuca por alguns turnos', semente: 'Drena vida todo turno' }
const EFEITO: Record<string, string> = { recarrega: 'Descansa no turno seguinte', carrega: 'Leva dois turnos', some: 'Some e ataca no turno seguinte', explode: 'Quem usa desmaia', sacrificio: 'Custa metade da sua vida', surpresa: 'Só funciona se o rival for atacar', primeira: 'Só no primeiro turno em campo', proteger: 'Bloqueia o ataque do rival', descansar: 'Dorme e recupera tudo', refletir: 'Reduz dano físico por 5 turnos', luz: 'Reduz dano especial por 5 turnos', transformar: 'Copia o adversário', revida: 'Devolve em dobro o dano físico', espelha: 'Devolve em dobro o dano especial', devolve: 'Devolve o dano aumentado', furia: 'Ataca por 2 ou 3 turnos e fica confuso', grave: 'O veneno piora a cada turno', tambor: 'Troca metade da vida por ataque máximo', tropeca: 'Machuca você se errar', sonho: 'Só em quem está dormindo', neblina: 'Zera as mudanças de atributo', nada: 'Não faz nada', metronomo: 'Usa um golpe sorteado', seca: 'Super efetivo contra Água', fachada: 'Dobra se você estiver com status', castiga: 'Dobra se o rival estiver com status' }
function explica(id: number) {
  const g = golpe(id)
  const partes = [g.esp && EFEITO[g.esp], g.status && ALVO[g.status], g.recuo && 'Pode fazer recuar', g.altera && (g.proprio ? (g.altera.every(([, v]) => v > 0) ? 'Aumenta seus atributos' : g.altera.every(([, v]) => v < 0) ? 'Reduz seus atributos' : 'Aumenta alguns dos seus atributos e reduz outros') : 'Reduz atributos do rival'), g.cura && 'Recupera vida', g.dreno && (g.dreno > 0 ? 'Absorve vida' : 'Machuca quem usa'), g.prioridade && g.prioridade > 0 && 'Ataca primeiro']
  return partes.filter(Boolean).join('. ')
}

function Poderes({ m, time, fechar }: { m: Membro; time: Time; fechar: () => void }) {
  const e = especie(m.id)
  const [tera, setTera] = useState<Tipo>(m.mec?.t === 'tera' ? m.mec.tipo : e.tipos[0]!)
  const da = (mec?: Mec) => mudar((x) => ({ ...x, membros: darMec(x.membros, m.id, mec) }))
  const opcoes: [Mec, number?][] = [
    ...megasDe(m.id).map((f): [Mec, number] => [{ t: 'mega', forma: f.id }, f.id]),
    ...(podeDina(m.id) ? [[{ t: 'dina' }] as [Mec]] : []),
    ...(gigaDe(m.id) ? [[{ t: 'dina', giga: true }, gigaDe(m.id)!.id] as [Mec, number]] : []),
    [{ t: 'tera', tipo: tera }],
    ...(mecValida(m.id, { t: 'z' }, m.golpes) ? [[{ t: 'z' }] as [Mec]] : []),
  ]
  const igual = (x: Mec) => m.mec?.t === x.t && (x.t !== 'mega' || (m.mec as typeof x).forma === x.forma) && (x.t !== 'dina' || (m.mec as typeof x).giga === x.giga)
  return (
    <Janela titulo={`Poder de ${e.nome}`} aoFechar={fechar} larga>
      <p className="nota">Cada Pokémon leva um poder e usa uma vez por batalha. O time só pode ter um de cada.</p>
      <ul className="lista-poderes">{opcoes.map(([x, img]) => { const de = time.membros.find((k) => k.id !== m.id && k.mec?.t === x.t); return (
        <li key={nomeMec(x)}><button aria-pressed={igual(x)} onClick={() => da(igual(x) ? undefined : x)}><Sprite id={img ?? m.id} /><span><b>{nomeMec(x)}</b><small>{x.t === 'dina' && x.giga ? 'Como o Dynamax, com forma e golpe G-Max próprios.' : SOBRE_MEC[x.t]}</small>{de && <em>Está com {especie(de.id).nome}. Se escolher, passa para {e.nome}.</em>}</span></button>
          {x.t === 'tera' && <label className="campo">Tipo <select value={tera} onChange={(k) => { const t = k.target.value as Tipo; setTera(t); if (m.mec?.t === 'tera') da({ t: 'tera', tipo: t }) }}>{TIPOS.map((t) => <option key={t} value={t}>{NOME_TIPO[t]}</option>)}</select></label>}</li>) })}</ul>
      {megasDe(m.id).length === 0 && <p className="nota">{e.nome} não tem Mega Evolução.</p>}
      <div className="acoes"><button className="cheio" onClick={fechar}>Pronto</button>{m.mec && <button className="vazado" onClick={() => da()}>Ficar sem poder</button>}</div>
    </Janela>
  )
}

function Golpes({ m, fechar }: { m: Membro; fechar: () => void }) {
  const [texto, setTexto] = useState(''), [tipo, setTipo] = useState<Tipo | ''>('')
  const e = especie(m.id), todos = podeAprender(m.id)
  const lista = todos.filter((g) => (!tipo || golpe(g).tipo === tipo) && semAcento(golpe(g).nome).includes(semAcento(texto))).sort((a, b) => (golpe(b).poder ?? 0) - (golpe(a).poder ?? 0) || golpe(a).nome.localeCompare(golpe(b).nome))
  const salvar = (golpes: number[]) => mudar((x) => ({ ...x, membros: x.membros.map((k) => (k.id === m.id ? { id: k.id, golpes, ...(k.mec && mecValida(k.id, k.mec, golpes) && { mec: k.mec }) } : k)) }))
  const cheio = m.golpes.length >= 4
  return (
    <Janela titulo={`Golpes de ${e.nome}`} aoFechar={fechar} larga>
      <ul className="escolhidos">{Array.from({ length: 4 }, (_, i) => m.golpes[i]).map((g, i) => <li key={i}>{g ? <button className={`de-${golpe(g).tipo}`} disabled={m.golpes.length === 1} onClick={() => salvar(m.golpes.filter((x) => x !== g))} aria-label={`Tirar ${golpe(g).nome}`}><span lang="en">{golpe(g).nome}</span><X size={14} /></button> : <span className="vaga">Vaga</span>}</li>)}</ul>
      <p className="nota">{cheio ? 'Tire um golpe para poder pôr outro.' : 'Escolha até quatro golpes na lista.'} <button className="ligacao" onClick={() => salvar(golpesSugeridos(m.id))}>Usar os sugeridos</button></p>
      <div className="filtros"><label className="busca"><input type="search" value={texto} onChange={(x) => setTexto(x.target.value)} placeholder="Nome do golpe" aria-label="Procurar golpe" /></label>
        <label className="campo">Tipo <select value={tipo} onChange={(x) => setTipo(x.target.value as Tipo | '')}><option value="">Todos</option>{TIPOS.filter((t) => todos.some((g) => golpe(g).tipo === t)).map((t) => <option key={t} value={t}>{NOME_TIPO[t]}</option>)}</select></label></div>
      <ul className="lista-golpes">{lista.map((g) => { const x = golpe(g), dentro = m.golpes.includes(g); return (
        <li key={g}><button aria-pressed={dentro} disabled={dentro ? m.golpes.length === 1 : cheio} onClick={() => salvar(dentro ? m.golpes.filter((y) => y !== g) : [...m.golpes, g])}>
          <b lang="en">{x.nome}</b><SeloTipo tipo={x.tipo} pequeno /><small>{x.poder ? `Força ${x.poder}, ${x.fis ? 'físico' : 'especial'}` : 'Sem força fixa'}{x.precisao ? `, acerta ${x.precisao}%` : ''}, PP {x.pp}</small><em>{explica(g)}</em></button></li>) })}</ul>
      {lista.length === 0 && <p>Nenhum golpe com esse filtro.</p>}
    </Janela>
  )
}
