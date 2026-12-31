# Zynk Arena

Minijogo de fã com os 151 Pokémon de Kanto, feito com React e TypeScript e ligado à [PokéAPI](https://pokeapi.co).

- **Pokédex:** busca por nome, número e tipo; ficha com fraquezas, evoluções, golpes, som e onde encontrar.
- **Batalha livre:** escolha qualquer um dos 151 para você e para o rival, em 1, 3 ou 6 contra o mesmo número.
- **Jornada:** ande pelo mapa, encontre Pokémon na grama alta, pesque, capture, evolua, vença os oito ginásios e a Liga e vá atrás dos lendários.

## Como rodar

Precisa do Node 22.12 ou mais novo.

```bash
npm install
npm run dev
```

| Comando | O que faz |
|---|---|
| `npm test` | Roda os testes, com batalhas e jornadas inteiras simuladas |
| `npm run build` | Gera a versão para publicar, na pasta `dist` |
| `npm run lint` | Confere o código |
| `npm run dados` | Baixa de novo as tabelas da PokéAPI e refaz os arquivos de `src/dados` |

## Publicar na Vercel

Importe o repositório e clique em Deploy. A Vercel reconhece o Vite sozinha.

## Como o código está dividido

```
scripts/gerar-dados.mjs   monta atributos, golpes e tipos a partir das tabelas da PokéAPI
src/dominio/              regras do jogo, sem nada de tela
  batalha.ts              turnos, dano, status, captura e experiência
  ia.ts                   como o rival escolhe o golpe
  areas.ts, jornada.ts    mapas, encontros, ginásios e progresso
src/api/                  PokéAPI (com cache no navegador) e sons
src/componentes/          combate, mapa em canvas e peças comuns
src/telas/                as páginas
```

A batalha é uma função pura: recebe a situação e as duas ações e devolve a situação nova com a lista do que aconteceu. A tela só conta essa história na ordem. Por isso dá para testar milhares de turnos sem abrir o navegador.

## O que é igual e o que é diferente do FireRed

Seguem a terceira geração: fórmula de dano, físico ou especial pelo tipo do golpe, tabela de tipos, golpes por nível, evoluções, fórmula de captura e times dos líderes.

Simplificado de propósito: a experiência rende mais e é dividida com o time, quem evolui por troca evolui no nível 36, e não há clima, natureza, itens segurados nem habilidades (só a de flutuar). Alguns golpes raros ficaram de fora. O mapa é original.

## A primeira versão

Este projeto começou como Pokémon Battle Arena, com Charizard contra Pikachu e um servidor em Java (Spring Boot) que respondia o resultado. Nesta versão as regras rodam no navegador, então o jogo não para se o servidor cair.

## Créditos

Projeto de fã, para estudo e sem fins comerciais, sem ligação com as empresas. Pokémon e os nomes dos personagens são marcas da Nintendo, Creatures Inc. e GAME FREAK. Dados, imagens e sons vêm da PokéAPI e não estão neste repositório como arquivos de imagem ou áudio.

Feito por Levy de Andrade.
