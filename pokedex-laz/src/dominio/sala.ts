import { acaoValida, espelhar, iniciar, jogar, substituir, type Acao, type Batalha, type Evento } from './batalha'
import { montar, type Membro } from './lutador'
import { membrosValidos } from './times'
import type { Sorte } from './sorte'

/**
 * Batalha entre dois navegadores.
 * Quem desafia é o anfitrião: só ele calcula os turnos e manda o resultado pronto,
 * já virado para o lado do outro. Assim os dois veem sempre a mesma batalha.
 * Esta parte não conhece a rede: conversa por um `Canal`, que nos testes é de mentira.
 */
export interface Canal { enviar: (m: Mensagem) => void; fechar: () => void }
export interface Regras { tamanho: 1 | 3 | 6; nivel: 50 | 100; mecanicas: boolean }
export type Mensagem =
  | { t: 'oi'; nome: string; versao: number } | { t: 'aceito'; nome: string } | { t: 'recusado' } | { t: 'ocupado' }
  | { t: 'regras'; regras: Regras } | { t: 'time'; membros: Membro[] | null }
  | { t: 'acao'; turno: number; acao: Acao } | { t: 'entra'; i: number }
  | { t: 'lance'; luta: number; batalha: Batalha; eventos: Evento[] } | { t: 'desisto' } | { t: 'vivo' }
export const VERSAO = 2

export interface Lance { k: number; batalha: Batalha; eventos: Evento[] }
export interface EstadoSala {
  fase: 'convite' | 'aguardando' | 'preparo' | 'batalha' | 'fim'
  anfitriao: boolean
  outro: string
  regras: Regras
  meuTime: Membro[] | null
  outroPronto: boolean
  /** `luta` muda a cada batalha nova; `lance` a cada turno */
  luta: { n: number; inicial: Batalha; lance: Lance | null } | null
  /** Resultado da última batalha, para mostrar enquanto preparam a revanche */
  ultimo: 'vitoria' | 'derrota' | null
  aviso: string | null
}
const limpar = (n: unknown) => (typeof n === 'string' ? n.replace(/\s+/g, ' ').trim().slice(0, 12) : '') || 'Treinador'
const regrasOk = (r: Regras) => !!r && [1, 3, 6].includes(r.tamanho) && [50, 100].includes(r.nivel) && typeof r.mecanicas === 'boolean'

export class Sala {
  estado: EstadoSala
  private ouvintes = new Set<() => void>()
  private timeDele: Membro[] | null = null
  private b: Batalha | null = null
  private acoes: [Acao | null, Acao | null] = [null, null]
  private entradas: [number | null, number | null] = [null, null]
  private canal: Canal
  private nome: string
  private sorte: Sorte
  private k = 0
  /** Avisado uma vez por batalha, inclusive por desistência */
  aoAcabar: (r: 'vitoria' | 'derrota') => void = () => {}

  constructor(canal: Canal, nome: string, anfitriao: boolean, sorte: Sorte = Math.random) {
    this.canal = canal; this.nome = limpar(nome); this.sorte = sorte
    this.estado = { fase: 'aguardando', anfitriao, outro: '', regras: { tamanho: 3, nivel: 50, mecanicas: true }, meuTime: null, outroPronto: false, luta: null, ultimo: null, aviso: null }
    if (anfitriao) canal.enviar({ t: 'oi', nome: this.nome, versao: VERSAO })
  }
  assinar = (f: () => void) => { this.ouvintes.add(f); return () => { this.ouvintes.delete(f) } }
  ler = () => this.estado
  private muda(e: Partial<EstadoSala>) { this.estado = { ...this.estado, ...e }; this.ouvintes.forEach((f) => f()) }

  /* ---------- O que a tela pede ---------- */
  aceitar() { if (this.estado.fase !== 'convite') return; this.canal.enviar({ t: 'aceito', nome: this.nome }); this.muda({ fase: 'preparo' }) }
  recusar() { this.canal.enviar({ t: 'recusado' }); this.encerrar(null) }
  mudarRegras(regras: Regras) {
    if (!this.estado.anfitriao || this.estado.fase !== 'preparo') return
    this.canal.enviar({ t: 'regras', regras })
    this.timeDele = null
    this.muda({ regras, meuTime: null, outroPronto: false })
  }
  /** Time escolhido; null volta atrás. */
  pronto(membros: Membro[] | null) {
    if (this.estado.fase !== 'preparo') return
    if (membros && membros.length !== this.estado.regras.tamanho) return
    this.canal.enviar({ t: 'time', membros })
    this.muda({ meuTime: membros, aviso: null })
    this.comecar()
  }
  agir(acao: Acao) {
    if (!this.estado.anfitriao) { const l = this.estado.luta; if (l) this.canal.enviar({ t: 'acao', turno: (l.lance?.batalha ?? l.inicial).turno, acao }); return }
    if (this.b && acaoValida(this.b, 0, acao)) { this.acoes[0] = acao; this.resolver() }
  }
  entrar(i: number) {
    if (!this.estado.anfitriao) { this.canal.enviar({ t: 'entra', i }); return }
    this.escolheu(0, i)
  }
  desistir() { if (this.estado.fase !== 'batalha') return; this.canal.enviar({ t: 'desisto' }); this.acabou('derrota', null) }
  /** A tela terminou de mostrar a última cena: volta para o preparo, pronta para a revanche. */
  verResultado() { const l = this.estado.luta; const b = l?.lance?.batalha; if (b?.fim) this.acabou(b.fim, null) }
  encerrar(aviso: string | null) { if (this.estado.fase === 'fim') return; this.muda({ fase: 'fim', aviso, luta: null }); this.canal.fechar() }
  /** A conexão caiu do outro lado. */
  caiu() { if (this.estado.fase !== 'fim') this.muda({ fase: 'fim', luta: null, aviso: this.estado.aviso ?? `A conexão com ${this.estado.outro || 'a outra pessoa'} foi encerrada.` }) }

  /* ---------- O que chega do outro lado ---------- */
  receber(m: Mensagem) {
    if (!m || typeof m !== 'object') return
    const e = this.estado
    switch (m.t) {
      case 'oi':
        if (e.anfitriao || e.outro) return
        if (m.versao !== VERSAO) { this.encerrar('Vocês estão com versões diferentes. Recarreguem a página.'); return }
        this.muda({ fase: 'convite', outro: limpar(m.nome) }); return
      case 'aceito': if (e.anfitriao && e.fase === 'aguardando') this.muda({ fase: 'preparo', outro: limpar(m.nome) }); return
      case 'recusado': this.encerrar('O desafio foi recusado.'); return
      case 'ocupado': this.encerrar('Essa pessoa já está em outra sala. Tente daqui a pouco.'); return
      case 'regras': if (!e.anfitriao && regrasOk(m.regras) && e.fase !== 'batalha') this.muda({ regras: m.regras, meuTime: null, outroPronto: false }); return
      case 'time': {
        const ok = m.membros === null || (membrosValidos(m.membros, 1) && m.membros.length === e.regras.tamanho)
        if (!ok || e.fase === 'convite' || e.fase === 'aguardando') return
        this.timeDele = m.membros
        this.muda({ outroPronto: !!m.membros })
        this.comecar(); return
      }
      case 'acao': if (e.anfitriao && this.b && m.turno === this.b.turno && !this.acoes[1] && acaoValida(this.b, 1, m.acao)) { this.acoes[1] = m.acao; this.resolver() } return
      case 'entra': if (e.anfitriao) this.escolheu(1, m.i); return
      case 'lance': {
        if (e.anfitriao || !m.batalha || !Array.isArray(m.eventos)) return
        if (e.luta?.n !== m.luta) this.muda({ fase: 'batalha', luta: { n: m.luta, inicial: m.batalha, lance: null }, ultimo: null })
        else this.muda({ luta: { ...e.luta, lance: { k: ++this.k, batalha: m.batalha, eventos: m.eventos } } })
        return
      }
      case 'desisto': if (e.fase === 'batalha') this.acabou('vitoria', `${e.outro} desistiu da batalha.`); return
    }
  }

  /* ---------- Só no anfitrião ---------- */
  private comecar() {
    const { anfitriao, meuTime, regras, luta, outro, fase } = this.estado
    if (!anfitriao || fase !== 'preparo' || !meuTime || !this.timeDele) return
    this.b = iniciar({ nome: this.nome, time: montar(meuTime, regras.nivel, regras.mecanicas) }, { nome: outro, time: montar(this.timeDele, regras.nivel, regras.mecanicas) })
    this.acoes = [null, null]; this.entradas = [null, null]
    const n = (luta?.n ?? this.n) + 1
    this.n = n
    this.canal.enviar({ t: 'lance', luta: n, batalha: espelhar(this.b, []).batalha, eventos: [] })
    this.muda({ fase: 'batalha', luta: { n, inicial: this.b, lance: null }, ultimo: null })
  }
  private n = 0
  private resolver() {
    const [a, d] = this.acoes
    if (!this.b || !a || !d) return
    this.acoes = [null, null]
    this.contar(jogar(this.b, a, d, this.sorte))
  }
  private escolheu(l: 0 | 1, i: number) {
    const b = this.b
    if (!b || !b.precisaTrocar[l] || !Number.isInteger(i) || !((b.lados[l].time[i]?.hp ?? 0) > 0)) return
    this.entradas[l] = i
    if (([0, 1] as const).some((x) => b.precisaTrocar[x] && this.entradas[x] === null)) return
    const e = this.entradas
    this.entradas = [null, null]
    this.contar(substituir(b, e))
  }
  private contar(r: { batalha: Batalha; eventos: Evento[] }) {
    this.b = r.batalha
    const l = this.estado.luta!
    const v = espelhar(r.batalha, r.eventos)
    this.canal.enviar({ t: 'lance', luta: l.n, ...v })
    this.muda({ luta: { ...l, lance: { k: ++this.k, ...r } } })
  }
  private acabou(ultimo: 'vitoria' | 'derrota', aviso: string | null) {
    this.b = null; this.timeDele = null
    this.aoAcabar(ultimo)
    this.muda({ fase: 'preparo', luta: null, ultimo, aviso, meuTime: null, outroPronto: false })
  }
}
