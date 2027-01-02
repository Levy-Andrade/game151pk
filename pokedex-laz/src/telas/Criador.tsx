import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Code2, ExternalLink, Mail, User } from 'lucide-react'
import { Paisagem } from '../componentes/Palco'

export const LINKS = { portfolio: 'https://portif-lio-levy-andrade.vercel.app/', linkedin: 'https://www.linkedin.com/in/levy-andrade', github: 'https://github.com/Levy-Andrade', codigo: 'https://github.com/Levy-Andrade/game151pk' }
/** Tecnologias do currículo, com a cor de cada insígnia */
const INSIGNIAS: [string, string, string][] = [['React', '#7cc0ff', '#2b56c4'], ['TypeScript', '#5a8cff', '#2340a0'], ['C#', '#c48bff', '#5b2fb8'], ['.NET', '#9f7bff', '#3f2a9c'], ['Java', '#ff9a5a', '#a3431c'], ['Spring Boot', '#5dea9a', '#1f7a4c'], ['Python', '#ffd84a', '#9a7210'], ['SQL Server', '#ff8b9d', '#a32440']]
const TIME: [string, string, string][] = [
  ['Burger & Pizza Express', 'Cardápio digital ligado à cozinha', 'https://pizzaburger-theta.vercel.app/'], ['Núcleo', 'Loja de roupas de treino', 'https://ecommerce-lucas-gp47.vercel.app'], ['Garagem 7', 'Estética automotiva', 'https://garagem-7.vercel.app/'],
  ['Sara Net', 'Provedor de internet', 'https://sara-net.vercel.app/'], ['CT R.A.S', 'Centro de treinamento em Maringá', 'https://ct-r-a-s.vercel.app/'], ['Santa Rita', 'Loja de colchões', 'https://santa-rita-casa-dos-colch-es.vercel.app'],
]

export function Criador() {
  const [foto, setFoto] = useState(true)
  return (
    <main className="criador">
      <div className="capa"><Paisagem cenario="campo" className="paisagem" horizonte={0.6} />
        <section className="cartao-treinador">
          <header><h1>Cartão de treinador</h1><span>Quem criou o jogo</span></header>
          <div className="foto">{foto ? <img src={`${LINKS.portfolio}levy.webp`} alt="Levy de Andrade" width={220} height={260} onError={() => setFoto(false)} /> : <User size={80} aria-hidden="true" />}</div>
          <dl><div><dt>Nome</dt><dd>Levy de Andrade</dd></div><div><dt>Classe</dt><dd>Desenvolvedor full stack</dd></div><div><dt>Cidade</dt><dd>Indianópolis, Paraná</dd></div><div><dt>Formação</dt><dd>Análise e Desenvolvimento de Sistemas, UNIPAR, 2026</dd></div></dl>
          <div className="caixa-insignias"><h2>Insígnias</h2><ul>{INSIGNIAS.map(([n, a, b], i) => <li key={n}><svg viewBox="0 0 32 32" width="40" height="40" aria-hidden="true"><polygon points={Array.from({ length: (5 + (i % 4)) * 2 }, (_, k) => { const q = (k / ((5 + (i % 4)) * 2)) * 6.283 - 1.5708, r = k % 2 ? 10 : 15; return `${16 + Math.cos(q) * r},${16 + Math.sin(q) * r}` }).join(' ')} fill={b} /><circle cx="16" cy="16" r="8.5" fill={a} /><circle cx="13" cy="13" r="2.5" fill="#fff" opacity=".8" /></svg>{n}</li>)}</ul></div>
        </section>
      </div>
      <div className="pagina historia">
        <section><h2>De onde veio este jogo</h2>
          <p>Este jogo nasceu da nostalgia de infância do desenvolvedor Levy de Andrade. A vontade era sentir de novo a vibe daquelas batalhas de Pokémon, agora direto no navegador.</p>
          <p>Levy cuida do projeto inteiro: a tela, a API, o banco de dados e a publicação. Aqui ele juntou a lembrança com o que mais gosta de fazer, que é programar.</p>
          <div className="acoes"><a className="cheio" href={LINKS.portfolio} target="_blank" rel="noreferrer"><ExternalLink size={18} /> Ver portfólio</a><a className="vazado" href={LINKS.linkedin} target="_blank" rel="noreferrer">LinkedIn</a><a className="vazado" href={LINKS.github} target="_blank" rel="noreferrer">GitHub</a><a className="vazado" href="mailto:levyandrade2109@gmail.com"><Mail size={18} /> E-mail</a></div>
        </section>
        <section><h2>Como foi feito</h2>
          <ul className="feito"><li><b>Tela</b> React e TypeScript, com cenários e golpes desenhados em pixel, por código.</li><li><b>Batalha</b> Regras próprias, com testes que simulam centenas de lutas.</li><li><b>Online</b> Os dois navegadores conversam direto, por WebRTC.</li><li><b>Ranking</b> PostgreSQL, com senhas protegidas e resultado confirmado pelos dois lados.</li><li><b>Trilha</b> Músicas originais, tocadas nota por nota pelo navegador.</li></ul>
          <a className="ligacao" href={LINKS.codigo} target="_blank" rel="noreferrer"><Code2 size={16} /> Ver o código</a>
        </section>
        <section className="larga"><h2>O time de projetos do Levy</h2><ul className="time-projetos">{TIME.map(([n, d, u]) => <li key={n}><a href={u} target="_blank" rel="noreferrer"><b>{n}</b><span>{d}</span></a></li>)}</ul></section>
        <section className="larga aviso-fa"><h2>Projeto de fã</h2><p>Feito para estudo, sem nenhum fim comercial. Pokémon e os nomes dos personagens são marcas da Nintendo, Creatures Inc. e GAME FREAK, que não têm ligação com este site.</p><Link className="vazado" to="/">Voltar ao jogo</Link></section>
      </div>
    </main>
  )
}
