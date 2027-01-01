import { useSyncExternalStore } from 'react'

/**
 * Guarda um valor no navegador e avisa todas as telas quando ele muda.
 * O evento "storage" chega nas outras abas: por isso a tela do cliente e o
 * painel, abertos lado a lado, ficam iguais sem recarregar.
 * Para usar um servidor de verdade, só este arquivo precisa mudar.
 */
export function criarLoja<T>(chave: string, inicial: () => T, valido: (v: unknown) => v is T) {
  const ouvintes = new Set<() => void>()
  let texto: string | null = null
  let valor: T | undefined

  function ler(): T {
    let atual: string | null = null
    try { atual = localStorage.getItem(chave) } catch { /* armazenamento bloqueado: usa a memória */ }
    if (valor !== undefined && atual === texto) return valor
    texto = atual
    if (atual !== null) {
      try {
        const lido: unknown = JSON.parse(atual)
        if (valido(lido)) return (valor = lido)
      } catch { /* conteúdo estragado: volta ao inicial */ }
    }
    return (valor = inicial())
  }

  function gravar(novo: T) {
    valor = novo
    texto = JSON.stringify(novo)
    try { localStorage.setItem(chave, texto) } catch { texto = null }
    ouvintes.forEach((o) => o())
  }

  function assinar(o: () => void) {
    const deOutraAba = (e: StorageEvent) => { if (e.key === chave || e.key === null) o() }
    ouvintes.add(o)
    window.addEventListener('storage', deOutraAba)
    return () => { ouvintes.delete(o); window.removeEventListener('storage', deOutraAba) }
  }

  return {
    ler,
    gravar,
    mudar: (f: (v: T) => T) => gravar(f(ler())),
    useValor: () => useSyncExternalStore(assinar, ler, ler),
  }
}
