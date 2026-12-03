# Pimentas Fight v24

Extraia o ZIP em uma pasta limpa. Na Vercel, use a pasta que contém `index.html` como raiz do projeto. O jogo é estático e não precisa de etapa de build.

## Organização

| Caminho | Conteúdo |
|---|---|
| `index.html` | Tela de entrada, seleção, partida e configurações |
| `js/` | Combate, efeitos, rounds, Arcade, Sobrevivência, controles, preferências e salas online |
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

## Carga do especial

Acertar um soco dá 4 pontos de carga e acertar um chute dá 6. Golpes bloqueados, esquivados ou fora de alcance não carregam a barra. A carga fica limitada a 100, e o botão **Carregar** continua disponível.

### Especiais atualizados

- **AllAbacate** — tira a bicicleta das costas, monta, avança e atropela o rival, depois cai da bicicleta. O golpe causa 19 pontos de dano quando acerta.
- **Larissa EL Pichula** — aumenta a cabeça e avança para dar uma cabeçada, causando 19 pontos de dano quando acerta.
- **Dani Molezinha** — derruba uma cama sobre o adversário, que fica preso e atordoado por 10 segundos. Ao acertar, Dani corre até essa mesma cama, deita e dorme por 5 segundos. Depois se levanta, sai de cima da cama e volta ao combate. A cama permanece no local até terminar o atordoamento. A defesa e a esquiva continuam disponíveis antes do impacto.

## Combo e treino

Acerte um **soco** de perto e aperte **chute** durante a animação do soco. O jogo encaixa o chute no fim do movimento se o primeiro golpe acertar. Se o chute atingir o rival antes que ele se recupere do soco, aparece **2 GOLPES**. Os golpes usam o dano e a carga de especial normais.

Em **Treino livre**, abra **Opções de treino** abaixo da arena para ligar ou desligar a guarda do adversário, encher o próprio especial ou reiniciar as posições, a vida e as barras. A tecla **B** continua alternando a guarda durante o treino. No controle, pause com **Start**, navegue até **Opções de treino** e confirme com **X**. Use **○** para voltar.

Em **Opções de treino → Exercício guiado**, escolha **Defesa** para bloquear três socos, **Combo** para encaixar soco seguido de chute ou **Especial** para carregar a barra e acertar o golpe. O objetivo e o progresso aparecem acima da arena. O jogo marca como concluído cada exercício que você completar neste navegador. Você pode repeti-lo ou selecionar **Treino livre** para voltar à prática sem objetivo.

## Tela e efeitos

O menu da seleção reúne **Modo de jogo**, **Replay**, **Configurações** e **Jogar** em uma faixa. **Recordes** aparece na mesma faixa ao selecionar Arcade. Durante a luta, **Configurações** fica junto dos comandos da partida.

Abra **Configurações → Tela** para ajustar os efeitos. A opção **Usar preferência do sistema** acompanha o ajuste de movimento reduzido do dispositivo. **Reduzidos** diminui os brilhos e as animações decorativas dos impactos e especiais e mantém os avisos de combate em texto. A preferência fica salva no navegador.

Em **Configurações → Tela**, o botão **Tela cheia** ocupa a tela quando o navegador permite. O atalho **F** faz o mesmo. Se a confirmação vier do gamepad sem a permissão de tela cheia, o jogo usa o modo ampliado dentro da janela. Pressione **F** ou use o mesmo botão para voltar. O volume e a opção de silenciar ficam em **Configurações → Áudio**.

## Modo Arcade

Escolha **Arcade · Campanha**, selecione seu lutador e inicie a sequência de cinco lutas contra a CPU. Cada campanha sorteia cinco das seis arenas, sem repetição, inclusive para a final. Repetir uma luta mantém a arena daquela etapa. A CPU reage mais rápido nas últimas lutas. O chefão provisório é Júnior Che Guevara. Se você jogar com ele, o chefão será Bruno TALARICO. A escolha do chefão fica em `arcadeBoss()` em `js/arcade.js` para receber personagens exclusivos do Arcade quando suas artes estiverem prontas.

Vença a luta para avançar. Empates e derrotas permitem repetir a mesma etapa. A campanha é da sessão atual e termina ao sair para a seleção. Depois de vencer o chefão, a tela de conclusão mostra o tempo em combate, o recorde e os desafios conquistados nessa campanha.

Abra **Recordes** na seleção do Arcade para consultar títulos e melhores tempos por lutador. O cronômetro soma os rounds jogados, incluindo aqueles de lutas repetidas. Os títulos, recordes e desafios são salvos no navegador. Cada lutador campeão ganha uma estrela na seleção do Arcade.

## Ranking compartilhado

Em **Arcade → Recordes → Online**, digite um nome de 2 a 24 caracteres e selecione **Ativar publicação** antes de iniciar a campanha. Conclua as cinco lutas para salvar seu tempo. A tabela compara os 20 melhores tempos e mantém o melhor de cada perfil. O perfil é retomado pelo nome no mesmo navegador. Pessoas com o mesmo nome em navegadores diferentes têm perfis separados.

O ranking serve para partidas casuais e recebe os tempos medidos pelo navegador. Quem joga sem publicar continua com seus títulos, desafios e recordes locais por lutador. Se o servidor estiver indisponível, o melhor tempo pendente é tentado novamente ao abrir ou atualizar o ranking, quando a conexão volta ou ao reabrir o jogo. Desativar a publicação descarta o tempo pendente desse perfil. Os recordes já publicados continuam na tabela.

### Ativar no seu projeto da Vercel

1. Faça o deploy da pasta que contém `index.html` e `api/`, com preset **Other** e configurações de build e diretório de saída padrão. A função fica em `/api/arcade-ranking`.
2. Conecte um banco **Upstash Redis** ao projeto pelo Marketplace da Vercel ou crie o banco no Upstash e adicione as variáveis `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN` nas configurações do projeto. Use o token com permissão de escrita. Esses valores ficam na Vercel.
3. Faça um novo deploy depois de configurar as variáveis. Abra **Recordes → Online** para conferir se a tabela está disponível.

O jogo e os recordes locais funcionam sem configurar o banco. As salas do duelo online são independentes do ranking.

## Modo Sobrevivência

Escolha **Sobrevivência**, um lutador e a arena inicial. Enfrente a CPU em lutas de um round de 60 segundos, com dificuldade progressiva até o nível máximo. A fila de adversários é sorteada sem repetir lutadores até a fila esgotar. A arena seguinte também é sorteada, evitando repetir a anterior.

Vença por nocaute ou termine o round com mais vida. Entre vitórias, conserve a carga do especial e a vida restante, recuperando 12 pontos de vida até o máximo de 100. O adversário começa cada luta com a vida cheia. Uma derrota ou empate encerra a sequência.

O número de vitórias consecutivas e o recorde por lutador são mostrados durante as lutas e na seleção. O recorde é salvo no navegador a cada vitória, inclusive se você sair antes de completar a sequência.

## Replay

A última luta concluída no Solo, Duelo local, Arcade ou Sobrevivência fica salva neste navegador. Use **Rever luta** na tela do resultado ou **Replay** no menu da seleção. A próxima luta concluída nesses modos substitui a gravação anterior.

O replay abre em uma janela que usa quase toda a tela e mantém a arena no formato original. A gravação reúne os rounds da luta e pula as pausas e as contagens de início. Use **Reproduzir**, a barra de posição e o seletor de velocidade para rever os golpes. A reprodução acompanha a preferência de efeitos visuais. Com o controle, esquerda e direita na barra pulam em passos de dois segundos e ○ fecha o painel.

## Partidas e salas

O treino continua livre e a Sobrevivência usa um round por adversário. Os demais modos usam até três rounds de 60 segundos. A série termina ao chegar a duas vitórias ou após o terceiro round. Em caso de tempo esgotado, vence quem tiver mais vida. Rounds empatados não dão ponto.

## Duelo online

1. Selecione seu lutador e **Duelo · Pela internet**. O anfitrião também escolhe a arena.
2. Um jogador escolhe **Criar sala**. Compartilhe o código ou use **Copiar convite**.
3. O convidado pode abrir o link, escolher seu lutador e usar **Abrir convite**. Também é possível digitar o código em **Entrar na sala**.
4. Quando o adversário entrar, o anfitrião seleciona **Iniciar luta**. A revanche começa depois da confirmação dos dois jogadores.

O jogo informa quando a luta está sincronizando ou quando a conexão fica instável. Para sair durante a luta usando o controle, abra as configurações com Start e selecione **Sair da sala**. O anfitrião pode receber outro convidado se alguém sair antes de começar.

As versões v14 a v24 usam o mesmo protocolo de duelo online. A carga por acerto exige que o anfitrião use a v19 ou posterior. O combo exige que o anfitrião use a v21 ou posterior. Para visualizar e executar corretamente o especial atualizado da Dani, ambos devem usar a v24 ou posterior. O jogo precisa estar hospedado em HTTPS. A sala usa o servidor público EMQX pelo endpoint `wss://broker.emqx.io:8084/mqtt`. Se a rede bloquear esse endereço, os modos locais seguem disponíveis.
