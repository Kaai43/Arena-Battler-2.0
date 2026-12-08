# PROJECT_MAP — Arena de Batalha 2.0

> **Leia este arquivo antes de abrir qualquer código.** Aqui está "onde está o quê".
> Atualize a seção "Últimas alterações" + a tabela ao criar/mover/remover arquivos (regra T10 do `AGENTS.md`).

## Estado atual
- Branch de trabalho: `d3lwin` (integração por PR para `personagens`).
- Domínio de personagens **implementado** (núcleo + 6 classes + progressão + demo manual).
- **Em implementação:** modo Duelo (`gameplay/`), interface funcional e README.
- Build/testes: `npm test` (compila com `tsc` e roda `tests/run.ts`); `npm run typecheck` só verifica tipos.
- 11 cenários automatizados em `tests/run.ts` (sem framework, `assert` manual).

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
| `gameplay/excecoes/` | `JogadorDerrotadoError`, `OuroInsuficienteError`, `MunicaoInsuficienteError` | exceções personalizadas usadas pelo domínio |
| `gameplay/` | `excecoes/` | destino de `Jogo` e modos de batalha |
| `interface/index.html` | Página HTML base | esqueleto de criação de personagem (nome e classe) |
| `interface/styles.css` | CSS base | tela branca com formulário centralizado |
| `interface/main.ts` | Script TS inicial | popula classes no `<select>` (sem lógica funcional) |
| `.github/workflows/pages.yml` | Workflow GitHub Pages | compila `interface/main.ts` e publica |
| `interface/` | vazio (só `.gitkeep`) | destino de HTML/CSS/assets |

## Onde mexer por tarefa

| Tarefa | Arquivos |
|---|---|
| Novo personagem | `personagens/classes/<Nome>.ts` → registrar em `personagens/classes/personagens.ts` → habilidade em `nucleo/Habilidade.ts` (se reutilizável) |
| Novo efeito (veneno, buff...) | `nucleo/EfeitoDeStatus.ts` + `enum TipoDeEfeito` em `nucleo/Tipos.ts` |
| Balanceamento | `nucleo/Config.ts` |
| Nova exceção | `gameplay/excecoes/<Nome>Error.ts` |
| Novo modo de batalha | `gameplay/modos/<Modo>.ts` + `enum ModoDeJogo` |
| Orquestração da partida | `gameplay/Jogo.ts` |
| Tela/estilo | `interface/assets/site/` |

## Últimas alterações (mais recente no topo)
- Elenco reduzido às 6 classes da especificação (Bárbaro, Paladino, Arqueiro, Alquimista, Invocador, Vampiro), todas liberadas desde o início.
- Exceções `JogadorDerrotadoError`, `OuroInsuficienteError` e `MunicaoInsuficienteError` em `gameplay/excecoes/`.
- Recursos novos na base: `id`, `ouro`, `escudo`, `aceleracao`, `municao`, `cartas`; suíte `tests/run.ts` reescrita (10 cenários).
- Esqueleto de criação de personagem (nome + classe) em `interface/` (`index.html`, `styles.css`, `main.ts`).
- Base web inicial (`interface/index.html`, `styles.css`, `main.ts`) + workflow `.github/workflows/pages.yml` para GitHub Pages.
- `AGENTS.md` + `.ai/PROJECT_MAP.md` criados (regras + mapa de leitura).
