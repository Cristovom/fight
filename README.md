# Pimentas Fight v10

Extraia o ZIP em uma pasta limpa. Na Vercel, use a pasta que contém `index.html` como raiz do projeto. O jogo é estático e não precisa de etapa de build.

## Organização

| Caminho | Conteúdo |
|---|---|
| `index.html` | Tela de entrada, seleção, partida e configurações |
| `js/` | Combate, efeitos, rounds, controles, preferências e salas online |
| `css/` | Estilos da interface |
| `assets/arenas/` | Seis arenas e a arte de prévia |
| `assets/fighters/` | Retratos, sprites dos lutadores e animações por quadro do Bruno |
| `assets/effects/` | Sprites de objetos e personagens dos especiais |
| `assets/ui/` | Abertura, textura, VS e artes de impacto |
| `assets/audio/` | Trilha do jogo |

## Controles

Conecte o controle por USB ou Bluetooth e pressione um botão com o jogo aberto. A detecção preenche o mapeamento automaticamente. A seção **Configurações → Controles** mostra o layout detectado e os comandos que o navegador recebe. Para adaptadores com identificação genérica, experimente **Layout do controle → PS2 USB**.

- **Menus** — direcional ou analógico para navegar, × para confirmar, ○ para voltar.
- **Combate (PlayStation)** — direcional ou analógico para mover, × para pular, □ para soco, ○ para chute, R3 ou ↓ para abaixar, L1 para defender, R1 para carregar e △ para especial.
- **Personalização** — selecione o jogador e **Personalizado 1** ou **Personalizado 2**. Em **Editar mapeamento**, selecione a ação e pressione o botão. Direções também aceitam o analógico ou o direcional. Clique em **Salvar perfil** para aplicar e manter os ajustes no navegador.
- **Duelo local** — use teclado, teclado com controle ou dois controles.

O treino continua livre. Os outros modos usam até três rounds de 60 segundos. A série termina ao chegar a duas vitórias ou após o terceiro round. Em caso de tempo esgotado, vence quem tiver mais vida. Rounds empatados não dão ponto.

O duelo online usa o código de sala. Os dois jogadores devem abrir esta mesma versão para entrar na mesma sala.
