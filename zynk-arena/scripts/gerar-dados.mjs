/**
 * Monta os dados do jogo a partir das tabelas públicas da PokéAPI.
 *   npm run dados
 *
 * Batalha não pode esperar dezenas de pedidos de rede, então as regras (atributos, golpes e
 * tipos) ficam salvas no projeto. Imagens, sons e a ficha de cada Pokémon continuam vindo da API.
 */
import { writeFile } from 'node:fs/promises'

const BASE = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv'
const TOTAL = 151
const VERSAO = 7 // FireRed e LeafGreen
const ORDEM = 11 // posição do FireRed na linha do tempo dos jogos
const GERACAO = 3

async function tabela(nome) {
  const r = await fetch(`${BASE}/${nome}.csv`)
  if (!r.ok) throw new Error(`${nome}: ${r.status}`)
  const [cab, ...linhas] = (await r.text()).trim().split(/\r?\n/)
  const cols = cab.split(',')
  return linhas.map((l) => Object.fromEntries(l.split(',').map((v, i) => [cols[i], v])))
}
const n = (v) => (v === '' || v === undefined ? null : Number(v))
const kanto = (id) => Number(id) <= TOTAL

const nomes = ['pokemon', 'pokemon_species', 'pokemon_types', 'pokemon_types_past', 'pokemon_stats', 'pokemon_stats_past',
  'pokemon_moves', 'pokemon_evolution', 'moves', 'move_names', 'move_changelog', 'move_meta', 'move_meta_stat_changes',
  'types', 'type_efficacy', 'type_efficacy_past', 'version_groups', 'pokemon_species_names']
const t = Object.fromEntries(await Promise.all(nomes.map(async (x) => [x, await tabela(x)])))

const tipo = Object.fromEntries(t.types.map((x) => [x.id, x.identifier]))
const existe = (id) => Number(id) <= 17 // o tipo Fada só apareceu na sexta geração
const ordem = Object.fromEntries(t.version_groups.map((x) => [x.id, Number(x.order)]))

/* Tipos: valores atuais corrigidos para a terceira geração */
const tipos = {}
for (const x of t.type_efficacy) if (existe(x.damage_type_id) && existe(x.target_type_id)) (tipos[tipo[x.damage_type_id]] ??= {})[tipo[x.target_type_id]] = Number(x.damage_factor) / 100
for (const x of t.type_efficacy_past) if (Number(x.generation_id) >= GERACAO) tipos[tipo[x.damage_type_id]][tipo[x.target_type_id]] = Number(x.damage_factor) / 100
for (const a of Object.keys(tipos)) for (const d of Object.keys(tipos[a])) if (tipos[a][d] === 1) delete tipos[a][d]

/* Golpes: cada mudança guarda o valor de antes; vale a primeira depois do FireRed */
const antes = (id, campo) => {
  const m = t.move_changelog.filter((x) => x.move_id === id && ordem[x.changed_in_version_group_id] > ORDEM && x[campo] !== '')
    .sort((a, b) => ordem[a.changed_in_version_group_id] - ordem[b.changed_in_version_group_id])[0]
  return m?.[campo]
}
const meta = Object.fromEntries(t.move_meta.map((x) => [x.move_id, x]))
const nomeGolpe = Object.fromEntries(t.move_names.filter((x) => x.local_language_id === '9').map((x) => [x.move_id, x.name]))
const ailment = { 1: 'par', 2: 'son', 3: 'con', 4: 'que', 5: 'ven', 6: 'confuso', 8: 'preso', 18: 'semente' }
const atributo = { 2: 'atq', 3: 'def', 4: 'eatq', 5: 'edef', 6: 'vel', 7: 'pre', 8: 'eva' }
/* Efeitos escritos à mão no motor de batalha */
const especiais = {
  'hyper-beam': 'recarrega', 'solar-beam': 'carrega', 'skull-bash': 'carrega', 'razor-wind': 'carrega', 'sky-attack': 'carrega',
  dig: 'some', fly: 'some', bounce: 'some', dive: 'some', explosion: 'explode', 'self-destruct': 'explode',
  'seismic-toss': 'nivel', 'night-shade': 'nivel', 'sonic-boom': 'fixo20', 'dragon-rage': 'fixo40', 'super-fang': 'metade',
  'false-swipe': 'poupa', 'dream-eater': 'sonho', 'low-kick': 'peso', magnitude: 'magnitude', flail: 'desespero', reversal: 'desespero',
  haze: 'neblina', reflect: 'refletir', 'light-screen': 'luz', rest: 'descansar', splash: 'nada', metronome: 'metronomo',
  transform: 'transformar', 'focus-energy': 'foco', protect: 'proteger', detect: 'proteger', teleport: 'fugir', roar: 'fugir', whirlwind: 'fugir',
  'jump-kick': 'tropeca', 'high-jump-kick': 'tropeca', thrash: 'furia', 'petal-dance': 'furia', outrage: 'furia', 'belly-drum': 'tambor',
}
const semSuporte = new Set(['counter', 'mirror-coat', 'endeavor', 'spit-up', 'snore', 'fake-out', 'uproar', 'revenge', 'pursuit', 'future-sight', 'beat-up', 'focus-punch', 'nightmare', 'perish-song', 'yawn', 'ingrain', 'foresight', 'odor-sleuth', 'swallow', 'swagger', 'flatter'])
const golpe = (id) => {
  const m = t.moves.find((x) => x.id === id), k = meta[id], nome = m.identifier
  if (!k || semSuporte.has(nome)) return null
  const cat = Number(k.meta_category_id), esp = especiais[nome]
  if (!esp && [10, 11, 12, 13].includes(cat)) return null
  const poder = n(antes(id, 'power') ?? m.power)
  const altera = t.move_meta_stat_changes.filter((x) => x.move_id === id).map((x) => [atributo[x.stat_id], Number(x.change)])
  const proprio = m.target_id === '7' || cat === 7
  if (!poder && !esp && !altera.length && !ailment[k.meta_ailment_id] && !Number(k.healing) && cat !== 9) return null
  const g = {
    nome: nomeGolpe[id], tipo: tipo[antes(id, 'type_id') ?? m.type_id], poder, pp: n(antes(id, 'pp') ?? m.pp), precisao: n(antes(id, 'accuracy') ?? m.accuracy),
    prioridade: n(antes(id, 'priority') ?? m.priority) || undefined, esp, fatal: cat === 9 || undefined,
    status: ailment[k.meta_ailment_id], chance: Number(k.ailment_chance) || undefined, recuo: Number(k.flinch_chance) || undefined,
    altera: altera.length ? altera : undefined, proprio: (altera.length && proprio) || undefined, chanceAltera: Number(k.stat_chance) || undefined,
    dreno: Number(k.drain) || undefined, cura: Number(k.healing) || undefined, critico: Number(k.crit_rate) || undefined,
    vezes: n(k.min_hits) ? [Number(k.min_hits), Number(k.max_hits)] : undefined,
  }
  if (g.tipo === 'fairy') g.tipo = 'normal'
  return g
}

/* Espécies */
const stats = ['hp', 'atq', 'def', 'eatq', 'edef', 'vel']
const pedra = { 81: 'lua', 82: 'fogo', 83: 'trovao', 84: 'agua', 85: 'folha' }
const evolucao = {}
for (const x of t.pokemon_evolution) {
  if (!kanto(x.evolved_species_id) || Number(x.version_group_id || 1) > VERSAO || x.region_id) continue
  const de = t.pokemon_species.find((s) => s.id === x.evolved_species_id).evolves_from_species_id
  if (!de || !kanto(de)) continue
  const para = Number(x.evolved_species_id)
  const como = x.evolution_trigger_id === '1' ? { nivel: Number(x.minimum_level) } : x.evolution_trigger_id === '2' ? { troca: true } : { pedra: pedra[x.trigger_item_id] }
  ;(evolucao[de] ??= []).push({ para, ...como })
}
const usados = new Set()
const especies = t.pokemon.filter((p) => kanto(p.id)).map((p) => {
  const s = t.pokemon_species.find((x) => x.id === p.id)
  const passado = t.pokemon_types_past.filter((x) => x.pokemon_id === p.id && Number(x.generation_id) >= GERACAO)
  const tp = (passado.length ? passado : t.pokemon_types.filter((x) => x.pokemon_id === p.id)).sort((a, b) => a.slot - b.slot).map((x) => tipo[x.type_id])
  const base = stats.map((_, i) => {
    const id = String(i + 1)
    const velho = t.pokemon_stats_past.filter((x) => x.pokemon_id === p.id && x.stat_id === id && Number(x.generation_id) >= GERACAO).sort((a, b) => a.generation_id - b.generation_id)[0]
    return Number((velho ?? t.pokemon_stats.find((x) => x.pokemon_id === p.id && x.stat_id === id)).base_stat)
  })
  const mov = t.pokemon_moves.filter((x) => x.pokemon_id === p.id && Number(x.version_group_id) === VERSAO)
  const aprende = mov.filter((x) => x.pokemon_move_method_id === '1' && golpe(x.move_id)).map((x) => [Number(x.level), Number(x.move_id)]).sort((a, b) => a[0] - b[0])
  /* Só entra máquina para quem não aprende nenhum ataque subindo de nível (Abra) */
  const ataca = aprende.some(([, id]) => golpe(String(id)).poder || golpe(String(id)).esp === 'transformar')
  const mt = ataca ? [] : mov.filter((x) => x.pokemon_move_method_id === '4' && golpe(x.move_id)?.poder && tp.includes(golpe(x.move_id).tipo)).map((x) => Number(x.move_id)).slice(0, 1)
  for (const [, id] of aprende) usados.add(id)
  for (const id of mt) usados.add(id)
  return {
    id: Number(p.id), nome: t.pokemon_species_names.find((x) => x.pokemon_species_id === p.id && x.local_language_id === '9').name,
    tipos: tp, base, xp: Number(p.base_experience), ritmo: Number(s.growth_rate_id), captura: Number(s.capture_rate), peso: Number(p.weight) / 10, altura: Number(p.height) / 10,
    lendario: s.is_legendary === '1' || s.is_mythical === '1' || undefined, aprende, mt: mt.length ? mt : undefined, evolui: evolucao[p.id],
  }
})
const golpes = Object.fromEntries([...usados].sort((a, b) => a - b).map((id) => [id, golpe(String(id))]))

const linha = (o) => Object.entries(o).map(([k, v]) => `"${k}":${JSON.stringify(v)}`).join(',\n')
await writeFile('src/dados/especies.json', `[\n${especies.map((e) => JSON.stringify(e)).join(',\n')}\n]\n`)
await writeFile('src/dados/golpes.json', `{\n${linha(golpes)}\n}\n`)
await writeFile('src/dados/tipos.json', `{\n${linha(tipos)}\n}\n`)
console.log(`${especies.length} Pokémon, ${Object.keys(golpes).length} golpes, ${Object.keys(tipos).length} tipos`)
