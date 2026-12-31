import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { App } from './App'
import { buscarFicha } from './api/pokeapi'
import { lojaJogo } from './dominio/guardado'

const pokemon = { abilities: [{ is_hidden: false, ability: { name: 'blaze' } }, { is_hidden: true, ability: { name: 'solar-power' } }], sprites: { other: { 'official-artwork': { front_default: 'https://exemplo/6.png' } } }, cries: { legacy: 'https://exemplo/6.ogg' } }
const especie = { habitat: { name: 'mountain' }, genera: [{ genus: 'Teste Pokémon', language: { name: 'en' } }], flavor_text_entries: [{ flavor_text: 'outro jogo', version: { name: 'red' }, language: { name: 'en' } }, { flavor_text: 'texto\ndo\ffirered', version: { name: 'firered' }, language: { name: 'en' } }] }
const responde = vi.fn((u: string) => Promise.resolve(new Response(JSON.stringify(u.includes('species') ? especie : pokemon))))

const abrir = (rota: string) => { location.hash = rota; return render(<App />) }
beforeEach(() => { responde.mockClear(); vi.stubGlobal('fetch', responde) })
afterEach(() => { vi.unstubAllGlobals(); location.hash = '' })

it('Pokédex lista os 151, busca por nome e avisa quando não acha', async () => {
  abrir('/pokedex')
  expect(within(screen.getByRole('main')).getAllByRole('link')).toHaveLength(151)
  await userEvent.type(screen.getByRole('searchbox'), 'mew')
  expect(within(screen.getByRole('main')).getAllByRole('link')).toHaveLength(2)
  await userEvent.type(screen.getByRole('searchbox'), 'xx')
  expect(screen.getByText(/Nenhum Pokémon/)).toBeInTheDocument()
})
it('ficha usa a API uma vez só e guarda a resposta', async () => {
  abrir('/pokedex/6')
  expect(await screen.findByText('texto do firered')).toBeInTheDocument()
  expect(screen.getByText('Blaze')).toBeInTheDocument()
  expect(responde).toHaveBeenCalledTimes(2)
  await buscarFicha(6)
  expect(responde).toHaveBeenCalledTimes(2)
})
it('sem internet, a ficha continua útil e deixa tentar de novo', async () => {
  responde.mockImplementationOnce(() => Promise.reject(new Error('offline')))
  abrir('/pokedex/9')
  expect(await screen.findByText(/não respondeu/)).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Blastoise' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
  expect(await screen.findByText('texto do firered')).toBeInTheDocument()
})
it('começa a jornada com o Pokémon escolhido e guarda o progresso', async () => {
  abrir('/jornada')
  await userEvent.click(screen.getByRole('radio', { name: /Squirtle/ }))
  await userEvent.type(screen.getByLabelText('Seu nome'), 'Levy')
  await userEvent.click(screen.getByRole('button', { name: 'Começar com Squirtle' }))
  await waitFor(() => expect(screen.getByRole('heading', { name: 'Levy' })).toBeInTheDocument())
  expect(lojaJogo.ler()?.time[0]).toMatchObject({ especie: 7, nivel: 5 })
})
it('batalha livre só começa com os dois times completos', async () => {
  abrir('/batalha')
  await userEvent.click(screen.getByRole('button', { name: '3 contra 3' }))
  expect(screen.getByRole('button', { name: /Escolha 3/ })).toBeDisabled()
  await userEvent.click(screen.getByRole('button', { name: 'Sortear seu time' }))
  await userEvent.click(screen.getByRole('button', { name: 'Sortear rival' }))
  await userEvent.click(screen.getByRole('button', { name: 'Começar batalha' }))
  expect(screen.getByText(/quer batalhar/)).toBeInTheDocument()
})
it('número fora de Kanto mostra um aviso', () => {
  abrir('/pokedex/152')
  expect(screen.getByText('Esse não é de Kanto')).toBeInTheDocument()
})
