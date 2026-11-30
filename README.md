# Pimentas Fight v9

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

Conecte o controle no sistema por USB ou Bluetooth. Pressione um botão com o jogo aberto para ativar a detecção. Em **Configurações → Controles**, atribua um dispositivo a cada jogador ou use a atribuição automática. O painel mostra os botões pressionados e permite alterar o mapeamento.

- **Menus** — direcional ou analógico para navegar, botão inferior para confirmar, botão direito para voltar.
- **Combate** — direcional ou analógico para mover e pular, botão inferior para soco, esquerdo para chute, LB/L1 para defender, RB/R1 para carregar e botão superior para o especial. Start abre a pausa local ou as configurações no online.
- **Duelo local** — use teclado, teclado com controle ou dois controles.

O treino continua livre. Os outros modos usam até três rounds de 60 segundos. A série termina ao chegar a duas vitórias ou após o terceiro round. Em caso de tempo esgotado, vence quem tiver mais vida. Rounds empatados não dão ponto.

O duelo online usa o código de sala. Os dois jogadores devem abrir esta mesma versão para entrar na mesma sala.
