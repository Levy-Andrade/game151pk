/** Áreas da jornada. O desenho é feito por blocos: [coluna, linha, largura, altura]. */
export const LARGURA = 26
export const ALTURA = 16
/** Linha por onde se entra e se sai de cada área */
export const ESTRADA = 8

export type Piso = 'chao' | 'trilha' | 'grama' | 'agua' | 'arvore' | 'pedra' | 'flor' | 'centro' | 'ginasio' | 'porta-centro' | 'porta-ginasio'
type Bloco = [number, number, number, number]
export type Encontro = [especie: number, peso: number]
export interface Treinador { id: string; nome: string; x: number; y: number; olha: Direcao; fala: string; time: [number, number][]; premio: number }
export type Direcao = 'cima' | 'baixo' | 'esquerda' | 'direita'
export interface Area {
  id: string
  nome: string
  niveis: [number, number]
  grama: Encontro[]
  agua: Encontro[]
  blocos: { grama?: Bloco[]; agua?: Bloco[]; arvore?: Bloco[]; pedra?: Bloco[]; flor?: Bloco[] }
  centro?: [number, number]
  ginasio?: [number, number]
  lider?: string
  treinadores: Treinador[]
  /** Encontro único: some depois de capturado ou derrotado */
  lendarios?: { especie: number; nivel: number; x: number; y: number }[]
}

const t = (id: string, nome: string, x: number, y: number, olha: Direcao, fala: string, premio: number, time: [number, number][]): Treinador => ({ id, nome, x, y, olha, fala, premio, time })

export const AREAS: Area[] = [
  {
    id: 'pallet', nome: 'Pallet', niveis: [2, 5], centro: [3, 3],
    grama: [[16, 30], [19, 30], [10, 12], [13, 12], [21, 12], [29, 6], [32, 6]], agua: [[129, 1]],
    blocos: { grama: [[13, 2, 5, 5], [18, 10, 6, 4], [10, 11, 4, 3]], agua: [[2, 11, 6, 3]], arvore: [[9, 2, 2, 5], [20, 2, 4, 3], [15, 10, 2, 4]], flor: [[3, 6, 1, 1], [7, 6, 1, 1], [8, 10, 1, 2]] },
    treinadores: [t('pallet-1', 'Joaquim, o iniciante', 19, 7, 'baixo', 'Acabei de ganhar meu primeiro Pokémon. Vamos testar?', 120, [[19, 4]])],
  },
  {
    id: 'pewter', nome: 'Pewter', niveis: [5, 9], centro: [3, 3], ginasio: [19, 3], lider: 'brock',
    grama: [[10, 15], [11, 8], [13, 15], [14, 8], [25, 12], [29, 10], [32, 10], [39, 8], [56, 12]], agua: [[129, 5], [118, 2], [60, 2]],
    blocos: { grama: [[9, 2, 8, 5], [2, 10, 5, 4], [13, 11, 7, 3]], agua: [[21, 11, 3, 3]], arvore: [[8, 11, 4, 3]], pedra: [[25, 4, 1, 2], [17, 2, 1, 3]], flor: [[8, 5, 1, 2]] },
    treinadores: [
      t('pewter-1', 'Bia, a caçadora de insetos', 11, 7, 'baixo', 'Meus insetos são os mais fortes da floresta!', 180, [[10, 7], [13, 7], [11, 8]]),
      t('pewter-2', 'Davi, o campista', 21, 9, 'cima', 'Quer chegar ao Brock? Passe por mim primeiro!', 220, [[74, 9], [27, 9]]),
    ],
  },
  {
    id: 'cerulean', nome: 'Cerulean', niveis: [10, 16], centro: [18, 3], ginasio: [6, 3], lider: 'misty',
    grama: [[41, 14], [74, 12], [46, 10], [35, 5], [27, 10], [23, 10], [43, 12], [69, 12], [63, 8], [66, 9], [17, 6]], agua: [[118, 10], [54, 10], [98, 8], [60, 10], [129, 6]],
    blocos: { grama: [[2, 10, 7, 4], [13, 2, 4, 4], [18, 11, 6, 3]], agua: [[10, 10, 6, 4], [2, 2, 3, 4]], arvore: [[12, 2, 1, 4], [23, 2, 2, 4]], pedra: [[16, 11, 1, 2]], flor: [[17, 6, 1, 1], [22, 6, 1, 1]] },
    treinadores: [
      t('cerulean-1', 'Rui, o montanhista', 4, 7, 'baixo', 'Subi a montanha inteira com estes dois!', 420, [[74, 13], [66, 13]]),
      t('cerulean-2', 'Lia, a nadadora', 13, 9, 'cima', 'A água está ótima. Quer mergulhar?', 480, [[120, 15], [118, 15]]),
      t('cerulean-3', 'Caio, o andarilho', 22, 7, 'baixo', 'Vi um Abra por aqui. Pisquei e ele sumiu.', 480, [[63, 14], [16, 16], [19, 16]]),
    ],
  },
  {
    id: 'vermilion', nome: 'Vermilion', niveis: [16, 21], centro: [3, 3], ginasio: [18, 3], lider: 'surge',
    grama: [[52, 12], [96, 12], [50, 12], [81, 10], [100, 10], [83, 6], [17, 8], [20, 8], [48, 10], [58, 5], [37, 5]], agua: [[72, 12], [90, 10], [116, 10], [98, 8]],
    blocos: { grama: [[9, 2, 6, 4], [2, 10, 6, 2], [18, 10, 6, 2]], agua: [[1, 12, 24, 3]], arvore: [[16, 2, 1, 4], [10, 10, 2, 1], [14, 10, 2, 1]], flor: [[8, 5, 1, 1], [24, 5, 1, 1]] },
    treinadores: [
      t('vermilion-1', 'Nando, o marinheiro', 9, 9, 'cima', 'Atraquei ontem. Estava doido por uma batalha!', 700, [[66, 19], [72, 19]]),
      t('vermilion-2', 'Teca, a engenheira', 16, 7, 'baixo', 'Cuidado que isto aqui dá choque!', 740, [[81, 20], [100, 20]]),
      t('vermilion-3', 'Zeca, o malandro', 23, 9, 'cima', 'Passa a insígnia… Brincadeira. Batalha?', 760, [[52, 20], [96, 21]]),
    ],
  },
  {
    id: 'celadon', nome: 'Celadon', niveis: [22, 27], centro: [18, 3], ginasio: [3, 3], lider: 'erika',
    grama: [[37, 9], [58, 9], [133, 4], [48, 9], [92, 9], [104, 10], [84, 10], [63, 6], [44, 9], [70, 9], [1, 2], [4, 2], [7, 2]], agua: [[79, 10], [61, 10], [54, 8]],
    blocos: { grama: [[10, 2, 6, 5], [2, 11, 8, 3], [15, 10, 5, 4]], agua: [[21, 11, 3, 3]], arvore: [[11, 11, 3, 3], [23, 2, 2, 4], [9, 2, 1, 3]], flor: [[8, 3, 1, 3], [9, 6, 1, 1], [17, 6, 1, 1], [22, 6, 1, 1]] },
    treinadores: [
      t('celadon-1', 'Íris, a jardineira', 7, 9, 'cima', 'Pise com cuidado, plantei tudo isso ontem.', 1000, [[44, 25], [70, 25]]),
      t('celadon-2', 'Otto, o apostador', 14, 7, 'baixo', 'Aposto que você não passa daqui.', 1050, [[52, 25], [58, 26]]),
      t('celadon-3', 'Vó Cida, a médium', 22, 9, 'cima', 'Sinto… sinto uma batalha chegando!', 1100, [[92, 26], [93, 27]]),
    ],
  },
  {
    id: 'fuchsia', nome: 'Fuchsia', niveis: [28, 35], centro: [3, 3], ginasio: [19, 3], lider: 'koga',
    grama: [[102, 10], [111, 9], [113, 3], [115, 5], [128, 7], [123, 6], [127, 6], [108, 6], [114, 7], [77, 9], [49, 9], [47, 8]], agua: [[147, 4], [119, 10], [86, 8], [117, 6]],
    blocos: { grama: [[9, 2, 8, 5], [2, 10, 5, 4], [15, 10, 9, 2], [15, 12, 3, 2]], agua: [[8, 11, 5, 3], [20, 13, 4, 1]], arvore: [[18, 2, 1, 3], [25, 3, 1, 3]], pedra: [[13, 11, 1, 1]], flor: [[8, 6, 1, 1]] },
    treinadores: [
      t('fuchsia-1', 'Tomé, o guarda do safári', 6, 7, 'baixo', 'Não corra na grama alta. Ou corra, sei lá.', 1500, [[111, 33], [128, 33]]),
      t('fuchsia-2', 'Nara, a domadora', 13, 9, 'cima', 'Meus Pokémon já conhecem todos os truques.', 1600, [[24, 34], [49, 34], [115, 34]]),
      t('fuchsia-3', 'Kenji, o aprendiz', 20, 7, 'baixo', 'O mestre Koga não recebe qualquer um.', 1650, [[109, 34], [89, 36]]),
    ],
  },
  {
    id: 'saffron', nome: 'Saffron', niveis: [32, 38], centro: [18, 3], ginasio: [4, 3], lider: 'sabrina',
    grama: [[67, 10], [106, 5], [107, 5], [122, 6], [124, 6], [137, 5], [88, 10], [109, 10], [132, 7], [97, 9], [53, 9], [64, 6]], agua: [[73, 10], [80, 8], [120, 8]],
    blocos: { grama: [[11, 2, 6, 5], [2, 10, 6, 4], [17, 11, 7, 3]], agua: [[10, 11, 5, 3]], arvore: [[24, 3, 1, 3], [1, 2, 2, 3]], pedra: [[15, 12, 1, 2]], flor: [[10, 4, 1, 2], [22, 6, 2, 1]] },
    treinadores: [
      t('saffron-1', 'Mestre Goro, o carateca', 9, 7, 'baixo', 'Hiá! Meu dojô inteiro está olhando!', 1900, [[106, 37], [107, 37]]),
      t('saffron-2', 'Dra. Nise, a cientista', 16, 9, 'cima', 'Preciso de mais dados. Você serve.', 1950, [[137, 37], [82, 37], [89, 38]]),
      t('saffron-3', 'Elis, a vidente', 23, 9, 'cima', 'Eu sabia que você ia parar bem aqui.', 2000, [[97, 38], [122, 38]]),
    ],
  },
  {
    id: 'cinnabar', nome: 'Cinnabar', niveis: [36, 42], centro: [4, 4], ginasio: [18, 3], lider: 'blaine',
    grama: [[126, 8], [125, 8], [95, 9], [143, 4], [138, 5], [140, 5], [142, 4], [75, 9], [105, 9], [78, 9], [38, 4], [110, 8]], agua: [[131, 5], [87, 8], [121, 6], [117, 10], [99, 9]],
    blocos: { grama: [[11, 3, 5, 4], [4, 10, 7, 2], [15, 10, 7, 2]], agua: [[1, 1, 24, 1], [1, 13, 24, 2], [1, 2, 2, 5], [1, 10, 2, 3], [23, 10, 2, 3]], pedra: [[16, 3, 1, 2], [12, 11, 2, 1]], flor: [[9, 4, 1, 2]] },
    treinadores: [
      t('cinnabar-1', 'Ivo, o arqueólogo', 9, 7, 'baixo', 'Este fóssil aqui voltou a andar. Olha só!', 2400, [[139, 41], [141, 41]]),
      t('cinnabar-2', 'Brasa, a malabarista', 15, 9, 'cima', 'Não chegue perto, está quente!', 2450, [[126, 41], [78, 42]]),
      t('cinnabar-3', 'Seu Mar, o pescador', 21, 9, 'cima', 'O maior peixe que já pesquei quase me engoliu.', 2500, [[130, 42], [119, 41], [73, 42]]),
    ],
  },
  {
    id: 'viridian', nome: 'Viridian', niveis: [40, 46], centro: [3, 3], ginasio: [18, 3], lider: 'giovanni',
    grama: [[112, 8], [28, 9], [24, 9], [105, 8], [57, 10], [22, 9], [20, 9], [85, 8], [76, 3], [103, 4], [64, 6], [67, 7]], agua: [[130, 6], [55, 9], [62, 4], [148, 3]],
    blocos: { grama: [[9, 2, 7, 5], [2, 11, 9, 3], [19, 10, 5, 4]], agua: [[13, 11, 4, 3]], arvore: [[16, 2, 1, 4], [24, 3, 1, 3]], flor: [[8, 5, 1, 1], [8, 3, 1, 1]] },
    treinadores: [
      t('viridian-1', 'Recruta da Rocket', 6, 7, 'baixo', 'O chefe não quer visita!', 2900, [[24, 44], [110, 44], [20, 44]]),
      t('viridian-2', 'Executiva da Rocket', 14, 9, 'cima', 'Você já atrapalhou demais os nossos planos.', 3100, [[42, 45], [89, 45], [97, 46]]),
      t('viridian-3', 'Tônia, a veterana', 21, 7, 'baixo', 'Depois deste ginásio só tem a Liga. Está pronto?', 3200, [[34, 46], [59, 46]]),
    ],
  },
  {
    id: 'indigo', nome: 'Planalto Índigo', niveis: [46, 52], centro: [4, 3], ginasio: [18, 3], lider: 'liga',
    grama: [[67, 10], [75, 10], [95, 10], [105, 9], [42, 9], [57, 9], [148, 3], [82, 8], [101, 8], [78, 8]], agua: [[130, 8], [73, 8], [119, 8], [147, 5]],
    blocos: { grama: [[10, 2, 6, 5], [3, 11, 7, 3], [16, 10, 7, 3]], agua: [[11, 11, 3, 3]], pedra: [[2, 2, 1, 5], [24, 2, 1, 5], [14, 12, 1, 2], [17, 2, 1, 3]], flor: [[9, 6, 1, 1], [23, 6, 1, 1]] },
    treinadores: [
      t('indigo-1', 'Aldo, o ás', 8, 9, 'cima', 'Só os melhores chegam aqui. Quero ver se é o seu caso.', 3800, [[112, 50], [130, 50], [59, 50]]),
      t('indigo-2', 'Maia, a ás', 16, 7, 'baixo', 'Última parada antes da Liga. Respire fundo!', 4000, [[121, 51], [65, 51], [103, 51]]),
    ],
  },
  {
    id: 'lendas', nome: 'Ilha das Lendas', niveis: [50, 58], centro: [3, 3],
    grama: [[132, 8], [113, 8], [143, 5], [149, 2], [40, 9], [36, 9], [47, 8], [101, 8], [112, 8], [26, 6]], agua: [[131, 8], [130, 8], [91, 6], [148, 6]],
    blocos: { grama: [[9, 2, 4, 4], [9, 11, 5, 3], [16, 5, 3, 2]], agua: [[1, 1, 24, 1], [1, 14, 24, 1], [24, 2, 1, 12], [1, 11, 5, 3]], pedra: [[14, 2, 1, 4], [20, 2, 1, 4], [15, 11, 1, 3], [20, 11, 1, 3]], arvore: [[7, 11, 1, 3]], flor: [[8, 4, 1, 2], [17, 9, 1, 1], [21, 9, 1, 1]] },
    treinadores: [],
    lendarios: [{ especie: 144, nivel: 50, x: 17, y: 3 }, { especie: 145, nivel: 50, x: 22, y: 3 }, { especie: 146, nivel: 50, x: 18, y: 12 }, { especie: 151, nivel: 50, x: 11, y: 7 }, { especie: 150, nivel: 70, x: 22, y: 8 }],
  },
]
export const area = (id: string) => AREAS.find((a) => a.id === id) ?? AREAS[0]!
export const posicaoArea = (id: string) => AREAS.findIndex((a) => a.id === id)

/** Prédio de 5 por 3 com a porta no meio da parede de baixo. */
const porta = ([x, y]: [number, number]) => [x + 2, y + 2] as const

function montar(a: Area): Piso[][] {
  const m: Piso[][] = Array.from({ length: ALTURA }, () => Array<Piso>(LARGURA).fill('chao'))
  const pinta = (p: Piso, bs: Bloco[] = []) => bs.forEach(([x, y, w, h]) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (m[j]?.[i]) m[j]![i] = p })
  for (const p of ['grama', 'agua', 'arvore', 'pedra', 'flor'] as const) pinta(p, a.blocos[p])
  const i = AREAS.indexOf(a)
  pinta('arvore', [[0, 0, LARGURA, 1], [0, ALTURA - 1, LARGURA, 1], [0, 0, 1, ALTURA], [LARGURA - 1, 0, 1, ALTURA]])
  pinta('trilha', [[i > 0 ? 0 : 1, ESTRADA, LARGURA - (i > 0 ? 0 : 1) - (i < AREAS.length - 1 ? 0 : 1), 1]])
  for (const [tipo, lugar] of [['centro', a.centro], ['ginasio', a.ginasio]] as const) {
    if (!lugar) continue
    pinta(tipo, [[lugar[0], lugar[1], 5, 3]])
    const [px, py] = porta(lugar)
    m[py]![px] = `porta-${tipo}`
    pinta('trilha', [[px, py + 1, 1, ESTRADA - py - 1]])
  }
  return m
}
const prontos = new Map<string, Piso[][]>()
export function mapa(id: string): Piso[][] {
  const a = area(id)
  if (!prontos.has(a.id)) prontos.set(a.id, montar(a))
  return prontos.get(a.id)!
}
export const piso = (id: string, x: number, y: number): Piso => mapa(id)[y]?.[x] ?? 'arvore'
const ANDA = new Set<Piso>(['chao', 'trilha', 'grama', 'flor'])
export const livre = (p: Piso) => ANDA.has(p)
export const frente = (x: number, y: number, d: Direcao): [number, number] => (d === 'cima' ? [x, y - 1] : d === 'baixo' ? [x, y + 1] : d === 'esquerda' ? [x - 1, y] : [x + 1, y])
export const portaDoCentro = (a: Area) => { const [x, y] = porta(a.centro!); return [x, y + 1] as const }
export const portaDoGinasio = (a: Area) => { const [x, y] = porta(a.ginasio!); return [x, y + 1] as const }
