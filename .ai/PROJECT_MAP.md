# PROJECT_MAP — Arena de Batalha 2.0

> **Leia este arquivo antes de abrir qualquer código.** Aqui está "onde está o quê".
> Atualize a seção "Últimas alterações" + a tabela ao criar/mover/remover arquivos (regra T10 do `AGENTS.md`).

## Estado atual
- Branch de trabalho: `d3lwin` (integração por PR para `personagens`).
- Domínio de personagens **implementado** (núcleo + 6 classes + progressão + demo manual).
- **Implementado:** modo Duelo local (`gameplay/`), interface funcional e README.
- Build/testes: `npm test` (compila com `tsc` e roda `tests/run.ts`); `npm run typecheck` só verifica tipos.
- 19 cenários automatizados em `tests/run.ts` (sem framework, `assert` manual), incluindo 8 do Duelo.

## Mapa de arquivos (1 linha por arquivo)

| Arquivo | Contém | Observação |
|---|---|---|
| `AGENTS.md` | Regras do projeto, requisitos, Git, economia de tokens | regra raiz |
| `.ai/PROJECT_MAP.md` | Este mapa | atualizar sempre |
| `package.json` | Scripts `test`/`typecheck` | sem dependências (usa `npx -p typescript`) |
| `tsconfig.json` | Configuração TS para testes (`tests/` + `personagens/` + `gameplay/`) | saída em `.tmp-tests/` |
| `.gitignore` | Ignora `node_modules/`, `.tmp-tests/`, `dist-pages/` | — |
| `tests/run.ts` | Suíte de testes das seis classes + núcleo | executar com `npm test` |
| `docs/RESUMO_NOVAS_HABILIDADES.md` | Resumo da entrega: núcleo, habilidades, testes, divergências | referência da entrega |
| `personagens/nucleo/Tipos.ts` | `Atributo`, `ClasseDePersonagem`, `ModoDeJogo`, `Elemento`, `TipoDeDano`, `Distancia`, `TagDeCombate`, `TipoDeAlvo`, `TipoDeEfeito`, `Empilhamento` (enums); interfaces `FlagsDeAtaque`, `Ataque`, `OpcoesDeAtaque`, `ResultadoDeDano`, `ResultadoDeHabilidade`, `Combatente`, `ContextoDeHabilidade`, `RequisitoDeDesbloqueio` | contratos base — mexa aqui antes de mudar assinaturas |
| `personagens/nucleo/Config.ts` | `CONFIG` (balanceamento), `ESCALA_DESCRITIVA`, `STATUS_BASE`, fórmulas `calcular*`, `limitar`, `xpNecessarioParaProximoNivel`, `duracaoAjustadaPorCarisma` | **todo número de balanceamento fica aqui**, não nas classes |
| `personagens/nucleo/Personagem.ts` | `abstract class Personagem implements Combatente` | base: vida/mana, atributos, XP/nível, efeitos, equipa, ataque/dano, `usarHabilidade`, hooks `protected ao*` |
| `personagens/nucleo/Habilidade.ts` | `abstract Habilidade`, `abstract HabilidadeComAliados`, `OpcoesHabilidade`, `DadosDoResultado` | ciclo usar/validar/resolver alvos/executar |
| `personagens/nucleo/EfeitoDeStatus.ts` | `abstract EfeitoDeStatus`, `DanoPorTurno`, `Queimadura`, `Sangramento`, `Veneno`, `Lentidao`, `EfeitoDeControle`, `Atordoado`, `Congelado`, `Molhado`, `Regeneracao`, `Bencao`, `PosturaDefensiva`, `GolpePrecisoPreparado`, `Berserk`, `ProtecaoDivina`, `ResultadoDeAbsorcao`, `EfeitoModificadorDeDano`, `EfeitoDeBarreira`, `EfeitoDeMarca`, `MiraAfiada`, `EsquivaAumentada`, `Provocado`, `ImunidadeADebuffs`, `ImunidadeAControle`, `SedeDeSangue` | buffs/debuffs por turno; efeitos genéricos reutilizáveis |
| `personagens/nucleo/Helpers.ts` | `curarPercentualDaVidaMaxima`, `custoPorcentualDeMana`, `alvoDeProvocacao` | utilidades compartilhadas das habilidades |
| `personagens/nucleo/HabilidadesDeDano.ts` | `HabilidadeDeDanoEmArea`, `HabilidadeDeDanoEmAlvoUnico` | bases de dano com bônus condicional |
| `personagens/nucleo/Equipe.ts` | `Equipe`, `LIMITE_DE_MEMBROS_POR_EQUIPE = 4` | interceptação de dano entre aliados |
| `personagens/classes/personagens.ts` | `REGISTRO_DE_CLASSES`, `FabricaDePersonagens`, `MetadadosDeClasse`, `ClasseListada` | **ponto único para registrar personagem novo** |
| `personagens/classes/Barbaro.ts` + `BarbaroHabilidades.ts` | `Barbaro`, `BerserkHabilidade`, `GolpeDevastador`, `GritoIntimidador`, `SedeDeSangue` | dano cresce ao perder vida |
| `personagens/classes/Paladino.ts` + `PaladinoHabilidades.ts` | `Paladino`, `ProtecaoDivinaHabilidade`, `MarteloDaJustica`, `Provocar`, `ImposicaoDeMaos` | ouro vira escudo/vida máxima; `OuroInsuficienteError` |
| `personagens/classes/Arqueiro.ts` + `ArqueiroHabilidades.ts` | `Arqueiro`, `TiroCritico`, `ChuvaDeFlechas`, `MiraAfiada`, `RecuoAgil`, `Armadilha` | crítico/distância/aceleração |
| `personagens/classes/Alquimista.ts` + `AlquimistaHabilidades.ts` | `Alquimista`, `FrascoAcido`, `BombaDeFumacaToxica`, `ElixirRestaurador`, `CatalisadorVolatil`, `PocaoDeVigor` | munição, DoT e `MunicaoInsuficienteError` |
| `personagens/classes/Invocador.ts` + `InvocadorHabilidades.ts` + `Criaturas.ts` | `Invocador`, `Criatura`, `EspiritoElemental`, `GuardiaoRunico` + 5 habilidades | criaturas com vida/duração; poder escala com elas |
| `personagens/classes/Vampiro.ts` + `VampiroHabilidades.ts` | `Vampiro`, `MordidaVampirica`, `GarrasDilacerantes`, `FormaDeNevoa`, `PactoDeSangue`, `BanqueteCarmesim` | dreno de vida limitado à vida máxima |
| `personagens/progressao/ProgressoDoJogador.ts` | `ProgressoDoJogador` | XP, níveis e desbloqueios persistentes |
| `personagens/demo.ts` | `AlvoSimulado`, `ContextoSimulado` + cenários `cenario*()` | script manual de verificação (~570 linhas) — use grep pelo `cenario<Nome>` |
| `gameplay/excecoes/` | `JogadorDerrotadoError`, `OuroInsuficienteError`, `MunicaoInsuficienteError`, `BatalhaInvalidaError`, `CriacaoInvalidaError` | exceções personalizadas usadas pelo domínio |
| `gameplay/JogadorDeDuelo.ts` | `JogadorDeDuelo`, `DadosDeCriacao` | valida nome, pontos e as 3 habilidades equipadas |
| `gameplay/modos/Duelo.ts` | `Duelo`, `AcaoDeDuelo`, `EventoDeDuelo`, `ResultadoDoDuelo` | turnos, iniciativa, log, vitória e revanche |
| `gameplay/Jogo.ts` | `Jogo` | fachada única chamada pela interface |
| `interface/index.html` | Telas `menu`, `criacao`, `arena` e `resultado` | HTML semântico com placeholders de design |
| `interface/tema.css` | Variáveis de cores, fontes, espaçamentos e bordas | trocar o visual mexe só aqui |
| `interface/styles.css` | Layout e componentes usando `var(--...)` | sem cores/fontes literais |
| `interface/main.ts` | Fluxo de criação, arena, log, resultado e revanche | sem regra de batalha |
| `interface/painelPersonagem.ts` | `renderizarPainel` | lê getters de `Personagem` |
| `interface/dom.ts` | `exigirElemento`, `mostrarTela`, `criarElemento`, `limpar`, mensagens | utilitários da interface |
| `interface/rotulos.ts` | `ATRIBUTOS`, `ROTULOS_DE_ATRIBUTO` | rótulos em português |
| `interface/assets/` | `jogadores/`, `site/`, `itens/` | imagens futuras do design |
| `tsconfig.interface.json` | Compilação do front (`interface/` + domínio) | saída em `dist-pages/` |
| `scripts/publicar-interface.mjs` | Compila, adiciona `.js` nos imports e copia HTML/CSS | usado pelo workflow e localmente |
| `README.md` | Identificação, funcionalidades, IA, execução, publicação e diagrama | documento de entrega |
| `.github/workflows/pages.yml` | Workflow GitHub Pages | chama `scripts/publicar-interface.mjs` |

## Onde mexer por tarefa

| Tarefa | Arquivos |
|---|---|
| Novo personagem | `personagens/classes/<Nome>.ts` → registrar em `personagens/classes/personagens.ts` → habilidade em `nucleo/Habilidade.ts` (se reutilizável) |
| Novo efeito (veneno, buff...) | `nucleo/EfeitoDeStatus.ts` + `enum TipoDeEfeito` em `nucleo/Tipos.ts` |
| Balanceamento | `nucleo/Config.ts` |
| Nova exceção | `gameplay/excecoes/<Nome>Error.ts` |
| Novo modo de batalha | `gameplay/modos/<Modo>.ts` + `enum ModoDeJogo` |
| Orquestração da partida | `gameplay/Jogo.ts` |
| Criação/validação de jogador | `gameplay/JogadorDeDuelo.ts` |
| Tela/estilo | `interface/` (`index.html`, `tema.css`, `styles.css`, `main.ts`) |
| Build do site | `tsconfig.interface.json` + `scripts/publicar-interface.mjs` |

## Últimas alterações (mais recente no topo)
- Modo Duelo local completo: `JogadorDeDuelo`, `Duelo`, `Jogo`, exceções `BatalhaInvalidaError`/`CriacaoInvalidaError`, telas e painel.
- Interface funcional: criação de J1/J2, 20 pontos, 3 habilidades, arena, log, resultado, revanche e novo duelo.
- Build do front sem bundler: `tsconfig.interface.json` + `scripts/publicar-interface.mjs` (imports `.js` e `dist-pages/`).
- Testes ampliados para 19 cenários (8 novos do Duelo).
- README com identificação, funcionalidades, uso de IA, execução, publicação e diagrama Mermaid.
- Elenco reduzido às 6 classes da especificação (Bárbaro, Paladino, Arqueiro, Alquimista, Invocador, Vampiro), todas liberadas desde o início.
- Exceções `JogadorDerrotadoError`, `OuroInsuficienteError` e `MunicaoInsuficienteError` em `gameplay/excecoes/`.
- Recursos novos na base: `id`, `ouro`, `escudo`, `aceleracao`, `municao`, `cartas`; suíte `tests/run.ts` reescrita.
- `AGENTS.md` + `.ai/PROJECT_MAP.md` criados (regras + mapa de leitura).
