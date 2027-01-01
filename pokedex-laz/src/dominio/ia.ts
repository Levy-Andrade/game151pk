import { ativo, dano, efeito, golpeDe, golpesAtuais, melhorTroca, podeAtivar, poderDe, temMec, tiposDe, type Acao, type Batalha, type L } from './batalha'
import { vidaMax } from './lutador'
import { escolha, type Sorte } from './sorte'

/**
 * Escolhe o golpe de um lado. `esperteza` vai de 0 (sorteia) a 1 (calcula tudo).
 * Também serve para simular partidas inteiras nos testes.
 */
export function pensar(b: Batalha, l: L, sorte: Sorte, esperteza = 1): Acao {
  const eu = b.lados[l], ele = b.lados[l === 0 ? 1 : 0], a = ativo(eu), alvo = ativo(ele)
  const opcoes = golpesAtuais(eu).map((g, i) => ({ g: golpeDe(eu, g.id), pp: g.pp, i })).filter((x) => x.pp > 0)
  if (!opcoes.length) return { tipo: 'golpe', i: 0 }
  if (sorte() > esperteza) return { tipo: 'golpe', i: escolha(opcoes, sorte).i }
  const notas = opcoes.map(({ g, i }) => {
    const precisao = (g.precisao ?? 100) / 100
    const ef = efeito(g, ele)
    const fixo = g.especial ? undefined : { nivel: a.nivel, fixo20: 20, fixo40: 40, metade: alvo.hp / 2, revida: vidaMax(a) * 0.35, espelha: vidaMax(a) * 0.35, devolve: vidaMax(a) * 0.3 }[g.esp ?? '']
    const poder = g.esp === 'magnitude' ? 70 : poderDe(g, eu, ele, sorte).poder
    let nota = 0
    if (fixo !== undefined) nota = ef ? Math.min(1, fixo / alvo.hp) * 100 : 0
    else if (poder) {
      const vezes = g.vezes ? (g.vezes[0] + g.vezes[1]) / 2 : 1
      const frac = Math.min(1.2, (dano(eu, ele, g, poder, false, 0.92) * vezes) / alvo.hp)
      nota = frac * 100 * precisao
      if (frac >= 1 && (g.prioridade ?? 0) > 0) nota += 30
      if (g.esp === 'carrega' || g.esp === 'some') nota *= 0.6
      if (g.esp === 'recarrega') nota *= frac >= 1 ? 1 : 0.7
      if (g.esp === 'surpresa') nota *= 0.8
      if (g.esp === 'primeira' && eu.vol.turnos > 0) nota = 0
      if (g.esp === 'sacrificio') nota *= 0.6
      if (g.altera && g.proprio && g.altera.some(([, n]) => n < 0)) nota *= frac >= 1 ? 1 : 0.9
      if (g.esp === 'explode') nota *= a.hp < vidaMax(a) / 3 ? 0.9 : 0.25
      if (g.esp === 'sonho' && alvo.status !== 'son') nota = 0
      if (g.dreno && g.dreno > 0) nota *= 1.15
    } else if (g.cura || g.esp === 'descansar') nota = a.hp < vidaMax(a) * 0.4 ? 75 : 0
    else if (g.status) {
      const tem = g.status === 'confuso' ? ele.vol.confuso : g.status === 'semente' ? ele.vol.semente || tiposDe(ele).includes('grass') : g.status === 'preso' ? ele.vol.preso : alvo.status
      nota = tem || !ef ? 0 : (g.status === 'son' ? 60 : g.status === 'par' ? 42 : 32) * precisao
    } else if (g.altera) {
      const [atributo, n] = g.altera[0]!
      const atual = (g.proprio ? eu : ele).vol.estagios[atributo]
      nota = Math.abs(atual) >= 2 ? 0 : (Math.abs(n) >= 2 ? 30 : 14) * (a.hp > vidaMax(a) / 2 ? 1 : 0.3)
    } else if (g.esp === 'transformar') nota = eu.vol.forma ? 0 : 999
    else if (g.esp === 'refletir' || g.esp === 'luz') nota = eu[g.esp === 'luz' ? 'luz' : 'refletir'] ? 0 : 24
    else if (g.esp === 'metronomo') nota = 30
    else if (g.esp === 'proteger' || g.esp === 'foco') nota = 5
    return { i, nota: nota * (0.9 + sorte() * 0.2) }
  })
  /* Nada funciona contra este adversário: melhor trocar */
  if (Math.max(...notas.map((x) => x.nota)) < 6 && !eu.vol.carrega && !eu.vol.furia && !eu.vol.recarrega) { const i = melhorTroca(b, l); if (i >= 0) return { tipo: 'trocar', i } }
  const melhor = notas.reduce((x, y) => (y.nota > x.nota ? y : x))
  return { tipo: 'golpe', i: melhor.i, ...(temMec(eu) && podeAtivar(eu, melhor.i) && valeMec() && { mec: true as const }) }

  /** Mega sempre compensa; o resto espera uma hora boa. */
  function valeMec() {
    const cheio = a.hp / vidaMax(a), ultimo = eu.time.filter((x) => x.hp > 0).length === 1
    switch (a.mec!.t) {
      case 'mega': return true
      case 'dina': return cheio > 0.5 && (ultimo || sorte() < 0.4)
      case 'tera': return cheio > 0.4 && (ultimo || sorte() < 0.35)
      case 'z': return melhor.nota > 20 && melhor.nota < 90 && sorte() < 0.7
    }
  }
}
