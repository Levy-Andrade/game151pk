import { criarLoja } from '../dominio/loja'
import { cartaoOk, type Cartao } from '../dominio/ranks'

/**
 * Cadastro e ranking, num banco Supabase (o que ele faz está em supabase/ranking.sql).
 * A chave abaixo é a pública: só permite chamar as funções do jogo, nunca ler as tabelas.
 */
const env = import.meta.env as Record<string, string | undefined>
const BANCO = env.VITE_BANCO_URL ?? 'https://fbssrceulwrwlmsvyeyn.supabase.co'
const CHAVE = env.VITE_BANCO_CHAVE ?? 'sb_publishable_nEBxaVr8KbDQHEsB7R622g_SmNE2hAo'

export interface Conta { token: string; eu: Cartao }
export const lojaConta = criarLoja<Conta | null>('pokedex-laz:conta', () => null, (v): v is Conta | null => v === null || (typeof (v as Conta)?.token === 'string' && cartaoOk((v as Conta).eu)))

type Falha = { erro: string; saiu?: boolean }
const falhou = (r: object): r is Falha => 'erro' in r
async function chamar<T extends object>(funcao: string, dados: Record<string, unknown>): Promise<T | Falha> {
  try {
    const r = await fetch(`${BANCO}/rest/v1/rpc/laz_${funcao}`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: CHAVE }, body: JSON.stringify(dados), signal: AbortSignal.timeout(12000) })
    if (!r.ok) return { erro: 'O ranking não respondeu. Tente de novo daqui a pouco.' }
    const v = (await r.json()) as T | Falha
    /* Sessão vencida ou apagada em outro aparelho */
    if (falhou(v) && v.saiu) lojaConta.gravar(null)
    return v
  } catch { return { erro: 'Não consegui falar com o ranking. Confira sua internet.' } }
}
const token = () => lojaConta.ler()?.token ?? ''
const guardar = (eu: Cartao) => lojaConta.mudar((c) => (c ? { ...c, eu } : c))

async function abrir(funcao: string, dados: Record<string, unknown>) { const r = await chamar<Conta>(funcao, dados); if (falhou(r)) return r.erro; lojaConta.gravar({ token: r.token, eu: r.eu }); return null }
/** Devolvem a mensagem de erro, ou null se deu certo. */
export const cadastrar = (nick: string, senha: string) => abrir('cadastrar', { p_nick: nick, p_senha: senha })
export const entrar = (nick: string, senha: string) => abrir('entrar', { p_nick: nick, p_senha: senha })
export async function mudarMascote(id: number) { const r = await chamar<{ eu: Cartao }>('mascote', { p_token: token(), p_mascote: id }); if (falhou(r)) return r.erro; guardar(r.eu); return null }
export function sairDaConta() { void chamar('sair', { p_token: token() }); lojaConta.gravar(null) }
export async function apagarConta(senha: string) { const r = await chamar<object>('apagar_conta', { p_token: token(), p_senha: senha }); if (falhou(r)) return r.erro; lojaConta.gravar(null); return null }

export interface Tabela { topo: Cartao[]; jogadores: number; eu: Cartao | null }
export async function verRanking(): Promise<Tabela | string> { const r = await chamar<Tabela>('ranking', { p_token: token() || null }); if (falhou(r)) return r.erro; if (!Array.isArray(r.topo)) return 'O ranking não respondeu. Tente de novo daqui a pouco.'; if (cartaoOk(r.eu)) guardar(r.eu); return { ...r, topo: r.topo.filter(cartaoOk) } }
export async function procurarRival(codigo: string): Promise<{ achou?: string; erro?: string }> { return chamar<{ achou?: string }>('procurar', { p_token: token(), p_codigo: codigo }) }
export const pararDeProcurar = () => { void chamar('parar', { p_token: token() }) }

export async function criarPartida() { const r = await chamar<{ id: string }>('partida_criar', { p_token: token() }); return falhou(r) ? null : r.id }
export async function entrarNaPartida(id: string) { return !falhou(await chamar<object>('partida_entrar', { p_token: token(), p_id: id })) }
/** O ponto só sai quando os dois lados contam a mesma história; por isso insiste um pouco. */
export type Resultado = { estado: 'vendo' | 'pendente' | 'anulada' | 'falhou' } | { estado: 'pronto'; mudou: number; pontos: number }
export async function contarResultado(id: string, venceu: boolean, espera = 2000): Promise<Resultado> {
  for (let i = 0; i < 7; i++) {
    const r = await chamar<{ pendente?: true; mudou: number; anulada: boolean; eu: Cartao }>('partida_fim', { p_token: token(), p_id: id, p_venceu: i ? null : venceu })
    if (falhou(r)) { if (i === 6 || r.saiu) return { estado: 'falhou' } } else if (!r.pendente) { guardar(r.eu); return r.anulada ? { estado: 'anulada' } : { estado: 'pronto', mudou: r.mudou, pontos: r.eu.pontos } }
    await new Promise((f) => setTimeout(f, espera))
  }
  return { estado: 'pendente' }
}
