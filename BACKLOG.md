# Backlog

Itens verificados no código atual, sem correções nesta etapa:

- [ ] Ampliar o auto-save para além da conclusão de missões; o salvamento automático ocorre em `completeMission()`, enquanto o botão de salvar continua manual.
- [ ] Iniciar a música de exploração ao começar um jogo novo; `startGameFromTitle()` toca o efeito de sucesso, mas não inicia `Sound.setBgm('explore')`.
- [ ] Remover estilos inline do HTML e dos templates HTML gerados em JavaScript.
- [ ] Centralizar os números fixos restantes de desenho, minijogos e combate; os valores básicos de tile, grade, velocidade e canvas já estão em constantes, mas ainda há literais numéricos espalhados.
- [ ] Avaliar e integrar a funcionalidade “pátio novo” associada ao commit `46f9260`.
- [ ] Limpar avisos do ESLint em `src/main.js` nas fases de modularização (variáveis não utilizadas `e` em blocos `catch`, blocos `catch` vazios e atribuições sobrescritas `obj`, `dmg`, `msg`).

Nota: o tile 9 já é tratado como sólido em `isSolidAt()` e não é um problema pendente.

FUNCIONALIDADE: sprites de personagem em PNG, substituindo o desenho por código.
Contexto: o jogo (React + TS) desenha os personagens com drawPixelChar.
Tenho sprite sheets PNG (quadros de <32x32>, linhas = direção na ordem
baixo, esquerda, direita, cima; colunas = quadros da caminhada) em
public/sprites/<nome>.png.
1. Criar constants/sprites.ts com o tipo SpriteSheet e a ficha do <personagem>.
2. Criar systems/sprites.ts para carregar as imagens ANTES de iniciar o jogo
   (Promise.all), com tela de carregamento simples.
3. Criar rendering/drawSprite.ts (sem suavização, posições arredondadas).
4. No desenho do <personagem>, usar drawSprite. Se a imagem não estiver
   carregada ou der erro, usar drawPixelChar como reserva.
5. O quadro da animação passa pelos quadrosCaminhada enquanto o personagem
   anda e fica no quadro 0 quando parado. Esse contador fica em useRef.
6. Não alterar colisão, movimento, velocidade nem regras do jogo.
7. Fazer só o jogador nesta rodada. Eu peço os NPCs depois.
Rodar o build e o checklist de regressão.