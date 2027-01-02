import { useSyncExternalStore } from 'react'
import type { DataConnection, Peer, PeerOptions } from 'peerjs'
import { criarLoja } from '../dominio/loja'
import { lojaPlacar } from '../dominio/times'
import { contarResultado, criarPartida, entrarNaPartida, lojaConta, pararDeProcurar, procurarRival, type Resultado } from './conta'
import { tocar } from './som'
import { Sala, type Canal, type Mensagem } from '../dominio/sala'

/**
 * Liga dois navegadores direto um no outro (WebRTC, com a biblioteca PeerJS).
 * O servidor público do PeerJS só apresenta os dois pelo código; a batalha não passa por ele
 * O ranking é à parte (conta.ts): só guarda quem venceu. Para usar um servidor próprio, veja o README.
 */
const PREFIXO = 'pokedex-laz-'
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const novoCodigo = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), (x) => LETRAS[x % LETRAS.length]).join('')
export const lerCodigo = (t: string) => t.toUpperCase().replace(/^.*\/ONLINE\//, '').replace(/[^A-Z0-9]/g, '').slice(0, 5)
export const codigoValido = (t: string) => t.length === 5 && [...t].every((c) => LETRAS.includes(c))

export interface Perfil { nome: string; codigo: string }
export const lojaPerfil = criarLoja<Perfil>('pokedex-laz:perfil', () => ({ nome: '', codigo: '' }), (v): v is Perfil => typeof (v as Perfil)?.nome === 'string' && typeof (v as Perfil)?.codigo === 'string')

export interface Online { rede: 'desligada' | 'ligando' | 'pronta' | 'erro'; codigo: string; sala: Sala | null; chamando: string | null; erro: string | null; procurando: boolean; resultado: Resultado | null }
let estado: Online = { rede: 'desligada', codigo: '', sala: null, chamando: null, erro: null, procurando: false, resultado: null }
const ouvintes = new Set<() => void>()
const muda = (e: Partial<Online>) => { estado = { ...estado, ...e }; ouvintes.forEach((f) => f()) }
export const useOnline = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => { ouvintes.delete(f) } }, () => estado)
const nada = () => () => {}
export const useSala = (s: Sala | null) => useSyncExternalStore(s?.assinar ?? nada, () => s?.ler() ?? null)

function opcoes(): PeerOptions {
  const { VITE_PEER_HOST: host, VITE_PEER_PORT: port, VITE_PEER_PATH: path } = import.meta.env as Record<string, string | undefined>
  return host ? { host, port: Number(port ?? 443), path: path ?? '/', secure: Number(port ?? 443) === 443 } : {}
}
let peer: Peer | null = null
let tentativas = 0
let vez = 0

export async function ligar() {
  if (peer || estado.rede === 'ligando') return
  const minha = ++vez
  muda({ rede: 'ligando', erro: null })
  const salvo = lojaPerfil.ler()
  const codigo = codigoValido(salvo.codigo) && tentativas < 2 ? salvo.codigo : novoCodigo()
  const { Peer } = await import('peerjs').catch(() => ({ Peer: null }))
  if (minha !== vez) return
  if (!Peer) { muda({ rede: 'erro', erro: 'Sem internet. Confira a conexão e tente de novo.' }); return }
  const p = new Peer(PREFIXO + codigo, opcoes())
  peer = p
  p.on('open', () => { tentativas = 0; if (lojaPerfil.ler().codigo !== codigo) lojaPerfil.mudar((x) => ({ ...x, codigo })); muda({ rede: 'pronta', codigo, erro: null }) })
  p.on('connection', chegou)
  /* O servidor de encontro caiu: a batalha em andamento continua, e o código volta sozinho */
  p.on('disconnected', () => { if (peer === p && !p.destroyed) setTimeout(() => { if (peer === p && p.disconnected && !p.destroyed) p.reconnect() }, 2000) })
  p.on('error', (e) => {
    if (e.type === 'peer-unavailable' && estado.procurando) { muda({ chamando: null }); return }
    if (e.type === 'peer-unavailable') { estado.sala?.encerrar(null); muda({ chamando: null, sala: null, erro: `Ninguém com o código ${estado.chamando ?? ''} está online agora. Peça para a pessoa abrir esta página e confira as letras.` }); return }
    if (e.type === 'unavailable-id') {
      /* Página recarregada há pouco ou aberta em outra aba: tenta de novo e, se não der, usa outro código */
      p.destroy(); peer = null; tentativas++
      muda({ rede: 'desligada' })
      setTimeout(() => void ligar(), 1500)
      return
    }
    if (e.type === 'webrtc') return
    if (p.destroyed || !p.open) { p.destroy(); if (peer === p) peer = null; muda({ rede: 'erro', chamando: null, erro: 'Não consegui falar com o servidor de encontro. Confira a internet e tente de novo.' }) }
  })
}

/** Junta uma conexão a uma sala e percebe quando o outro lado some. */
function juntar(c: DataConnection, anfitriao: boolean) {
  let visto = Date.now(), pulso = 0
  const canal: Canal = { enviar: (m) => { if (c.open) void c.send(m) }, fechar: () => { clearInterval(pulso); setTimeout(() => c.close(), 300) } }
  const sala = new Sala(canal, lojaPerfil.ler().nome, anfitriao, Math.random, lojaConta.ler()?.eu ?? null)
  sala.aoAcabar = (r) => { lojaPlacar.mudar((p) => (r === 'vitoria' ? { ...p, vitorias: p.vitorias + 1 } : { ...p, derrotas: p.derrotas + 1 })); contar(sala.ler().valendo, r === 'vitoria') }
  sala.aoComecar = () => { muda({ resultado: null }); if (lojaConta.ler() && sala.ler().cartao) void criarPartida().then((id) => { if (id) sala.valer(id) }) }
  sala.aoValer = (id) => { muda({ resultado: null }); void entrarNaPartida(id) }
  sala.aoAbandonarem = () => contar(sala.ler().valendo, true)
  /* Veio da busca de adversário: os dois já disseram que querem jogar */
  if (estado.procurando && !anfitriao) sala.assinar(() => { if (sala.ler().fase === 'convite') queueMicrotask(() => sala.aceitar()) })
  pulso = window.setInterval(() => { canal.enviar({ t: 'vivo' }); if (Date.now() - visto > 20000) { sala.caiu(); canal.fechar() } }, 4000)
  c.on('data', (m) => { visto = Date.now(); sala.receber(m as Mensagem) })
  c.on('close', () => { clearInterval(pulso); sala.caiu() })
  c.on('error', () => { clearInterval(pulso); sala.caiu() })
  muda({ sala, chamando: null, erro: null, procurando: false })
}
function contar(id: string | null, venceu: boolean) {
  if (!id) { muda({ resultado: null }); return }
  const antes = lojaConta.ler()?.eu.pontos ?? 0
  muda({ resultado: { estado: 'vendo' } })
  void contarResultado(id, venceu).then((resultado) => { muda({ resultado }); if (resultado.estado === 'pronto' && resultado.pontos > antes) tocar('sobe') })
}
/** Fila do ranking: pergunta de tempos em tempos se apareceu alguém. */
export function procurar() {
  if (estado.procurando || !lojaConta.ler()) return
  muda({ procurando: true, erro: null })
  void ligar()
  const ver = async () => {
    if (!estado.procurando) return
    if (estado.rede === 'erro') { muda({ procurando: false }); return }
    if (estado.rede === 'pronta' && !estado.chamando && !estado.sala) {
      const r = await procurarRival(estado.codigo)
      if (!estado.procurando || estado.sala) return
      if (r.erro) { muda({ procurando: false, erro: r.erro }); return }
      if (r.achou) desafiar(r.achou)
    }
    setTimeout(() => void ver(), 3000)
  }
  void ver()
}
export function pararProcura() { if (!estado.procurando) return; muda({ procurando: false, chamando: null }); pararDeProcurar() }
function chegou(c: DataConnection) {
  c.on('open', () => {
    const s = estado.sala?.ler()
    if ((s && s.fase !== 'fim') || (estado.chamando && !estado.procurando)) { void c.send({ t: 'ocupado' } satisfies Mensagem); setTimeout(() => c.close(), 500); return }
    juntar(c, false)
  })
}
export function desafiar(codigo: string) {
  if (!peer || estado.rede !== 'pronta') return
  if (codigo === estado.codigo) { muda({ erro: 'Esse é o seu próprio código. Peça o código da outra pessoa.' }); return }
  const c = peer.connect(PREFIXO + codigo, { reliable: true, serialization: 'json' })
  muda({ chamando: codigo, erro: null })
  const limite = setTimeout(() => { if (!c.open && estado.chamando === codigo) { c.close(); muda({ chamando: null, erro: 'A conexão demorou demais. Algumas redes de empresa ou escola bloqueiam. Tente pelo 4G ou por outro Wi-Fi.' }) } }, 20000)
  c.on('open', () => { clearTimeout(limite); if (estado.chamando === codigo) juntar(c, true); else c.close() })
}
export const cancelar = () => muda({ chamando: null })
export function sair() { estado.sala?.encerrar(null); muda({ sala: null, erro: null }) }
