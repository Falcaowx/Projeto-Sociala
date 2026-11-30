## Componentização (React)
- Componentizar NÃO muda comportamento, regras, textos nem visual.
  Problemas achados vão para BACKLOG.md, sem corrigir.
- `systems/`, `constants/` e `types/` são lógica pura: NÃO importam React
  e NÃO são alterados, exceto para corrigir imports.
- Componentes só renderizam e despacham ações. Nenhuma regra de jogo
  (dano, progresso, colisão) dentro de componente.
- Dados que mudam a cada frame (posição do jogador, frame de animação)
  ficam em useRef, nunca em useState (evita re-render a 60 fps).
  useState/useReducer só para o que muda a interface (modo/tela, falas,
  HP, menus).
- Todo setInterval, setTimeout, requestAnimationFrame e addEventListener
  vira useEffect COM função de limpeza (o React StrictMode roda efeitos
  duas vezes em desenvolvimento).
- AudioContext é um singleton fora do React.
- Um componente por arquivo, com props tipadas. Sem dependência circular.  