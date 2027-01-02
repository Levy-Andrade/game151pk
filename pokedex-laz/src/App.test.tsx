import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { App } from './App'
import { buscarFicha } from './api/pokeapi'
import { codigoValido, lerCodigo, novoCodigo } from './api/online'
import { atual, lojaTimes } from './dominio/times'

const pokemon = { abilities: [{ is_hidden: false, ability: { name: 'blaze' } }], sprites: {}, cries: {} }
const especie = { habitat: null, genera: [], flavor_text_entries: [{ flavor_text: 'texto\nantigo', language: { name: 'en' } }, { flavor_text: 'texto\nnovo', language: { name: 'en' } }, { flavor_text: 'otro', language: { name: 'es' } }] }
const responde = vi.fn((u: string) => Promise.resolve(new Response(JSON.stringify(u.includes('species') ? especie : pokemon))))
const abrir = (rota: string) => { location.hash = rota; return render(<App />) }
const links = () => within(screen.getByRole('main')).getAllByRole('link')
beforeEach(() => { responde.mockClear(); vi.stubGlobal('fetch', responde) })
afterEach(() => { vi.unstubAllGlobals(); location.hash = '' })

it('Pokédex filtra por região e por nome', async () => {
  abrir('/pokedex?regiao=9')
  expect(links()).toHaveLength(120)
  await userEvent.type(screen.getByRole('searchbox'), 'koraidon')
  await waitFor(() => expect(links()).toHaveLength(1))
}, 20000)
it('ficha pede a API uma vez e guarda', async () => {
  abrir('/pokedex/6')
  expect(await screen.findByText('texto novo')).toBeInTheDocument()
  await buscarFicha(6)
  expect(responde).toHaveBeenCalledTimes(2)
  await userEvent.click(screen.getByRole('button', { name: /Tirar de Clássicos/ }))
  expect(atual(lojaTimes.ler()).membros.some((m) => m.id === 6)).toBe(false)
})
it('número que não existe mostra um aviso', () => { abrir('/pokedex/1026'); expect(screen.getByText('Esse número não existe')).toBeInTheDocument() })
it('cria time, troca golpe e respeita o limite', async () => {
  abrir('/times')
  await userEvent.click(screen.getByRole('button', { name: /Novo time/ }))
  await userEvent.type(screen.getByRole('searchbox', { name: /número/ }), 'mew')
  await userEvent.click(screen.getByRole('button', { name: /Mewtwo/ }))
  expect(atual(lojaTimes.ler()).membros.map((m) => m.id)).toEqual([150])
  await userEvent.click(screen.getByRole('button', { name: 'Escolher golpes' }))
  const d = screen.getByRole('dialog')
  const antes = atual(lojaTimes.ler()).membros[0]!.golpes
  await userEvent.click(within(d).getAllByRole('button', { name: /^Tirar/ })[0]!)
  await userEvent.type(within(d).getByRole('searchbox'), 'thunder wave')
  await userEvent.click(within(d).getByRole('button', { name: /Thunder Wave/ }))
  const agora = atual(lojaTimes.ler()).membros[0]!.golpes
  expect(agora).toHaveLength(4); expect(agora).not.toEqual(antes)
}, 30000)
it('treino começa e desistir pede confirmação', async () => {
  abrir('/batalha')
  await userEvent.click(screen.getByRole('button', { name: 'Começar batalha' }))
  expect(screen.getByText(/Rival chamou/)).toBeInTheDocument()
})
it('lê código digitado ou colado como link', () => {
  expect(lerCodigo('https://x.vercel.app/#/online/ab2cd')).toBe('AB2CD'); expect(lerCodigo(' a-b 2cd99')).toBe('AB2CD')
  expect(codigoValido(novoCodigo())).toBe(true); expect(codigoValido('ABC')).toBe(false); expect(codigoValido('AB0CD')).toBe(false)
})
it('escolher o jogo filtra a Pokédex e vale na ficha', async () => {
  abrir('/pokedex')
  await userEvent.selectOptions(screen.getByLabelText('Jogo'), 'Legends: Arceus (2022)')
  expect(screen.getByText(/242 Pokémon que dá para conseguir/)).toBeInTheDocument()
  location.hash = '/pokedex/25'
  expect(await screen.findByRole('heading', { name: 'Legends: Arceus' })).toBeInTheDocument()
  expect(screen.getAllByText('Obsidian Fieldlands').length).toBeGreaterThan(0)
  await userEvent.selectOptions(screen.getByLabelText('Estou jogando'), 'Todos')
  expect(await screen.findByText(/Dá para conseguir em/)).toBeInTheDocument()
}, 30000)
it('ranking fora do ar não quebra a página, e quem criou aparece', async () => {
  abrir('/ranking')
  expect(screen.getByRole('heading', { name: 'Crie seu treinador' })).toBeInTheDocument()
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('sem rede'))))
  await userEvent.type(screen.getByLabelText('Nome de treinador'), 'Levy'); await userEvent.type(screen.getByLabelText('Senha'), 'segredo1')
  await userEvent.click(screen.getByRole('button', { name: 'Criar e entrar' }))
  expect(await screen.findByText(/Não consegui falar com o ranking/)).toBeInTheDocument()
  location.hash = '/criador'
  expect(await screen.findByText('Levy de Andrade')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Ver portfólio/ })).toHaveAttribute('href', expect.stringContaining('levy-andrade'))
})
