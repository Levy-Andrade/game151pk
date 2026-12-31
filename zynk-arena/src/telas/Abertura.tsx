import { useState } from 'react'
import { Link } from 'react-router-dom'
import { iniciar } from '../dominio/batalha'
import { montar, rivalSurpresa } from '../dominio/livre'
import { lojaJogo } from '../dominio/guardado'
import { Combate } from '../componentes/Combate'

const sortear = () => 1 + Math.floor(Math.random() * 151)
const demonstracao = (primeira: boolean) => {
  const meu = primeira ? 6 : sortear()
  return iniciar({ nome: 'Você', time: montar([meu], 50, Math.random) }, { nome: 'Rival', time: montar(primeira ? [25] : rivalSurpresa([meu], Math.random), 50, Math.random) })
}

export function Abertura() {
  const jogo = lojaJogo.useValor()
  const [demo, setDemo] = useState(() => ({ n: 0, b: demonstracao(true) }))
  return (
    <main className="abertura">
      <div className="chamada">
        <h1>Zynk Arena</h1>
        <p>Os 151 Pokémon de Kanto, com as regras de batalha do FireRed e do LeafGreen. Ande pelo mapa, capture, evolua e vença a Liga.</p>
        <div className="acoes">
          <Link className="cheio" to="/jornada">{jogo ? `Continuar jornada de ${jogo.nome}` : 'Começar jornada'}</Link>
          <Link className="vazado" to="/batalha">Batalha livre</Link>
          <Link className="vazado" to="/pokedex">Abrir Pokédex</Link>
        </div>
      </div>
      <div className="portatil" role="img" aria-label="Demonstração: dois Pokémon batalhando sozinhos">
        <Combate key={demo.n} batalha={demo.b} esperteza={0.8} auto aoFim={() => setDemo((d) => ({ n: d.n + 1, b: demonstracao(false) }))} />
      </div>
    </main>
  )
}
