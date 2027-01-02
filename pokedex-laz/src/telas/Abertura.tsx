import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { iniciar, jogar, melhorTroca, substituir, type Batalha } from '../dominio/batalha'
import { REGIOES, TOTAL } from '../dominio/dados'
import { pensar } from '../dominio/ia'
import { membro, montar, sortearTime } from '../dominio/lutador'
import { distribuir } from '../dominio/mecanicas'
import { rivalSurpresa } from '../dominio/times'
import type { Lance } from '../dominio/sala'
import { Combate } from '../componentes/Combate'
import { Paisagem } from '../componentes/Palco'
import { Sprite } from '../componentes/basicos'

const demonstracao = (primeira: boolean) => {
  const meu = primeira ? [membro(6)] : sortearTime(1, TOTAL, Math.random)
  return iniciar({ nome: 'Você', time: montar(primeira ? [{ ...meu[0]!, mec: { t: 'mega', forma: 10035 } }] : distribuir(meu), 50) }, { nome: 'Rival', time: montar(primeira ? [{ ...membro(25), mec: { t: 'dina', giga: true } }] : distribuir(rivalSurpresa(meu, Math.random), Math.random), 50) })
}
const INICIAIS: Record<number, number[]> = { 1: [1, 4, 7], 2: [152, 155, 158], 3: [252, 255, 258], 4: [387, 390, 393], 5: [495, 498, 501], 6: [650, 653, 656], 7: [722, 725, 728], 8: [810, 813, 816], 9: [906, 909, 912] }
const MENU: [string, string][] = [['/online', 'Batalhar online'], ['/batalha', 'Treinar contra o computador'], ['/times', 'Montar time'], ['/pokedex', 'Abrir a Pokédex'], ['/ranking', 'Ver o ranking'], ['/criador', 'Quem criou']]
/** Quem passeia pela tela de título, em ordem de saída */
const PASSEIO = [25, 1, 133, 4, 143, 7, 94, 448]

export function Abertura() {
  const [demo, setDemo] = useState(() => ({ n: 0, b: demonstracao(true) }))
  const [lance, setLance] = useState<Lance | null>(null)
  const [dia] = useState(() => { const h = new Date().getHours(); return h >= 6 && h < 18 })
  const pensarPelosDois = useCallback((b: Batalha) => {
    const r = b.precisaTrocar[0] || b.precisaTrocar[1] ? substituir(b, [melhorTroca(b, 0), melhorTroca(b, 1)]) : jogar(b, pensar(b, 0, Math.random, 0.8), pensar(b, 1, Math.random, 0.8), Math.random)
    setLance((l) => ({ k: (l?.k ?? 0) + 1, ...r }))
  }, [])
  const outra = useCallback(() => { setLance(null); setDemo((d) => ({ n: d.n + 1, b: demonstracao(false) })) }, [])
  return (
    <main className="abertura">
      <section className="titulo"><Paisagem cenario={dia ? 'campo' : 'cidade'} className="paisagem" horizonte={0.74} />
        <div className="passeio" aria-hidden="true">{PASSEIO.map((id, i) => <span key={id} style={{ animationDelay: `${-i * 6}s` }}><Sprite id={id} animado /></span>)}</div>
        <div className="marca-jogo"><h1>Pokédex <span>LAZ</span></h1><p>{TOTAL.toLocaleString('pt-BR')} Pokémon, nove regiões e um rival do outro lado da tela.</p></div>
        <nav className="menu-jogo" aria-label="Menu do jogo">{MENU.map(([u, n]) => <Link key={u} to={u}>{n}</Link>)}</nav>
      </section>
      <div className="pagina">
        <section className="vitrine">
          <div className="portatil" role="img" aria-label="Demonstração: dois Pokémon batalhando sozinhos">
            <Combate key={demo.n} inicial={demo.b} lance={lance} aoAgir={() => {}} aoEntrar={() => {}} aoFim={outra} auto={{ pensar: pensarPelosDois }} />
          </div>
          <div><h2>Batalhas como as de antigamente</h2><p>Mega Evolução, Gigantamax, Terastal e Golpe Z no mesmo campo. Cada Pokémon leva um poder, e o time só pode ter um de cada.</p><p>Passe seu código para um amigo, ou entre na busca e suba no ranking.</p><div className="acoes"><Link className="cheio" to="/online">Batalhar agora</Link><Link className="vazado" to="/ranking">Criar treinador</Link></div></div>
        </section>
        <section className="regioes"><h2>Escolha uma região</h2>
          <ul>{REGIOES.map((r) => <li key={r.ger}><Link to={`/pokedex?regiao=${r.ger}`}><span>{INICIAIS[r.ger]!.map((x) => <Sprite key={x} id={x} />)}</span><b>{r.nome}</b></Link></li>)}</ul>
        </section>
        <section className="chamada-criador"><div><h2>Feito por Levy Andrade</h2><p>Um projeto de fã, nascido da nostalgia de infância de um desenvolvedor do Paraná.</p></div><Link className="vazado" to="/criador">Conhecer quem criou</Link></section>
      </div>
    </main>
  )
}
