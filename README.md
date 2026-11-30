# Pimentas Fight v13

Extraia o ZIP em uma pasta limpa. Na Vercel, use a pasta que contém `index.html` como raiz do projeto. O jogo é estático e não precisa de etapa de build.

## Organização

| Caminho | Conteúdo |
|---|---|
| `index.html` | Tela de entrada, seleção, partida e configurações |
| `js/` | Combate, efeitos, rounds, Arcade, controles, preferências e salas online |
| `css/` | Estilos da interface |
| `assets/arenas/` | Seis arenas e a arte de prévia |
| `assets/fighters/` | Retratos, sprites dos lutadores e animações por quadro do Bruno |
| `assets/effects/` | Sprites de objetos e personagens dos especiais |
| `assets/ui/` | Abertura, textura, VS e artes de impacto |
| `assets/audio/` | Trilha do jogo |

## Controles

Conecte o controle por USB ou Bluetooth e pressione qualquer botão na abertura. A detecção aplica um layout inicial. No PS2, **X confirma** e **○ volta**. Use o direcional, o analógico ou L1/R1 para navegar. **Start** confirma o item em foco como alternativa e pausa o combate local. **Select** volta nos menus.

- **Configurar adaptador USB** — selecione o dispositivo em **Configurações → Controles** e escolha **Configurar controle**. Pressione os botões físicos na ordem indicada. O X fica com confirmar e pular, e a bolinha com voltar e chutar. Depois de registrar X e ○, você pode salvar com Start ou configurar os demais botões antes de salvar.
- **Testar o sinal** — a seção **Controles** exibe o sinal atual e o último recebido do controle selecionado. Se o navegador só mostrar sinais do analógico, Start e Select, confira se os botões aparecem no teste de controle do sistema. No Windows, abra `joy.cpl` e selecione **Propriedades → Testar** para comparar.
- **Personalização** — use **Personalizado 1** ou **Personalizado 2** e **Editar mapeamento** para trocar ações específicas e salvá-las separadamente.
- **Combate (PlayStation)** — direcional ou analógico para mover, X para pular, □ para soco, ○ para chute, R3 ou ↓ para abaixar, L1 para defender, R1 para carregar e △ para especial.
- **Duelo local** — use teclado, teclado com controle ou dois controles.

## Modo Arcade

Escolha **Arcade · Campanha**, selecione seu lutador e inicie a sequência de cinco lutas contra a CPU. A rota passa pelo Terminal Pimentas, CRT, Sagres, Feira do Rolo e Freeball. A CPU reage mais rápido nas últimas lutas. O chefão é Júnior. Se você jogar com ele, o chefão será Bruno.

Vença a luta para avançar. Empates e derrotas permitem repetir a mesma etapa. A campanha é da sessão atual e termina ao sair para a seleção. Depois de vencer o chefão, a tela de conclusão marca as cinco vitórias.

## Partidas e salas

O treino continua livre. Os outros modos usam até três rounds de 60 segundos. A série termina ao chegar a duas vitórias ou após o terceiro round. Em caso de tempo esgotado, vence quem tiver mais vida. Rounds empatados não dão ponto.

O duelo online usa o código de sala. Os dois jogadores devem abrir esta mesma versão para entrar na mesma sala.
