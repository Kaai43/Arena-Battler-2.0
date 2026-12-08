# PROJECT_MAP — Arena de Batalha 2.0

> **Leia este arquivo antes de abrir qualquer código.** Aqui está "onde está o quê".
> Atualize a seção "Últimas alterações" + a tabela ao criar/mover/remover arquivos (regra T10 do `AGENTS.md`).

## Estado atual
- Todas as 5 fases do plano *Edição O Bazar* implementadas e validadas (`tsc --noEmit` sem erros + `18/18` testes automatizados passando: `11/11` da PR #9 em `tests/run.ts` + `7/7` cenários de O Bazar em `tests/bazaar.test.ts`).
- UI completa (`src/ui/index.html`, `styles.css`, `main.ts`) sincronizada com tema Dia/Noite dinâmico, 3 cartas de encontro, 20 medalhões circulares de Skills Passivas, venda (`onSell`/tecla `E`/zona de venda), Fantasmas Base64, cadastro de Duelo 1v1 e combate automático por ticks com Tempestade de Areia.
- Arquitetura reorganizada sem pastas enumeradas (`src/models`, `src/engine`, `src/errors`, `src/ui`, `src/dominio`, `tests`, `docs`).
- Elenco fechado nas **6 classes** (`Barbaro`, `Paladino`, `Arqueiro`, `Alquimista`, `Invocador`, `Vampiro`), com esqueletos do Plano 1 (`src/models`, `src/engine`, `src/ui`) e domínio detalhado de habilidades/efeitos/criaturas da PR #9 (`src/dominio`) + suíte de 10 testes (`tests/run.ts`).
- `npm run typecheck` valida tanto `tsconfig.json` (web/Pages) quanto `tsconfig.tests.json` (domínio/testes); `npm test` executa `tests/run.ts`.

## Mapa de arquivos (1 linha por arquivo)

| Arquivo | Contém | Observação |
|---|---|---|
| `AGENTS.md` | Regras do projeto, requisitos, Git, economia de tokens | regra raiz |
| `.ai/PROJECT_MAP.md` | Este mapa | atualizar sempre |
| `package.json` | Scripts `test` e `typecheck` | sem dependências externas |
| `tsconfig.json` | Build TypeScript do site/Pages (`src/models`, `src/engine`, `src/errors`, `src/ui`) | saída `dist-pages/` |
| `tsconfig.tests.json` | Build TypeScript de testes (`tests/`, `src/dominio/`, `src/errors/`) | saída `.tmp-tests/` |
| `.github/workflows/pages.yml` | Workflow GitHub Pages | compila `tsconfig.json` e publica `dist-pages/` |
| `docs/RESUMO_NOVAS_HABILIDADES.md` | Resumo do elenco de 6 classes e habilidades da PR #9 | documentação técnica |
| `src/errors/OuroInsuficienteError.ts` | `OuroInsuficienteError` | aceita mensagem ou `(custo, disponivel)` |
| `src/errors/MunicaoInsuficienteError.ts` | `MunicaoInsuficienteError` | munição insuficiente do Alquimista |
| `src/errors/JogadorDuplicadoError.ts` | `JogadorDuplicadoError` | ID duplicado |
| `src/errors/JogadorNaoEncontradoError.ts` | `JogadorNaoEncontradoError` | jogador inexistente |
| `src/errors/JogadorDerrotadoError.ts` | `JogadorDerrotadoError` | personagem derrotado tentando agir |
| `src/errors/EnergiaInsuficienteError.ts` | `EnergiaInsuficienteError` | energia insuficiente |
| `src/errors/BatalhaInvalidaError.ts` | `BatalhaInvalidaError` | modo/configuração de batalha inválida |
| `src/errors/index.ts` | Barrel export das exceções | import único |
| `itens_catalogo.json` | Catálogo com 100 itens (10 neutros + 15 especiais por classe) | copiado para `dist-pages/` no Pages |
| `src/models/Carta.ts` | `Carta`, `BonusCarta`, `OpcoesCarta` | bônus de atributos, custo em ouro e recarga (Haste) |
| `src/models/Item.ts` | `Item`, `ClasseItem`, `TipoItem`, `TamanhoEspacos`, `DadosItemJson` | modelo de item com tamanho (1/2/3 espaços), nome, descrição e efeito |
| `src/models/InimigoPvE.ts` | `abstract InimigoPvE`, `SlimeErrante`, `GoblinSaqueador`, `CavaleiroSombrio`, `DragaoDaArena`, `criarInimigosPvEOrdenados` | 4 inimigos PvE ordenados da esquerda (fácil) à direita (difícil) |
| `src/models/Personagem.ts` | `abstract Personagem`, `AtributosIniciais`, `SnapshotPersonagem` | esqueleto base com `_vida`, `_ataque`, `_defesa`, `_aceleracao`, `_escudo`, `_ouro`, `_cartas` |
| `src/models/{Barbaro,Paladino,Arqueiro,Alquimista,Invocador,Vampiro}.ts` | 6 subclasses de `Personagem` (esqueleto Plano 1) | usadas pela engine/UI |
| `src/models/index.ts` | Barrel export dos modelos | import único |
| `src/engine/SistemaOuro.ts` | `SistemaOuro` | compra de cartas e recompensas de ouro |
| `src/engine/Tabuleiro.ts` | `Tabuleiro`, `ItemNoTabuleiro`, `ItemNoBau` | gerencia 10 espaços do tabuleiro, arraste para o Baú, equipar e venda (`[E]`) |
| `src/engine/MotorBatalhaTicks.ts` | `MotorBatalhaTicks`, `EstadoItemTick`, `ResultadoTick` | motor de combate automático por ticks (recarga de itens com Haste) |
| `src/engine/CicloDeDias.ts` | `CicloDeDias`, `TipoDeRound`, `ResultadoDeRound` | dias com 6 rounds (R3=PvE, R6=PvP), ouro inicial 5 e income configurável (padrão +3) |
| `src/engine/CatalogoItens.ts` | `CatalogoItens`, `CatalogoItensJson` | carrega `itens_catalogo.json` e sorteia 3 itens aleatórios (Neutro + classe) |
| `src/engine/CatalogoHabilidades.ts` | `CatalogoHabilidades`, `HabilidadeDeClasseResumo` | conecta habilidades das 6 classes da PR #9 ao tabuleiro da tela de batalha |
| `src/engine/Lojas.ts` | `abstract Loja`, 6 lojas com lojistas nomeados (`Borin`, `Mira`, `Talia`, `Krag`, `Elara`, `Zed`), `criarLojasPadrao`, `sortearLojas` | 6 lojas polimórficas exibidas em círculos |
| `src/engine/ModoBatalha.ts` | `abstract ModoBatalha` | base polimórfica (`_turnoAtual`, `_limiteTurnos`, `_logBatalha`) |
| `src/engine/ModoDuelo.ts` | `ModoDuelo` | esqueleto 1v1 com restauração de vida ao final |
| `src/engine/ModoArenaFantasmas.ts` | `ModoArenaFantasmas` | esqueleto PvP assíncrono com snapshot/localStorage/Base64 |
| `src/engine/ModoSobrevivencia.ts` | `ModoSobrevivencia` | esqueleto de fila de Fantasmas com vida persistente e recorde |
| `src/engine/index.ts` | Barrel export da engine | import único |
| `src/dominio/nucleo/*` | `Tipos`, `Config`, `Helpers`, `EfeitoDeStatus`, `Habilidade`, `HabilidadesDeDano`, `Personagem`, `Equipe` | domínio detalhado das 6 classes (PR #9) |
| `src/dominio/personagens/*` | 6 classes + `*Habilidades.ts` + `Criaturas.ts` + `personagens.ts` | habilidades completas das 6 classes (PR #9) |
| `src/dominio/progressao/ProgressoDoJogador.ts` | `ProgressoDoJogador` | XP e progressão |
| `src/dominio/demo.ts` | Cenários manuais das 6 classes | não ler inteiro |
| `src/ui/index.html` | Tela em branco com 3 cartas de modo → Personalização (Duelo/Fantasmas) ou Escolha de Personagem (Sobrevivência) → Arena | sem regras de negócio |
| `src/ui/styles.css` | Estilos da interface web | fundo branco minimalista |
| `src/ui/main.ts` | Fluxo DOM: 3 cartas de modo, personalização, escolha de personagem e arena | consome `src/models` e `src/engine` |
| `tests/run.ts` | Suíte de 11 testes automatizados das 6 classes e exceções (PR #9) | executar via `npm test` |
| `tests/bazaar.test.ts` | Suíte de 7 cenários automatizados (6 classes, Dia/Noite, venda `onSell`, 20 skills + ticks, 10 encontros, 3 modos + Base64 e 7 exceções) | executar via `npm test` |

## Onde mexer por tarefa

| Tarefa | Arquivos |
|---|---|
| Modelos / atributos / ouro | `src/models/`, `src/engine/SistemaOuro.ts` |
| Habilidades / efeitos detalhados | `src/dominio/nucleo/`, `src/dominio/personagens/` |
| Nova exceção | `src/errors/<Nome>Error.ts` → exportar em `src/errors/index.ts` |
| Modos de batalha | `src/engine/<Modo>.ts` → exportar em `src/engine/index.ts` |
| Tela / estilo | `src/ui/index.html`, `src/ui/styles.css`, `src/ui/main.ts` |
| Testes automatizados | `tests/run.ts` |

## Arquivos adicionados na sessão de 5 fases (detalhes no checkpoint)
| Arquivo | Contém |
|---|---|
| `docs/CHECKPOINT_PROXIMA_SESSAO.md` | ponto de retomada: pronto / pendente / decisões |
| `src/models/SkillPassiva.ts` | `SkillPassiva` (medalhão redondo, raridade, gatilho) |
| `src/engine/CatalogoSkills.ts` | 20 skills passivas + sorteio |
| `src/engine/Encontros.ts` | `Encontro` → `EncontroLojista`/`EncontroEvento`/`EncontroCombate` + 10 encontros + 3 cartas por hora |
| `src/engine/RegistroJogadores.ts` | cadastro de jogadores (`JogadorDuplicadoError`/`JogadorNaoEncontradoError`) |
| `src/errors/FantasmaInvalidoError.ts`, `src/errors/InventarioCheioError.ts` | novas exceções |
| `src/engine/CicloDeDias.ts`, `MotorBatalhaTicks.ts`, `SistemaOuro.ts`, `Tabuleiro.ts` | reescritos (horas Dia/Noite, ticks+skills+tempestade, renda/juros/reroll, venda/mochila/upgrade) |

## Últimas alterações (mais recente no topo)
- Concluídas Fases 4 e 5: `src/ui/main.ts` reescrito integrando 100% da mesa tática estilo *The Bazaar* (encontros, medalhões de skills, venda, Fantasmas Base64, Duelo 1v1, combate por ticks com 1x/2x, flutuantes e toasts) + suíte `tests/bazaar.test.ts` (7/7 cenários passando junto aos 11/11 de `tests/run.ts`).
- Fases 1–3 do prompt de 5 fases concluídas (POO base, economia/venda/20 skills, Dia/Noite + 10 encontros); Fase 4 só com `index.html` e `styles.css` novos (falta `main.ts`); Fase 5 (testes novos, README, diagrama) pendente. Ver checkpoint.
- Tabuleiro ampliado e limpo (sem quadradinhos internos), Baú e Gold ampliados, barra de vida acima do meio círculo, atalho de venda pela tecla `[E]`, arraste fluido de itens do tabuleiro para o Baú (com gaveta para equipar/vender) e batalha automática por ticks na Rodada 3 (`MotorBatalhaTicks.ts`).
- Início de partida padronizado (Dia 1, Round 1, tabuleiro vazio, Baú vazio, 5 Gold), círculos clicáveis de lojistas nomeados (`Borin`, `Mira`, `Talia`, `Krag`, `Elara`, `Zed`) acima do tabuleiro, itens com tamanho proporcional (1 = fino em pé, 2 = médio, 3 = grande) e arrastar-e-soltar fluido no tabuleiro (`Tabuleiro.ts` + Pointer Events).
- Adicionado botão de alternância de tema (Claro/Escuro) na tela inicial, criados 6 esqueletos de lojas (`src/engine/Lojas.ts`) e 4 esqueletos de inimigos PvE ordenados do mais fácil ao mais difícil (`src/models/InimigoPvE.ts`).
- Integradas as habilidades das 6 classes da PR #9 (`CatalogoHabilidades.ts`) dentro do retângulo/tabuleiro da tela de batalha, adicionados comentários JSDoc em classes/funções de `src/` para orientar a equipe e sincronizadas as branches `Design` e `personagens` com `main`.
- Tela de batalha atualizada com sistema de dias/rounds (`CicloDeDias`: 6 rounds/dia, R3 PvE, R6 PvP, ouro inicial 5, income +3/rodada, botão Passar Rodada), catálogo de itens (`Item`, `CatalogoItens` + `itens_catalogo.json`) exibindo 3 cartas aleatórias (nome, descrição, efeito) acima do retângulo, e faixa inferior com Baú à esquerda, meio círculo colado na borda inferior e Gold à direita.
- Merge da PR #9 (`d3lwin`): integração do domínio detalhado das 6 classes (sem adicionar classes extras), `MunicaoInsuficienteError`, `docs/RESUMO_NOVAS_HABILIDADES.md`, `package.json` e suíte `tests/run.ts` reorganizados em `src/dominio/` e `src/errors/` sem pastas enumeradas.
- UI refeita em estilo branco minimalista: 3 cartas de modo lado a lado (Duelo → Personalização, Sobrevivência → Escolha de Personagem, Arena de Fantasmas → Personalização) antes de entrar na arena.
- Reorganização completa de pastas (`src/models`, `src/engine`, `src/errors`, `src/ui`, `tests`) removendo pastas enumeradas e atualização do GitHub Pages.
