import { rankDe } from '../dominio/ranks'

/** Insígnia de cada posição: ganha pontas conforme sobe. */
export function Insignia({ pontos, tam = 22 }: { pontos: number; tam?: number }) {
  const r = rankDe(pontos), n = 4 + r.pontas, em = (raio: (i: number) => number, gira = 0) => Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2 + gira, q = raio(i); return `${(16 + Math.cos(a) * q).toFixed(1)},${(16 + Math.sin(a) * q).toFixed(1)}` }).join(' ')
  return (
    <svg className="insignia" width={tam} height={tam} viewBox="0 0 32 32" role="img" aria-label={r.nome}>
      <title>{r.nome}</title>
      <polygon points={em((i) => (i % 2 ? 10.5 : 15.5))} fill="#12081f" /><polygon points={em((i) => (i % 2 ? 9 : 13.4))} fill={r.sombra} /><polygon points={em((i) => (i % 2 ? 7.4 : 10.6))} fill={r.cor} />
      <rect x="12" y="12" width="8" height="8" transform="rotate(45 16 16)" fill={r.sombra} /><rect x="13.4" y="13.4" width="5.2" height="5.2" transform="rotate(45 16 16)" fill="#fff" />
    </svg>
  )
}
