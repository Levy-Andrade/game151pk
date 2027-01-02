import { DEBATER, NOME_ATRIBUTO, NOME_TIPO, eficacia, especie, golpe, IDS_GOLPES, type Estagio, type Golpe, type Status, type Tipo } from './dados'
import { atributos, vidaMax, type GolpeSabido, type Lutador } from './lutador'
import { gigaDe, golpeMax, golpeZ, nomeMec, podeVirarZ, type TipoMec } from './mecanicas'
import { entre, escolha, type Sorte } from './sorte'

/**
 * Motor de batalha por turnos com as regras atuais, em luta de um contra um.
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
  /** Veneno forte: piora a cada turno */
  toxina: number
  /** Turnos em campo: alguns golpes só valem no primeiro */
  turnos: number
  /** Último dano recebido neste turno, para Counter e parecidos */
  levou: { d: number; fis: boolean } | null
  /** Turnos que ainda perde vida por um golpe G-Max */
  residuo: number
  /** Ditto: aparência, atributos e golpes copiados */
  forma: { especie: number; golpes: GolpeSabido[] } | null
}
export interface Lado { nome: string; time: Lutador[]; ativo: number; vol: Volatil; refletir: number; luz: number }
export interface Batalha {
  lados: [Lado, Lado]
  turno: number
  /** Quem precisa chamar outro Pokémon antes do próximo turno */
  precisaTrocar: [boolean, boolean]
  /** Do ponto de vista do lado 0 */
  fim: null | 'vitoria' | 'derrota'
}
/** `mec`: usar a mecânica especial deste Pokémon junto com o golpe */
export type Acao = { tipo: 'golpe'; i: number; mec?: true } | { tipo: 'trocar'; i: number }

export type Evento =
  /** `outro` é a mesma frase vista pelo lado 1 */
  | { e: 'texto'; t: string; outro: string }
  | { e: 'golpe'; lado: L; tipo: Tipo; fisico: boolean; dano: boolean; especial?: 'z' | 'max'; nome: string; alvo: 'eu' | 'outro' }
  | { e: 'vida'; lado: L; hp: number; tom: 'dano' | 'cura' }
  | { e: 'status'; lado: L; status: Status | null }
  | { e: 'entra'; lado: L; i: number; hp: number; max: number; especie: number; tera: Tipo | null; status: Status | null }
  | { e: 'some'; lado: L; some: boolean }
  | { e: 'forma'; lado: L; especie: number }
  | { e: 'desmaia'; lado: L }
  /** Usou a mecânica, ou o Dynamax acabou (`t` é null) */
  | { e: 'mec'; lado: L; t: TipoMec | null; especie: number; tera: Tipo | null; hp: number; max: number }

export const novoVolatil = (): Volatil => ({
  estagios: { atq: 0, def: 0, eatq: 0, edef: 0, vel: 0, pre: 0, eva: 0 }, confuso: 0, preso: 0, semente: false, foco: false,
  carrega: 0, some: false, recarrega: false, furia: null, protegido: false, protecoes: 0, recuou: false, toxina: 0, turnos: 0, levou: null, residuo: 0, forma: null,
})
export const primeiroVivo = (time: Lutador[]) => time.findIndex((l) => l.hp > 0)
export interface Jogador { nome: string; time: Lutador[] }
export function iniciar(meu: Jogador, outro: Jogador): Batalha {
  const lado = (x: Jogador): Lado => ({ nome: x.nome, time: structuredClone(x.time), ativo: Math.max(0, primeiroVivo(x.time)), vol: novoVolatil(), refletir: 0, luz: 0 })
  return { lados: [lado(meu), lado(outro)], turno: 1, precisaTrocar: [false, false], fim: null }
}
export const ativo = (l: Lado) => l.time[l.ativo]!
export const aparencia = (l: Lado) => l.vol.forma?.especie ?? ativo(l).virou ?? ativo(l).especie
/** Tipos de defesa agora: a Terastal troca todos por um só */
export const tiposDe = (l: Lado): Tipo[] => { const t = ativo(l).tera; return t ? [t] : especie(aparencia(l)).tipos }
export const golpesAtuais = (l: Lado) => l.vol.forma?.golpes ?? ativo(l).golpes
export const temGolpe = (l: Lado) => golpesAtuais(l).some((g) => g.pp > 0)
/** Golpe em andamento: o jogador não escolhe neste turno. */
export const obrigado = (l: Lado) => l.vol.recarrega || !!l.vol.carrega || !!l.vol.furia

/** O golpe como sai agora: comum, Max ou Z. */
export function golpeDe(l: Lado, id: number, z = false): Golpe {
  const g = golpe(id), a = ativo(l)
  if (g.esp === 'debater') return g
  if (a.dina) return golpeMax(g, podeVirarZ(id), a.mec?.t === 'dina' && a.mec.giga ? a.especie : null)
  return z && podeVirarZ(id) ? golpeZ(g) : g
}
/** Ainda tem uma mecânica para usar agora? */
export function temMec(l: Lado) {
  const a = ativo(l)
  return !!a.mec && !a.usou && a.hp > 0 && !l.vol.forma && !obrigado(l)
}
/** O golpe como vai sair se o poder for usado junto: serve para a tela mostrar antes. */
export function golpePrevisto(l: Lado, id: number, armado: boolean): Golpe {
  const a = ativo(l), t = armado ? a.mec?.t : undefined
  if (t === 'dina') return golpeDe({ ...l, time: l.time.map((x) => (x === a ? { ...a, dina: 3 } : x)) }, id)
  return golpeDe(l, id, t === 'z')
}
export function podeAtivar(l: Lado, i: number) {
  const s = golpesAtuais(l)[i]
  return temMec(l) && !!s && s.pp > 0 && (ativo(l).mec!.t !== 'z' || podeVirarZ(s.id))
}

/** Quanto o golpe rende contra este alvo, já com Terastal e Mega. */
export function efeito(g: Golpe, alvo: Lado) {
  if (g.esp === 'debater') return 1
  const e = especie(aparencia(alvo)), tipos = tiposDe(alvo), tipo = g.tipo
  if (tipo === 'ground' && e.flutua) return 0
  const v = g.esp === 'seca' ? tipos.reduce((x, t) => x * (t === 'water' ? 2 : eficacia(tipo, [t])), 1) : eficacia(tipo, tipos)
  /* Shedinja só leva dano de golpe super efetivo */
  return e.guarda && v <= 1 ? 0 : v
}
/** Bônus por usar golpe do próprio tipo: 1,5; com a Terastal no mesmo tipo de antes, 2. */
function bonusTipo(l: Lado, tipo: Tipo) {
  const de = especie(aparencia(l)).tipos.includes(tipo)
  return ativo(l).tera === tipo ? (de ? 2 : 1.5) : de ? 1.5 : 1
}
const multi = (n: number) => (n >= 0 ? (2 + n) / 2 : 2 / (2 - n))
const multiPre = (n: number) => (n >= 0 ? (3 + n) / 3 : 3 / (3 - n))

/** Atributos de batalha, já contando a transformação do Ditto. */
function valores(l: Lado) {
  const a = ativo(l)
  if (!l.vol.forma) return atributos(a)
  return { ...atributos({ especie: l.vol.forma.especie, nivel: a.nivel }), hp: vidaMax(a) }
}
export function velocidade(l: Lado) {
  return Math.floor(valores(l).vel * multi(l.vol.estagios.vel) * (ativo(l).status === 'par' ? 0.5 : 1))
}

/** Dano de um golpe comum. `sorteio` vai de 0,85 a 1. */
export function dano(at: Lado, df: Lado, g: Golpe, poder: number, critico: boolean, sorteio: number) {
  if (poder < 60 && g.esp !== 'debater' && ativo(at).tera === g.tipo) poder = 60
  const a = ativo(at), fis = !!g.fis
  const va = valores(at), vd = valores(df)
  const ka = g.esp === 'corpo' ? 'def' : fis ? 'atq' : 'eatq', kd = fis || g.esp === 'psico' ? 'def' : 'edef'
  const dono = g.esp === 'trapaca' ? df : at
  let ea = dono.vol.estagios[ka], ed = df.vol.estagios[kd]
  if (critico) { ea = Math.max(0, ea); ed = Math.min(0, ed) }
  const ataque = Math.floor((g.esp === 'trapaca' ? vd : va)[ka] * multi(ea))
  const defesa = Math.max(1, Math.floor(vd[kd] * multi(ed)))
  let d = Math.floor(Math.floor((Math.floor((2 * a.nivel) / 5 + 2) * poder * ataque) / defesa) / 50) + 2
  if (fis && a.status === 'que' && g.esp !== 'fachada') d = Math.floor(d / 2)
  if (!critico && (fis ? df.refletir : df.luz)) d = Math.floor(d / 2)
  if (critico) d = Math.floor(d * 1.5)
  if (g.esp !== 'debater') d = Math.floor(d * bonusTipo(at, g.tipo))
  const ef = efeito(g, df)
  return ef === 0 ? 0 : Math.max(1, Math.floor(Math.floor(d * ef) * sorteio))
}

/** Força dos golpes que dependem da situação. */
export function poderDe(g: Golpe, at: Lado, df: Lado, sorte: Sorte): { poder: number; aviso?: string } {
  const a = ativo(at), alvo = ativo(df), p = g.poder ?? 0
  const f = a.hp / vidaMax(a)
  switch (g.esp) {
    case 'peso': { const k = especie(aparencia(df)).peso; return { poder: k < 10 ? 20 : k < 25 ? 40 : k < 50 ? 60 : k < 100 ? 80 : k < 200 ? 100 : 120 } }
    case 'massa': { const k = especie(aparencia(at)).peso / especie(aparencia(df)).peso; return { poder: k >= 5 ? 120 : k >= 4 ? 100 : k >= 3 ? 80 : k >= 2 ? 60 : 40 } }
    case 'magnitude': {
      const r = sorte() * 100
      const [m, poder] = r < 5 ? [4, 10] : r < 15 ? [5, 30] : r < 35 ? [6, 50] : r < 65 ? [7, 70] : r < 85 ? [8, 90] : r < 95 ? [9, 110] : [10, 150]
      return { poder: poder!, aviso: `Magnitude ${m}!` }
    }
    case 'desespero': return { poder: f > 0.68 ? 20 : f > 0.35 ? 40 : f > 0.2 ? 80 : f > 0.1 ? 100 : f > 0.04 ? 150 : 200 }
    case 'cheio': return { poder: Math.max(1, Math.floor(150 * f)) }
    case 'aperta': return { poder: Math.max(1, Math.floor((100 * alvo.hp) / vidaMax(alvo))) }
    case 'bola': { const k = velocidade(at) / Math.max(1, velocidade(df)); return { poder: k >= 4 ? 150 : k >= 3 ? 120 : k >= 2 ? 80 : k >= 1 ? 60 : 40 } }
    case 'giro': return { poder: Math.max(1, Math.min(150, Math.floor((25 * velocidade(df)) / Math.max(1, velocidade(at))) + 1)) }
    case 'acumula': return { poder: p + 20 * Object.values(at.vol.estagios).reduce((s, x) => s + Math.max(0, x), 0) }
    case 'castiga': return { poder: alvo.status ? p * 2 : p }
    case 'veneno': return { poder: alvo.status === 'ven' ? p * 2 : p }
    case 'fachada': return { poder: a.status && a.status !== 'son' ? p * 2 : p }
    default: return { poder: p }
  }
}
/** Golpes que machucam sem ter uma força fixa. */
const FORCA_VARIAVEL = new Set(['peso', 'massa', 'magnitude', 'desespero', 'aperta', 'bola', 'giro'])
const DANO_FIXO = new Set(['nivel', 'fixo20', 'fixo40', 'metade', 'revida', 'espelha', 'devolve'])

export function jogar(original: Batalha, minha: Acao, dele: Acao, sorte: Sorte): { batalha: Batalha; eventos: Evento[] } {
  const b = structuredClone(original)
  const ev: Evento[] = []
  if (b.fim) return { batalha: b, eventos: ev }
  const acoes = [minha, dele] as const
  /** `‹0:Pikachu›` vira "Pikachu" para o dono e "Pikachu rival" para o outro. */
  const visto = (t: string, eu: L) => t.replace(/‹([01]):([^›]+)›/g, (_, l: string, n: string) => (Number(l) === eu ? n : `${n} rival`))
  const diz = (t: string, outro = t) => ev.push({ e: 'texto', t: visto(t, 0), outro: visto(outro, 1) })
  const nome = (l: L) => `‹${l}:${especie(ativo(b.lados[l]).especie).nome}›`
  const vida = (l: L, hp: number, tom: 'dano' | 'cura') => {
    const a = ativo(b.lados[l])
    a.hp = Math.max(0, Math.min(vidaMax(a), Math.round(hp)))
    ev.push({ e: 'vida', lado: l, hp: a.hp, tom })
  }
  const agiu = new Set<L>()
  const poeStatus = (l: L, s: Status | null) => { ativo(b.lados[l]).status = s; ev.push({ e: 'status', lado: l, status: s }) }

  const entra = (l: L, i: number) => { ev.push(...colocar(b, l, i)) }

  /** Verdadeiro se alguém deste lado acabou de cair. */
  function caiu(l: L) {
    const a = ativo(b.lados[l])
    if (a.hp > 0) return false
    a.status = null
    if (a.dina) encolher(a)
    ev.push({ e: 'desmaia', lado: l })
    diz(`${nome(l)} desmaiou!`)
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
    const lado = b.lados[l], a = ativo(lado), tipos = tiposDe(lado)
    const falha = () => { if (avisaFalha) diz('Mas não funcionou!') }
    if (a.hp <= 0) return
    if (s === 'confuso') { if (lado.vol.confuso) return falha(); lado.vol.confuso = entre(2, 5, sorte); diz(`${nome(l)} ficou confuso!`); return }
    if (s === 'preso') { if (lado.vol.preso) return; lado.vol.preso = entre(2, 5, sorte); diz(`${nome(l)} ficou preso!`); return }
    if (s === 'semente') { if (lado.vol.semente || tipos.includes('grass')) return falha(); lado.vol.semente = true; diz(`${nome(l)} foi semeado!`); return }
    const imune = (s === 'ven' && tipos.some((t) => t === 'poison' || t === 'steel')) || (s === 'que' && tipos.includes('fire')) || (s === 'con' && tipos.includes('ice')) || (s === 'par' && (tipos.includes('electric') || (tipoGolpe === 'electric' && tipos.includes('ground')))) || (tipoGolpe === 'grass' && s !== 'que' && tipos.includes('grass'))
    if (a.status || imune) return falha()
    lado.vol.toxina = 0
    if (s === 'son') a.sono = entre(2, 4, sorte) - (sorte() < 0.34 ? 1 : 0)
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
    if (v.recuou && !a.dina) { diz(`${nome(l)} recuou de medo!`); return false }
    if (v.confuso) {
      if (--v.confuso === 0) diz(`${nome(l)} não está mais confuso!`)
      else {
        diz(`${nome(l)} está confuso…`)
        if (sorte() < 0.33) {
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
    agiu.add(l)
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
    const z = !!acao.mec && a.mec?.t === 'z' && podeVirarZ(id) && id !== DEBATER && !a.usou
    let g = golpeDe(eu, id, z)
    if (z) { a.usou = true; diz(`${nome(l)} se cercou do Poder Z!`); ev.push({ e: 'mec', lado: l, t: 'z', especie: aparencia(eu), tera: a.tera ?? null, hp: a.hp, max: vidaMax(a) }) }
    diz(`${nome(l)} usou ${g.nome}!`)
    if (g.esp === 'metronomo') {
      id = escolha(IDS_GOLPES.filter((x) => x !== DEBATER && !DANO_FIXO.has(golpe(x).esp ?? '') && !['metronomo', 'transformar', 'surpresa', 'primeira'].includes(golpe(x).esp ?? '')), sorte)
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

    const contraOutro = !!g.poder || (!!g.status && g.esp !== 'descansar') || (!!g.altera && !g.proprio) || DANO_FIXO.has(g.esp ?? '') || FORCA_VARIAVEL.has(g.esp ?? '')
    const explodiu = () => { if (g.esp === 'explode') vida(l, 0, 'dano'); else if (g.esp === 'sacrificio') vida(l, a.hp - Math.ceil(vidaMax(a) / 2), 'dano') }
    if (contraOutro) {
      if (caido(o)) { diz('Mas não havia ninguém para acertar!'); return }
      if (ele.vol.protegido && !g.especial) { diz(`${nome(o)} se protegeu!`); explodiu(); if (caido(l)) caiu(l); return }
      const passa = ele.vol.some ? 0 : g.precisao === null ? 1 : (g.precisao / 100) * multiPre(v.estagios.pre) / multiPre(ele.vol.estagios.eva)
      if (sorte() >= passa) {
        diz(`${nome(l)} errou o ataque!`)
        v.furia = null
        if (g.esp === 'tropeca') { diz(`${nome(l)} caiu e se machucou!`); vida(l, a.hp - Math.max(1, Math.floor(vidaMax(a) / 2)), 'dano') }
        explodiu()
        if (caido(l)) caiu(l)
        return
      }
    }

    const levou = v.levou
    if ((g.esp === 'surpresa' && (agiu.has(o) || !atacaDepois(o))) || (g.esp === 'primeira' && v.turnos > 0) || (g.esp === 'revida' && !levou?.fis) || (g.esp === 'espelha' && (!levou || levou.fis)) || (g.esp === 'devolve' && !levou)) { diz('Mas não funcionou!'); return }
    const fixo = g.especial ? undefined : { nivel: a.nivel, fixo20: 20, fixo40: 40, metade: Math.max(1, Math.floor(ativo(ele).hp / 2)), revida: (levou?.d ?? 0) * 2, espelha: (levou?.d ?? 0) * 2, devolve: Math.floor((levou?.d ?? 0) * 1.5) }[g.esp ?? '']
    const { poder, aviso } = poderDe(g, eu, ele, sorte)
    /* Golpe Z e golpe Max atravessam a proteção, mas fracos */
    const segurou = ele.vol.protegido
    if (poder || fixo !== undefined) {
      if (aviso) diz(aviso)
      const ef = efeito(g, ele)
      if (g.esp === 'sonho' && ativo(ele).status !== 'son') { diz('Mas não funcionou!'); return }
      if (ef === 0) { diz(`Não afeta ${nome(o)}…`); v.furia = null; explodiu(); if (caido(l)) caiu(l); return }
      let vezes = 1
      if (g.vezes) { const [mi, ma] = g.vezes; if (mi === ma) vezes = mi; else if (ma !== 5) vezes = entre(mi, ma, sorte); else { const r = sorte(); vezes = r < 0.375 ? 2 : r < 0.75 ? 3 : r < 0.875 ? 4 : 5 } }
      let total = 0, foi = 0, critou = false
      for (let i = 0; i < vezes && !caido(o); i++) {
        const nivelCrit = (g.critico ?? 0) + (v.foco ? 2 : 0)
        const critico = fixo === undefined && g.esp !== 'debater' && sorte() < [1 / 24, 1 / 8, 1 / 2, 1][Math.min(3, nivelCrit)]!
        const alvo = ativo(ele)
        let d = fixo ?? dano(eu, ele, g, poder, critico, 0.85 + sorte() * 0.15)
        if (segurou) d = Math.max(1, Math.floor(d / 4))
        d = Math.min(d, alvo.hp)
        if (g.esp === 'poupa' && d >= alvo.hp) d = alvo.hp - 1
        ev.push({ e: 'golpe', lado: l, tipo: g.tipo, fisico: !!g.fis, dano: true, especial: g.especial, nome: g.nome, alvo: 'outro' })
        vida(o, alvo.hp - d, 'dano')
        ele.vol.levou = { d: d + (ele.vol.levou?.d ?? 0), fis: !!g.fis }
        total += d; foi++; critou ||= critico
      }
      if (segurou) diz(`${nome(o)} se protegeu, mas não segurou tudo!`)
      if (critou) diz('Golpe crítico!')
      if (fixo === undefined && ef > 1) diz('É super efetivo!')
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
        if (g.status && sorte() * 100 < (g.chance ?? 100)) { adoecer(o, g.status, g.tipo, false); if (g.esp === 'grave' && ativo(ele).status === 'ven') ele.vol.toxina ||= 1 }
        if (g.recuo && sorte() * 100 < g.recuo) ele.vol.recuou = true
        if (g.altera && !g.proprio && sorte() * 100 < (g.chanceAltera ?? 100)) alterar(o, g.altera)
      }
      if (g.altera && g.proprio && !caido(l) && sorte() * 100 < (g.chanceAltera ?? 100)) alterar(l, g.altera)
      if (g.gmax) efeitoGmax(l, g)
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
    ev.push({ e: 'golpe', lado: l, tipo: g.tipo, fisico: false, dano: false, nome: g.nome, alvo: g.proprio || g.cura || (!g.status && !g.altera && g.esp !== 'transformar') ? 'eu' : 'outro' })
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
    }
    if (g.cura) {
      if (a.hp === vidaMax(a)) diz('A vida já está cheia!')
      else { vida(l, a.hp + Math.floor((vidaMax(a) * g.cura) / 100), 'cura'); diz(`${nome(l)} recuperou vida!`) }
      return
    }
    if (g.status) {
      if (efeito(g, ele) === 0) diz(`Não afeta ${nome(o)}…`)
      else { const antes = ativo(ele).status; adoecer(o, g.status, g.tipo, true); if (g.esp === 'grave' && !antes && ativo(ele).status) ele.vol.toxina = 1 }
      return
    }
    if (g.altera) alterar(g.proprio ? l : o, g.altera)
  }

  /** Dynamax acabou: metade da vida e a forma de antes. */
  function encolher(a: Lutador) { a.hp = Math.ceil(a.hp / 2); a.dina = 0; if (a.mec?.t === 'dina') delete a.virou }

  function efeitoGmax(l: L, g: Golpe) {
    const o: L = l === 0 ? 1 : 0, eu = b.lados[l], ele = b.lados[o], a = ativo(eu)
    switch (g.gmax) {
      case 'residuo': if (!caido(o) && !tiposDe(ele).includes(g.tipo)) { ele.vol.residuo = 4; diz(`${nome(o)} ficou cercado pelo ${g.nome}!`) } return
      case 'telas': eu.refletir = eu.luz = 5; diz('As defesas do time aumentaram!'); return
      case 'cura': if (a.hp < vidaMax(a)) { vida(l, a.hp + Math.floor(vidaMax(a) / 6), 'cura'); diz(`${nome(l)} recuperou vida!`) } return
      case 'varre': if (ele.refletir || ele.luz) { ele.refletir = ele.luz = 0; diz('As defesas do outro time sumiram!') } return
      case 'limpa': if (eu.time.some((x) => x.status)) { eu.time.forEach((x) => { x.status = null }); poeStatus(l, null); diz('O time se curou de todos os problemas!') } return
      case 'foco': if (!eu.vol.foco) { eu.vol.foco = true; diz(`${nome(l)} está concentrado!`) } return
      case 'sorteia': if (!caido(o)) adoecer(o, escolha(['par', 'ven', 'son'] as const, sorte), g.tipo, false); return
    }
  }

  /** Mega, Dynamax e Terastal acontecem antes dos golpes; o Golpe Z sai na hora do ataque. */
  function ativar(l: L) {
    const lado = b.lados[l], a = ativo(lado), m = a.mec!
    if (m.t === 'z') return
    a.usou = true
    if (m.t === 'mega') a.virou = m.forma
    if (m.t === 'tera') a.tera = m.tipo
    if (m.t === 'dina') { const antes = vidaMax(a); a.dina = 3; if (vidaMax(a) > antes) a.hp *= 2; if (m.giga) a.virou = gigaDe(a.especie)!.id }
    diz(m.t === 'mega' ? `${nome(l)} se transformou em ${nomeMec(m)}!` : m.t === 'tera' ? `${nome(l)} terastalizou no tipo ${NOME_TIPO[m.tipo]}!` : `${nome(l)} cresceu e está em ${nomeMec(m)}!`)
    ev.push({ e: 'mec', lado: l, t: m.t, especie: aparencia(lado), tera: a.tera ?? null, hp: a.hp, max: vidaMax(a) })
  }

  /** O outro lado ainda vai usar um golpe que machuca neste turno? */
  function atacaDepois(l: L) {
    const ac = acoes[l]
    if (ac.tipo !== 'golpe') return false
    const s = golpesAtuais(b.lados[l])[ac.i]
    const g = s && golpeDe(b.lados[l], s.id)
    return !g || !!g.poder || FORCA_VARIAVEL.has(g.esp ?? '') || DANO_FIXO.has(g.esp ?? '')
  }

  /* Primeiro as trocas; depois os golpes, por prioridade e velocidade */
  for (const x of b.lados) { x.vol.recuou = false; x.vol.protegido = false; x.vol.levou = null }
  for (const l of [0, 1] as const) {
    const ac = acoes[l]
    if (ac.tipo !== 'trocar') continue
    const sai = especie(ativo(b.lados[l]).especie).nome
    diz(l === 0 ? `Volta, ${sai}!` : `${b.lados[1].nome} trocou de Pokémon!`, l === 1 ? `Volta, ${sai}!` : `${b.lados[0].nome} trocou de Pokémon!`)
    entra(l, ac.i)
  }
  const usaMec = ([0, 1] as L[]).filter((l) => { const ac = acoes[l]; return ac.tipo === 'golpe' && ac.mec && podeAtivar(b.lados[l], ac.i) })
  if (usaMec.length === 2 && velocidade(b.lados[1]) > velocidade(b.lados[0])) usaMec.reverse()
  usaMec.forEach(ativar)
  const quem = ([0, 1] as L[]).filter((l) => acoes[l].tipo === 'golpe')
  if (quem.length === 2) {
    const pri = (l: L) => { const lado = b.lados[l]; const ac = acoes[l]; const s = ac.tipo === 'golpe' && !obrigado(lado) ? golpesAtuais(lado)[ac.i] : undefined; return s && s.pp > 0 ? golpeDe(lado, s.id, ac.tipo === 'golpe' && !!ac.mec && ativo(lado).mec?.t === 'z').prioridade ?? 0 : 0 }
    const dp = pri(1) - pri(0), dv = velocidade(b.lados[1]) - velocidade(b.lados[0])
    if (dp > 0 || (dp === 0 && (dv > 0 || (dv === 0 && sorte() < 0.5)))) quem.reverse()
  }
  for (const l of quem) {
    const ac = acoes[l]
    if (!caido(l) && ac.tipo === 'golpe') atacar(l, ac)
  }

  /* Fim do turno */
  for (const l of [0, 1] as const) {
    const o: L = l === 0 ? 1 : 0, lado = b.lados[l], a = ativo(lado), oitavo = Math.max(1, Math.floor(vidaMax(a) / 8))
    if (lado.vol.semente && !caido(l) && !caido(o)) {
      const antes = a.hp
      vida(l, a.hp - oitavo, 'dano')
      vida(o, ativo(b.lados[o]).hp + (antes - a.hp), 'cura')
      diz(`A semente drenou ${nome(l)}!`)
      caiu(l)
    }
    if (!caido(l) && (a.status === 'ven' || a.status === 'que')) {
      diz(`${nome(l)} sofre com ${a.status === 'ven' ? 'o veneno' : 'a queimadura'}!`)
      const d = a.status === 'que' ? oitavo / 2 : lado.vol.toxina ? (vidaMax(a) * lado.vol.toxina++) / 16 : oitavo
      vida(l, a.hp - Math.max(1, Math.floor(d)), 'dano')
      caiu(l)
    }
    if (!caido(l) && lado.vol.preso) {
      lado.vol.preso--
      if (lado.vol.preso === 0) diz(`${nome(l)} se soltou!`)
      else { diz(`${nome(l)} continua preso!`); vida(l, a.hp - oitavo, 'dano'); caiu(l) }
    }
    if (!caido(l) && lado.vol.residuo) { lado.vol.residuo--; diz(`${nome(l)} sofre com o golpe G-Max!`); vida(l, a.hp - Math.max(1, Math.floor(vidaMax(a) / 6)), 'dano'); caiu(l) }
    if (!caido(l) && a.dina && --a.dina === 0) {
      a.dina = 1
      encolher(a)
      ev.push({ e: 'mec', lado: l, t: null, especie: aparencia(lado), tera: a.tera ?? null, hp: a.hp, max: vidaMax(a) })
      diz(`${nome(l)} voltou ao tamanho normal!`)
    }
    if (lado.refletir) lado.refletir--
    if (lado.luz) lado.luz--
    lado.vol.turnos++
  }
  const acabou = ([0, 1] as L[]).filter((l) => primeiroVivo(b.lados[l].time) < 0)
  if (acabou.length) {
    b.fim = acabou.includes(0) ? 'derrota' : 'vitoria'
    /* Os dois últimos caíram juntos: perde quem causou a própria queda, ou seja, quem caiu por último */
    if (acabou.length === 2) { const ultimo = ev.findLast((e) => e.e === 'desmaia'); b.fim = ultimo?.e === 'desmaia' && ultimo.lado === 1 ? 'vitoria' : 'derrota' }
    const venceu = b.fim === 'vitoria' ? 0 : 1
    const frase = (eu: L) => (eu === venceu ? `Você venceu ${b.lados[eu === 0 ? 1 : 0].nome}!` : 'Você não tem mais Pokémon em condições de lutar!')
    diz(frase(0), frase(1))
  } else b.precisaTrocar = [caido(0), caido(1)]
  b.turno++
  return { batalha: b, eventos: ev }
}

/** Troca quem está em campo e devolve o que contar. */
function colocar(b: Batalha, l: L, i: number): Evento[] {
  const lado = b.lados[l], sai = ativo(lado)
  /* Sair de campo acaba com o Dynamax */
  if (sai.dina) { sai.hp = Math.ceil(sai.hp / 2); sai.dina = 0; if (sai.mec?.t === 'dina') delete sai.virou }
  lado.ativo = i
  lado.vol = novoVolatil()
  b.lados[l === 0 ? 1 : 0].vol.preso = 0
  const a = ativo(lado), n = especie(a.especie).nome
  const meu = `Vai, ${n}!`, dele = `${lado.nome} chamou ${n}!`
  return [{ e: 'entra', lado: l, i, hp: a.hp, max: vidaMax(a), especie: aparencia(lado), tera: a.tera ?? null, status: a.status }, { e: 'texto', t: l === 0 ? meu : dele, outro: l === 0 ? dele : meu }]
}

/** Quem leva vantagem de tipo contra o adversário atual: é a escolha do computador. */
export function melhorTroca(b: Batalha, l: L) {
  const alvo = tiposDe(b.lados[l === 0 ? 1 : 0])
  let melhor = -1, nota = -1
  b.lados[l].time.forEach((x, i) => {
    if (x.hp <= 0 || i === b.lados[l].ativo) return
    const tipos = x.tera ? [x.tera] : especie(x.virou ?? x.especie).tipos
    const n = Math.max(...tipos.map((t) => eficacia(t, alvo))) - Math.max(...alvo.map((t) => eficacia(t, tipos))) / 2
    if (melhor < 0 || n > nota) { nota = n; melhor = i }
  })
  return melhor
}

/** Entrada depois de um desmaio: não gasta turno. Cada lado que precisa diz quem vem. */
export function substituir(original: Batalha, escolhas: [number | null, number | null]): { batalha: Batalha; eventos: Evento[] } {
  const b = structuredClone(original), eventos: Evento[] = []
  for (const l of [0, 1] as const) {
    const i = escolhas[l]
    if (!b.precisaTrocar[l] || i === null || !((b.lados[l].time[i]?.hp ?? 0) > 0)) continue
    eventos.push(...colocar(b, l, i))
    b.precisaTrocar[l] = false
  }
  return { batalha: b, eventos }
}

/** A mesma batalha vista da cadeira do outro jogador. */
export function espelhar(b: Batalha, eventos: Evento[]): { batalha: Batalha; eventos: Evento[] } {
  const troca = (l: L): L => (l === 0 ? 1 : 0)
  return {
    batalha: { ...b, lados: [b.lados[1], b.lados[0]], precisaTrocar: [b.precisaTrocar[1], b.precisaTrocar[0]], fim: b.fim === 'vitoria' ? 'derrota' : b.fim === 'derrota' ? 'vitoria' : null },
    eventos: eventos.map((e) => (e.e === 'texto' ? { ...e, t: e.outro, outro: e.t } : { ...e, lado: troca(e.lado) })),
  }
}

/** Confere se a ação é possível: a do outro jogador chega pela rede e não dá para confiar. */
export function acaoValida(b: Batalha, l: L, a: unknown): a is Acao {
  const x = a as Acao, lado = b.lados[l]
  if (!x || !Number.isInteger(x.i) || b.fim) return false
  if (x.tipo === 'golpe' && x.mec !== undefined && !(x.mec === true && podeAtivar(lado, x.i))) return false
  if (x.tipo === 'golpe') return obrigado(lado) || !temGolpe(lado) || (golpesAtuais(lado)[x.i]?.pp ?? 0) > 0
  return x.tipo === 'trocar' && !obrigado(lado) && x.i !== lado.ativo && (lado.time[x.i]?.hp ?? 0) > 0
}
