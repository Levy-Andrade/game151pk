import type { Tipo } from './dados'

export interface Lider { id: string; nome: string; insignia: string; tipo: Tipo; fala: string; vencido: string; time: [number, number][] }

/** Times do FireRed: [número do Pokémon, nível] */
export const GINASIOS: Lider[] = [
  { id: 'brock', nome: 'Brock', insignia: 'Rocha', tipo: 'rock', fala: 'Minha defesa é dura como pedra. Mostre do que você é capaz!', vencido: 'Você quebrou a minha defesa. A insígnia é sua.', time: [[74, 12], [95, 14]] },
  { id: 'misty', nome: 'Misty', insignia: 'Cascata', tipo: 'water', fala: 'Meu negócio é atacar com tudo, com Pokémon de água!', vencido: 'Você é bom mesmo. Leve a Insígnia Cascata!', time: [[120, 18], [121, 21]] },
  { id: 'surge', nome: 'Lt. Surge', insignia: 'Trovão', tipo: 'electric', fala: 'Prepare-se para levar um choque, novato!', vencido: 'Que energia! Você mereceu esta insígnia.', time: [[100, 21], [25, 18], [26, 24]] },
  { id: 'erika', nome: 'Erika', insignia: 'Arco-íris', tipo: 'grass', fala: 'Que tarde agradável… Ah, você veio para uma batalha?', vencido: 'Reconheço a minha derrota. Foi uma bela luta.', time: [[71, 29], [114, 24], [45, 29]] },
  { id: 'koga', nome: 'Koga', insignia: 'Alma', tipo: 'poison', fala: 'Sono, veneno e confusão. Sinta o terror de um ninja!', vencido: 'Você provou o seu valor. Aqui está a Insígnia Alma.', time: [[109, 37], [89, 39], [109, 37], [110, 43]] },
  { id: 'sabrina', nome: 'Sabrina', insignia: 'Pântano', tipo: 'psychic', fala: 'Eu já tinha visto a sua chegada. E não gosto de lutar.', vencido: 'Isto eu não previ. A insígnia é sua.', time: [[64, 38], [122, 37], [49, 38], [65, 43]] },
  { id: 'blaine', nome: 'Blaine', insignia: 'Vulcão', tipo: 'fire', fala: 'Meus Pokémon de fogo queimam tudo pela frente. Trouxe pomada?', vencido: 'Eu virei cinza! Leve a Insígnia Vulcão.', time: [[58, 42], [77, 40], [78, 42], [59, 47]] },
  { id: 'giovanni', nome: 'Giovanni', insignia: 'Terra', tipo: 'ground', fala: 'Então você chegou até aqui. Vai conhecer a dor de verdade.', vencido: 'Uma luta de verdade. Leve a insígnia e esta Master Ball.', time: [[111, 45], [51, 42], [31, 44], [34, 45], [111, 50]] },
]

export const LIGA: Lider[] = [
  { id: 'lorelei', nome: 'Lorelei', insignia: '', tipo: 'ice', fala: 'Ninguém entende o gelo melhor do que eu. Seu time vai congelar!', vencido: 'Você é mais forte do que eu pensava. Siga em frente.', time: [[87, 52], [91, 51], [80, 52], [124, 54], [131, 54]] },
  { id: 'bruno', nome: 'Bruno', insignia: '', tipo: 'fighting', fala: 'Treinei a vida toda ao lado dos meus Pokémon. Vamos lá!', vencido: 'Minha parte acabou. Vá encarar o próximo.', time: [[95, 51], [107, 53], [106, 53], [95, 54], [68, 56]] },
  { id: 'agatha', nome: 'Agatha', insignia: '', tipo: 'ghost', fala: 'Vou mostrar como uma treinadora de verdade luta, criança.', vencido: 'Você tem talento, admito. Pode passar.', time: [[94, 54], [42, 54], [93, 53], [24, 56], [94, 58]] },
  { id: 'lance', nome: 'Lance', insignia: '', tipo: 'dragon', fala: 'Dragões são criaturas míticas. Difíceis de achar e de vencer!', vencido: 'Meus dragões perderam. Mas ainda falta um desafio…', time: [[130, 56], [148, 54], [148, 54], [142, 58], [149, 60]] },
]

/** O campeão é o seu rival: ele fica com o inicial que leva vantagem sobre o seu. */
export function campeao(inicial: number, nome: string): Lider {
  const final = ({ 1: 6, 4: 9, 7: 3, 25: 136 } as Record<number, number>)[inicial] ?? 6
  const resto = [103, 130, 59].filter((x) => (final === 6 || final === 136 ? x !== 59 : final === 9 ? x !== 130 : x !== 103)).map((x) => [x, 59] as [number, number])
  return { id: 'campeao', nome, insignia: '', tipo: 'normal', fala: 'Cheguei primeiro! Sou o campeão. Vai encarar?', vencido: 'Não acredito… Você é o novo campeão da Liga!', time: [[18, 59], [65, 57], [112, 59], ...resto, [final, 63]] }
}
