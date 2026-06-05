# 🎮 Party Games

Plataforma de jogos de grupo com temas gerados por IA. Feita para jogar com amigos!

## Jogos disponíveis

### 🎯 Palpite
A IA gera um contexto curioso e uma pergunta numérica. Os jogadores escrevem seus palpites no papel e quem chegar mais perto da resposta real ganha o ponto!

### 🤔 Duvido
Jogo de duplas com leilão! Um jogador lança ("meu parceiro consegue falar 10 itens em 1 minuto"), o outro time pode subir o lance ou duvidar. Se duvidado, o parceiro tem 60 segundos para provar — a IA já sabe a lista de respostas válidas para validar.

## Stack

- **React + Vite + TypeScript**
- **Tailwind CSS v4**
- **Zustand** — state management
- **React Router** — navegação
- **Groq SDK** — IA (Llama 4, gratuito)

## Setup

1. Clone o repositório
2. Instale as dependências:
   ```bash
   npm install
   ```
3. Crie o arquivo `.env.local` na raiz com sua chave do [Groq](https://console.groq.com):
   ```
   VITE_GROQ_API_KEY=sua_chave_aqui
   ```
4. Rode o projeto:
   ```bash
   npm run dev
   ```

## Estrutura

```
src/
  pages/
    Home/           # Tela inicial
    Setup/          # Config do Palpite
    Game/           # Jogo do Palpite
    Scoreboard/     # Placar do Palpite
    Duvido/
      Setup/        # Config do Duvido (duplas)
      Game/         # Jogo do Duvido
      Scoreboard/   # Placar do Duvido
  components/
    ui/             # Button, Card, Badge, ProgressBar
  services/
    groq.ts         # Integração Groq AI (Palpite + Duvido)
  store/
    gameStore.ts    # Estado do Palpite
    duvidoStore.ts  # Estado do Duvido
  types/
    game.ts
    duvido.ts
```
