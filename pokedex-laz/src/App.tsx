import { useEffect } from 'react'
import { HashRouter, Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Volume2, VolumeX } from 'lucide-react'
import { useOnline, useSala } from './api/online'
import { lojaSom, tocar } from './api/som'
import { Fundo } from './componentes/basicos'
import { Abertura } from './telas/Abertura'
import { BatalhaLivre } from './telas/BatalhaLivre'
import { Ficha } from './telas/Ficha'
import { Online } from './telas/Online'
import { Pokedex } from './telas/Pokedex'
import { Times } from './telas/Times'

function AoTopo() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}
/** A sala continua aberta enquanto a pessoa mexe no time ou olha a Pokédex. */
function AvisoSala() {
  const e = useSala(useOnline().sala), { pathname } = useLocation()
  if (!e || pathname.startsWith('/online') || e.fase === 'fim' || e.fase === 'aguardando') return null
  return <Link className="aviso-sala" to="/online">{e.fase === 'convite' ? `${e.outro} quer batalhar com você. Ver desafio` : e.fase === 'batalha' ? `A batalha com ${e.outro} começou. Entrar` : `${e.outro} está esperando na sala. Voltar`}</Link>
}
export function App() {
  const som = lojaSom.useValor()
  return (
    <HashRouter>
      <AoTopo /><Fundo />
      <header className="barra">
        <Link className="marca" to="/">Pokédex LAZ</Link>
        <nav aria-label="Principal"><NavLink to="/pokedex">Pokédex</NavLink><NavLink to="/times">Times</NavLink><NavLink to="/batalha">Treino</NavLink><NavLink to="/online">Online</NavLink></nav>
        <button className="icone" onClick={() => { lojaSom.gravar(!som); tocar('menu') }} aria-pressed={som} aria-label={som ? 'Desligar o som' : 'Ligar o som'} title={som ? 'Desligar o som' : 'Ligar o som'}>{som ? <Volume2 size={20} /> : <VolumeX size={20} />}</button>
      </header>
      <AvisoSala />
      <Routes>
        <Route path="/" element={<Abertura />} /><Route path="/pokedex" element={<Pokedex />} /><Route path="/pokedex/:id" element={<Ficha />} /><Route path="/times" element={<Times />} />
        <Route path="/batalha" element={<BatalhaLivre />} /><Route path="/online/:codigo?" element={<Online />} /><Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <footer className="rodape"><p>LAZ: Levy, Andrade e Zynk. Projeto de fã, para estudo e sem fins comerciais. Pokémon e os nomes dos personagens são marcas da Nintendo, Creatures Inc. e GAME FREAK. Dados, imagens e sons vêm da <a href="https://pokeapi.co" target="_blank" rel="noreferrer">PokéAPI</a>, e parte dos locais, do <a href="https://github.com/kwsch/PKHeX" target="_blank" rel="noreferrer">PKHeX</a>.</p></footer>
    </HashRouter>
  )
}
