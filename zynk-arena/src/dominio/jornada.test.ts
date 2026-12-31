import { describe, expect, it } from 'vitest'
import { ESPECIES, especie } from './dados'
import { ALTURA, AREAS, ESTRADA, LARGURA, area, frente, livre, mapa, piso, portaDoCentro, portaDoGinasio } from './areas'
import { INICIAIS, adversario, andar, aprender, avistou, bloqueio, comecar, comprar, concluir, curarTime, evoluirNoTime, guardar, interagir, jogoValido, ondeVive, pendencias, retirar, selvagem, timeDe, usarNoTime, type Jogo } from './jornada'
import { iniciar, jogar, primeiroVivo, substituir } from './batalha'
import { pensar } from './ia'
import { criar, vidaMax } from './lutador'
import { GINASIOS } from './lideres'
import { semear } from './sorte'

const novo = (inicial = 4) => comecar('Levy', 'Azul', inicial, semear(1))

describe('mapa', () => {
  it('de qualquer entrada dá para chegar ao Centro, ao ginásio, à grama, à água, aos lendários e à saída', () => {
    for (const a of AREAS) {
      const m = mapa(a.id)
      expect(m).toHaveLength(ALTURA); m.forEach((l) => expect(l).toHaveLength(LARGURA))
      const ocupado = new Set([...a.treinadores, ...(a.lendarios ?? [])].map((t) => `${t.x},${t.y}`))
      for (const t of a.treinadores) expect(livre(piso(a.id, t.x, t.y)), `${a.nome} ${t.nome}`).toBe(true)
      const inicio = a === AREAS[0] ? portaDoCentro(a) : [0, ESTRADA]
      const visto = new Set([inicio.join()]), fila = [inicio as [number, number]]
      while (fila.length) {
        const [x, y] = fila.pop()!
        for (const d of ['cima', 'baixo', 'esquerda', 'direita'] as const) {
          const [i, j] = frente(x, y, d), k = `${i},${j}`
          if (i < 0 || i >= LARGURA || visto.has(k) || ocupado.has(k) || !livre(piso(a.id, i, j))) continue
          visto.add(k); fila.push([i, j])
        }
      }
      const perto = (x: number, y: number) => (['cima', 'baixo', 'esquerda', 'direita'] as const).some((d) => visto.has(frente(x, y, d).join()))
      if (a.centro) expect(visto.has(portaDoCentro(a).join()), `${a.nome} centro`).toBe(true)
      if (a.ginasio) expect(visto.has(portaDoGinasio(a).join()), `${a.nome} ginásio`).toBe(true)
      if (a !== AREAS.at(-1)) expect(visto.has(`${LARGURA - 1},${ESTRADA}`), `${a.nome} saída`).toBe(true)
      for (const l of a.lendarios ?? []) expect(perto(l.x, l.y), `${a.nome} ${l.especie}`).toBe(true)
      const pisos = m.flatMap((l, y) => l.map((p, x) => ({ p, x, y })))
      expect(pisos.some(({ p, x, y }) => p === 'agua' && perto(x, y)), `${a.nome} água`).toBe(true)
      expect(pisos.filter(({ p, x, y }) => p === 'grama' && visto.has(`${x},${y}`)).length, `${a.nome} grama`).toBeGreaterThan(20)
    }
  })
  it('dá para completar a Pokédex: os 151 têm como ser obtidos', () => {
    const tem = new Set(AREAS.flatMap((a) => [...a.grama, ...a.agua].map(([id]) => id).concat(a.lendarios?.map((l) => l.especie) ?? [])))
    for (let mudou = true; mudou;) { mudou = false; for (const id of [...tem]) for (const v of especie(id).evolui ?? []) if (!tem.has(v.para)) { tem.add(v.para); mudou = true } }
    expect(ESPECIES.filter((e) => !tem.has(e.id)).map((e) => e.nome)).toEqual([])
    expect(ondeVive(150)).toEqual(['Ilha das Lendas, encontro único'])
  })
  it('anda, barra sem insígnia, e o treinador chama quando vê', () => {
    let j: Jogo = { ...novo(), area: 'pewter', x: LARGURA - 1, y: ESTRADA }
    expect(andar(j, 'direita', () => 0.9).passo).toMatchObject({ fez: 'barrado' })
    j = { ...j, insignias: ['brock'] }
    expect(bloqueio(j, area('pewter'))).toBeNull()
    expect(andar(j, 'direita', () => 0.9).jogo).toMatchObject({ area: 'cerulean', x: 0 })
    const t = AREAS[0]!.treinadores[0]!
    const k: Jogo = { ...novo(), x: t.x - 1, y: ESTRADA }
    expect(andar(k, 'direita', () => 0.9).passo).toMatchObject({ fez: 'treinador', treinador: { id: t.id } })
    expect(avistou({ ...k, x: t.x, vencidos: [t.id] }, AREAS[0]!)).toBeUndefined()
  })
  it('pesca só de frente para a água', () => {
    const j: Jogo = { ...novo(), x: 4, y: 10, olha: 'baixo' }
    expect(interagir(j)).toEqual({ fez: 'pescar' })
    expect(especie(selvagem(area('pallet'), 'agua', semear(1)).especie).nome).toBe('Magikarp')
  })
})

describe('progresso', () => {
  it('captura vai para o time ou, com o time cheio, para o PC', () => {
    const j = novo()
    const b = iniciar({ nome: 'Levy', time: j.time }, { nome: '', time: [criar(16, 3, semear(2))] }, { selvagem: true, progride: true })
    const um = concluir(j, { ...b, fim: 'captura' }, { tipo: 'selvagem' }).jogo
    expect(um.time.map((l) => l.especie)).toEqual([4, 16]); expect(um.pegos).toEqual([4, 16])
    const cheio = { ...j, time: [...j.time, ...[1, 2, 3, 5, 7].map((e) => criar(e, 5, semear(e)))] }
    const dois = concluir(cheio, { ...iniciar({ nome: '', time: cheio.time }, { nome: '', time: [criar(16, 3, semear(2))] }, { selvagem: true }), fim: 'captura' }, { tipo: 'selvagem' }).jogo
    expect(dois.time).toHaveLength(6); expect(dois.caixa).toHaveLength(1)
  })
  it('derrota cura o time, cobra e volta ao último Centro', () => {
    const j = { ...novo(), area: 'cerulean', abrigo: 'pewter', dinheiro: 1000, liga: 2 }
    const b = iniciar({ nome: '', time: j.time }, { nome: '', time: [criar(16, 3, semear(2))] })
    b.lados[0].time[0]!.hp = 0
    const r = concluir(j, { ...b, fim: 'derrota' }, { tipo: 'selvagem' }).jogo
    expect(r).toMatchObject({ area: 'pewter', dinheiro: 800, liga: 0 }); expect(r.time[0]!.hp).toBe(vidaMax(r.time[0]!))
  })
  it('compra só o que pode pagar e já foi liberado', () => {
    const j = novo()
    expect(comprar(j, 'pokebola', 3)).toMatchObject({ dinheiro: 900, bolsa: { pokebola: 11 } })
    expect(comprar(j, 'pokebola', 30)).toBe(j); expect(comprar(j, 'ultra', 1)).toBe(j); expect(comprar(j, 'pokebola', -5)).toBe(j)
  })
  it('pedra evolui quem pode e é gasta; nos outros não faz nada', () => {
    const j: Jogo = { ...novo(25), bolsa: { 'pedra-trovao': 1, 'pedra-fogo': 1 } }
    expect(usarNoTime(j, 'pedra-fogo', j.time[0]!.uid)).toBeNull()
    const r = usarNoTime(j, 'pedra-trovao', j.time[0]!.uid)!
    expect(r.pendente).toMatchObject({ para: 26 }); expect(r.jogo.bolsa).toEqual({ 'pedra-fogo': 1 })
    expect(evoluirNoTime(r.jogo, j.time[0]!.uid, 26).jogo.pegos).toContain(26)
  })
  it('não deixa guardar o último Pokémon em pé', () => {
    const j = novo()
    expect(guardar(j, j.time[0]!.uid)).toBe(j)
    const dois = { ...j, time: [...j.time, criar(16, 4, semear(1))] }
    const g = guardar(dois, j.time[0]!.uid)
    expect(g.caixa).toHaveLength(1); expect(retirar(g, j.time[0]!.uid).time).toHaveLength(2)
  })
  it('recusa progresso salvo estragado', () => {
    expect(jogoValido(novo())).toBe(true); expect(jogoValido(null)).toBe(true)
    expect(jogoValido({ versao: 1, time: [] })).toBe(false); expect(jogoValido('x')).toBe(false)
  })
})

/** Um jogador automático que treina um pouco e vai de ginásio em ginásio, até ser campeão. */
export function campanha(inicial: number, semente: number) {
  const s = semear(semente)
  let j = comecar('Robô', 'Azul', inicial, s), batalhas = 0, derrotas = 0
  const lutar = (time: ReturnType<typeof timeDe>, nome: string, origem: Parameters<typeof concluir>[2], bolas = false) => {
    const solto = origem.tipo === 'selvagem'
    let b = iniciar({ nome: j.nome, time: j.time }, { nome, time }, { selvagem: solto, progride: true })
    for (let n = 0; !b.fim && n < 400; n++) {
      if (b.precisaTrocar) b = substituir(b, primeiroVivo(b.lados[0].time)).batalha
      const alvo = b.lados[1].time[0]!
      const joga = bolas && j.time.length < 6 && !j.pegos.includes(alvo.especie) && alvo.hp < vidaMax(alvo) / 2
      b = jogar(b, joga ? { tipo: 'item', item: 'pokebola', alvo: 0 } : pensar(b, 0, s, 0.95), pensar(b, 1, s, solto ? 0.2 : 0.9), s).batalha
    }
    batalhas++
    if (b.fim === 'derrota') derrotas++
    const fila = pendencias(b)
    j = concluir(j, b, origem).jogo
    while (fila.length) {
      const p = fila.shift()!
      if (p.tipo === 'evoluir') { const r = evoluirNoTime(j, p.uid, p.para); j = r.jogo; fila.push(...r.mais) } else {
        const l = j.time.find((x) => x.uid === p.uid)!
        const nota = (x: number) => { const g = especie(l.especie).aprende.find(([, y]) => y === x)?.[0] ?? 0; return g }
        const pior = l.golpes.map((g, i) => ({ i, n: nota(g.id) })).sort((a, b) => a.n - b.n)[0]!
        j = aprender(j, p.uid, p.golpe, pior.i)
      }
    }
    return b.fim
  }
  for (const a of AREAS.slice(0, 10)) {
    j = { ...j, area: a.id }
    j = curarTime(j)
    for (let k = 0; k < 6; k++) { lutar([selvagem(a, 'grama', s)], '', { tipo: 'selvagem' }, true); j = curarTime({ ...j, area: a.id }) }
    for (const t of a.treinadores) for (let k = 0; k < 6 && !j.vencidos.includes(t.id); k++) { lutar(timeDe(t.time, s), t.nome, { tipo: 'treinador', id: t.id, premio: t.premio }); j = curarTime({ ...j, area: a.id }) }
    const falta = () => (a.lider === 'liga' ? !j.campeao : !!a.lider && !j.insignias.includes(a.lider))
    for (let k = 0; k < 60 && falta(); k++) {
      const l = adversario(j, a)!
      if (lutar(timeDe(l.time, s), l.nome, { tipo: 'lider', lider: l }) === 'derrota') for (let m = 0; m < 5; m++) { j = curarTime({ ...j, area: a.id }); lutar([selvagem(a, 'grama', s)], '', { tipo: 'selvagem' }) }
      j = curarTime({ ...j, area: a.id })
    }
    if (falta()) return { ok: false, onde: a.nome, batalhas, derrotas, j }
  }
  return { ok: true, onde: 'fim', batalhas, derrotas, j }
}
it('dá para zerar a jornada com qualquer inicial', () => {
  for (const inicial of INICIAIS) {
    const r = campanha(inicial, 100 + inicial)
    console.log(especie(inicial).nome, r.ok, r.onde, `${r.batalhas} batalhas, ${r.derrotas} derrotas`, r.j.time.map((l) => `${especie(l.especie).nome} ${l.nivel}`).join(', '))
    expect(r.ok, r.onde).toBe(true)
    expect(r.j.insignias).toEqual(GINASIOS.map((g) => g.id))
  }
}, 120000)
