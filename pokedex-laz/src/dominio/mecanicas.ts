import { FORMAS, TIPOS, especie, golpe, type Estagio, type Forma, type Golpe, type Tipo } from './dados'
import { machuca, podeAprender, type Membro } from './lutador'
import type { Sorte } from './sorte'

/**
 * Mecânicas especiais. Cada Pokémon leva no máximo uma e usa uma vez por partida;
 * o time leva no máximo uma de cada tipo.
 */
export type Mec = { t: 'mega'; forma: number } | { t: 'dina'; giga?: true } | { t: 'tera'; tipo: Tipo } | { t: 'z' }
export type TipoMec = Mec['t']
export const MECS: TipoMec[] = ['mega', 'dina', 'tera', 'z']
export const NOME_MEC: Record<TipoMec, string> = { mega: 'Mega Evolução', dina: 'Dynamax', tera: 'Terastal', z: 'Golpe Z' }
export const SOBRE_MEC: Record<TipoMec, string> = {
  mega: 'Muda de forma até o fim da batalha, com atributos maiores e, às vezes, outro tipo.',
  dina: 'Dobra a vida por 3 turnos e troca os golpes por golpes Max.',
  tera: 'Muda para o tipo que você escolher até o fim da batalha. Golpes desse tipo ficam mais fortes.',
  z: 'Transforma um golpe de ataque em um golpe muito forte, uma única vez.',
}
export const nomeMec = (m: Mec) => (m.t === 'mega' ? especie(m.forma).nome : m.t === 'dina' ? (m.giga ? 'Gigantamax' : 'Dynamax') : NOME_MEC[m.t])

const DE = new Map<number, Forma[]>()
for (const f of FORMAS) DE.set(f.de, [...(DE.get(f.de) ?? []), f])
export const megasDe = (id: number) => (DE.get(id) ?? []).filter((f) => f.mec === 'mega')
export const gigaDe = (id: number) => (DE.get(id) ?? []).find((f) => f.mec === 'giga')
/** Nos jogos, estes três não podem usar Dynamax. */
const SEM_DINA = new Set([888, 889, 890])
export const podeDina = (id: number) => !SEM_DINA.has(id)
const podeZ = (golpes: number[]) => golpes.some(podeVirarZ)
export const podeVirarZ = (g: number) => machuca(g) && golpe(g).esp !== 'transformar'

/** Imagem que vai aparecer quando o poder for usado */
export const formaDoMec = (id: number, m?: Mec) => (m?.t === 'mega' ? m.forma : m?.t === 'dina' && m.giga ? gigaDe(id)?.id : undefined)

/** Serve para o time salvo e para o que chega do outro jogador. */
export function mecValida(id: number, m: unknown, golpes: number[] = podeAprender(id)): m is Mec {
  const x = m as Mec
  if (!x || typeof x !== 'object') return false
  switch (x.t) {
    case 'mega': return megasDe(id).some((f) => f.id === x.forma)
    case 'dina': return podeDina(id) && (x.giga === undefined || (x.giga === true && !!gigaDe(id)))
    case 'tera': return TIPOS.includes(x.tipo)
    case 'z': return podeZ(golpes)
    default: return false
  }
}
export function semRepetir(membros: Membro[]) {
  const t = membros.flatMap((m) => (m.mec ? [m.mec.t] : []))
  return new Set(t).size === t.length
}
/** Dá uma mecânica a este Pokémon; se outro do time tinha a mesma, ele perde. */
export const darMec = (membros: Membro[], id: number, mec: Mec | undefined): Membro[] => membros.map((m) => {
  if (m.id === id) return { id: m.id, golpes: m.golpes, ...(mec && { mec }) }
  return mec && m.mec?.t === mec.t ? { id: m.id, golpes: m.golpes } : m
})
/** Reparte as quatro mecânicas entre quem aproveita melhor cada uma. Com `sorte`, a ordem varia: é o time do computador. */
export function distribuir(membros: Membro[], sorte?: Sorte): Membro[] {
  let r = membros.map((m): Membro => ({ id: m.id, golpes: m.golpes }))
  const livres = () => r.filter((m) => !m.mec)
  const da = (m: Membro | undefined, mec: (m: Membro) => Mec) => { if (m) r = darMec(r, m.id, mec(m)) }
  const passos = [
    () => da(livres().find((m) => megasDe(m.id).length), (m) => ({ t: 'mega', forma: megasDe(m.id)[0]!.id })),
    () => { const giga = livres().find((m) => gigaDe(m.id)); da(giga ?? livres().find((m) => podeDina(m.id)), () => (giga ? { t: 'dina', giga: true } : { t: 'dina' })) },
    () => da(livres()[0], (m) => ({ t: 'tera', tipo: golpe(m.golpes.find(machuca) ?? m.golpes[0]!).tipo })),
    () => da(livres().find((m) => podeZ(m.golpes)), () => ({ t: 'z' })),
  ]
  if (sorte) { const de = Math.floor(sorte() * passos.length); passos.push(...passos.splice(0, de)) }
  passos.forEach((f) => f())
  return r
}

/* ---------- Golpes transformados ---------- */
const NOME_Z: Record<Tipo, string> = {
  normal: 'Breakneck Blitz', fighting: 'All-Out Pummeling', flying: 'Supersonic Skystrike', poison: 'Acid Downpour', ground: 'Tectonic Rage', rock: 'Continental Crush', bug: 'Savage Spin-Out', ghost: 'Never-Ending Nightmare', steel: 'Corkscrew Crash',
  fire: 'Inferno Overdrive', water: 'Hydro Vortex', grass: 'Bloom Doom', electric: 'Gigavolt Havoc', psychic: 'Shattered Psyche', ice: 'Subzero Slammer', dragon: 'Devastating Drake', dark: 'Black Hole Eclipse', fairy: 'Twinkle Tackle',
}
/** Nome e efeito: atributo que muda, e se é o de quem usa */
const MAX: Record<Tipo, [string, [Estagio, number]?, boolean?]> = {
  normal: ['Max Strike', ['vel', -1]], fighting: ['Max Knuckle', ['atq', 1], true], flying: ['Max Airstream', ['vel', 1], true], poison: ['Max Ooze', ['eatq', 1], true], ground: ['Max Quake', ['edef', 1], true], rock: ['Max Rockfall'], bug: ['Max Flutterby', ['eatq', -1]],
  ghost: ['Max Phantasm', ['def', -1]], steel: ['Max Steelspike', ['def', 1], true], fire: ['Max Flare'], water: ['Max Geyser'], grass: ['Max Overgrowth'], electric: ['Max Lightning'], psychic: ['Max Mindstorm'], ice: ['Max Hailstorm'], dragon: ['Max Wyrmwind', ['atq', -1]], dark: ['Max Darkness', ['edef', -1]], fairy: ['Max Starfall'],
}
/** Golpe exclusivo de cada Gigantamax: troca o golpe Max do mesmo tipo. */
const GMAX: Record<number, [Tipo, string, Partial<Golpe>]> = {
  3: ['grass', 'G-Max Vine Lash', { gmax: 'residuo' }], 6: ['fire', 'G-Max Wildfire', { gmax: 'residuo' }], 9: ['water', 'G-Max Cannonade', { gmax: 'residuo' }], 12: ['bug', 'G-Max Befuddle', { gmax: 'sorteia' }], 25: ['electric', 'G-Max Volt Crash', { status: 'par' }], 52: ['normal', 'G-Max Gold Rush', { status: 'confuso' }],
  68: ['fighting', 'G-Max Chi Strike', { gmax: 'foco' }], 94: ['ghost', 'G-Max Terror', { status: 'preso' }], 99: ['water', 'G-Max Foam Burst', { altera: [['vel', -2]] }], 131: ['ice', 'G-Max Resonance', { gmax: 'telas' }], 133: ['normal', 'G-Max Cuddle', { status: 'confuso' }], 143: ['normal', 'G-Max Replenish', { gmax: 'cura' }],
  569: ['poison', 'G-Max Malodor', { status: 'ven' }], 809: ['steel', 'G-Max Meltdown', {}], 812: ['grass', 'G-Max Drum Solo', { poder: 160 }], 815: ['fire', 'G-Max Fireball', { poder: 160 }], 818: ['water', 'G-Max Hydrosnipe', { poder: 160 }], 823: ['flying', 'G-Max Wind Rage', { gmax: 'varre' }], 826: ['psychic', 'G-Max Gravitas', {}],
  834: ['water', 'G-Max Stonesurge', {}], 839: ['rock', 'G-Max Volcalith', { gmax: 'residuo' }], 841: ['grass', 'G-Max Tartness', { altera: [['eva', -1]] }], 842: ['grass', 'G-Max Sweetness', { gmax: 'limpa' }], 844: ['ground', 'G-Max Sandblast', { status: 'preso' }], 849: ['electric', 'G-Max Stun Shock', { status: 'par' }], 851: ['fire', 'G-Max Centiferno', { status: 'preso' }],
  858: ['fairy', 'G-Max Smite', { status: 'confuso' }], 861: ['dark', 'G-Max Snooze', { status: 'son', chance: 50 }], 869: ['fairy', 'G-Max Finale', { gmax: 'cura' }], 879: ['steel', 'G-Max Steelsurge', {}], 884: ['dragon', 'G-Max Depletion', {}], 892: ['dark', 'G-Max One Blow', {}],
}
/** Força de referência: conta as vezes que acerta e dá um valor médio a quem não tem força fixa. */
const forca = (g: Golpe) => (g.poder ? g.poder * (g.vezes ? (g.vezes[0] + g.vezes[1]) / 2 : 1) : 75)
const faixa = (p: number, tabela: [number, number][]) => tabela.find(([ate]) => p <= ate)![1]

export function golpeZ(g: Golpe): Golpe {
  return { nome: NOME_Z[g.tipo], tipo: g.tipo, fis: g.fis, pp: g.pp, precisao: null, especial: 'z', poder: faixa(forca(g), [[55, 100], [65, 120], [75, 140], [85, 160], [95, 175], [100, 180], [110, 185], [125, 190], [130, 195], [Infinity, 200]]) }
}
export function golpeMax(g: Golpe, ataca: boolean, giga: number | null): Golpe {
  if (!ataca) return { nome: 'Max Guard', tipo: 'normal', poder: null, pp: g.pp, precisao: null, prioridade: 4, esp: 'proteger', especial: 'max' }
  const fraco = g.tipo === 'fighting' || g.tipo === 'poison', p = forca(g)
  const poder = fraco ? faixa(p, [[40, 70], [50, 75], [60, 80], [70, 85], [100, 90], [140, 95], [Infinity, 100]]) : faixa(p, [[40, 90], [50, 100], [60, 110], [70, 120], [100, 130], [140, 140], [Infinity, 150]])
  const comum = { tipo: g.tipo, fis: g.fis, pp: g.pp, precisao: null, especial: 'max' as const, poder }
  const proprio = giga ? GMAX[giga] : undefined
  if (proprio?.[0] === g.tipo) return { ...comum, nome: proprio[1], ...proprio[2] }
  const [nome, muda, eu] = MAX[g.tipo]
  return { ...comum, nome, ...(muda && { altera: [muda], proprio: eu }) }
}
