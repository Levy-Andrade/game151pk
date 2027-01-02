import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LogOut, RotateCw, Swords } from 'lucide-react'
import { apagarConta, lojaConta, mudarMascote, sairDaConta, verRanking, type Tabela } from '../api/conta'
import { RANKS, progresso, rankDe, type Cartao } from '../dominio/ranks'
import { FormConta } from '../componentes/Conta'
import { Grade, useFiltro } from '../componentes/Escolher'
import { Insignia } from '../componentes/Insignia'
import { Janela, Sprite } from '../componentes/basicos'

export function Ranking() {
  const conta = lojaConta.useValor(), nick = conta?.eu.nick
  const [t, setT] = useState<Tabela | string | null>(null)
  const ver = useCallback(() => { void verRanking().then(setT) }, [])
  useEffect(() => { ver() }, [ver, nick])
  return (
    <main className="pagina">
      <header className="topo-pagina"><h1>Ranking</h1><p>Cada vitória online contra outro treinador cadastrado vale pontos. Vencer alguém mais forte vale mais.</p></header>
      <div className="ranking">
        {conta ? <Meu c={conta.eu} /> : <FormConta />}
        <section className="tabela" aria-busy={t === null}>
          <div className="cabeca"><h2>Melhores treinadores</h2><button className="icone" onClick={ver} aria-label="Atualizar o ranking" title="Atualizar"><RotateCw size={18} /></button></div>
          {t === null ? <p className="espera">Buscando</p> : typeof t === 'string' ? <p className="erro" role="alert">{t} <button className="ligacao" onClick={ver}>Tentar de novo</button></p> : t.topo.length === 0 ? <div className="vazio"><p>O topo está livre. A primeira vitória da história vai aparecer aqui.</p><Link className="cheio" to="/online"><Swords size={18} /> Buscar batalha</Link></div> : (
            <ol>{t.topo.map((c, i) => <li key={c.nick} className={c.nick === nick ? 'eu' : ''} aria-current={c.nick === nick || undefined}><span className="lugar">{i + 1}</span><Sprite id={c.mascote} /><b>{c.nick}</b><Insignia pontos={c.pontos} tam={26} /><span className="vd">{c.vitorias}V {c.derrotas}D</span><strong>{c.pontos}</strong></li>)}</ol>
          )}
        </section>
      </div>
      <section className="degraus"><h2>As posições</h2><ul>{RANKS.map((r) => <li key={r.nome} className={conta && rankDe(conta.eu.pontos) === r ? 'eu' : ''}><Insignia pontos={r.de} tam={44} /><b>{r.nome}</b><small>{r.de ? `${r.de} pontos` : 'Começo'}</small></li>)}</ul></section>
    </main>
  )
}

export function BarraRank({ pontos }: { pontos: number }) {
  const p = progresso(pontos), r = rankDe(pontos)
  return <div className="barra-rank"><span><Insignia pontos={pontos} tam={30} /> <b>{r.nome}</b></span><span className="trilho" role="meter" aria-label="Caminho até a próxima posição" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p.parte * 100)}><i style={{ width: `${p.parte * 100}%`, background: r.cor }} /></span><small>{p.proximo ? `Faltam ${p.falta} para ${p.proximo.nome}` : 'Você chegou ao topo'}</small></div>
}

function Meu({ c }: { c: Cartao }) {
  const [mascote, setMascote] = useState(false), [apagar, setApagar] = useState(false), [senha, setSenha] = useState(''), [erro, setErro] = useState<string | null>(null)
  const [filtro, setFiltro] = useFiltro()
  return (
    <section className="meu-rank">
      <button className="retrato" onClick={() => setMascote(true)} title="Trocar parceiro"><Sprite id={c.mascote} animado /><small>Trocar parceiro</small></button>
      <h2>{c.nick}</h2>
      <p className="pontos"><strong>{c.pontos}</strong> pontos{c.posicao ? `, ${c.posicao}º lugar` : ''}</p>
      <BarraRank pontos={c.pontos} />
      <dl><div><dt>Vitórias</dt><dd>{c.vitorias}</dd></div><div><dt>Derrotas</dt><dd>{c.derrotas}</dd></div><div><dt>Seguidas</dt><dd>{c.sequencia}</dd></div></dl>
      <Link className="cheio" to="/online"><Swords size={18} /> Buscar batalha</Link>
      <div className="acoes"><button className="ligacao" onClick={sairDaConta}><LogOut size={15} /> Sair</button><button className="ligacao perigo" onClick={() => { setErro(null); setApagar(true) }}>Apagar cadastro</button></div>
      {mascote && <Janela titulo="Escolha seu parceiro" aoFechar={() => setMascote(false)} larga>{erro && <p className="erro" role="alert">{erro}</p>}<Grade filtro={filtro} muda={setFiltro} miuda celula={(e, miolo, classe) => <button className={classe} aria-pressed={e.id === c.mascote} onClick={() => { void mudarMascote(e.id).then((r) => { setErro(r); if (!r) setMascote(false) }) }}>{miolo}</button>} /></Janela>}
      {apagar && <Janela titulo="Apagar seu cadastro?" aoFechar={() => setApagar(false)}><p>Seus pontos e seu lugar no ranking somem. Não dá para desfazer.</p>
        <form className="form-conta" onSubmit={(e) => { e.preventDefault(); void apagarConta(senha).then(setErro) }}><label>Sua senha<input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password" required /></label>{erro && <p className="erro" role="alert">{erro}</p>}<div className="acoes"><button className="cheio">Apagar cadastro</button><button type="button" className="vazado" onClick={() => setApagar(false)}>Manter</button></div></form></Janela>}
    </section>
  )
}
