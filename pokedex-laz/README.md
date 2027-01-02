# Pokédex LAZ

Jogo de fã com todos os 1.025 Pokémon, de Kanto a Paldea: batalha online com ranking, Pokédex e montagem de times. Feito por [Levy Andrade](https://portif-lio-levy-andrade.vercel.app/) por nostalgia de infância, com React, TypeScript e dados da [PokéAPI](https://pokeapi.co). É um projeto de estudo, sem fins comerciais.

**Jogar:** https://poke-arena-laz.vercel.app

- **Pokédex:** busca por nome, número, região, tipo e jogo; ficha com fraquezas, golpes e som.
- **Onde encontrar:** em 24 jogos, de Red e Blue a Legends: Z-A, com lugar, método, nível, chance, horário, clima e exclusivos de versão. Diga qual jogo você está jogando e a Pokédex inteira se ajusta.
- **Como evolui:** nível, item, troca e condições, com os jogos em que cada jeito vale.
- **Times:** até 12 times de seis, com ordem e quatro golpes à sua escolha entre os que o Pokémon aprende.
- **Online:** cada pessoa tem um código. Passe o seu, ou mande o link, e batalhem em 1, 3 ou 6 contra o mesmo número.
- **Poderes especiais:** Mega Evolução, Dynamax ou Gigantamax, Terastal e Golpe Z. Cada Pokémon leva um, usa uma vez por batalha, e o time só pode ter um de cada.
- **Ranking:** cadastro com nome e senha, busca de adversário e pontos que sobem e descem, de Novato a Lenda.
- **Cenários e animações:** oito cenários em pixel, um efeito para cada tipo de golpe e cenas próprias para Mega, Dynamax, Terastal e Golpe Z, tudo desenhado por código.
- **Trilha original:** três músicas e uma fanfarra, tocadas nota por nota pelo navegador.
- **Treino:** contra o computador, um rival surpresa ou times inspirados nos campeões de cada região.

## Como rodar

Precisa do Node 22.12 ou mais novo.

```bash
npm install
npm run dev
```

| Comando | O que faz |
|---|---|
| `npm test` | Roda os testes, com batalhas e salas online inteiras simuladas |
| `npm run build` | Gera a versão para publicar, na pasta `dist` |
| `npm run lint` | Confere o código |
| `npm run locais` | Refaz os arquivos de `src/dados/onde` |
| `npm run dados` | Baixa de novo as tabelas da PokéAPI e refaz os arquivos de `src/dados` |

## Publicar na Vercel

Importe o repositório, escolha a pasta `pokedex-laz` em Root Directory e clique em Deploy.

O ranking usa um projeto [Supabase](https://supabase.com). Para ter o seu, rode `supabase/ranking.sql` no SQL Editor e defina `VITE_BANCO_URL` e `VITE_BANCO_CHAVE` (a chave pública). Sem o banco, todo o resto do jogo funciona.

## Como funciona a batalha online

Os dois navegadores se ligam direto um no outro (WebRTC, com a biblioteca [PeerJS](https://peerjs.com)). Um servidor público e gratuito do PeerJS só apresenta os dois pelo código.

1. Quem desafia vira o anfitrião.
2. Cada um manda a sua ação. O anfitrião confere se ela é possível, calcula o turno e devolve o resultado já virado para o lado do outro.
3. As duas telas contam a mesma história, cada uma do seu ponto de vista.

Limites: os dois precisam estar com a página aberta; recarregar encerra a batalha; algumas redes de empresa ou escola bloqueiam esse tipo de conexão. O anfitrião calcula os turnos, então é um modelo para jogar entre amigos, não para campeonato.

Para usar um [servidor PeerJS próprio](https://github.com/peers/peerjs-server), defina `VITE_PEER_HOST`, `VITE_PEER_PORT` e `VITE_PEER_PATH`.

## Como funciona o ranking

- As tabelas ficam num esquema que a API não mostra. O site só chama funções, com a chave pública.
- A senha é guardada com bcrypt e a sessão, só como hash. Cinco senhas erradas bloqueiam o nome por cinco minutos.
- Os dois jogadores informam o resultado. Se alguém admite a derrota, vale na hora; se os dois dizem que venceram, a partida é anulada; se o perdedor some, vale depois de dez minutos.
- Os pontos seguem a conta do xadrez (Elo). A mesma dupla só vale ponto cinco vezes por dia.

Limite: como a batalha roda nos navegadores, isso segura trapaça comum, não alguém decidido a fraudar.

## Como o código está dividido

```
scripts/gerar-dados.mjs   monta atributos, golpes e tipos a partir das tabelas da PokéAPI
scripts/gerar-locais.mjs  monta os locais e as evoluções de cada jogo
src/dominio/              regras, sem nada de tela
  batalha.ts              turnos, dano, status e a visão espelhada do outro jogador
  sala.ts                 desafio, preparo, turnos e revanche entre dois jogadores
  mecanicas.ts            Mega, Dynamax, Terastal e Golpe Z: regras e golpes
  times.ts                times salvos e validação
  ia.ts                   como o computador escolhe
  ranks.ts                posições do ranking
src/cena/                 cenários, efeitos dos golpes e roteiro das cenas
src/api/                  PokéAPI (com cache no navegador), conexão online, conta, sons e trilha
supabase/ranking.sql      tabelas e funções do ranking
src/componentes/          tela de combate e peças comuns
src/telas/                as páginas
```

## O que segue os jogos e o que é simplificado

Seguem os jogos atuais: atributos, os 18 tipos, golpe físico ou especial, a fórmula de dano, status e a lista de golpes do jogo mais novo em que cada Pokémon aparece.

Ficou de fora: habilidades (só entram a de flutuar e a do Shedinja), itens, clima, terrenos, armadilhas e formas regionais. Golpes que dependem disso não aparecem na lista. Alguns golpes novos têm o efeito simplificado.

Nos poderes especiais, a Mega muda tipo e atributos, mas não a habilidade; os golpes Max não criam clima nem terreno; só golpes de ataque viram Golpe Z, sem os exclusivos de cada Pokémon; e Megas que dependem de forma alternativa, como a de Floette, ficaram de fora.

## De onde vêm os locais

- De Red e Blue a Sword e Shield: tabelas da [PokéAPI](https://github.com/PokeAPI/pokeapi).
- Brilliant Diamond e Shining Pearl, Legends: Arceus, Scarlet e Violet e Legends: Z-A: áreas do [PKHeX](https://github.com/kwsch/PKHeX). Nesses quatro não há porcentagem de chance. Os exclusivos de Scarlet e de Violet foram conferidos em guias e estão em uma lista no gerador.

Ficam de fora: Tera Raids, distribuições e eventos por tempo limitado. "Só por troca" quer dizer que as fontes não registram um jeito de conseguir sozinho naquele jogo.

## Histórico

1. **Pokémon Battle Arena:** Charizard contra Pikachu, com servidor em Java (Spring Boot).
2. **Arena:** os 151 de Kanto e uma jornada com mapa.
3. **Pokédex LAZ:** todas as regiões e batalha entre duas pessoas.

## Créditos

Projeto de fã, para estudo e sem fins comerciais, sem ligação com as empresas. Pokémon e os nomes dos personagens são marcas da Nintendo, Creatures Inc. e GAME FREAK. Dados, imagens e sons vêm da PokéAPI, e parte dos locais, do PKHeX. Imagens e sons não estão neste repositório como arquivos.

Feito por Levy de Andrade.
