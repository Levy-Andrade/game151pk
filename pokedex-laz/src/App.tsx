import { useEffect } from 'react'
import { HashRouter, Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Music, Volume2, VolumeX } from 'lucide-react'
import { useOnline, useSala } from './api/online'
import { esperarToque, lojaSom, mudarSom, tocar, trilha } from './api/som'
import { Paisagem } from './componentes/Palco'
import { Abertura } from './telas/Abertura'
import { BatalhaLivre } from './telas/BatalhaLivre'
import { Criador, LINKS } from './telas/Criador'
import { Ficha } from './telas/Ficha'
import { Online } from './telas/Online'
import { Pokedex } from './telas/Pokedex'
import { Ranking } from './telas/Ranking'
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
  useEffect(() => { esperarToque(); trilha('menu') }, [])
  return (
    <HashRouter>
      <AoTopo /><Paisagem cenario="cidade" className="fundo" escala={4} horizonte={0.8} lento />
      <header className="barra">
        <Link className="marca" to="/">Pokédex LAZ</Link>
        <nav aria-label="Principal"><NavLink to="/pokedex">Pokédex</NavLink><NavLink to="/times">Times</NavLink><NavLink to="/batalha">Treino</NavLink><NavLink to="/online">Online</NavLink><NavLink to="/ranking">Ranking</NavLink></nav>
        <div className="sons">
          <button className="icone" onClick={() => { mudarSom({ musica: !som.musica }); tocar('menu') }} aria-pressed={som.musica} aria-label={som.musica ? 'Desligar a música' : 'Ligar a música'} title={som.musica ? 'Desligar a música' : 'Ligar a música'}><Music size={19} className={som.musica ? '' : 'apagado'} /></button>
          <button className="icone" onClick={() => { mudarSom({ efeitos: !som.efeitos }); tocar('menu') }} aria-pressed={som.efeitos} aria-label={som.efeitos ? 'Desligar os efeitos' : 'Ligar os efeitos'} title={som.efeitos ? 'Desligar os efeitos' : 'Ligar os efeitos'}>{som.efeitos ? <Volume2 size={20} /> : <VolumeX size={20} />}</button>
        </div>
      </header>
      <AvisoSala />
      <Routes>
        <Route path="/" element={<Abertura />} /><Route path="/pokedex" element={<Pokedex />} /><Route path="/pokedex/:id" element={<Ficha />} /><Route path="/times" element={<Times />} />
        <Route path="/batalha" element={<BatalhaLivre />} /><Route path="/online/:codigo?" element={<Online />} /><Route path="/ranking" element={<Ranking />} /><Route path="/criador" element={<Criador />} /><Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <footer className="rodape"><p>Um projeto de <Link to="/criador">Levy Andrade</Link>. Feito por fã, para estudo e sem fins comerciais. Pokémon e os nomes dos personagens são marcas da Nintendo, Creatures Inc. e GAME FREAK. Dados, imagens e sons vêm da <a href="https://pokeapi.co" target="_blank" rel="noreferrer">PokéAPI</a>, e parte dos locais, do <a href="https://github.com/kwsch/PKHeX" target="_blank" rel="noreferrer">PKHeX</a>. <a href={LINKS.linkedin} target="_blank" rel="noreferrer">LinkedIn</a> e <a href={LINKS.portfolio} target="_blank" rel="noreferrer">portfólio do criador</a>.</p></footer>
    </HashRouter>
  )
}
