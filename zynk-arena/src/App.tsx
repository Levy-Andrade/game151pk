import { useEffect } from 'react'
import { HashRouter, Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Volume2, VolumeX } from 'lucide-react'
import { Fundo } from './componentes/basicos'
import { lojaSom, tocar } from './api/som'
import { Abertura } from './telas/Abertura'
import { Pokedex } from './telas/Pokedex'
import { Ficha } from './telas/Ficha'
import { BatalhaLivre } from './telas/BatalhaLivre'
import { Jornada } from './telas/Jornada'

function AoTopo() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}
export function App() {
  const som = lojaSom.useValor()
  return (
    <HashRouter>
      <AoTopo /><Fundo />
      <header className="barra">
        <Link className="marca" to="/">Zynk Arena</Link>
        <nav aria-label="Principal"><NavLink to="/jornada">Jornada</NavLink><NavLink to="/batalha">Batalha</NavLink><NavLink to="/pokedex">Pokédex</NavLink></nav>
        <button className="icone" onClick={() => { lojaSom.gravar(!som); tocar('menu') }} aria-pressed={som} aria-label={som ? 'Desligar o som' : 'Ligar o som'} title={som ? 'Desligar o som' : 'Ligar o som'}>{som ? <Volume2 size={20} /> : <VolumeX size={20} />}</button>
      </header>
      <Routes>
        <Route path="/" element={<Abertura />} /><Route path="/pokedex" element={<Pokedex />} /><Route path="/pokedex/:id" element={<Ficha />} />
        <Route path="/batalha" element={<BatalhaLivre />} /><Route path="/jornada" element={<Jornada />} /><Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <footer className="rodape"><p>Projeto de fã, para estudo e sem fins comerciais. Pokémon e os nomes dos personagens são marcas da Nintendo, Creatures Inc. e GAME FREAK. Dados, imagens e sons vêm da <a href="https://pokeapi.co" target="_blank" rel="noreferrer">PokéAPI</a>. Feito por Levy de Andrade.</p></footer>
    </HashRouter>
  )
}
