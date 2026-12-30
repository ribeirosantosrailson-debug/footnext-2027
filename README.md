# FootNext 2027 · World Edition

Jogo de gestão de futebol em português para Android e navegador. A série 10 inclui seis ligas e 116 clubes. Os elencos e torneios são uma simulação a partir da base do projeto, com atletas reais e gerados. Os dados não representam uma lista oficial atualizada.

## Atualização 10.1.0 · Campeonatos jogáveis

**Na carreira**, use Início ou Liga → Calendário. A copa nacional e os torneios para os quais o clube se classificou entram entre as rodadas da liga. Escolha Acompanhar ou Simular a cada jogo. A Supercopa e o Mundial aparecem no fim da temporada para os classificados. Os comandos de avanço rápido dos mods continuam simulando as partidas até a data escolhida.

- As chaves e os jogos que já tiveram resultado permanecem salvos. Novas copas nacionais incluem todos os clubes da liga. A fase preliminar define as últimas vagas nas oitavas.
- Na primeira temporada, os participantes continentais vêm da base do jogo. Na temporada seguinte, as oito primeiras vagas brasileiras vão para a Libertadores e as seis seguintes para a Sul-Americana. Na Europa, a classificação de cada liga distribui as vagas já previstas na base.
- No mata-mata, um empate leva aos pênaltis. Escolha a direção do chute e da defesa ou simule as cobranças.
- **Jogar campeonato** abre o modo livre antes ou durante a carreira. São seis ligas, seis copas nacionais, Libertadores, Sul-Americana, Champions League, Supercopa e Mundial. Os clubes que só aparecem no cenário internacional recebem elencos simulados. No Mundial livre, você escolhe os quatro participantes.
- Cada campeonato do modo livre tem um progresso próprio neste aparelho. Iniciar outra campanha da mesma competição substitui o progresso anterior após confirmação. Esses jogos não alteram o caixa ou os títulos da carreira e não estão no arquivo de exportação da carreira.
- A versão 10.0.1 recebe o novo pacote pelo canal estável. Abra a engrenagem, toque em Verificar atualização e reabra o jogo depois do aviso. Nenhuma reinstalação é necessária.

## Começar a jogar

Na primeira instalação da série 10, use o APK gerado em **Actions → FootNext Android → Artifacts** ou a versão HTML portátil em um navegador recente. A versão anterior do projeto ainda não possuía o cliente OTA.

Antes de trocar de aplicativo ou limpar os dados, abra **Carreiras → Exportar .json**. No novo jogo, use **Carreiras → Importar .json**. Valide o clube e a rodada e guarde a cópia externa. A importação aceita o formato 6 original e o atual, 7. Também tenta ler versões 3 a 5 que tenham os campos necessários. O jogo não envia os saves para servidores. Cada navegador e instalação possuem armazenamento próprio.

A engrenagem abre som, vibração, tema, qualidade gráfica, lances interativos e atualização. Com uma carreira aberta, o botão de controles deslizantes abre a **Central de mods**.

## O que dá para jogar

- Escolha um clube ou funde um novo na vaga de um dos participantes. Edite orçamento, estádio, três uniformes, escudo e elenco. O pré-jogo sugere uma combinação para distinguir as duas equipes.
- Acompanhe a partida em campo 2D com perspectiva, duas câmeras, velocidade variável, até cinco trocas e decisões de chute. Ou simule usando o mesmo motor. Veja posse, finalizações, gols esperados, notas e reconstituições dos lances. Toque em uma finalização no mapa de chutes para rever a jogada. O xG é uma estimativa interna do jogo.
- Ajuste formação, pressão, altura da defesa, velocidade, corredor, batedores e funções individuais. Converse com o elenco, faça promessas e acompanhe o efeito no vínculo.
- Observe alvos, discuta contratos e negocie transferências com parcelas e bônus. Evolua as instalações, acompanhe as outras ligas e consulte o histórico do treinador.
- Crie campeonatos paralelos com quatro ou seis participantes e convoque uma seleção. A nacionalidade inicial é inferida da liga do jogador e pode ser alterada no editor.
- Personalize as regras, use os atalhos de carreira, jogue desafios ou compartilhe um pacote FN1 de clubes e jogadores. Importe pacotes antes da primeira rodada. A cópia de recuperação acompanha a última edição e há três espaços manuais além do automático.

## Pesquisa e decisões de design

| Referência consultada | Aplicação no FootNext |
| --- | --- |
| [FM Mobile](https://www.footballmanager.com/fm26/features/football-manager-26-mobile-new-features-showcase) | Continuidade de carreira e informações para decidir antes da partida |
| [Desafios no FM Mobile](https://www.footballmanager.com/the-dugout/dominate-fm26-mobile-challenges) | Cenários de dívida, base e reconstrução |
| [eFootball](https://www.konami.com/efootball/en-us/page/2024/versioninfo_v3-60) | Instruções individuais e plano tático acessíveis no celular |
| [Top Eleven](https://manager.topeleven.com/news/top-eleven-3d-launch) | Câmera de transmissão e leitura do jogo durante a simulação |
| [Dream League Soccer](https://support.ftgames.com/hc/en-us/articles/40155045992082-Kit-Editor-Help) | Identidade visual editável e padrões de uniforme |

O campo usa projeção em Canvas, com personagens estilizados e movimento procedural. Partidas online e um motor de personagens 3D completos ficam fora desta edição. O tema musical, a torcida, a arte do estádio e as fontes são locais. As licenças das fontes acompanham os arquivos em `assets/`.

## Construção e testes

Use Node.js 22. Para Android, use também JDK 17 e o SDK Android compatível com o Capacitor 6.

```sh
npm install
npm test
node tools/build.mjs --portable
```

O HTML autônomo é gravado em `www/FootNext-<versão>.html`. Para a versão de pasta, abra `index.html` junto de `updates/`. Um servidor local em localhost é recomendado para desenvolver.

```sh
npm run cap:add
npx cap sync android
node tools/android.mjs
cd android
./gradlew :app:assembleDebug
```

Use `npm run cap:sync` em uma árvore que já tenha a plataforma Android. O fluxo de integração gera um **APK de teste**. Para distribuição de loja e novas versões nativas, mantenha a chave de assinatura da aplicação fora do Git. APKs assinados com certificados diferentes não se atualizam por cima. Exporte a carreira antes de qualquer reinstalação.

## Canal OTA estável

A abertura funciona offline. Quando há internet, o cliente consulta [stable.json](https://raw.githubusercontent.com/ribeirosantosrailson-debug/footnext-2027/main/updates/stable.json) e busca o pacote no mesmo diretório HTTPS. Ele verifica identificador do app, canal, API, versão, tamanho e SHA-256. O pacote é preparado no IndexedDB e entra na próxima abertura. Se a inicialização não confirmar sucesso, o cliente bloqueia aquele pacote e tenta o último funcional ou a versão embarcada. A verificação de integridade depende da segurança da conta e da branch de publicação. Não há assinatura independente do manifesto.

Para lançar uma alteração de conteúdo ou lógica, aumente a versão em `package.json`, execute `npm run build` e `npm test`, teste no aparelho e publique em conjunto as fontes, o novo pacote, o manifesto e o instalador HTML. Preserve os pacotes publicados. Para reverter uma versão funcional com problemas de jogabilidade, republique as fontes estáveis com uma versão maior. Modificações no inicializador, permissões ou plugins nativos exigem um novo APK.
