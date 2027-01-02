import { expect, it } from 'vitest'
import { TOTAL } from './dados'
import { melhorTroca, type Batalha } from './batalha'
import { pensar } from './ia'
import { distribuir } from './mecanicas'
import { membro, sortearTime } from './lutador'
import { Sala, type Mensagem } from './sala'
import { semear } from './sorte'

/** Duas salas ligadas por um fio de mentira. Tudo passa por JSON, como na rede. */
function par(semente = 1) {
  const fila: (() => void)[] = []
  let maior = 0
  const ponta = (para: () => Sala) => ({ enviar: (m: Mensagem) => { const t = JSON.stringify(m); maior = Math.max(maior, new TextEncoder().encode(t).length); fila.push(() => para().receber(JSON.parse(t) as Mensagem)) }, fechar: () => { fila.push(() => para().caiu()) } })
  const b: Sala = new Sala(ponta(() => a), 'Ana', false, semear(9))
  const a: Sala = new Sala(ponta(() => b), 'Levy', true, semear(semente))
  const entregar = () => { while (fila.length) fila.shift()!() }
  entregar()
  return { a, b, entregar, maior: () => maior }
}
const vista = (s: Sala): Batalha => s.estado.luta!.lance?.batalha ?? s.estado.luta!.inicial

function lutar(p: ReturnType<typeof par>, sorte: () => number) {
  for (let n = 0; n < 800; n++) {
    const va = vista(p.a), vb = vista(p.b)
    expect(vb.lados[0]).toEqual(va.lados[1]); expect(vb.lados[1]).toEqual(va.lados[0]); expect(vb.turno).toBe(va.turno)
    if (va.fim) return
    if (va.precisaTrocar[0] || vb.precisaTrocar[0]) {
      if (vb.precisaTrocar[0]) p.b.entrar(melhorTroca(vb, 0))
      if (va.precisaTrocar[0]) p.a.entrar(melhorTroca(va, 0))
    } else if (n % 2) { p.a.agir(pensar(va, 0, sorte)); p.b.agir(pensar(vb, 0, sorte)) } else { p.b.agir(pensar(vb, 0, sorte)); p.entregar(); p.a.agir(pensar(va, 0, sorte)) }
    p.entregar()
  }
  throw new Error('não acabou')
}
function preparar(p: ReturnType<typeof par>, n: 1 | 3 | 6, s: () => number) {
  p.a.mudarRegras({ tamanho: n, nivel: 50, mecanicas: true }); p.entregar()
  p.b.pronto(distribuir(sortearTime(n, TOTAL, s))); p.entregar()
  expect(p.a.estado.outroPronto).toBe(true); expect(p.a.estado.fase).toBe('preparo')
  p.a.pronto(distribuir(sortearTime(n, TOTAL, s))); p.entregar()
  expect([p.a.estado.fase, p.b.estado.fase]).toEqual(['batalha', 'batalha'])
}

it('desafio, times, batalha até o fim e revanche: os dois veem sempre a mesma coisa', () => {
  const s = semear(5)
  for (let k = 0; k < 12; k++) {
    const p = par(k + 1)
    expect(p.b.estado).toMatchObject({ fase: 'convite', outro: 'Levy' }); expect(p.a.estado.fase).toBe('aguardando')
    p.b.aceitar(); p.entregar()
    expect(p.a.estado).toMatchObject({ fase: 'preparo', outro: 'Ana' })
    for (const n of [1, 3, 6] as const) {
      preparar(p, n, s); lutar(p, s)
      const [fa, fb] = [vista(p.a).fim, vista(p.b).fim]
      expect([fa, fb].sort()).toEqual(['derrota', 'vitoria'])
      p.a.verResultado(); p.b.verResultado(); p.entregar()
      expect(p.a.estado).toMatchObject({ fase: 'preparo', ultimo: fa, meuTime: null, outroPronto: false }); expect(p.b.estado.ultimo).toBe(fb)
    }
    expect(p.maior()).toBeLessThan(15000)
  }
}, 60000)
it('ignora time inválido, ação repetida, de outro turno ou impossível', () => {
  const p = par(); p.b.aceitar(); p.entregar(); p.a.mudarRegras({ tamanho: 1, nivel: 50, mecanicas: true }); p.entregar()
  p.a.receber({ t: 'time', membros: [{ id: 25, golpes: [56] }] }); expect(p.a.estado.outroPronto).toBe(false)
  p.a.receber({ t: 'time', membros: [membro(1), membro(4)] }); expect(p.a.estado.outroPronto).toBe(false)
  p.b.pronto([membro(143)]); p.a.pronto([membro(143)]); p.entregar()
  p.a.receber({ t: 'acao', turno: 9, acao: { tipo: 'golpe', i: 0 } }); p.a.receber({ t: 'acao', turno: 1, acao: { tipo: 'golpe', i: 9 } })
  p.a.agir({ tipo: 'golpe', i: 0 }); p.entregar(); expect(vista(p.a).turno).toBe(1)
  p.b.agir({ tipo: 'golpe', i: 0 }); p.b.agir({ tipo: 'golpe', i: 1 }); p.entregar(); expect(vista(p.b).turno).toBe(2)
  for (const m of [null, 5, {}, { t: 'zzz' }]) p.a.receber(m as never)
})
it('mudar as regras tira os dois do pronto', () => {
  const p = par(); p.b.aceitar(); p.entregar()
  p.b.pronto([1, 4, 7].map(membro)); p.entregar(); p.a.mudarRegras({ tamanho: 1, nivel: 100, mecanicas: true }); p.entregar()
  expect(p.b.estado).toMatchObject({ meuTime: null, regras: { tamanho: 1, nivel: 100 } }); expect(p.a.estado.outroPronto).toBe(false)
  p.a.pronto([membro(1)]); p.entregar(); expect(p.a.estado.fase).toBe('preparo')
})
it('desistir, recusar e queda de conexão', () => {
  const p = par(); p.b.aceitar(); p.entregar(); preparar(p, 1, semear(1))
  p.b.desistir(); p.entregar()
  expect(p.a.estado).toMatchObject({ fase: 'preparo', ultimo: 'vitoria', aviso: 'Ana desistiu da batalha.' }); expect(p.b.estado.ultimo).toBe('derrota')
  p.a.encerrar(null); p.entregar(); expect(p.b.estado).toMatchObject({ fase: 'fim', aviso: 'A conexão com Levy foi encerrada.' })
  const q = par(); q.b.recusar(); q.entregar(); expect(q.a.estado).toMatchObject({ fase: 'fim', aviso: 'O desafio foi recusado.' })
})
it('ranking: só vale com os dois cadastrados, e quem fica ganha se o outro some', () => {
  const c = (nick: string) => ({ nick, mascote: 25, pontos: 1000, vitorias: 0, derrotas: 0, sequencia: 0, posicao: null }), id = '4fdeff9b-85d5-4c4a-99f4-b39cfce822f8'
  const fila: (() => void)[] = [], liga = (para: () => Sala) => ({ enviar: (m: Mensagem) => { fila.push(() => para().receber(JSON.parse(JSON.stringify(m)) as Mensagem)) }, fechar: () => {} }), anda = () => { while (fila.length) fila.shift()!() }
  const jogo = (cb: ReturnType<typeof c> | null) => {
    const b: Sala = new Sala(liga(() => a), 'Ana', false, semear(1), cb), a: Sala = new Sala(liga(() => b), 'Levy', true, semear(2), c('Levy')), ouvi: string[] = []
    a.aoComecar = () => { if (a.estado.cartao) a.valer(id) }; b.aoValer = (x) => ouvi.push(x); a.aoAbandonarem = () => ouvi.push('sumiu')
    anda(); b.aceitar(); anda(); a.mudarRegras({ tamanho: 1, nivel: 50, mecanicas: false }); anda(); b.pronto([membro(1)]); a.pronto([membro(4)]); anda()
    return { a, b, ouvi }
  }
  const x = jogo(c('Ana')); expect([x.a.estado.valendo, x.b.estado.valendo, x.ouvi]).toEqual([id, id, [id]]); expect(x.b.estado.cartao?.nick).toBe('Levy')
  x.a.caiu(); expect(x.ouvi).toEqual([id, 'sumiu'])
  const y = jogo(null); expect([y.a.estado.valendo, y.b.estado.valendo, y.ouvi]).toEqual([null, null, []])
})
