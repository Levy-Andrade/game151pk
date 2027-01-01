/**
 * Monta os dados do jogo a partir das tabelas públicas da PokéAPI.
 *   npm run dados
 *
 * Batalha não pode esperar dezenas de pedidos de rede, então as regras (atributos, golpes e
 * tipos) ficam salvas no projeto. Imagens, sons e a ficha de cada Pokémon continuam vindo da API.
 */
import { writeFile } from 'node:fs/promises'

const BASE = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv'
const TOTAL = 1025
/** Jogos de onde sai a lista de golpes: vale o mais novo em que o Pokémon aparece */
const JOGOS = [25, 27, 26, 20, 22, 21, 23, 18, 17, 16, 15, 14, 11]

async function tabela(nome) {
  const r = await fetch(`${BASE}/${nome}.csv`)
  if (!r.ok) throw new Error(`${nome}: ${r.status}`)
  const [cab, ...linhas] = (await r.text()).trim().split(/\r?\n/)
  const cols = cab.split(',')
  return linhas.map((l) => Object.fromEntries(l.split(',').map((v, i) => [cols[i], v])))
}
const n = (v) => (v === '' || v === undefined ? null : Number(v))
const conta = (id) => Number(id) <= TOTAL

const nomes = ['pokemon', 'pokemon_species', 'pokemon_types', 'pokemon_stats', 'pokemon_moves', 'pokemon_evolution', 'pokemon_abilities', 'abilities', 'items',
  'moves', 'move_names', 'move_meta', 'move_meta_stat_changes', 'types', 'type_efficacy', 'pokemon_species_names']
const t = Object.fromEntries(await Promise.all(nomes.map(async (x) => [x, await tabela(x)])))
const grupo = (lista, campo) => { const m = new Map(); for (const x of lista) { if (!m.has(x[campo])) m.set(x[campo], []); m.get(x[campo]).push(x) } return m }

const tipo = Object.fromEntries(t.types.map((x) => [x.id, x.identifier]))
const existe = (id) => Number(id) <= 18
const tipos = {}
for (const x of t.type_efficacy) if (existe(x.damage_type_id) && existe(x.target_type_id)) { const a = (tipos[tipo[x.damage_type_id]] ??= {}); if (x.damage_factor !== '100') a[tipo[x.target_type_id]] = Number(x.damage_factor) / 100 }

const meta = Object.fromEntries(t.move_meta.map((x) => [x.move_id, x]))
const nomeGolpe = Object.fromEntries(t.move_names.filter((x) => x.local_language_id === '9').map((x) => [x.move_id, x.name]))
const ailment = { 1: 'par', 2: 'son', 3: 'con', 4: 'que', 5: 'ven', 6: 'confuso', 8: 'preso', 18: 'semente' }
const atributo = { 2: 'atq', 3: 'def', 4: 'eatq', 5: 'edef', 6: 'vel', 7: 'pre', 8: 'eva' }
/* Efeitos escritos à mão no motor de batalha */
const especiais = {}
const marca = (esp, lista) => lista.split(' ').forEach((x) => { especiais[x] = esp })
marca('recarrega', 'hyper-beam giga-impact blast-burn hydro-cannon frenzy-plant rock-wrecker roar-of-time prismatic-laser eternabeam meteor-assault')
marca('carrega', 'solar-beam solar-blade skull-bash razor-wind sky-attack freeze-shock ice-burn meteor-beam electro-shot geomancy')
marca('some', 'dig fly bounce dive phantom-force shadow-force')
marca('explode', 'explosion self-destruct misty-explosion')
marca('sacrificio', 'steel-beam mind-blown chloroblast')
marca('nivel', 'seismic-toss night-shade')
marca('metade', 'super-fang natures-madness ruination')
marca('peso', 'low-kick grass-knot')
marca('massa', 'heavy-slam heat-crash')
marca('desespero', 'flail reversal')
marca('cheio', 'eruption water-spout dragon-energy')
marca('proteger', 'protect detect kings-shield spiky-shield baneful-bunker obstruct silk-trap burning-bulwark')
marca('tropeca', 'jump-kick high-jump-kick axe-kick supercell-slam')
marca('furia', 'thrash petal-dance outrage raging-fury')
marca('surpresa', 'sucker-punch thunderclap')
marca('primeira', 'fake-out first-impression')
marca('acumula', 'stored-power power-trip')
marca('castiga', 'hex infernal-parade')
marca('psico', 'psyshock psystrike secret-sword')
marca('grave', 'toxic poison-fang malignant-chain')
Object.assign(especiais, {
  'sonic-boom': 'fixo20', 'dragon-rage': 'fixo40', 'false-swipe': 'poupa', 'hold-back': 'poupa', 'dream-eater': 'sonho', magnitude: 'magnitude', haze: 'neblina', reflect: 'refletir', 'light-screen': 'luz',
  rest: 'descansar', splash: 'nada', metronome: 'metronomo', transform: 'transformar', 'focus-energy': 'foco', 'belly-drum': 'tambor', 'electro-ball': 'bola', 'gyro-ball': 'giro',
  facade: 'fachada', venoshock: 'veneno', 'body-press': 'corpo', 'foul-play': 'trapaca', 'freeze-dry': 'seca', 'hard-press': 'aperta', 'crush-grip': 'aperta', 'wring-out': 'aperta', comeuppance: 'devolve', counter: 'revida', 'mirror-coat': 'espelha', 'metal-burst': 'devolve',
})
/* Dependem de algo que o jogo não tem (clima, itens, dupla) ou mudariam demais a batalha */
const semSuporte = new Set(`endeavor spit-up snore uproar future-sight doom-desire beat-up focus-punch nightmare perish-song yawn ingrain foresight odor-sleuth swallow swagger flatter last-resort belch
  synchronoise burn-up double-shock steel-roller poltergeist sky-drop heal-pulse floral-healing purify acupressure aromatic-mist coaching flower-shield rototiller gear-up magnetic-flux helping-hand
  toxic-thread venom-drench captivate dream-eater-all struggle`.split(/\s+/))
/* A PokéAPI ainda não detalha o efeito dos golpes mais novos: completados à mão */
const eu = (x, chanceAltera = 100) => ({ altera: x, proprio: true, chanceAltera })
const ele = (x, chanceAltera = 100) => ({ altera: x, chanceAltera })
const manual = {
  'tera-blast': {}, 'temper-flare': {}, 'ice-spinner': {}, 'alluring-voice': {}, 'psychic-noise': {}, 'rage-fist': {}, 'supercell-slam': {}, 'raging-bull': {}, 'hyper-drill': {}, 'raging-fury': {}, 'last-respects': {}, 'order-up': {},
  'jet-punch': {}, 'kowtow-cleave': {}, 'glaive-rush': {}, 'collision-course': {}, 'electro-drift': {}, 'hydro-steam': {}, psyblade: {}, 'fickle-beam': {}, 'mighty-cleave': {}, 'tera-starstorm': {}, thunderclap: {}, 'silk-trap': {}, 'burning-bulwark': {},
  ruination: { poder: null }, comeuppance: { poder: null }, 'hard-press': { poder: null }, 'gigaton-hammer': { esp: 'recarrega' }, 'salt-cure': { status: 'preso', chance: 100 },
  trailblaze: eu([['vel', 1]]), 'torch-song': eu([['eatq', 1]]), 'aqua-step': eu([['vel', 1]]), 'mystical-power': eu([['eatq', 1]]), 'psyshield-bash': eu([['def', 1]]), 'electro-shot': eu([['eatq', 1]]), 'tidy-up': eu([['atq', 1], ['vel', 1]]), 'take-heart': eu([['eatq', 1], ['edef', 1]]),
  'headlong-rush': eu([['def', -1], ['edef', -1]]), 'armor-cannon': eu([['def', -1], ['edef', -1]]), 'spin-out': eu([['vel', -2]]), 'make-it-rain': eu([['eatq', -1]]), 'shell-smash': { poder: null, ...eu([['atq', 2], ['eatq', 2], ['vel', 2], ['def', -1], ['edef', -1]]) },
  'chilling-water': ele([['atq', -1]]), pounce: ele([['vel', -1]]), 'lumina-crash': ele([['edef', -2]]), 'syrup-bomb': ele([['vel', -1]]), 'springtide-storm': ele([['atq', -1]], 30), 'bleakwind-storm': ele([['vel', -1]], 30), 'spicy-extract': null,
  'wildbolt-storm': { status: 'par', chance: 20 }, 'sandsear-storm': { status: 'que', chance: 20 }, 'dire-claw': { status: 'ven', chance: 50 }, 'barb-barrage': { status: 'ven', chance: 50 }, 'mortal-spin': { status: 'ven', chance: 100 }, 'malignant-chain': { status: 'ven', chance: 50 }, 'axe-kick': { status: 'confuso', chance: 30 },
  'matcha-gotcha': { dreno: 50, status: 'que', chance: 20 }, 'bitter-blade': { dreno: 50 }, 'wave-crash': { dreno: -33 }, 'lunar-blessing': { poder: null, cura: 25 }, 'jungle-healing': { poder: null, cura: 25 },
  'aqua-cutter': { critico: 1 }, 'ivy-cudgel': { critico: 1 }, 'stone-axe': {}, 'flower-trick': { critico: 3 }, 'twin-beam': { vezes: [2, 2] }, 'tachyon-cutter': { vezes: [2, 2] }, 'triple-dive': { vezes: [3, 3] }, 'population-bomb': { vezes: [1, 10] },
}
const ALVO_PROPRIO = new Set(['4', '7', '13'])
const guardados = new Map()
function golpe(id) {
  if (!guardados.has(id)) guardados.set(id, ler(id))
  return guardados.get(id)
}
const altera = grupo(t.move_meta_stat_changes, 'move_id')
const porId = new Map(t.moves.map((x) => [x.id, x]))
function ler(id) {
  const m = porId.get(id), k = meta[id], nome = m.identifier
  if (manual[nome]) return { nome: nomeGolpe[id], tipo: tipo[m.type_id], poder: n(m.power), pp: n(m.pp), precisao: n(m.accuracy), fis: m.damage_class_id === '2' || undefined, prioridade: Number(m.priority) || undefined, esp: especiais[nome], ...(Number(m.power) ? {} : { poder: null }), ...manual[nome] }
  if (!k || semSuporte.has(nome) || ['3', '5', '12', '14', '15'].includes(m.target_id) && m.damage_class_id === '1' && !especiais[nome]) return null
  const cat = Number(k.meta_category_id), esp = especiais[nome]
  if (cat === 9 || (!esp && [10, 11, 12, 13].includes(cat))) return null
  const poder = nome === 'acrobatics' ? 110 : n(m.power)
  const muda = (altera.get(id) ?? []).map((x) => [atributo[x.stat_id], Number(x.change)])
  const proprio = ALVO_PROPRIO.has(m.target_id) || cat === 7
  const cura = Number(k.healing) > 0 && ALVO_PROPRIO.has(m.target_id) ? Number(k.healing) : undefined
  if (!poder && !esp && !muda.length && !ailment[k.meta_ailment_id] && !cura) return null
  return {
    nome: nomeGolpe[id], tipo: tipo[m.type_id], poder, pp: n(m.pp), precisao: n(m.accuracy), fis: m.damage_class_id === '2' || undefined, prioridade: Number(m.priority) || undefined, esp,
    status: ailment[k.meta_ailment_id], chance: Number(k.ailment_chance) || undefined, recuo: Number(k.flinch_chance) || undefined,
    altera: muda.length ? muda : undefined, proprio: (muda.length && proprio) || undefined, chanceAltera: Number(k.stat_chance) || undefined,
    dreno: Number(k.drain) || undefined, cura, critico: Number(k.crit_rate) || undefined, vezes: n(k.min_hits) ? [Number(k.min_hits), Number(k.max_hits)] : undefined,
  }
}

/* Espécies */
const item = Object.fromEntries(t.items.map((x) => [x.id, x.identifier.split('-').map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ')]))
const nomeEspecie = new Map(t.pokemon_species_names.filter((x) => x.local_language_id === '9').map((x) => [x.pokemon_species_id, x.name]))
const especie = new Map(t.pokemon_species.map((x) => [x.id, x]))
const evolucao = {}
const vistas = new Set()
for (const x of [...t.pokemon_evolution].sort((a, b) => Number(!!a.region_id) - Number(!!b.region_id))) {
  const de = especie.get(x.evolved_species_id)?.evolves_from_species_id
  if (!de || vistas.has(x.evolved_species_id)) continue
  vistas.add(x.evolved_species_id)
  const g = x.evolution_trigger_id
  const como = x.minimum_level ? `nível ${x.minimum_level}` : x.trigger_item_id ? item[x.trigger_item_id] : g === '2' ? 'troca' : x.minimum_happiness ? 'amizade' : x.known_move_id ? `sabendo ${nomeGolpe[x.known_move_id]}` : 'ver abaixo'
  ;(evolucao[de] ??= []).push({ para: Number(x.evolved_species_id), como })
}
for (const s of t.pokemon_species) if (s.evolves_from_species_id && !vistas.has(s.id)) (evolucao[s.evolves_from_species_id] ??= []).push({ para: Number(s.id), como: 'ver abaixo' })

const habilidade = Object.fromEntries(t.abilities.map((x) => [x.identifier, x.id]))
const tem = (nome) => new Set(t.pokemon_abilities.filter((x) => x.ability_id === habilidade[nome] && x.slot === '1').map((x) => x.pokemon_id))
const flutua = tem('levitate'), guarda = tem('wonder-guard')
const tiposDe = grupo(t.pokemon_types, 'pokemon_id'), statsDe = grupo(t.pokemon_stats, 'pokemon_id')
const jogos = new Set(JOGOS.map(String))
const movDe = grupo(t.pokemon_moves.filter((x) => conta(x.pokemon_id) && jogos.has(x.version_group_id)), 'pokemon_id')
const usados = new Set()
const especies = t.pokemon.filter((p) => conta(p.id)).map((p) => {
  const s = especie.get(p.species_id), todos = movDe.get(p.id) ?? []
  const jogo = JOGOS.find((v) => todos.some((x) => x.version_group_id === String(v) && x.pokemon_move_method_id === '1'))
  const mov = todos.filter((x) => x.version_group_id === String(jogo) && golpe(x.move_id))
  const nivel = new Map()
  for (const x of mov.filter((y) => y.pokemon_move_method_id === '1')) nivel.set(x.move_id, Math.min(nivel.get(x.move_id) ?? 999, Number(x.level)))
  const aprende = [...nivel].map(([id, n]) => [n, Number(id)]).sort((a, b) => a[0] - b[0])
  const mt = [...new Set(mov.filter((x) => x.pokemon_move_method_id === '4' && !nivel.has(x.move_id)).map((x) => Number(x.move_id)))]
  for (const id of [...aprende.map(([, g]) => g), ...mt]) usados.add(id)
  return {
    id: Number(p.id), nome: nomeEspecie.get(p.species_id), tipos: tiposDe.get(p.id).sort((a, b) => a.slot - b.slot).map((x) => tipo[x.type_id]),
    base: statsDe.get(p.id).sort((a, b) => a.stat_id - b.stat_id).map((x) => Number(x.base_stat)), ger: Number(s.generation_id), peso: Number(p.weight) / 10, altura: Number(p.height) / 10,
    raro: s.is_legendary === '1' ? 'lendário' : s.is_mythical === '1' ? 'mítico' : undefined, flutua: flutua.has(p.id) || undefined, guarda: guarda.has(p.id) || undefined, aprende, mt, evolui: evolucao[p.species_id],
  }
})
usados.add(33) // Tackle: reserva de quem não aprende nenhum ataque
const golpes = Object.fromEntries([...usados].sort((a, b) => a - b).map((id) => [id, golpe(String(id))]))

/* Megas e Gigantamax: só as que partem da forma comum */
const FORA = /floette|zygarde|female|original|droopy|stretchy|low-key|rapid-strike/
const formas = t.pokemon.filter((p) => Number(p.id) > 10000 && /-(mega|primal|gmax)/.test(p.identifier) && !FORA.test(p.identifier) && statsDe.has(p.id) && tiposDe.has(p.id)).map((p) => {
  const n = nomeEspecie.get(p.species_id), letra = /-mega-([xyz])$/.exec(p.identifier)?.[1]?.toUpperCase()
  const giga = p.identifier.endsWith('-gmax')
  return {
    id: Number(p.id), de: Number(p.species_id), mec: giga ? 'giga' : 'mega', nome: giga ? `${n} Gigantamax` : p.identifier.endsWith('-primal') ? `${n} Primitivo` : `Mega ${n}${letra ? ` ${letra}` : ''}`,
    tipos: tiposDe.get(p.id).sort((a, b) => a.slot - b.slot).map((x) => tipo[x.type_id]), base: statsDe.get(p.id).sort((a, b) => a.stat_id - b.stat_id).map((x) => Number(x.base_stat)), peso: Number(p.weight) / 10, flutua: flutua.has(p.id) || undefined,
  }
})
await writeFile('src/dados/formas.json', `[\n${formas.map((e) => JSON.stringify(e)).join(',\n')}\n]\n`)
const linha = (o) => Object.entries(o).map(([k, v]) => `"${k}":${JSON.stringify(v)}`).join(',\n')
await writeFile('src/dados/especies.json', `[\n${especies.map((e) => JSON.stringify(e)).join(',\n')}\n]\n`)
await writeFile('src/dados/golpes.json', `{\n${linha(golpes)}\n}\n`)
await writeFile('src/dados/tipos.json', `{\n${linha(tipos)}\n}\n`)
console.log(`${especies.length} Pokémon, ${Object.keys(golpes).length} golpes, ${Object.keys(tipos).length} tipos`)
