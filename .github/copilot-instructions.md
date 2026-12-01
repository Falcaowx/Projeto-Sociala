# Projeto: Jornada DS (jogo educativo 2D, Canvas + React/TypeScript)

## Estado atual
- Stack: React 18 + TypeScript + Vite + HTML5 Canvas 2D + CSS (`css/style.css`).
- Interface (HUD, diálogo, batalha, contrato, minijogos, controles) componentizada em `src/components/`.
- Motor em migração gradual de `src/main.js` para módulos TypeScript:
  - `src/types/` e `src/constants/` (tipos e constantes)
  - `src/data/` (diálogos, mapas, chefes e dados de minijogos)
  - `src/systems/` (`Sound`, `SaveSystem`, `DialogueSystem`, `InputSystem`)
  - `src/minigames/` (os 8 minijogos + `lifecycle.ts` + `types.ts`)
- Canvas 2D 480x320 para o mapa (tiles de 32px, grade 15x10, câmera fixa).
- Estado global em `state` (`title`, `explore`, `dialogue`, `minigame`, `battle`, `contract`, `hof`).

## Objetivo da refatoração
Concluir a modularização do `src/main.js` em TypeScript tipado e fácil de manter, SEM mudar o comportamento visual, sonoro ou de regras do jogo.

## Regras obrigatórias
1. Refatoração só move e organiza código. NUNCA altere regras de jogo, textos, dados de mapas, missões, dano, HP ou `id`s de elementos do DOM.
2. Faça somente o passo pedido. Se achar algo a melhorar fora do escopo, apenas avise no final sem alterar.
3. Preserve nomes de funções, classes e `id`s, a menos que o passo peça para renomear.
4. Não instale novas bibliotecas sem autorização explícita.
5. Sem dependências circulares. Ordem de dependência:
   `types/constants -> data -> systems -> render -> minigames -> main`.
   Módulos em `data/` podem importar apenas de `types/` e `constants/`.
6. Ao extrair código que manipula DOM, prefira `addEventListener` (com limpeza/cleanup) em vez de handlers globais inline (`onclick=`).
7. TypeScript estrito: evite `any`; use tipos explícitos (`CanvasRenderingContext2D`, interfaces, etc.) e não introduza novos warnings no ESLint.
8. Validação padrão ao terminar o passo: rode apenas `npx tsc --noEmit`, `npm run lint` e `npm run build`. NÃO abra navegador/Playwright nem rode comandos de `git` a menos que seja explicitamente pedido.
9. Explique as mudanças de forma curta e simples.
10. Nunca corrija bugs nem mude regras durante a refatoração; apenas registre em `BACKLOG.md` se solicitado.

## Estrutura alvo
src/
  App.tsx            composição da interface React
  main.tsx           ponto de entrada React
  main.ts            orquestrador enxuto do motor (migrado de main.js)
  components/        componentes React (HUD, overlays, canvas, controles)
  constants/         constantes do jogo
  types/             interfaces e tipos TypeScript
  data/              maps, dialogues, bosses, minigames (sem lógica)
  systems/           Sound, SaveSystem, DialogueSystem, InputSystem, BattleSystem, ContractSystem
  render/            CharacterRenderer, MapRenderer
  minigames/         devM1/M2, manutM1/M2, admM1/M2, redesM1/M2, lifecycle, types