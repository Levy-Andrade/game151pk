/**
 * Monta "onde encontrar" e "como evolui" de cada Pokémon, jogo por jogo.
 *   npm run locais
 *
 * Duas fontes abertas, só com fatos (lugar, nível, método):
 *  - PokéAPI: de Red e Blue até Sword e Shield
 *  - PKHeX: Brilliant Diamond e Shining Pearl, Legends: Arceus, Scarlet e Violet, Legends: Z-A
 */
import { mkdir, writeFile } from 'node:fs/promises'

const API = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv'
const PKH = 'https://raw.githubusercontent.com/kwsch/PKHeX/master/PKHeX.Core'
const TOTAL = 1025
const PASTA = 'src/dados'

async function baixar(url) {
  for (let i = 0; ; i++) {
    const r = await fetch(url).catch(() => null)
    if (r?.ok) return Buffer.from(await r.arrayBuffer())
    if (i === 3) throw new Error(`Não baixou: ${url}`)
    await new Promise((f) => setTimeout(f, 1000 * 2 ** i))
  }
}
/** Lê CSV com campos entre aspas. */
function csv(texto) {
  const linhas = [], n = texto.length
  let campo = '', linha = [], aspas = false
  for (let i = 0; i < n; i++) {
    const c = texto[i]
    if (aspas) { if (c === '"') { if (texto[i + 1] === '"') { campo += '"'; i++ } else aspas = false } else campo += c } else if (c === '"') aspas = true
    else if (c === ',') { linha.push(campo); campo = '' } else if (c === '\n') { linha.push(campo.replace(/\r$/, '')); linhas.push(linha); linha = []; campo = '' } else campo += c
  }
  if (campo || linha.length) linhas.push([...linha, campo])
  const [cab, ...resto] = linhas
  return resto.filter((l) => l.length === cab.length).map((l) => Object.fromEntries(cab.map((k, i) => [k, l[i]])))
}
const nomes = ['encounters', 'encounter_slots', 'encounter_methods', 'encounter_condition_values', 'encounter_condition_value_map', 'location_areas', 'location_area_prose', 'locations', 'location_names',
  'pokemon', 'pokemon_species', 'pokemon_species_names', 'pokemon_moves', 'pokemon_evolution', 'item_names', 'move_names', 'pokemon_forms']
const t = Object.fromEntries(await Promise.all(nomes.map(async (x) => [x, csv((await baixar(`${API}/${x}.csv`)).toString('utf8'))])))
const ingles = (lista, id, campo = 'name') => new Map(lista.filter((x) => x.local_language_id === '9' && x[campo]).map((x) => [x[id], x[campo]]))
const nomeEsp = ingles(t.pokemon_species_names, 'pokemon_species_id'), nomeItem = ingles(t.item_names, 'item_id'), nomeGolpe = ingles(t.move_names, 'move_id')
const junta = (m, k, v) => { if (m.has(k)) m.get(k).push(v); else m.set(k, [v]) }
const titulo = (s) => s.split('-').map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ')

/* ---------- Jogos ---------- */
const jogo = (vg, nome, ano, versoes, cria = true) => ({ vg, nome, ano, versoes, cria })
export const JOGOS = [
  jogo(1, 'Red e Blue', 1996, ['Red', 'Blue'], false), jogo(2, 'Yellow', 1998, ['Yellow'], false), jogo(3, 'Gold e Silver', 1999, ['Gold', 'Silver']), jogo(4, 'Crystal', 2000, ['Crystal']),
  jogo(5, 'Ruby e Sapphire', 2002, ['Ruby', 'Sapphire']), jogo(12, 'Colosseum', 2003, ['Colosseum'], false), jogo(7, 'FireRed e LeafGreen', 2004, ['FireRed', 'LeafGreen']), jogo(6, 'Emerald', 2004, ['Emerald']), jogo(13, 'XD: Gale of Darkness', 2005, ['XD'], false),
  jogo(8, 'Diamond e Pearl', 2006, ['Diamond', 'Pearl']), jogo(9, 'Platinum', 2008, ['Platinum']), jogo(10, 'HeartGold e SoulSilver', 2009, ['HeartGold', 'SoulSilver']), jogo(11, 'Black e White', 2010, ['Black', 'White']), jogo(14, 'Black 2 e White 2', 2012, ['Black 2', 'White 2']),
  jogo(15, 'X e Y', 2013, ['X', 'Y']), jogo(16, 'Omega Ruby e Alpha Sapphire', 2014, ['Omega Ruby', 'Alpha Sapphire']), jogo(17, 'Sun e Moon', 2016, ['Sun', 'Moon']), jogo(18, 'Ultra Sun e Ultra Moon', 2017, ['Ultra Sun', 'Ultra Moon']),
  jogo(19, 'Let’s Go, Pikachu! e Eevee!', 2018, ['Let’s Go, Pikachu!', 'Let’s Go, Eevee!'], false), jogo(20, 'Sword e Shield', 2019, ['Sword', 'Shield']), jogo(23, 'Brilliant Diamond e Shining Pearl', 2021, ['Brilliant Diamond', 'Shining Pearl']),
  jogo(24, 'Legends: Arceus', 2022, ['Legends: Arceus'], false), jogo(25, 'Scarlet e Violet', 2022, ['Scarlet', 'Violet']), jogo(30, 'Legends: Z-A', 2025, ['Legends: Z-A'], false),
]
const doVg = new Map(JOGOS.map((j, i) => [j.vg, i]))
/** Versão da PokéAPI → [jogo, qual das versões, expansão] */
const VERSAO = { 1: [1, 0], 2: [1, 1], 3: [2, 0], 4: [3, 0], 5: [3, 1], 6: [4, 0], 7: [5, 0], 8: [5, 1], 9: [6, 0], 10: [7, 0], 11: [7, 1], 12: [8, 0], 13: [8, 1], 14: [9, 0], 15: [10, 0], 16: [10, 1], 17: [11, 0], 18: [11, 1], 19: [12, 0], 20: [13, 0], 21: [14, 0], 22: [14, 1],
  23: [15, 0], 24: [15, 1], 25: [16, 0], 26: [16, 1], 27: [17, 0], 28: [17, 1], 29: [18, 0], 30: [18, 1], 31: [19, 0], 32: [19, 1], 33: [20, 0], 34: [20, 1], 35: [20, 0, 'Isle of Armor'], 50: [20, 1, 'Isle of Armor'], 36: [20, 0, 'Crown Tundra'], 51: [20, 1, 'Crown Tundra'] }

/* ---------- Métodos e condições, em português ---------- */
const METODO = {
  walk: 'Andando na grama ou na caverna', 'old-rod': 'Pescando com Old Rod', 'good-rod': 'Pescando com Good Rod', 'super-rod': 'Pescando com Super Rod', surf: 'Surfando', 'rock-smash': 'Quebrando pedras (Rock Smash)', headbutt: 'Batendo em árvores (Headbutt)',
  'headbutt-low': 'Batendo em árvores (Headbutt)', 'headbutt-normal': 'Batendo em árvores (Headbutt)', 'headbutt-high': 'Batendo em árvores (Headbutt)', 'dark-grass': 'Grama escura', 'grass-spots': 'Grama balançando', 'cave-spots': 'Poeira na caverna', 'bridge-spots': 'Sombra na ponte',
  'super-rod-spots': 'Pescando na água agitada', 'surf-spots': 'Surfando na água agitada', 'yellow-flowers': 'Flores amarelas', 'purple-flowers': 'Flores roxas', 'red-flowers': 'Flores vermelhas', 'rough-terrain': 'Terreno acidentado', gift: 'Presente', 'gift-egg': 'Ovo de presente', static: 'Encontro único',
  pokeflute: 'Encontro único, com a Poké Flute', 'squirt-bottle': 'Encontro único, com a Squirt Bottle', 'wailmer-pail': 'Encontro único, com a Wailmer Pail', 'devon-scope': 'Encontro único, com a Devon Scope', seaweed: 'Algas no fundo do mar', 'roaming-grass': 'Andando pelo mapa', 'roaming-water': 'Andando pelo mapa, na água',
  'feebas-tile-fishing': 'Pescando em pontos específicos', 'island-scan': 'Island Scan', sos: 'Chamado por ajuda na batalha (SOS)', 'sos-from-bubbling-spot': 'Chamado por ajuda na batalha (SOS)', 'bubbling-spots': 'Pescando onde borbulha', 'berry-trees': 'Árvore de berries', 'npc-trade': 'Troca com personagem do jogo',
  overworld: 'À vista no mapa', 'overworld-water': 'À vista na água', 'overworld-flying': 'À vista, voando', 'overworld-special': 'À vista, raro', 'overworld-flying-special': 'À vista, voando, raro', 'overworld-water-special': 'À vista na água, raro', 'overworld-dirt': 'Saindo do chão', horde: 'Em horda',
  'colosseum-bonus-disc-us': 'Disco bônus do Colosseum', 'colosseum-bonus-disc-jpn': 'Disco bônus do Colosseum', 'pokemon-channel-pal': 'Pokémon Channel', 'pokemon-ranger': 'Pokémon Ranger', 'pokemon-battle-revolution': 'Pokémon Battle Revolution', 'new-york-pokecenter-wish-eggs': 'Evento',
  snag: 'Pokémon sombrio de treinador', 'snag-rematch': 'Pokémon sombrio, em revanche', pokespot: 'Poké Spot', 'hidden-grotto': 'Hidden Grotto', 'honey-tree': 'Árvore com mel', wanderer: 'À vista, grande e único', 'wanderer-water': 'À vista na água, grande e único', 'chase-water': 'Perseguindo na água',
  'dynamax-adventure': 'Dynamax Adventure', 'max-raid': 'Max Raid', 'trash-can-ambush': 'Lixeira', 'rustling-bush-ambush': 'Arbusto balançando', 'ceiling-ambush': 'Cai do teto', 'ground-ambush': 'Sai do chão', 'sky-ambush': 'Desce do céu',
}
const SEM_CHANCE = new Set(['gift', 'gift-egg', 'static', 'pokeflute', 'squirt-bottle', 'wailmer-pail', 'devon-scope', 'roaming-grass', 'roaming-water', 'npc-trade', 'island-scan', 'snag', 'snag-rematch', 'wanderer', 'wanderer-water', 'chase-water', 'dynamax-adventure', 'max-raid', 'overworld-special', 'overworld-water-special', 'overworld-flying-special', 'feebas-tile-fishing',
  'colosseum-bonus-disc-us', 'colosseum-bonus-disc-jpn', 'pokemon-channel-pal', 'pokemon-ranger', 'pokemon-battle-revolution', 'new-york-pokecenter-wish-eggs'])
const COND = {
  'time-morning': 'de manhã', 'time-day': 'de dia', 'time-night': 'de noite', 'swarm-yes': 'só em aparição em massa (swarm)', 'radar-on': 'com Poké Radar', 'radio-hoenn': 'com a rádio em Hoenn Sound', 'radio-sinnoh': 'com a rádio em Sinnoh Sound', 'season-spring': 'na primavera', 'season-summer': 'no verão', 'season-autumn': 'no outono', 'season-winter': 'no inverno',
  'weather-normal': 'com tempo normal', 'weather-overcast': 'nublado', 'weather-raining': 'chovendo', 'weather-thunderstorm': 'com tempestade', 'weather-snowing': 'nevando', 'weather-snowstorm': 'com nevasca', 'weather-sandstorm': 'com tempestade de areia', 'weather-intense-sun': 'com sol forte', 'weather-fog': 'com neblina',
  'weekday-sunday': 'aos domingos', 'weekday-monday': 'às segundas', 'weekday-tuesday': 'às terças', 'weekday-wednesday': 'às quartas', 'weekday-thursday': 'às quintas', 'weekday-friday': 'às sextas', 'weekday-saturday': 'aos sábados', 'bug-catching-contest-yes': 'no concurso de insetos', 'tv-option-blue': 'conforme a resposta sobre a TV', 'tv-option-red': 'conforme a resposta sobre a TV',
}
function condicao(nome) {
  if (COND[nome]) return COND[nome]
  if (nome.startsWith('slot2-')) return `com ${titulo(nome.slice(6)).replace('Firered', 'FireRed').replace('Leafgreen', 'LeafGreen')} no slot 2 do DS`
  if (nome === 'trade-any-pokemon') return 'em troca de qualquer Pokémon'
  if (nome.startsWith('trade-')) return `em troca de ${titulo(nome.slice(6)).replace(' F', ' ♀').replace(' M', ' ♂').replace(/^Nidoran ♂.*/, 'Nidoran♂')}`
  if (nome.startsWith('item-')) return `com ${titulo(nome.slice(5))}`
  if (nome.startsWith('coins-')) return `por ${Number(nome.slice(6)).toLocaleString('pt-BR')} moedas do cassino`
  if (nome.startsWith('starter-')) return 'conforme o seu inicial'
  if (nome.startsWith('johto-safari')) return 'com blocos no Safari'
  if (nome.startsWith('great-marsh')) return 'muda todo dia'
  if (nome.startsWith('friend-safari')) return 'conforme o Safari do amigo'
  if (nome.startsWith('alolan-diglett')) return `depois de achar ${nome.split('-').at(-1)} Diglett`
  if (nome.startsWith('save-data')) return 'com jogo salvo de Let’s Go'
  if (nome.startsWith('max-den-rarity-rare')) return 'em toca rara'
  if (/^(max-den|headbutt-tree|honey-tree|berry-tree|trash-can|time-minute|backlot)/.test(nome)) return ''
  if (nome.startsWith('time-')) return 'em certos horários'
  if (nome.startsWith('story-progress') || nome.startsWith('defeated')) return 'depois de avançar na história'
  return 'com condição especial'
}
const ORDEM_HORA = ['time-morning', 'time-day', 'time-night']
const ORDEM_COND = { time: 1, season: 2, weather: 3 }

/* ---------- Acúmulo ---------- */
/** especie → jogo → chave → linha */
const dados = new Map()
const forma = (id) => { const p = porPokemon.get(id); const f = /-(alola|galar|hisui|paldea)/.exec(p?.identifier ?? '')?.[1]; return f ? titulo(f) : '' }
const porPokemon = new Map(t.pokemon.map((x) => [x.id, x]))
const ALOLA = new Set([19, 20, 26, 27, 28, 37, 38, 50, 51, 53, 74, 75, 76, 88, 89, 103, 105]), HISUI = new Set([58, 59, 100, 101, 157, 211, 215, 503, 549, 570, 571, 628, 705, 706, 713, 724])
const GALAR1 = new Set([77, 78, 79, 83, 110, 122, 144, 145, 146, 199, 222, 263, 264, 554, 555, 562, 618])
function formaPkh(e, f) {
  if (!f || f > 30) return ''
  if (e === 52) return f === 1 ? 'Alola' : 'Galar'
  if (e === 194 || e === 128) return 'Paldea'
  if (e === 80) return f === 2 ? 'Galar' : ''
  return f !== 1 ? '' : ALOLA.has(e) ? 'Alola' : HISUI.has(e) ? 'Hisui' : GALAR1.has(e) ? 'Galar' : ''
}
function anotar(especie, vg, versao, { lugar, sub = [], metodo, min, max, chance = null, cond = [], f = '', dlc = '' }) {
  if (especie < 1 || especie > TOTAL || !lugar) return
  const j = doVg.get(vg)
  if (!dados.has(especie)) dados.set(especie, new Map())
  const e = dados.get(especie)
  if (!e.has(j)) e.set(j, new Map())
  const linhas = e.get(j), c = cond.join(', '), k = [lugar, metodo, f, c, dlc].join('|')
  const l = linhas.get(k) ?? { lugar, sub: new Set(), metodo, min: 999, max: 0, chance: null, cond: c, f, dlc, versoes: new Set() }
  sub.forEach((s) => l.sub.add(s))
  l.min = Math.min(l.min, min); l.max = Math.max(l.max, max)
  if (chance !== null) l.chance = Math.max(l.chance ?? 0, Math.min(100, chance))
  versao.forEach((v) => l.versoes.add(v))
  linhas.set(k, l)
}

/* ---------- PokéAPI ---------- */
{
  const slot = new Map(t.encounter_slots.map((x) => [x.id, x])), met = new Map(t.encounter_methods.map((x) => [x.id, x.identifier]))
  const area = new Map(t.location_areas.map((x) => [x.id, x])), nomeArea = ingles(t.location_area_prose, 'location_area_id'), nomeLocal = ingles(t.location_names, 'location_id')
  const local = new Map(t.locations.map((x) => [x.id, x])), valor = new Map(t.encounter_condition_values.map((x) => [x.id, x]))
  const condDe = new Map()
  for (const x of t.encounter_condition_value_map) { const v = valor.get(x.encounter_condition_value_id); if (v) junta(condDe, x.encounter_id, v) }
  const noLocal = (id) => nomeLocal.get(id) ?? titulo(local.get(id).identifier)
  /* Quantas áreas do local têm encontros: se for só uma, não precisa dizer qual */
  const grupos = new Map(), areasDo = new Map()
  for (const x of t.encounters) {
    const v = VERSAO[x.version_id]
    if (!v) continue
    const a = area.get(x.location_area_id), m = met.get(slot.get(x.encounter_slot_id).encounter_method_id)
    const ka = `${v[0]}|${a.location_id}`
    if (!areasDo.has(ka)) areasDo.set(ka, new Set())
    areasDo.get(ka).add(a.id)
    const k = `${x.pokemon_id}|${x.version_id}|${a.id}|${m}`
    if (!grupos.has(k)) grupos.set(k, { x, v, a, m, min: 999, max: 0, conj: new Map() })
    const g = grupos.get(k)
    g.min = Math.min(g.min, +x.min_level); g.max = Math.max(g.max, +x.max_level)
    const cs = condDe.get(x.id) ?? [], kc = cs.map((c) => c.id).sort().join()
    const c = g.conj.get(kc) ?? { cs, soma: 0 }
    c.soma += Number(slot.get(x.encounter_slot_id).rarity) || 0
    g.conj.set(kc, c)
  }
  const todos = new Map()
  for (const v of valor.values()) todos.set(v.encounter_condition_id, (todos.get(v.encounter_condition_id) ?? 0) + 1)
  const padrao = new Map([...valor.values()].filter((v) => v.is_default === '1').map((v) => [v.encounter_condition_id, v.id]))
  /** As situações possíveis de uma linha: um valor por condição, e o normal no resto. */
  const situacoes = (cs) => {
    const por = new Map()
    for (const v of cs) junta(por, v.encounter_condition_id, v.id)
    let l = [new Map(padrao)]
    for (const [cat, vs] of por) l = l.flatMap((m) => vs.map((v) => new Map(m).set(cat, v))).slice(0, 64)
    return l
  }
  const vale = (cs, sit) => cs.every((v) => cs.some((o) => o.encounter_condition_id === v.encounter_condition_id && sit.get(v.encounter_condition_id) === o.id))
  for (const g of grupos.values()) {
    const p = porPokemon.get(g.x.pokemon_id), conj = [...g.conj.values()]
    const chance = SEM_CHANCE.has(g.m) ? null : Math.max(...conj.flatMap((c) => situacoes(c.cs)).map((sit) => conj.reduce((s, c) => s + (vale(c.cs, sit) ? c.soma : 0), 0)))
    const cats = new Map()
    for (const c of conj) for (const v of c.cs) { if (!cats.has(v.encounter_condition_id)) cats.set(v.encounter_condition_id, new Map()); cats.get(v.encounter_condition_id).set(v.identifier, v.is_default === '1') }
    const cond = []
    for (const [cat, vals] of cats) {
      const nomesCond = [...vals.keys()].sort((a, b) => ORDEM_HORA.indexOf(a) - ORDEM_HORA.indexOf(b)), natural = /^(time|season|weather)-/.test(nomesCond[0])
      /* Só é condição se valer para todas as formas de encontrar e não incluir a situação normal */
      if (!conj.every((c) => c.cs.some((v) => v.encounter_condition_id === cat)) || vals.size >= todos.get(cat) || ORDEM_HORA.every((h) => vals.has(h)) || (!natural && [...vals.values()].some(Boolean))) continue
      const txt = [...new Set(nomesCond.map(condicao))].filter(Boolean)
      if (txt.length) cond.push([ORDEM_COND[nomesCond[0].split('-')[0]] ?? 0, txt.length > 4 ? `${txt.slice(0, 4).join(', ')} e outras` : txt.length > 2 ? `${txt.slice(0, -1).join(', ')} ou ${txt.at(-1)}` : txt.join(' ou ')])
    }
    const nl = noLocal(g.a.location_id), total = areasDo.get(`${g.v[0]}|${g.a.location_id}`).size
    const bruto = nomeArea.get(g.a.id) ?? titulo(g.a.identifier)
    const na = (/\(([^()]*)\)?\s*$/.exec(bruto)?.[1] ?? bruto.replace(nl, '').replace(/^[\s,:-]+|\s+$/g, '')).replace(/^(Road \d+|Mount .*|area)$/i, '').trim()
    anotar(Number(p.species_id), g.v[0], [g.v[1]], { lugar: nl, sub: total > 1 && na && na !== nl ? [na] : [], metodo: METODO[g.m] ?? titulo(g.m), min: g.min, max: g.max, chance: chance || null, cond: [...new Set(cond.sort((a, b) => a[0] - b[0]).map((c) => c[1]))], f: forma(g.x.pokemon_id), dlc: g.v[2] ?? '' })
  }
}

/* ---------- PKHeX ---------- */
const W = 'Resources/legality/wild', L = 'Resources/text/locations'
const texto = async (c) => (await baixar(`${PKH}/${c}`)).toString('utf8').replace(/^\uFEFF/, '').split(/\r?\n/)
/** Pacote: 2 letras, quantidade, lista de posições e os blocos. */
async function pacote(c, longo = true) {
  const b = await baixar(`${PKH}/${W}/${c}.pkl`), n = b.readUInt16LE(2), pos = (i) => (longo ? b.readUInt32LE(4 + 4 * i) : b.readUInt16LE(4 + 2 * i))
  return Array.from({ length: n }, (_, i) => b.subarray(pos(i), pos(i + 1)))
}
const num = (l, campo) => { const m = new RegExp(`\\b${campo} = (\\d+)`).exec(l); return m ? Number(m[1]) : null }
/** Linhas "new(...)" de uma lista do código, com o último comentário de seção. */
async function lista(c) { let secao = ''; const r = []; for (const l of await texto(c)) { const s = /^\s*(?:\/\/|#region)\s*(.+)$/.exec(l); if (s) secao = s[1]; else if (/^\s*new\(/.test(l)) r.push({ l, secao }) } return r }

{ /* Brilliant Diamond e Shining Pearl */
  const nome = await texto(`${L}/gen8b/text_bdsp_00000_en.txt`)
  const modo = ['Andando na grama ou na caverna', 'Andando na grama ou na caverna', 'Surfando', 'Pescando com Old Rod', 'Pescando com Good Rod', 'Pescando com Super Rod', 'Quebrando pedras (Rock Smash)', '', 'Árvore com mel']
  for (const [arq, v] of [['bd', 0], ['sp', 1], ['bd_underground', 0], ['sp_underground', 1]]) for (const a of await pacote(`Gen8/encounter_${arq}`)) {
    const sub = arq.includes('_'), cheio = nome[a.readUInt16LE(0)], m = /^Grand Underground \((.+)\)$/.exec(cheio)
    for (let i = 4; i + 4 <= a.length; i += 4) anotar(a.readUInt16LE(i) & 0x3ff, 23, [v], { lugar: m ? 'Grand Underground' : cheio, sub: m ? [m[1]] : [], metodo: sub ? 'À vista no subterrâneo' : modo[a[2]], min: a[i + 2], max: a[i + 3] })
  }
  for (const { l, secao } of await lista('Legality/Encounters/Data/Gen8/Encounters8b.cs')) {
    const e = num(l, 'Species'), n = num(l, 'Level')
    if (!e || !n) continue
    const v = /\(\s*(BDSP|BD|SP)\b/.exec(l)?.[1] ?? 'BDSP', vs = v === 'BD' ? [0] : v === 'SP' ? [1] : [0, 1]
    const troca = l.includes('TradeNames'), ovo = l.includes('EggLocation')
    anotar(e, 23, vs, { lugar: troca || ovo ? 'Com personagem do jogo' : nome[num(l, 'Location')] || 'Na história', metodo: troca ? 'Troca com personagem do jogo' : ovo ? 'Ovo de presente' : /Fossil/.test(secao) ? 'Fóssil revivido' : l.includes('IsRoaming') ? 'Andando pelo mapa' : l.includes('FixedBall') ? 'Presente' : 'Encontro único', min: n, max: n })
  }
}
{ /* Legends: Arceus */
  const nome = await texto(`${L}/gen8a/text_la_00000_en.txt`)
  const modo = ['À vista no mapa', 'Distorção espaço-temporal', 'Árvore ou pedra balançando', 'Surto em massa', 'Surto em massa gigante']
  for (const a of await pacote('Gen8/encounter_la')) {
    const c = a[0], k = c + 1 + ((c + 1) & 1), locais = [...a.subarray(1, 1 + c)].map((x) => nome[x]).filter(Boolean)
    for (let i = 0; i < a[k + 1]; i++) {
      const s = a.subarray(k + 2 + 8 * i), e = s.readUInt16LE(0)
      anotar(e, 24, [0], { lugar: locais[0], sub: a[k] === 0 || a[k] === 2 ? locais.slice(1) : [], metodo: modo[a[k]] + (s[3] ? ', alfa' : ''), min: s[4], max: s[5], f: formaPkh(e, s[2]) })
    }
  }
  for (const { l, secao } of await lista('Legality/Encounters/Data/Gen8/Encounters8a.cs')) {
    const m = /new\((\d+),(\d+),(\d+)/.exec(l), lugar = nome[num(l, 'Location')]
    if (!m || +m[1] === 201 && !/Location/.test(l)) continue
    anotar(+m[1], 24, [0], { lugar, metodo: secao === 'Gifts' ? 'Presente' : 'Encontro único', min: +m[3], max: num(l, 'LevelMax') ?? +m[3], f: formaPkh(+m[1], +m[2]) })
  }
}
{ /* Scarlet e Violet */
  const nome = await texto(`${L}/gen9/text_sv_00000_en.txt`), dlc = (i) => (i >= 172 ? 'The Indigo Disk' : i >= 132 ? 'The Teal Mask' : '')
  /* Exclusivos de cada versão: o pacote não separa, então vêm desta lista. 'a' é só a forma de Alola */
  const so = (l) => new Set(l.split(' '))
  const SCARLET = so('246 247 248 425 426 434 435 633 634 635 690 691 765 874 936 984 985 986 987 988 989 1005 207 472 845 408 409 37a 38a'), VIOLET = so('200 429 316 317 371 372 373 692 693 766 875 885 886 887 937 990 991 992 993 994 995 1006 190 424 877 410 411 27a 28a')
  const versao = (e, f) => { const k = `${e}${f === 'Alola' ? 'a' : ''}`; return SCARLET.has(k) ? [0] : VIOLET.has(k) ? [1] : [0, 1] }
  for (const a of await pacote('Gen9/encounter_wild_paldea')) {
    const i0 = a[2] || a[0]
    for (let i = 4; i + 8 <= a.length; i += 8) { const e = a.readUInt16LE(i), f = formaPkh(e, a[i + 2]); anotar(e, 25, versao(e, f), { lugar: nome[i0], metodo: 'À vista no mapa', min: a[i + 4], max: a[i + 5], f, dlc: dlc(i0) }) }
  }
  for (const { l, secao } of await lista('Legality/Encounters/Data/Gen9/Encounters9.cs')) {
    const lendas = /^Legendary/.test(secao)
    const tr = /new\(TradeNames, \d+, (SV|SL|VL), (\d+), (\d+)/.exec(l), e = tr ? +tr[2] : num(l, 'Species'), n = tr ? +tr[3] : num(l, 'Level')
    if (!e || !n) continue
    const v = tr?.[1] ?? /\(\s*(SV|SL|VL)\b/.exec(l)?.[1], i = num(l, 'Location'), ovo = l.includes('EggLocation')
    anotar(e, 25, v === 'SL' ? [0] : v === 'VL' ? [1] : [0, 1], { lugar: tr || ovo ? 'Com personagem do jogo' : nome[i] || 'Na história', metodo: tr ? 'Troca com personagem do jogo' : ovo ? 'Ovo de presente' : l.includes('FixedBall') ? 'Presente' : 'Encontro único', min: n, max: n, f: formaPkh(e, num(l, 'Form') ?? 0), dlc: i ? dlc(i) : '', cond: lendas && v === 'SV' ? ['com petisco do Snacksworth, na Indigo Disk; alguns só vêm em uma das versões'] : [] })
  }
}
{ /* Legends: Z-A */
  const nome = await texto(`${L}/gen9a/text_za_00000_en.txt`)
  for (const [arq, dlc] of [['za', ''], ['hyperspace_za', 'Mega Dimension']]) for (const a of await pacote(`Gen9/encounter_${arq}`, false)) for (let i = 4; i + 8 <= a.length; i += 8) {
    const e = a.readUInt16LE(i)
    anotar(e, 30, [0], { lugar: nome[a.readUInt16LE(0)], metodo: dlc ? 'À vista no hiperespaço' : `À vista no mapa${a[i + 6] === 1 ? ', alfa' : ''}`, min: a[i + 4], max: a[i + 5], f: formaPkh(e, a[i + 2]), dlc })
  }
  for (const { l, secao } of await lista('Legality/Encounters/Data/Gen9/Encounters9a.cs')) {
    const m = /new\(\s*(\d{4}),(\d+),(\d+)/.exec(l), i = num(l, 'Location')
    if (!m) continue
    const presente = i === null || i >= 30000
    anotar(+m[1], 30, [0], { lugar: presente ? 'Na história' : nome[i], metodo: /Fossil/.test(secao) ? 'Fóssil revivido' : presente ? 'Presente' : 'Encontro único', min: +m[3], max: +m[3], f: formaPkh(+m[1], +m[2]), dlc: i >= 273 && i < 30000 ? 'Mega Dimension' : '' })
  }
}

/* ---------- Evolução ---------- */
const nomeLocal = ingles(t.location_names, 'location_id')
const TIPO = ['', 'Normal', 'Lutador', 'Voador', 'Veneno', 'Terra', 'Pedra', 'Inseto', 'Fantasma', 'Aço', 'Fogo', 'Água', 'Planta', 'Elétrico', 'Psíquico', 'Gelo', 'Dragão', 'Sombrio', 'Fada']
const HORA = { day: 'de dia', night: 'de noite', dusk: 'ao entardecer', 'full-moon': 'com lua cheia' }
function metodoEvo(x) {
  const de = (id) => nomeEsp.get(id), golpe = (id) => nomeGolpe.get(id), item = (id) => nomeItem.get(x.evolved_species_id === '350' ? '580' : id) /* a PokéAPI troca o Prism Scale por outro item em um dos jogos */
  const p = []
  switch (x.evolution_trigger_id) {
    case '2': p.push(x.trade_species_id ? `Por troca com um ${de(x.trade_species_id)}` : 'Por troca'); break
    case '3': p.push(`Usando ${item(x.trigger_item_id)}`); break
    case '4': p.push('Quando o Nincada evolui no nível 20, com uma vaga no time e uma Poké Ball na bolsa'); break
    case '5': p.push('Segurando um Sweet e girando o personagem'); break
    case '6': p.push('Lendo o pergaminho da Tower of Darkness'); break
    case '7': p.push('Lendo o pergaminho da Tower of Waters'); break
    case '8': p.push('Acertando 3 golpes críticos na mesma batalha'); break
    case '9': p.push(`Levando pelo menos ${x.minimum_damage_taken || 49} de dano sem desmaiar e passando sob o arco de pedra`); break
    case '11': p.push(`Usando ${golpe(x.used_move_id)} no estilo ágil ${x.minimum_move_count} vezes`); break
    case '12': p.push(`Usando ${golpe(x.used_move_id)} no estilo forte ${x.minimum_move_count} vezes`); break
    case '13': p.push(`Perdendo ${x.minimum_damage_taken || 294} de vida com golpes que machucam quem usa, sem desmaiar`); break
    case '14': p.push(`Usando ${golpe(x.used_move_id)} ${x.minimum_move_count} vezes`); break
    case '15': p.push('Derrotando 3 Bisharp que seguram Leader’s Crest'); break
    case '16': p.push('Com 999 Gimmighoul Coins'); break
    case '17': p.push('Com 400 doces de Meltan no Pokémon GO'); break
    case '18': p.push('De um jeito especial'); break
    default: p.push(x.minimum_level ? `No nível ${x.minimum_level}` : 'Subindo de nível')
  }
  if (x.minimum_level && !['1', '10'].includes(x.evolution_trigger_id) && x.evolution_trigger_id !== '4') p.push(`a partir do nível ${x.minimum_level}`)
  if (x.minimum_happiness) p.push('com amizade alta')
  if (x.minimum_affection) p.push('com carinho alto')
  if (x.minimum_beauty) p.push('com beleza alta')
  if (x.held_item_id) p.push(`segurando ${item(x.held_item_id)}`)
  if (x.known_move_id) p.push(`sabendo ${golpe(x.known_move_id)}`)
  if (x.known_move_type_id) p.push(`sabendo um golpe do tipo ${TIPO[x.known_move_type_id]}`)
  if (HORA[x.time_of_day]) p.push(HORA[x.time_of_day])
  if (x.location_id) p.push(`${x.near_special_rock === '1' ? 'perto da pedra especial de' : 'em'} ${nomeLocal.get(x.location_id) ?? 'um local especial'}`)
  if (x.relative_physical_stats) p.push({ 1: 'com Ataque maior que Defesa', 0: 'com Ataque igual à Defesa', '-1': 'com Ataque menor que Defesa' }[x.relative_physical_stats])
  if (x.party_species_id) p.push(`com um ${de(x.party_species_id)} no time`)
  if (x.party_type_id) p.push(`com um Pokémon do tipo ${TIPO[x.party_type_id]} no time`)
  if (x.needs_overworld_rain === '1') p.push('com chuva ou neblina no mapa')
  if (x.turn_upside_down === '1') p.push('com o console de cabeça para baixo')
  if (x.needs_multiplayer === '1') p.push('jogando em grupo')
  if (x.minimum_steps) p.push(`depois de andar ${Number(x.minimum_steps).toLocaleString('pt-BR')} passos com ele fora da bola`)
  if (x.gender_id === '1') p.push('só fêmea')
  if (x.gender_id === '2') p.push('só macho')
  if (x.nature_bitmask) p.push('a forma depende da natureza')
  if (x.percentage_chance) p.push(`ao acaso (${x.percentage_chance}%)`)
  return p.join(', ')
}
const pokemonDaForma = new Map(t.pokemon_forms.map((x) => [x.id, x.pokemon_id]))
const formaEvo = (id) => forma(pokemonDaForma.get(id))
const evolucoes = new Map()
for (const s of t.pokemon_species) {
  if (!s.evolves_from_species_id || Number(s.id) > TOTAL) continue
  const linhas = t.pokemon_evolution.filter((x) => x.evolved_species_id === s.id)
  const vistos = new Map()
  for (const x of linhas) {
    const f = formaEvo(x.evolved_pokemon_form_id) || formaEvo(x.required_pokemon_form_id)
    let txt = metodoEvo(x)
    if (s.id === '869') txt = 'Segurando um Sweet e girando o personagem. O lado, o tempo e a hora mudam o sabor'
    const k = `${txt}|${f}`
    if (!vistos.has(k)) vistos.set(k, { txt, f, vg: new Set() })
    vistos.get(k).vg.add(Number(x.version_group_id))
  }
  const l = [...vistos.values()]
  const comum = l.filter((x) => !x.f)
  evolucoes.set(Number(s.id), (l.length ? l : [{ txt: 'De um jeito especial', f: '', vg: new Set() }]).map((x) => {
    /* Mais de um jeito: diz desde qual jogo cada um vale */
    const js = [...x.vg].map((v) => doVg.get({ 21: 20, 22: 20, 26: 25, 27: 25, 28: 1, 29: 1 }[v] ?? v)).filter((v) => v !== undefined).sort((a, b) => a - b)
    return comum.length > 1 && !x.f && js.length ? [x.txt, x.f, js] : [x.txt, x.f]
  }))
}

/* ---------- Em quais jogos existe e como conseguir ---------- */
const existe = new Map(JOGOS.map((_, i) => [i, new Set()]))
for (const x of t.pokemon_moves) { const j = doVg.get(Number(x.version_group_id)); if (j !== undefined) { const p = porPokemon.get(x.pokemon_id); if (p) existe.get(j).add(Number(p.species_id)) } }
const especies = new Map(t.pokemon_species.filter((s) => Number(s.id) <= TOTAL).map((s) => [Number(s.id), { de: Number(s.evolves_from_species_id) || null, raro: s.is_legendary === '1' || s.is_mythical === '1', cadeia: s.evolution_chain_id }]))
const filhos = new Map()
for (const [id, s] of especies) if (s.de) junta(filhos, s.de, id)
const derivado = new Map()
JOGOS.forEach((j, i) => {
  const aqui = existe.get(i), tem = new Set([...dados].filter(([, m]) => m.has(i)).map(([id]) => id))
  tem.forEach((id) => aqui.add(id))
  const poe = (id, como) => { tem.add(id); derivado.set(`${id}|${i}`, como) }
  for (let mudou = true; mudou;) {
    mudou = false
    for (const id of aqui) {
      if (tem.has(id)) continue
      const s = especies.get(id)
      if (!s) continue
      if (s.de && tem.has(s.de)) { poe(id, [1, s.de]); mudou = true; continue }
      if (!j.cria || s.raro) continue
      /* Ovo: nasce a primeira etapa da família */
      if (s.de && aqui.has(s.de)) continue
      const fila = [...(filhos.get(id) ?? [])]
      let mae = null
      while (fila.length && !mae) { const f = fila.shift(); if (tem.has(f)) mae = f; else fila.push(...(filhos.get(f) ?? [])) }
      if (mae) { poe(id, [2, mae]); mudou = true }
    }
  }
})

/* ---------- Gravar ---------- */
const lugares = [], modos = [], conds = [], indice = (l, v) => { const i = l.indexOf(v); return i < 0 ? l.push(v) - 1 : i }
const porGer = new Map()
const mascara = {}
let linhasTotal = 0
for (const [id] of especies) {
  const jogos = [], so = []
  JOGOS.forEach((j, i) => {
    const m = dados.get(id)?.get(i)
    if (m) {
      const linhas = [...m.values()].map((l) => {
        const v = [...l.versoes]
        const sub = [...l.sub]
        const vs = j.versoes.length > 1 && v.length === 1 ? v[0] : -1
        return { l, r: [indice(lugares, l.lugar), indice(modos, l.metodo), l.min, l.max, l.chance ?? 0, l.cond ? indice(conds, l.cond) : -1, vs, sub.length && sub.length <= 6 ? sub.join(', ') : sub.length ? `${sub.slice(0, 6).join(', ')} e mais ${sub.length - 6}` : 0, l.f || 0, l.dlc || 0] }
      }).sort((a, b) => (a.l.dlc ? 1 : 0) - (b.l.dlc ? 1 : 0) || /alfa$/.test(a.l.metodo) - /alfa$/.test(b.l.metodo) || b.l.versoes.size - a.l.versoes.size || (b.l.chance ?? 0) - (a.l.chance ?? 0) || a.l.min - b.l.min).map(({ r }) => { while (r.length > 5 && r.at(-1) === (r.length > 7 ? 0 : -1)) r.pop(); return r })
      linhasTotal += linhas.length
      jogos.push([i, linhas])
    } else { const d = derivado.get(`${id}|${i}`); if (d) jogos.push([i, d]); else if (existe.get(i).has(id)) so.push(i) }
  })
  mascara[id] = jogos.reduce((s, [i]) => s + 2 ** i, 0)
  const ger = JSON.stringify({ j: jogos, t: so.length ? so : undefined, e: evolucoes.get(id) })
  const g = Number(t.pokemon_species.find((s) => s.id === String(id)).generation_id)
  junta(porGer, g, [id, ger])
}
await mkdir(`${PASTA}/onde`, { recursive: true })
for (const [g, l] of porGer) await writeFile(`${PASTA}/onde/${g}.json`, `{\n${l.map(([id, x]) => `"${id}":${x}`).join(',\n')}\n}\n`)
await writeFile(`${PASTA}/onde/nomes.json`, `${JSON.stringify({ lugares, modos, conds })}\n`)
await writeFile(`${PASTA}/jogos.json`, `${JSON.stringify({ lista: JOGOS.map(({ nome, ano, versoes }) => ({ nome, ano, versoes })), tem: Object.values(mascara) })}\n`)
console.log(`${JOGOS.length} jogos, ${linhasTotal} linhas, ${lugares.length} lugares, ${modos.length} métodos, ${conds.length} condições`)
JOGOS.forEach((j, i) => console.log(j.nome.padEnd(36), 'selvagem/presente', [...dados.values()].filter((m) => m.has(i)).length, 'evolução/ovo', [...derivado.keys()].filter((k) => k.endsWith(`|${i}`)).length, 'só troca', [...existe.get(i)].filter((id) => id <= TOTAL && !dados.get(id)?.has(i) && !derivado.has(`${id}|${i}`)).length))
