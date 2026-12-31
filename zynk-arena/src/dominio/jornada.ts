import { ESPECIES, especie, golpe, type Pedra } from './dados'
import { AREAS, ESTRADA, LARGURA, area, frente, livre, piso, portaDoCentro, posicaoArea, type Area, type Direcao, type Encontro, type Treinador } from './areas'
import { aplicarItem, type Batalha } from './batalha'
import { ITENS, type Bolsa, type Item } from './itens'
import { GINASIOS, LIGA, campeao, type Lider } from './lideres'
import { criar, curar, evolucaoPronta, evoluir, golpesNovos, vidaMax, type Lutador } from './lutador'
import { entre, type Sorte } from './sorte'

export interface Jogo {
  versao: 1
  nome: string
  rival: string
  inicial: number
  time: Lutador[]
  caixa: Lutador[]
  vistos: number[]
  pegos: number[]
  dinheiro: number
  bolsa: Bolsa
  insignias: string[]
  vencidos: string[]
  /** Quantos da Liga já caíram nesta tentativa; volta a zero na derrota */
  liga: number
  campeao: boolean
  area: string
  x: number
  y: number
  olha: Direcao
  /** Última área em que curou o time */
  abrigo: string
}
export const INICIAIS = [1, 4, 7, 25]
export const INSIGNIAS = GINASIOS.map((g) => g.id)

const junta = (lista: number[], id: number) => (lista.includes(id) ? lista : [...lista, id].sort((a, b) => a - b))
export const ver = (j: Jogo, id: number): Jogo => (j.vistos.includes(id) ? j : { ...j, vistos: junta(j.vistos, id) })
const pegar = (j: Jogo, id: number): Jogo => ({ ...ver(j, id), pegos: junta(j.pegos, id) })

export function comecar(nome: string, rival: string, inicial: number, sorte: Sorte): Jogo {
  const a = AREAS[0]!
  const [x, y] = portaDoCentro(a)
  return pegar({
    versao: 1, nome: nome.trim() || 'Você', rival: rival.trim() || 'Rival', inicial, time: [criar(inicial, 5, sorte)], caixa: [], vistos: [], pegos: [],
    dinheiro: 1500, bolsa: { pokebola: 8, pocao: 3 }, insignias: [], vencidos: [], liga: 0, campeao: false, area: a.id, x, y, olha: 'baixo', abrigo: a.id,
  }, inicial)
}
export function jogoValido(v: unknown): v is Jogo | null {
  if (v === null) return true
  const j = v as Jogo
  return !!j && j.versao === 1 && Array.isArray(j.time) && j.time.length > 0 && j.time.every((l) => l.especie >= 1 && l.especie <= ESPECIES.length && Array.isArray(l.golpes)) && AREAS.some((a) => a.id === j.area) && Array.isArray(j.caixa)
}

/* ---------- Andar pelo mapa ---------- */
export type Passo =
  | { fez: 'nada' } | { fez: 'andou' } | { fez: 'mudou' } | { fez: 'centro' } | { fez: 'ginasio' }
  | { fez: 'barrado'; motivo: string } | { fez: 'encontro' } | { fez: 'treinador'; treinador: Treinador } | { fez: 'lendario'; especie: number; nivel: number }

export const vencido = (j: Jogo, id: string) => j.vencidos.includes(id)
export const lendariosAqui = (j: Jogo, a: Area) => a.lendarios?.filter((l) => !vencido(j, `lenda-${l.especie}`)) ?? []

/** Por que ainda não dá para passar para a próxima área. */
export function bloqueio(j: Jogo, a: Area): string | null {
  if (a.lider === 'liga') return j.campeao ? null : 'A balsa só leva campeões da Liga. Vença a Elite dos Quatro primeiro.'
  if (a.lider && !j.insignias.includes(a.lider)) return `Só passa quem tem a Insígnia ${GINASIOS.find((g) => g.id === a.lider)!.insignia}. Vença o ginásio primeiro.`
  return null
}
/** Treinador que enxerga até 3 passos à frente e ainda não foi vencido. */
export function avistou(j: Jogo, a: Area): Treinador | undefined {
  return a.treinadores.find((t) => {
    if (vencido(j, t.id)) return false
    let x = t.x, y = t.y
    for (let i = 0; i < 3; i++) {
      ;[x, y] = frente(x, y, t.olha)
      if (x === j.x && y === j.y) return true
      if (!livre(piso(a.id, x, y))) return false
    }
    return false
  })
}
export const CHANCE_ENCONTRO = 0.13

export function andar(j: Jogo, d: Direcao, sorte: Sorte): { jogo: Jogo; passo: Passo } {
  const a = area(j.area), virado: Jogo = { ...j, olha: d }
  const [x, y] = frente(j.x, j.y, d)
  if ((x < 0 || x >= LARGURA) && y === ESTRADA) {
    const i = posicaoArea(a.id) + (x < 0 ? -1 : 1), outra = AREAS[i]
    if (!outra) return { jogo: virado, passo: { fez: 'nada' } }
    if (x >= LARGURA) { const motivo = bloqueio(j, a); if (motivo) return { jogo: virado, passo: { fez: 'barrado', motivo } } }
    return { jogo: { ...virado, area: outra.id, x: x < 0 ? LARGURA - 1 : 0, y: ESTRADA }, passo: { fez: 'mudou' } }
  }
  const p = piso(a.id, x, y)
  if (p === 'porta-centro') return { jogo: virado, passo: { fez: 'centro' } }
  if (p === 'porta-ginasio') return { jogo: virado, passo: { fez: 'ginasio' } }
  if (!livre(p) || a.treinadores.some((t) => t.x === x && t.y === y) || lendariosAqui(j, a).some((l) => l.x === x && l.y === y)) return { jogo: virado, passo: { fez: 'nada' } }
  const jogo = { ...virado, x, y }
  const t = avistou(jogo, a)
  if (t) return { jogo, passo: { fez: 'treinador', treinador: t } }
  if (p === 'grama' && sorte() < CHANCE_ENCONTRO) return { jogo, passo: { fez: 'encontro' } }
  return { jogo, passo: { fez: 'andou' } }
}

/** Botão de ação: conversa, pesca ou enfrenta o que estiver na frente. */
export function interagir(j: Jogo): Passo | { fez: 'pescar' } | { fez: 'conversa'; t: string } {
  const a = area(j.area), [x, y] = frente(j.x, j.y, j.olha)
  const t = a.treinadores.find((k) => k.x === x && k.y === y)
  if (t) return vencido(j, t.id) ? { fez: 'conversa', t: `${t.nome}: Foi uma boa luta. Continue assim!` } : { fez: 'treinador', treinador: t }
  const l = lendariosAqui(j, a).find((k) => k.x === x && k.y === y)
  if (l) return { fez: 'lendario', especie: l.especie, nivel: l.nivel }
  const p = piso(a.id, x, y)
  if (p === 'agua') return { fez: 'pescar' }
  if (p === 'porta-centro') return { fez: 'centro' }
  if (p === 'porta-ginasio') return { fez: 'ginasio' }
  return { fez: 'nada' }
}

function sortear(lista: Encontro[], sorte: Sorte) {
  let r = sorte() * lista.reduce((s, [, p]) => s + p, 0)
  for (const [id, p] of lista) if ((r -= p) < 0) return id
  return lista[0]![0]
}
export function selvagem(a: Area, onde: 'grama' | 'agua', sorte: Sorte): Lutador {
  return criar(sortear(a[onde], sorte), entre(a.niveis[0], a.niveis[1], sorte), sorte)
}
/** Onde um Pokémon aparece, para a ficha da Pokédex. */
export const ondeVive = (id: number) => AREAS.flatMap((a) => [
  ...(a.grama.some(([e]) => e === id) ? [`${a.nome}, na grama alta`] : []), ...(a.agua.some(([e]) => e === id) ? [`${a.nome}, pescando`] : []), ...(a.lendarios?.some((l) => l.especie === id) ? [`${a.nome}, encontro único`] : [])])

/* ---------- Ginásios e Liga ---------- */
export function adversario(j: Jogo, a: Area): Lider | null {
  if (a.lider === 'liga') return LIGA[j.liga] ?? campeao(j.inicial, j.rival)
  return GINASIOS.find((g) => g.id === a.lider) ?? null
}
export const timeDe = (t: [number, number][], sorte: Sorte) => t.map(([id, n]) => criar(id, n, sorte))
export const premioDe = (l: Lider) => Math.max(...l.time.map(([, n]) => n)) * 100

/* ---------- Depois da batalha ---------- */
export type Origem = { tipo: 'selvagem' } | { tipo: 'treinador'; id: string; premio: number } | { tipo: 'lider'; lider: Lider } | { tipo: 'lendario'; especie: number }

export function concluir(j: Jogo, b: Batalha, origem: Origem): { jogo: Jogo; aviso: string | null } {
  let jogo: Jogo = { ...j, time: b.lados[0].time.map((l) => ({ ...l, golpes: l.golpes.map((g) => ({ ...g })) })) }
  for (const l of b.lados[1].time.slice(0, b.selvagem ? 1 : undefined)) jogo = ver(jogo, l.especie)
  if (b.fim === 'derrota') {
    const perdeu = Math.floor(jogo.dinheiro / 5)
    const casa = area(jogo.abrigo), [x, y] = portaDoCentro(casa)
    return { jogo: { ...jogo, time: jogo.time.map(curar), dinheiro: jogo.dinheiro - perdeu, liga: 0, area: casa.id, x, y, olha: 'baixo' }, aviso: `Você correu para o Centro Pokémon de ${casa.nome} e perdeu ₽ ${perdeu}. Seu time já está curado.` }
  }
  let aviso: string | null = null
  if (b.fim === 'captura') {
    const novo = b.lados[1].time[0]!
    const inedito = !jogo.pegos.includes(novo.especie)
    jogo = pegar(jogo, novo.especie)
    const cheio = jogo.time.length >= 6
    jogo = cheio ? { ...jogo, caixa: [...jogo.caixa, novo] } : { ...jogo, time: [...jogo.time, novo] }
    aviso = `${especie(novo.especie).nome} foi para ${cheio ? 'o PC, porque o time está cheio' : 'o seu time'}.${inedito ? ' Ficha nova na Pokédex!' : ''}`
  }
  if (origem.tipo === 'lendario' && b.fim !== 'fuga') jogo = { ...jogo, vencidos: [...jogo.vencidos, `lenda-${origem.especie}`] }
  if (b.fim === 'vitoria') {
    if (origem.tipo === 'treinador') { jogo = { ...jogo, vencidos: [...jogo.vencidos, origem.id], dinheiro: jogo.dinheiro + origem.premio }; aviso = `Você ganhou ₽ ${origem.premio}!` }
    if (origem.tipo === 'lider') {
      const { lider } = origem, premio = premioDe(lider)
      jogo = { ...jogo, dinheiro: jogo.dinheiro + premio }
      if (INSIGNIAS.includes(lider.id)) {
        if (!jogo.insignias.includes(lider.id)) jogo = { ...jogo, insignias: [...jogo.insignias, lider.id], bolsa: lider.id === 'giovanni' ? { ...jogo.bolsa, mestra: (jogo.bolsa.mestra ?? 0) + 1 } : jogo.bolsa }
        aviso = `${lider.nome}: ${lider.vencido} Você ganhou a Insígnia ${lider.insignia} e ₽ ${premio}!`
      } else if (lider.id === 'campeao') {
        jogo = { ...jogo, campeao: true, liga: 0 }
        aviso = `${lider.nome}: ${lider.vencido} Você ganhou ₽ ${premio}. A balsa para a Ilha das Lendas está liberada, no fim da estrada!`
      } else {
        jogo = { ...jogo, liga: jogo.liga + 1 }
        aviso = `${lider.nome}: ${lider.vencido} Você ganhou ₽ ${premio}.`
      }
    }
  }
  return { jogo, aviso }
}

/** O que falta decidir depois da batalha: golpes novos e evoluções. */
export type Pendencia = { tipo: 'aprender'; uid: string; golpe: number } | { tipo: 'evoluir'; uid: string; para: number }
export function pendencias(b: Batalha): Pendencia[] {
  return [
    ...b.aprender.map((x) => ({ tipo: 'aprender' as const, ...x })),
    ...b.lados[0].time.filter((l) => b.subiram.includes(l.uid) && l.hp > 0).flatMap((l) => { const para = evolucaoPronta(l); return para ? [{ tipo: 'evoluir' as const, uid: l.uid, para }] : [] }),
  ]
}
const troca = (j: Jogo, uid: string, f: (l: Lutador) => Lutador): Jogo => ({ ...j, time: j.time.map((l) => (l.uid === uid ? f(l) : l)) })

/** Aprende no lugar de `posicao`; sem posição, usa um espaço livre. */
export const aprender = (j: Jogo, uid: string, id: number, posicao: number | null) => troca(j, uid, (l) => {
  if (l.golpes.some((g) => g.id === id)) return l
  const novo = { id, pp: golpe(id).pp }
  if (posicao === null) return l.golpes.length < 4 ? { ...l, golpes: [...l.golpes, novo] } : l
  return { ...l, golpes: l.golpes.map((g, i) => (i === posicao ? novo : g)) }
})
export function evoluirNoTime(j: Jogo, uid: string, para: number): { jogo: Jogo; mais: Pendencia[] } {
  let jogo = pegar(troca(j, uid, (l) => evoluir(l, para)), para)
  const mais: Pendencia[] = []
  const l = jogo.time.find((x) => x.uid === uid)!
  for (const g of golpesNovos(para, l.nivel)) {
    const agora = jogo.time.find((x) => x.uid === uid)!
    if (agora.golpes.some((x) => x.id === g)) continue
    if (agora.golpes.length < 4) jogo = aprender(jogo, uid, g, null)
    else mais.push({ tipo: 'aprender', uid, golpe: g })
  }
  return { jogo, mais }
}

/* ---------- Centro, loja e bolsa ---------- */
export const curarTime = (j: Jogo): Jogo => ({ ...j, time: j.time.map(curar), abrigo: j.area })
export const aVenda = (j: Jogo) => (Object.keys(ITENS) as Item[]).filter((i) => ITENS[i].preco > 0 && ITENS[i].insignias <= j.insignias.length)
export function comprar(j: Jogo, item: Item, n: number): Jogo {
  const total = ITENS[item].preco * n
  if (n < 1 || !Number.isInteger(n) || total > j.dinheiro || !aVenda(j).includes(item)) return j
  return { ...j, dinheiro: j.dinheiro - total, bolsa: { ...j.bolsa, [item]: (j.bolsa[item] ?? 0) + n } }
}
export function gastar(b: Bolsa, item: Item): Bolsa {
  const n = (b[item] ?? 0) - 1
  const nova = { ...b }
  if (n > 0) nova[item] = n
  else delete nova[item]
  return nova
}
export const evoluiComPedra = (l: Lutador, pedra: Pedra) => especie(l.especie).evolui?.find((v) => v.pedra === pedra)?.para
export function usarNoTime(j: Jogo, item: Item, uid: string): { jogo: Jogo; pendente?: Pendencia } | null {
  const l = j.time.find((x) => x.uid === uid)
  if (!l || !j.bolsa[item]) return null
  const { pedra } = ITENS[item]
  if (pedra) {
    const para = evoluiComPedra(l, pedra)
    return para ? { jogo: { ...j, bolsa: gastar(j.bolsa, item) }, pendente: { tipo: 'evoluir', uid, para } } : null
  }
  const novo = aplicarItem(l, item)
  return novo ? { jogo: { ...troca(j, uid, () => novo), bolsa: gastar(j.bolsa, item) } } : null
}
export function guardar(j: Jogo, uid: string): Jogo {
  const l = j.time.find((x) => x.uid === uid)
  if (!l || !j.time.some((x) => x.uid !== uid && x.hp > 0)) return j
  return { ...j, time: j.time.filter((x) => x.uid !== uid), caixa: [...j.caixa, curar(l)] }
}
export function retirar(j: Jogo, uid: string): Jogo {
  const l = j.caixa.find((x) => x.uid === uid)
  return l && j.time.length < 6 ? { ...j, time: [...j.time, l], caixa: j.caixa.filter((x) => x.uid !== uid) } : j
}
export function paraFrente(j: Jogo, uid: string): Jogo {
  const l = j.time.find((x) => x.uid === uid)
  return l ? { ...j, time: [l, ...j.time.filter((x) => x.uid !== uid)] } : j
}
export const vivo = (j: Jogo) => j.time.some((l) => l.hp > 0)
export const cheioDeVida = (l: Lutador) => l.hp === vidaMax(l) && !l.status
