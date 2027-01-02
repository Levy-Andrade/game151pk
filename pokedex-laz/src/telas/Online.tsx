import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Check, Copy, MessageCircle, Swords } from 'lucide-react'
import { lojaConta } from '../api/conta'
import { cancelar, codigoValido, desafiar, lerCodigo, ligar, lojaPerfil, pararProcura, procurar, sair, useOnline, useSala } from '../api/online'
import { adiantar } from '../api/pokeapi'
import { atual, lojaPlacar, lojaTimes } from '../dominio/times'
import { formaDoMec } from '../dominio/mecanicas'
import type { Lutador } from '../dominio/lutador'
import type { Resultado } from '../api/conta'
import type { EstadoSala, Sala } from '../dominio/sala'
import { Insignia } from '../componentes/Insignia'
import { Combate } from '../componentes/Combate'
import { BarraRank } from './Ranking'
import { EscolherTime, Formato } from './BatalhaLivre'

const endereco = (codigo: string) => `${location.origin}${location.pathname}#/online/${codigo}`

export function Online() {
  const conta = lojaConta.useValor(), perfil = lojaPerfil.useValor(), on = useOnline(), sala = useSala(on.sala)
  const { codigo: veio } = useParams(), navegar = useNavigate()
  const temNome = !!perfil.nome.trim()
  useEffect(() => pararProcura, [])
  const [trocando, setTrocando] = useState(false)
  useEffect(() => { if (temNome) void ligar() }, [temNome])
  useEffect(() => { if (sala && veio) navegar('/online', { replace: true }) }, [sala, veio, navegar])

  if (!temNome || (trocando && !conta)) return <Nome inicial={perfil.nome} convidado={!!veio} pronto={(nome) => { lojaPerfil.mudar((p) => ({ ...p, nome })); setTrocando(false) }} />
  if (on.sala && sala && sala.fase !== 'fim') return <NaSala s={on.sala} e={sala} />
  return (
    <main className="pagina online">
      <header className="topo-pagina"><h1>Batalha online</h1><p>Olá, {perfil.nome}! Passe seu código para um amigo ou digite o dele. Os dois precisam estar com esta página aberta.{!conta && <> <button className="ligacao" onClick={() => setTrocando(true)}>Mudar nome</button></>}</p></header>
      {sala?.fase === 'fim' && sala.aviso && <p className="faixa" role="status">{sala.aviso}</p>}
      {on.erro && <p className="faixa" role="alert">{on.erro}</p>}
      <section className="busca-rival">
        {conta ? <><div><h2><Insignia pontos={conta.eu.pontos} tam={34} /> Valendo ranking</h2><p>{on.procurando ? 'Procurando outro treinador. Deixe esta página aberta.' : `Você tem ${conta.eu.pontos} pontos. A busca junta você com quem estiver procurando agora.`}</p></div>{on.procurando ? <button className="vazado" onClick={pararProcura}>Parar de procurar</button> : <button className="cheio" onClick={procurar}><Swords size={18} /> Buscar adversário</button>}</>
          : <><div><h2>Quer subir no ranking?</h2><p>Crie seu treinador para buscar adversários e somar pontos. Sem cadastro, a batalha é amistosa.</p></div><Link className="cheio" to="/ranking">Criar treinador</Link></>}
        {on.procurando && <span className="radar" aria-hidden="true" />}
      </section>
      <div className="dois">
        <MeuCodigo codigo={on.rede === 'pronta' ? on.codigo : null} erro={on.rede === 'erro'} />
        <Chamar key={veio ?? ''} inicial={veio ?? ''} pronta={on.rede === 'pronta'} chamando={on.chamando} />
      </div>
    </main>
  )
}

function Nome({ inicial, convidado, pronto }: { inicial: string; convidado: boolean; pronto: (n: string) => void }) {
  const [n, setN] = useState(inicial)
  return (
    <main className="pagina online"><header className="topo-pagina"><h1>{convidado ? 'Você foi desafiado!' : 'Batalha online'}</h1><p>Como você quer aparecer para o outro jogador?</p></header>
      <form className="nome" onSubmit={(e) => { e.preventDefault(); if (n.trim()) pronto(n.trim()) }}><label>Seu nome<input value={n} onChange={(e) => setN(e.target.value)} maxLength={12} autoComplete="nickname" placeholder="Ex.: Levy" /></label><button className="cheio" disabled={!n.trim()}>Continuar</button></form>
    </main>
  )
}

function MeuCodigo({ codigo, erro }: { codigo: string | null; erro: boolean }) {
  const [copiado, setCopiado] = useState(false)
  const copiar = async () => { try { await navigator.clipboard.writeText(endereco(codigo!)); setCopiado(true); setTimeout(() => setCopiado(false), 2000) } catch { prompt('Copie o link:', endereco(codigo!)) } }
  return (
    <section className="codigo"><h2>Seu código</h2>
      <p className="letras" aria-live="polite" aria-label={codigo ? `Seu código é ${[...codigo].join(' ')}` : 'Preparando seu código'}>{[...(codigo ?? '·····')].map((c, i) => <span key={i}>{c}</span>)}</p>
      {codigo ? <><div className="acoes"><button className="cheio" onClick={() => void copiar()}>{copiado ? <Check size={18} /> : <Copy size={18} />}{copiado ? 'Link copiado' : 'Copiar link do desafio'}</button>
        <a className="vazado" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`Te desafio para uma batalha Pokémon! Entre aqui: ${endereco(codigo)}`)}`}><MessageCircle size={18} /> Mandar no WhatsApp</a></div><p className="nota espera">Esperando alguém desafiar você</p></>
        : erro ? <button className="cheio" onClick={() => void ligar()}>Tentar de novo</button> : <p className="nota espera">Conectando</p>}
    </section>
  )
}

function Chamar({ inicial, pronta, chamando }: { inicial: string; pronta: boolean; chamando: string | null }) {
  const [c, setC] = useState(lerCodigo(inicial))
  return (
    <section className="codigo"><h2>Código do amigo</h2>
      <form onSubmit={(e) => { e.preventDefault(); desafiar(c) }}>
        <input className="entrada" value={c} onChange={(e) => setC(lerCodigo(e.target.value))} placeholder="ABC23" aria-label="Código do amigo" autoComplete="off" autoCapitalize="characters" spellCheck={false} disabled={!!chamando} />
        {chamando ? <div className="acoes"><p className="espera">Chamando {chamando}</p><button type="button" className="vazado" onClick={cancelar}>Cancelar</button></div> : <button className="cheio" disabled={!pronta || !codigoValido(c)}><Swords size={18} /> Desafiar</button>}
      </form>
      <p className="nota">São cinco letras e números. Você também pode colar o link inteiro.</p>
    </section>
  )
}

function Pontos({ r }: { r: Resultado }) {
  const c = lojaConta.useValor()
  if (r.estado !== 'pronto') return <p className="selo-rank">{r.estado === 'vendo' ? <span className="espera">Confirmando o resultado com o outro lado</span> : r.estado === 'pendente' ? 'O outro lado ainda não confirmou. Se ele sumiu, seus pontos entram em dez minutos.' : r.estado === 'anulada' ? 'Os dois lados contaram resultados diferentes, então a partida não valeu.' : 'Não deu para registrar esta partida no ranking.'}</p>
  return <div className="ganho"><strong className={r.mudou < 0 ? 'menos' : ''}>{r.mudou > 0 ? `+${r.mudou}` : r.mudou}</strong><BarraRank pontos={c?.eu.pontos ?? r.pontos} />{r.mudou === 0 && <small>Vocês dois já jogaram cinco partidas valendo hoje. Amanhã volta a contar.</small>}</div>
}

function NaSala({ s, e }: { s: Sala; e: EstadoSala }) {
  const conta = lojaConta.useValor(), resultado = useOnline().resultado, rankeada = !!conta && !!e.cartao
  const time = atual(lojaTimes.useValor()), placar = lojaPlacar.useValor()
  const { luta } = e
  useEffect(() => { if (luta) { const imagens = (t: Lutador[]) => t.flatMap((l) => [l.especie, formaDoMec(l.especie, l.mec) ?? l.especie]); adiantar(imagens(luta.inicial.lados[0].time), imagens(luta.inicial.lados[1].time)); scrollTo(0, 0) } }, [luta?.n]) // eslint-disable-line react-hooks/exhaustive-deps

  if (e.fase === 'convite') return <main className="pagina"><div className="resultado"><h1>{e.outro} quer batalhar!</h1>{e.cartao && <p className="rival-rank"><Insignia pontos={e.cartao.pontos} tam={30} /> {e.cartao.pontos} pontos, {e.cartao.vitorias} vitórias</p>}<p>Se aceitar, vocês escolhem os times e a luta começa.</p><div className="acoes"><button className="cheio" onClick={() => s.aceitar()}>Aceitar desafio</button><button className="vazado" onClick={() => { s.recusar(); sair() }}>Recusar</button></div></div></main>
  if (e.fase === 'aguardando') return <main className="pagina"><div className="resultado"><h1>Desafio enviado</h1><p className="espera">Esperando a outra pessoa aceitar</p><button className="vazado" onClick={sair}>Cancelar</button></div></main>
  if (e.fase === 'batalha' && luta) {
    return <main className="pagina em-luta"><div className="portatil"><Combate key={luta.n} cenario={rankeada ? 'estadio' : undefined} musica="duelo" cartoes={[conta?.eu ?? null, e.cartao]} inicial={luta.inicial} lance={luta.lance} aoAgir={(a) => s.agir(a)} aoEntrar={(i) => s.entrar(i)} aoFim={() => s.verResultado()} aoDesistir={() => s.desistir()} /></div></main>
  }
  const n = e.regras.tamanho, membros = time.membros.slice(0, n), da = membros.length === n
  return (
    <main className="pagina preparo">
      <header className="topo-pagina"><h1>{e.ultimo === 'vitoria' ? `Você venceu ${e.outro}!` : e.ultimo === 'derrota' ? `${e.outro} venceu` : `Você e ${e.outro}`}</h1><p>{e.aviso ? `${e.aviso} ` : ''}{e.ultimo ? `Querem revanche? Escolham os times de novo. Seu placar: ${placar.vitorias} a ${placar.derrotas}.` : 'Escolham os times. A batalha começa quando os dois estiverem prontos.'}</p></header>
      {e.ultimo && resultado && conta ? <Pontos r={resultado} /> : <p className={`selo-rank${rankeada ? ' vale' : ''}`}>{rankeada ? <><Insignia pontos={e.cartao!.pontos} tam={24} /> Valendo ranking contra {e.outro}, com {e.cartao!.pontos} pontos</> : 'Amistoso: para valer ranking, os dois precisam ter cadastro.'}</p>}
      {e.anfitriao ? <div className="ajustes"><Formato {...e.regras} muda={(r) => s.mudarRegras(r)} /></div> : <p className="faixa">{e.outro} escolheu {n} contra {n}, no nível {e.regras.nivel}, {e.regras.mecanicas ? 'com' : 'sem'} poderes especiais.</p>}
      <div className="confronto">
        {e.meuTime ? <div className="meu-lado pronto"><h2>Você está pronto</h2><p>{time.nome} está escalado.</p><button className="vazado" onClick={() => s.pronto(null)}>Mudar o time</button></div>
          : <EscolherTime n={n} mecanicas={e.regras.mecanicas}><button className="cheio" disabled={!da} onClick={() => s.pronto(membros)}>Estou pronto</button></EscolherTime>}
        <strong aria-hidden="true">vs</strong>
        <div className={`meu-lado${e.outroPronto ? ' pronto' : ''}`}><h2>{e.outro}</h2><p className={e.outroPronto ? '' : 'espera'}>{e.outroPronto ? 'Time pronto! Só falta você.' : 'Escolhendo o time'}</p></div>
      </div>
      <button className="ligacao" onClick={sair}>Sair da sala</button>
    </main>
  )
}
