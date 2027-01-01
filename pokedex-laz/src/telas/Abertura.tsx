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
import { Sprite } from '../componentes/basicos'

const demonstracao = (primeira: boolean) => {
  const meu = primeira ? [membro(6)] : sortearTime(1, TOTAL, Math.random)
  return iniciar({ nome: 'Você', time: montar(primeira ? [{ ...meu[0]!, mec: { t: 'mega', forma: 10035 } }] : distribuir(meu), 50) }, { nome: 'Rival', time: montar(primeira ? [{ ...membro(25), mec: { t: 'dina', giga: true } }] : distribuir(rivalSurpresa(meu, Math.random)), 50) })
}
const INICIAIS: Record<number, number[]> = { 1: [1, 4, 7], 2: [152, 155, 158], 3: [252, 255, 258], 4: [387, 390, 393], 5: [495, 498, 501], 6: [650, 653, 656], 7: [722, 725, 728], 8: [810, 813, 816], 9: [906, 909, 912] }

export function Abertura() {
  const [demo, setDemo] = useState(() => ({ n: 0, b: demonstracao(true) }))
  const [lance, setLance] = useState<Lance | null>(null)
  const pensarPelosDois = useCallback((b: Batalha) => {
    const r = b.precisaTrocar[0] || b.precisaTrocar[1] ? substituir(b, [melhorTroca(b, 0), melhorTroca(b, 1)]) : jogar(b, pensar(b, 0, Math.random, 0.8), pensar(b, 1, Math.random, 0.8), Math.random)
    setLance((l) => ({ k: (l?.k ?? 0) + 1, ...r }))
  }, [])
  const outra = useCallback(() => { setLance(null); setDemo((d) => ({ n: d.n + 1, b: demonstracao(false) })) }, [])
  return (
    <main className="abertura">
      <div className="chamada">
        <h1>Pokédex LAZ</h1>
        <p>Todos os {TOTAL.toLocaleString('pt-BR')} Pokémon, de Kanto a Paldea. Monte seu time, passe seu código para um amigo e batalhem online.</p>
        <div className="acoes">
          <Link className="cheio" to="/online">Batalhar online</Link>
          <Link className="vazado" to="/times">Montar time</Link>
          <Link className="vazado" to="/batalha">Treinar contra o computador</Link>
        </div>
      </div>
      <div className="portatil" role="img" aria-label="Demonstração: dois Pokémon batalhando sozinhos">
        <Combate key={demo.n} inicial={demo.b} lance={lance} aoAgir={() => {}} aoEntrar={() => {}} aoFim={outra} auto={{ pensar: pensarPelosDois }} />
      </div>
      <section className="regioes"><h2>Escolha uma região</h2>
        <ul>{REGIOES.map((r) => <li key={r.ger}><Link to={`/pokedex?regiao=${r.ger}`}><span>{INICIAIS[r.ger]!.map((x) => <Sprite key={x} id={x} />)}</span><b>{r.nome}</b></Link></li>)}</ul>
      </section>
    </main>
  )
}
