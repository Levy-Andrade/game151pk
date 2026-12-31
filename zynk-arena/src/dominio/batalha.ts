import { DEBATER, NOME_ATRIBUTO, eficacia, especie, fisico, golpe, IDS_GOLPES, type Estagio, type Golpe, type Status, type Tipo } from './dados'
import { ITENS, type Item } from './itens'
import { atributos, golpesNovos, vidaMax, xpPara, type GolpeSabido, type Lutador } from './lutador'
import { entre, escolha, type Sorte } from './sorte'

/**
 * Motor de batalha por turnos com as regras da terceira geração.
 * Não sabe nada de tela: recebe a batalha e as duas ações e devolve a batalha
 * nova com a lista do que aconteceu, na ordem, para a tela contar a história.
 */
export type L = 0 | 1
export interface Volatil {
  estagios: Record<Estagio, number>
  confuso: number
  preso: number
  semente: boolean
  foco: boolean
  carrega: number
  some: boolean
  recarrega: boolean
  furia: { id: number; voltas: number } | null
  protegido: boolean
  protecoes: number
  recuou: boolean
  /** Ditto: aparência, atributos e golpes copiados */
  forma: { especie: number; golpes: GolpeSabido[] } | null
}
export interface Lado { nome: string; time: Lutador[]; ativo: number; vol: Volatil; refletir: number; luz: number }
export interface Batalha {
  lados: [Lado, Lado]
  selvagem: boolean
  /** Ganha experiência e aprende golpes (modo jornada) */
  progride: boolean
  turno: number
  fugas: number
  precisaTrocar: boolean
  fim: null | 'vitoria' | 'derrota' | 'fuga' | 'captura'
  /** Quem subiu de nível e quem precisa escolher um golpe para esquecer */
  subiram: string[]
  aprender: { uid: string; golpe: number }[]
  lutaram: string[]
}
export type Acao = { tipo: 'golpe'; i: number } | { tipo: 'trocar'; i: number } | { tipo: 'item'; item: Item; alvo: number } | { tipo: 'fugir' }

export type Evento =
  | { e: 'texto'; t: string }
  | { e: 'golpe'; lado: L; tipo: Tipo; fisico: boolean; dano: boolean }
  | { e: 'vida'; lado: L; hp: number; tom: 'dano' | 'cura' }
  | { e: 'status'; lado: L; status: Status | null }
  | { e: 'entra'; lado: L; i: number; hp: number; status: Status | null }
  | { e: 'some'; lado: L; some: boolean }
  | { e: 'forma'; lado: L; especie: number }
  | { e: 'desmaia'; lado: L }
  | { e: 'xp'; i: number; nivel: number; xp: number; hp: number }
  | { e: 'bola'; bola: Item; balancos: number; pegou: boolean }

export const novoVolatil = (): Volatil => ({
  estagios: { atq: 0, def: 0, eatq: 0, edef: 0, vel: 0, pre: 0, eva: 0 }, confuso: 0, preso: 0, semente: false, foco: false,
  carrega: 0, some: false, recarrega: false, furia: null, protegido: false, protecoes: 0, recuou: false, forma: null,
})
export const primeiroVivo = (time: Lutador[]) => time.findIndex((l) => l.hp > 0)
export function iniciar(meu: { nome: string; time: Lutador[] }, outro: { nome: string; time: Lutador[] }, op: { selvagem?: boolean; progride?: boolean } = {}): Batalha {
  const lado = (x: { nome: string; time: Lutador[] }): Lado => ({ nome: x.nome, time: structuredClone(x.time), ativo: Math.max(0, primeiroVivo(x.time)), vol: novoVolatil(), refletir: 0, luz: 0 })
  const lados: [Lado, Lado] = [lado(meu), lado(outro)]
  return { lados, selvagem: !!op.selvagem, progride: !!op.progride, turno: 1, fugas: 0, precisaTrocar: false, fim: null, subiram: [], aprender: [], lutaram: [lados[0].time[lados[0].ativo]!.uid] }
}
export const ativo = (l: Lado) => l.time[l.ativo]!
export const aparencia = (l: Lado) => l.vol.forma?.especie ?? ativo(l).especie
export const golpesAtuais = (l: Lado) => l.vol.forma?.golpes ?? ativo(l).golpes
export const temGolpe = (l: Lado) => golpesAtuais(l).some((g) => g.pp > 0)
/** Golpe em andamento: o jogador não escolhe neste turno. */
export const obrigado = (l: Lado) => l.vol.recarrega || !!l.vol.carrega || !!l.vol.furia

/** Quem flutua não é atingido por Terra. */
const FLUTUAM = new Set([92, 93, 94, 109, 110])
export function efeito(g: Golpe, tipo: Tipo, id: number) {
  if (g.esp === 'debater') return 1
  if (tipo === 'ground' && FLUTUAM.has(id)) return 0
  return eficacia(tipo, especie(id).tipos)
}
const multi = (n: number) => (n >= 0 ? (2 + n) / 2 : 2 / (2 - n))
const multiPre = (n: number) => (n >= 0 ? (3 + n) / 3 : 3 / (3 - n))

/** Atributos de batalha, já contando a transformação do Ditto. */
function valores(l: Lado) {
  const a = ativo(l)
  if (!l.vol.forma) return atributos(a)
  return { ...atributos({ ...a, especie: l.vol.forma.especie }), hp: vidaMax(a) }
}
export function velocidade(l: Lado) {
  return Math.floor(valores(l).vel * multi(l.vol.estagios.vel) * (ativo(l).status === 'par' ? 0.25 : 1))
}

/** Dano de um golpe comum. `sorteio` vai de 0,85 a 1. */
export function dano(at: Lado, df: Lado, g: Golpe, poder: number, critico: boolean, sorteio: number) {
  const a = ativo(at)
  const fis = fisico(g.tipo)
  const va = valores(at), vd = valores(df)
  let ea = at.vol.estagios[fis ? 'atq' : 'eatq'], ed = df.vol.estagios[fis ? 'def' : 'edef']
  if (critico) { ea = Math.max(0, ea); ed = Math.min(0, ed) }
  const ataque = Math.floor((fis ? va.atq : va.eatq) * multi(ea))
  let defesa = Math.floor((fis ? vd.def : vd.edef) * multi(ed))
  if (g.esp === 'explode') defesa = Math.floor(defesa / 2)
  let d = Math.floor(Math.floor((Math.floor((2 * a.nivel) / 5 + 2) * poder * ataque) / Math.max(1, defesa)) / 50)
  if (fis && a.status === 'que') d = Math.floor(d / 2)
  if (!critico && (fis ? df.refletir : df.luz)) d = Math.floor(d / 2)
  d += 2
  if (critico) d *= 2
  if (g.esp !== 'debater' && especie(aparencia(at)).tipos.includes(g.tipo)) d = Math.floor(d * 1.5)
  const ef = efeito(g, g.tipo, aparencia(df))
  return ef === 0 ? 0 : Math.max(1, Math.floor(Math.floor(d * ef) * sorteio))
}

function poderDe(g: Golpe, at: Lado, df: Lado, sorte: Sorte): { poder: number; aviso?: string } {
  if (g.esp === 'peso') { const p = especie(aparencia(df)).peso; return { poder: p < 10 ? 20 : p < 25 ? 40 : p < 50 ? 60 : p < 100 ? 80 : p < 200 ? 100 : 120 } }
  if (g.esp === 'magnitude') {
    const r = sorte() * 100
    const [m, poder] = r < 5 ? [4, 10] : r < 15 ? [5, 30] : r < 35 ? [6, 50] : r < 65 ? [7, 70] : r < 85 ? [8, 90] : r < 95 ? [9, 110] : [10, 150]
    return { poder: poder!, aviso: `Magnitude ${m}!` }
  }
  if (g.esp === 'desespero') { const f = ativo(at).hp / vidaMax(ativo(at)); return { poder: f > 0.68 ? 20 : f > 0.35 ? 40 : f > 0.2 ? 80 : f > 0.1 ? 100 : f > 0.04 ? 150 : 200 } }
  return { poder: g.poder ?? 0 }
}

/** Fórmula de captura do FireRed: devolve quantas vezes a bola balançou. */
export function tentarCaptura(l: Lutador, bola: number, sorte: Sorte): { balancos: number; pegou: boolean } {
  if (bola >= 255) return { balancos: 3, pegou: true }
  const m = vidaMax(l)
  const st = l.status === 'son' || l.status === 'con' ? 2 : l.status ? 1.5 : 1
  const a = Math.floor((((3 * m - 2 * l.hp) * especie(l.especie).captura * bola) / (3 * m)) * st)
  if (a >= 255) return { balancos: 3, pegou: true }
  const b = 1048560 / Math.sqrt(Math.sqrt(16711680 / Math.max(1, a)))
  let ok = 0
  while (ok < 4 && sorte() * 65536 < b) ok++
  return { balancos: Math.min(3, ok), pegou: ok === 4 }
}

/** Na jornada a experiência rende mais que no cartucho: é um minijogo, não 40 horas de treino. */
export const RITMO_XP = 2.2
export const xpGanho = (derrotado: Lutador, selvagem: boolean) => Math.floor(((especie(derrotado.especie).xp * derrotado.nivel) / 7) * (selvagem ? 1 : 1.5) * RITMO_XP)

export function jogar(original: Batalha, minha: Acao, dele: Acao, sorte: Sorte): { batalha: Batalha; eventos: Evento[] } {
  const b = structuredClone(original)
  const ev: Evento[] = []
  if (b.fim) return { batalha: b, eventos: ev }
  const acoes = [minha, dele] as const
  const diz = (t: string) => ev.push({ e: 'texto', t })
  const nome = (l: L) => { const n = especie(ativo(b.lados[l]).especie).nome; return l === 0 ? n : b.selvagem ? `${n} selvagem` : `${n} rival` }
  const vida = (l: L, hp: number, tom: 'dano' | 'cura') => {
    const a = ativo(b.lados[l])
    a.hp = Math.max(0, Math.min(vidaMax(a), Math.round(hp)))
    ev.push({ e: 'vida', lado: l, hp: a.hp, tom })
  }
  const poeStatus = (l: L, s: Status | null) => { ativo(b.lados[l]).status = s; ev.push({ e: 'status', lado: l, status: s }) }

  function entra(l: L, i: number) {
    const lado = b.lados[l]
    lado.ativo = i
    lado.vol = novoVolatil()
    b.lados[l === 0 ? 1 : 0].vol.preso = 0
    if (l === 0 && !b.lutaram.includes(ativo(lado).uid)) b.lutaram.push(ativo(lado).uid)
    if (l === 1) b.lutaram = [ativo(b.lados[0]).uid]
    ev.push({ e: 'entra', lado: l, i, hp: ativo(lado).hp, status: ativo(lado).status })
    diz(l === 0 ? `Vai, ${especie(ativo(lado).especie).nome}!` : `${lado.nome} chamou ${especie(ativo(lado).especie).nome}!`)
  }

  function experiencia() {
    if (!b.progride) return
    const total = xpGanho(ativo(b.lados[1]), b.selvagem)
    b.lados[0].time.forEach((l, i) => {
      if (l.hp <= 0 || l.nivel >= 100) return
      const lutou = b.lutaram.includes(l.uid)
      const ganho = Math.max(1, Math.floor(lutou ? total : total / 2))
      const ritmo = especie(l.especie).ritmo
      l.xp = Math.min(l.xp + ganho, xpPara(ritmo, 100))
      if (lutou) diz(`${especie(l.especie).nome} ganhou ${ganho} de experiência!`)
      while (l.nivel < 100 && l.xp >= xpPara(ritmo, l.nivel + 1)) {
        const antes = vidaMax(l)
        l.nivel++
        l.hp += vidaMax(l) - antes
        if (!b.subiram.includes(l.uid)) b.subiram.push(l.uid)
        ev.push({ e: 'xp', i, nivel: l.nivel, xp: l.xp, hp: l.hp })
        diz(`${especie(l.especie).nome} subiu para o nível ${l.nivel}!`)
        for (const g of golpesNovos(l.especie, l.nivel)) {
          if (l.golpes.some((x) => x.id === g)) continue
          if (l.golpes.length < 4) { l.golpes.push({ id: g, pp: golpe(g).pp }); diz(`${especie(l.especie).nome} aprendeu ${golpe(g).nome}!`) } else b.aprender.push({ uid: l.uid, golpe: g })
        }
      }
      ev.push({ e: 'xp', i, nivel: l.nivel, xp: l.xp, hp: l.hp })
    })
  }

  /** Verdadeiro se alguém deste lado acabou de cair. */
  function caiu(l: L) {
    const a = ativo(b.lados[l])
    if (a.hp > 0) return false
    a.status = null
    ev.push({ e: 'desmaia', lado: l })
    diz(`${nome(l)} desmaiou!`)
    if (l === 1) experiencia()
    return true
  }
  const caido = (l: L) => ativo(b.lados[l]).hp <= 0

  function alterar(l: L, mudancas: [Estagio, number][]) {
    const v = b.lados[l].vol.estagios
    for (const [a, n] of mudancas) {
      const antes = v[a]
      v[a] = Math.max(-6, Math.min(6, antes + n))
      const rotulo = `${NOME_ATRIBUTO[a]} de ${nome(l)}`
      if (v[a] === antes) diz(`${rotulo} não muda mais!`)
      else diz(`${rotulo} ${n > 0 ? 'subiu' : 'caiu'}${Math.abs(n) > 1 ? ' muito' : ''}!`)
    }
  }

  function adoecer(l: L, s: NonNullable<Golpe['status']>, tipoGolpe: Tipo, avisaFalha: boolean) {
    const lado = b.lados[l], a = ativo(lado), tipos = especie(aparencia(lado)).tipos
    const falha = () => { if (avisaFalha) diz('Mas não funcionou!') }
    if (a.hp <= 0) return
    if (s === 'confuso') { if (lado.vol.confuso) return falha(); lado.vol.confuso = entre(2, 5, sorte); diz(`${nome(l)} ficou confuso!`); return }
    if (s === 'preso') { if (lado.vol.preso) return; lado.vol.preso = entre(2, 5, sorte); diz(`${nome(l)} ficou preso!`); return }
    if (s === 'semente') { if (lado.vol.semente || tipos.includes('grass')) return falha(); lado.vol.semente = true; diz(`${nome(l)} foi semeado!`); return }
    const imune = (s === 'ven' && tipos.some((t) => t === 'poison' || t === 'steel')) || (s === 'que' && tipos.includes('fire')) || (s === 'con' && tipos.includes('ice')) || (s === 'par' && tipoGolpe === 'electric' && tipos.includes('ground'))
    if (a.status || imune) return falha()
    if (s === 'son') a.sono = entre(2, 4, sorte)
    poeStatus(l, s)
    diz(`${nome(l)} ${{ par: 'ficou paralisado! Talvez não consiga atacar', son: 'dormiu', con: 'congelou', que: 'se queimou', ven: 'foi envenenado' }[s]}!`)
  }

  /** O que impede de atacar neste turno: sono, gelo, paralisia, confusão. */
  function consegueAgir(l: L): boolean {
    const lado = b.lados[l], a = ativo(lado), v = lado.vol
    if (v.recarrega) { v.recarrega = false; diz(`${nome(l)} precisa descansar!`); return false }
    if (a.status === 'son') {
      if (--a.sono > 0) { diz(`${nome(l)} está dormindo.`); return false }
      poeStatus(l, null); diz(`${nome(l)} acordou!`)
    }
    if (a.status === 'con') {
      if (sorte() >= 0.2) { diz(`${nome(l)} está congelado!`); return false }
      poeStatus(l, null); diz(`${nome(l)} descongelou!`)
    }
    if (v.recuou) { diz(`${nome(l)} recuou de medo!`); return false }
    if (v.confuso) {
      if (--v.confuso === 0) diz(`${nome(l)} não está mais confuso!`)
      else {
        diz(`${nome(l)} está confuso…`)
        if (sorte() < 0.5) {
          const at = valores(lado)
          const d = Math.floor(Math.floor((Math.floor((2 * a.nivel) / 5 + 2) * 40 * at.atq * multi(v.estagios.atq)) / Math.max(1, at.def * multi(v.estagios.def))) / 50) + 2
          diz('E se machucou sozinho!')
          vida(l, a.hp - d, 'dano')
          caiu(l)
          return false
        }
      }
    }
    if (a.status === 'par' && sorte() < 0.25) { diz(`${nome(l)} está paralisado e não se mexe!`); return false }
    return true
  }

  function atacar(l: L, acao: Extract<Acao, { tipo: 'golpe' }>) {
    const o: L = l === 0 ? 1 : 0
    const eu = b.lados[l], ele = b.lados[o], a = ativo(eu), v = eu.vol
    const solta = () => { v.carrega = 0; if (v.some) { v.some = false; ev.push({ e: 'some', lado: l, some: false }) } }
    if (!consegueAgir(l)) { v.furia = null; solta(); return }

    let id: number
    const continua = !!v.carrega
    if (continua) id = v.carrega
    else if (v.furia) id = v.furia.id
    else {
      const sabido = golpesAtuais(eu)[acao.i]
      if (sabido && sabido.pp > 0) { sabido.pp--; id = sabido.id } else id = DEBATER
    }
    let g = golpe(id)
    diz(`${nome(l)} usou ${g.nome}!`)
    if (g.esp === 'metronomo') {
      id = escolha(IDS_GOLPES.filter((x) => ![DEBATER, 118, 144].includes(x)), sorte)
      g = golpe(id)
      diz(`O dedo balançou… saiu ${g.nome}!`)
    }
    if (g.esp !== 'proteger') v.protecoes = 0

    /* Golpes em dois tempos */
    if ((g.esp === 'carrega' || g.esp === 'some') && !continua) {
      v.carrega = id
      if (g.esp === 'some') { v.some = true; ev.push({ e: 'some', lado: l, some: true }) }
      diz(g.esp === 'some' ? `${nome(l)} sumiu de vista!` : `${nome(l)} está juntando energia!`)
      return
    }
    solta()

    const contraOutro = !!g.poder || g.fatal || (!!g.status && g.esp !== 'descansar') || (!!g.altera && !g.proprio) || ['nivel', 'fixo20', 'fixo40', 'metade', 'peso', 'magnitude', 'desespero'].includes(g.esp ?? '')
    const explodiu = () => { if (g.esp === 'explode') { vida(l, 0, 'dano') } }
    if (contraOutro) {
      if (caido(o)) { diz('Mas não havia ninguém para acertar!'); return }
      if (ele.vol.protegido) { diz(`${nome(o)} se protegeu!`); explodiu(); if (caido(l)) caiu(l); return }
      const passa = ele.vol.some ? 0 : g.precisao === null ? 1 : g.fatal ? (30 + a.nivel - ativo(ele).nivel) / 100 : (g.precisao / 100) * multiPre(v.estagios.pre) / multiPre(ele.vol.estagios.eva)
      if (sorte() >= passa || (g.fatal && a.nivel < ativo(ele).nivel)) {
        diz(`${nome(l)} errou o ataque!`)
        v.furia = null
        if (g.esp === 'tropeca') { diz(`${nome(l)} caiu e se machucou!`); vida(l, a.hp - Math.max(1, Math.floor(vidaMax(a) / 8)), 'dano') }
        explodiu()
        if (caido(l)) caiu(l)
        return
      }
    }

    const fixo = { nivel: a.nivel, fixo20: 20, fixo40: 40, metade: Math.max(1, Math.floor(ativo(ele).hp / 2)) }[g.esp ?? '']
    const { poder, aviso } = poderDe(g, eu, ele, sorte)
    if (poder || fixo !== undefined || g.fatal) {
      if (aviso) diz(aviso)
      const ef = efeito(g, g.tipo, aparencia(ele))
      if (g.esp === 'sonho' && ativo(ele).status !== 'son') { diz('Mas não funcionou!'); return }
      if (ef === 0) { diz(`Não afeta ${nome(o)}…`); v.furia = null; explodiu(); if (caido(l)) caiu(l); return }
      let vezes = 1
      if (g.vezes) { const [mi, ma] = g.vezes; if (mi === ma) vezes = mi; else { const r = sorte(); vezes = r < 0.375 ? 2 : r < 0.75 ? 3 : r < 0.875 ? 4 : 5 } }
      let total = 0, foi = 0, critou = false
      for (let i = 0; i < vezes && !caido(o); i++) {
        const nivelCrit = (g.critico ?? 0) + (v.foco ? 2 : 0)
        const critico = fixo === undefined && !g.fatal && g.esp !== 'debater' && sorte() < [1 / 16, 1 / 8, 1 / 4, 1 / 3][Math.min(3, nivelCrit)]!
        const alvo = ativo(ele)
        let d = g.fatal ? alvo.hp : fixo ?? dano(eu, ele, g, poder, critico, 0.85 + sorte() * 0.15)
        d = Math.min(d, alvo.hp)
        if (g.esp === 'poupa' && d >= alvo.hp) d = alvo.hp - 1
        ev.push({ e: 'golpe', lado: l, tipo: g.tipo, fisico: fisico(g.tipo), dano: true })
        vida(o, alvo.hp - d, 'dano')
        total += d; foi++; critou ||= critico
      }
      if (critou) diz('Golpe crítico!')
      if (g.fatal) diz('Nocaute de um golpe só!')
      else if (fixo === undefined && ef > 1) diz('É super efetivo!')
      else if (fixo === undefined && ef < 1) diz('Não foi muito efetivo…')
      if (vezes > 1) diz(`Acertou ${foi} ${foi === 1 ? 'vez' : 'vezes'}!`)
      if (g.dreno && total) {
        const n = Math.max(1, Math.floor((total * Math.abs(g.dreno)) / 100))
        if (g.dreno > 0) { vida(l, a.hp + n, 'cura'); diz(`${nome(l)} absorveu energia!`) } else { vida(l, a.hp - n, 'dano'); diz(`${nome(l)} sofreu com o impacto!`) }
      }
      explodiu()
      if (g.esp === 'recarrega' && !caido(o)) v.recarrega = true
      if (!caido(o)) {
        if (ativo(ele).status === 'con' && g.tipo === 'fire') { poeStatus(o, null); diz(`${nome(o)} descongelou!`) }
        if (g.status && sorte() * 100 < (g.chance ?? 100)) adoecer(o, g.status, g.tipo, false)
        if (g.recuo && sorte() * 100 < g.recuo) ele.vol.recuou = true
        if (g.altera && !g.proprio && sorte() * 100 < (g.chanceAltera ?? 100)) alterar(o, g.altera)
      }
      if (g.altera && g.proprio && !caido(l) && sorte() * 100 < (g.chanceAltera ?? 100)) alterar(l, g.altera)
      if (g.esp === 'furia') {
        v.furia ??= { id, voltas: entre(2, 3, sorte) }
        if (--v.furia.voltas <= 0) { v.furia = null; adoecer(l, 'confuso', 'normal', false) }
      }
      const outro = caido(o) && caiu(o)
      if (caido(l)) caiu(l)
      void outro
      return
    }

    /* Golpes sem dano */
    ev.push({ e: 'golpe', lado: l, tipo: g.tipo, fisico: false, dano: false })
    switch (g.esp) {
      case 'nada': diz('Mas nada aconteceu!'); return
      case 'neblina': b.lados.forEach((x) => { x.vol.estagios = novoVolatil().estagios }); diz('Todas as mudanças de atributo sumiram!'); return
      case 'refletir': if (eu.refletir) diz('Mas não funcionou!'); else { eu.refletir = 5; diz('A defesa do time aumentou!') } return
      case 'luz': if (eu.luz) diz('Mas não funcionou!'); else { eu.luz = 5; diz('A defesa especial do time aumentou!') } return
      case 'foco': if (v.foco) diz('Mas não funcionou!'); else { v.foco = true; diz(`${nome(l)} está concentrado!`) } return
      case 'descansar': if (a.hp === vidaMax(a)) { diz('Mas não funcionou!'); return } a.sono = 3; poeStatus(l, 'son'); vida(l, vidaMax(a), 'cura'); diz(`${nome(l)} dormiu e recuperou a vida!`); return
      case 'tambor': { const m = vidaMax(a); if (a.hp <= m / 2 || v.estagios.atq === 6) { diz('Mas não funcionou!'); return } vida(l, a.hp - Math.floor(m / 2), 'dano'); v.estagios.atq = 6; diz('Ataque foi ao máximo!'); return }
      case 'proteger': {
        if (sorte() < 1 / 2 ** v.protecoes) { v.protegido = true; v.protecoes++; diz(`${nome(l)} se protegeu!`) } else { v.protecoes = 0; diz('Mas não funcionou!') }
        return
      }
      case 'transformar': {
        if (v.forma || caido(o)) { diz('Mas não funcionou!'); return }
        const alvo = aparencia(ele)
        v.forma = { especie: alvo, golpes: golpesAtuais(ele).map((x) => ({ id: x.id, pp: Math.min(5, golpe(x.id).pp) })) }
        v.estagios = { ...ele.vol.estagios }
        ev.push({ e: 'forma', lado: l, especie: alvo })
        diz(`${nome(l)} virou ${especie(alvo).nome}!`)
        return
      }
      case 'fugir': if (b.selvagem) { b.fim = 'fuga'; diz('A batalha acabou!') } else diz('Mas não funcionou!'); return
    }
    if (g.cura) {
      if (a.hp === vidaMax(a)) diz('A vida já está cheia!')
      else { vida(l, a.hp + Math.floor((vidaMax(a) * g.cura) / 100), 'cura'); diz(`${nome(l)} recuperou vida!`) }
      return
    }
    if (g.status) {
      if (efeito(g, g.tipo, aparencia(ele)) === 0) diz(`Não afeta ${nome(o)}…`)
      else adoecer(o, g.status, g.tipo, true)
      return
    }
    if (g.altera) alterar(g.proprio ? l : o, g.altera)
  }

  function usarItem(item: Item, alvo: number) {
    const f = ITENS[item]
    if (f.bola) {
      const x = ativo(b.lados[1])
      diz(`${b.lados[0].nome} jogou uma ${f.nome}!`)
      if (!b.selvagem) { diz('Não dá para capturar o Pokémon de outro treinador!'); return }
      const r = tentarCaptura(x, f.bola, sorte)
      ev.push({ e: 'bola', bola: item, ...r })
      if (r.pegou) { b.fim = 'captura'; diz(`Pronto! ${especie(x.especie).nome} foi capturado!`) } else diz(['Ah não! Ele escapou!', 'Quase! Parecia que ia dar certo!', 'Aaah! Faltou tão pouco!', 'Que raiva! Estava quase lá!'][r.balancos]!)
      return
    }
    const l = b.lados[0].time[alvo]!
    const emCampo = alvo === b.lados[0].ativo
    diz(`${b.lados[0].nome} usou ${f.nome} em ${especie(l.especie).nome}.`)
    const novo = aplicarItem(l, item)
    if (!novo) { diz('Não teria efeito.'); return }
    b.lados[0].time[alvo] = novo
    if (emCampo) { ev.push({ e: 'vida', lado: 0, hp: novo.hp, tom: 'cura' }); ev.push({ e: 'status', lado: 0, status: novo.status }) }
  }

  /* Primeiro trocas, itens e fuga; depois os golpes, por prioridade e velocidade */
  for (const x of b.lados) { x.vol.recuou = false; x.vol.protegido = false }
  for (const l of [0, 1] as const) {
    const ac = acoes[l]
    if (b.fim) break
    if (ac.tipo === 'trocar') { diz(l === 0 ? `Volta, ${especie(ativo(b.lados[0]).especie).nome}!` : `${b.lados[1].nome} trocou de Pokémon!`); entra(l, ac.i) }
    if (ac.tipo === 'item' && l === 0) usarItem(ac.item, ac.alvo)
    if (ac.tipo === 'fugir' && l === 0) {
      if (!b.selvagem) diz('Não dá para fugir de uma batalha contra treinador!')
      else {
        b.fugas++
        const chance = (velocidade(b.lados[0]) * 128) / Math.max(1, velocidade(b.lados[1])) + 30 * b.fugas
        if (sorte() * 256 < chance) { b.fim = 'fuga'; diz('Você fugiu em segurança!') } else diz('Não deu para fugir!')
      }
    }
  }
  if (!b.fim) {
    const quem = ([0, 1] as L[]).filter((l) => acoes[l].tipo === 'golpe')
    if (quem.length === 2) {
      const pri = (l: L) => { const lado = b.lados[l]; const ac = acoes[l]; const s = ac.tipo === 'golpe' && !obrigado(lado) ? golpesAtuais(lado)[ac.i] : undefined; return s ? golpe(s.id).prioridade ?? 0 : 0 }
      const dp = pri(1) - pri(0), dv = velocidade(b.lados[1]) - velocidade(b.lados[0])
      if (dp > 0 || (dp === 0 && (dv > 0 || (dv === 0 && sorte() < 0.5)))) quem.reverse()
    }
    for (const l of quem) {
      const ac = acoes[l]
      if (!b.fim && !caido(l) && ac.tipo === 'golpe') atacar(l, ac)
    }
  }

  /* Fim do turno */
  if (!b.fim) {
    for (const l of [0, 1] as const) {
      const o: L = l === 0 ? 1 : 0, lado = b.lados[l], a = ativo(lado), oitavo = Math.max(1, Math.floor(vidaMax(a) / 8))
      if (lado.vol.semente && !caido(l) && !caido(o)) {
        const antes = a.hp
        vida(l, a.hp - oitavo, 'dano')
        vida(o, ativo(b.lados[o]).hp + (antes - a.hp), 'cura')
        diz(`A semente drenou ${nome(l)}!`)
        caiu(l)
      }
      if (!caido(l) && (a.status === 'ven' || a.status === 'que')) { diz(`${nome(l)} sofre com ${a.status === 'ven' ? 'o veneno' : 'a queimadura'}!`); vida(l, a.hp - oitavo, 'dano'); caiu(l) }
      if (!caido(l) && lado.vol.preso) {
        lado.vol.preso--
        if (lado.vol.preso === 0) diz(`${nome(l)} se soltou!`)
        else { diz(`${nome(l)} continua preso!`); vida(l, a.hp - Math.max(1, Math.floor(vidaMax(a) / 16)), 'dano'); caiu(l) }
      }
      if (lado.refletir) lado.refletir--
      if (lado.luz) lado.luz--
    }
    const semNinguem = (l: L) => primeiroVivo(b.lados[l].time) < 0
    if (semNinguem(0)) { b.fim = 'derrota'; diz('Você não tem mais Pokémon em condições de lutar!') } else if (semNinguem(1)) { b.fim = 'vitoria'; if (!b.selvagem) diz(`Você venceu ${b.lados[1].nome}!`) } else {
      if (caido(1)) entra(1, proximo(b))
      if (caido(0)) b.precisaTrocar = true
    }
  }
  b.turno++
  return { batalha: b, eventos: ev }
}

/** O rival chama quem leva vantagem contra o seu Pokémon atual. */
function proximo(b: Batalha) {
  const alvo = especie(aparencia(b.lados[0])).tipos
  let melhor = -1, nota = -1
  b.lados[1].time.forEach((l, i) => {
    if (l.hp <= 0) return
    const n = Math.max(...especie(l.especie).tipos.map((t) => eficacia(t, alvo)))
    if (n > nota) { nota = n; melhor = i }
  })
  return melhor
}

/** Troca obrigatória depois que o Pokémon desmaia: não gasta turno. */
export function substituir(original: Batalha, i: number): { batalha: Batalha; eventos: Evento[] } {
  const b = structuredClone(original)
  const lado = b.lados[0]
  if (!lado.time[i] || lado.time[i].hp <= 0) return { batalha: b, eventos: [] }
  lado.ativo = i
  lado.vol = novoVolatil()
  b.precisaTrocar = false
  const uid = ativo(lado).uid
  if (!b.lutaram.includes(uid)) b.lutaram.push(uid)
  return { batalha: b, eventos: [{ e: 'entra', lado: 0, i, hp: ativo(lado).hp, status: ativo(lado).status }, { e: 'texto', t: `Vai, ${especie(ativo(lado).especie).nome}!` }] }
}

/** Devolve o Pokémon depois do item, ou null se não faria diferença. */
export function aplicarItem(l: Lutador, item: Item): Lutador | null {
  const f = ITENS[item], m = vidaMax(l)
  if (item === 'reviver') return l.hp <= 0 ? { ...l, hp: Math.floor(m / 2), status: null, sono: 0 } : null
  if (l.hp <= 0) return null
  if (f.vida) return l.hp < m ? { ...l, hp: Math.min(m, l.hp + f.vida) } : null
  if (item === 'cura') return l.status ? { ...l, status: null, sono: 0 } : null
  return null
}
