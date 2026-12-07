# PROJECT_MAP — Arena de Batalha 2.0

> **Leia este arquivo antes de abrir qualquer código.** Aqui está "onde está o quê".
> Atualize a seção "Últimas alterações" + a tabela ao criar/mover/remover arquivos (regra T10 do `AGENTS.md`).

## Estado atual
- Branch de trabalho: `personagens`.
- Domínio de personagens **implementado** (núcleo + 7 classes + progressão + demo manual).
- **Não existe** ainda: exceções personalizadas, modos de batalha/classe `Jogo`, interface web, README.
- Build/testes: `npm test` (compila com `tsc` e roda `tests/run.ts`); `npm run typecheck` só verifica tipos.
- 36 cenários automatizados em `tests/run.ts` (sem framework, `assert` manual).

## Mapa de arquivos (1 linha por arquivo)

| Arquivo | Contém | Observação |
|---|---|---|
| `AGENTS.md` | Regras do projeto, requisitos, Git, economia de tokens | regra raiz |
| `.ai/PROJECT_MAP.md` | Este mapa | atualizar sempre |
| `package.json` | Scripts `test`/`typecheck` | sem dependências (usa `npx -p typescript`) |
| `tsconfig.json` | Configuração TS para testes (`tests/` + `2 - Jogadores/`) | saída em `.tmp-tests/` |
| `.gitignore` | Ignora `node_modules/`, `.tmp-tests/`, `dist-pages/` | — |
| `tests/run.ts` | Suíte de 36 testes das novas habilidades + núcleo | executar com `npm test` |
| `docs/RESUMO_NOVAS_HABILIDADES.md` | Resumo da entrega: núcleo, habilidades, testes, divergências | referência da entrega |
| `2 - Jogadores/nucleo/Tipos.ts` | `Atributo`, `ClasseDePersonagem`, `ModoDeJogo`, `Elemento`, `TipoDeDano`, `Distancia`, `TagDeCombate`, `TipoDeAlvo`, `TipoDeEfeito`, `Empilhamento` (enums); interfaces `FlagsDeAtaque`, `Ataque`, `OpcoesDeAtaque`, `ResultadoDeDano`, `ResultadoDeHabilidade`, `Combatente`, `ContextoDeHabilidade`, `RequisitoDeDesbloqueio` | contratos base — mexa aqui antes de mudar assinaturas |
| `2 - Jogadores/nucleo/Config.ts` | `CONFIG` (balanceamento), `ESCALA_DESCRITIVA`, `STATUS_BASE`, fórmulas `calcular*`, `limitar`, `xpNecessarioParaProximoNivel`, `duracaoAjustadaPorCarisma` | **todo número de balanceamento fica aqui**, não nas classes |
| `2 - Jogadores/nucleo/Personagem.ts` | `abstract class Personagem implements Combatente` | base: vida/mana, atributos, XP/nível, efeitos, equipa, ataque/dano, `usarHabilidade`, hooks `protected ao*` |
| `2 - Jogadores/nucleo/Habilidade.ts` | `abstract Habilidade`, `abstract HabilidadeComAliados`, `OpcoesHabilidade`, `DadosDoResultado` | ciclo usar/validar/resolver alvos/executar |
| `2 - Jogadores/nucleo/EfeitoDeStatus.ts` | `abstract EfeitoDeStatus`, `DanoPorTurno`, `Queimadura`, `Sangramento`, `Veneno`, `Lentidao`, `EfeitoDeControle`, `Atordoado`, `Congelado`, `Molhado`, `Regeneracao`, `Bencao`, `PosturaDefensiva`, `GolpePrecisoPreparado`, `Berserk`, `ProtecaoDivina`, `ResultadoDeAbsorcao`, `EfeitoModificadorDeDano`, `EfeitoDeBarreira`, `EfeitoDeMarca`, `MiraAfiada`, `EsquivaAumentada`, `Provocado`, `ImunidadeADebuffs`, `ImunidadeAControle`, `SedeDeSangue` | buffs/debuffs por turno; efeitos genéricos reutilizáveis |
| `2 - Jogadores/nucleo/Helpers.ts` | `curarPercentualDaVidaMaxima`, `custoPorcentualDeMana`, `alvoDeProvocacao` | utilidades compartilhadas das habilidades |
| `2 - Jogadores/nucleo/HabilidadesDeDano.ts` | `HabilidadeDeDanoEmArea`, `HabilidadeDeDanoEmAlvoUnico` | bases de dano com bônus condicional |
| `2 - Jogadores/nucleo/Equipe.ts` | `Equipe`, `LIMITE_DE_MEMBROS_POR_EQUIPE = 4` | interceptação de dano entre aliados |
| `2 - Jogadores/personagens/personagens.ts` | `REGISTRO_DE_CLASSES`, `FabricaDePersonagens`, `MetadadosDeClasse`, `ClasseListada` | **ponto único para registrar personagem novo** |
| `2 - Jogadores/personagens/Barbaro.ts` + `BarbaroHabilidades.ts` | `Barbaro`, `BerserkHabilidade`, `GolpeDevastador`, `GritoIntimidador`, `SedeDeSangue` | dano cresce ao perder vida |
| `2 - Jogadores/personagens/Paladino.ts` + `PaladinoHabilidades.ts` | `Paladino`, `ProtecaoDivinaHabilidade`, `MarteloDaJustica`, `Provocar`, `ImposicaoDeMaos` | ouro vira escudo/vida máxima; `OuroInsuficienteError` |
| `2 - Jogadores/personagens/Arqueiro.ts` + `ArqueiroHabilidades.ts` | `Arqueiro`, `TiroCritico`, `ChuvaDeFlechas`, `MiraAfiada`, `RecuoAgil`, `Armadilha` | crítico/distância/aceleração |
| `2 - Jogadores/personagens/Alquimista.ts` + `AlquimistaHabilidades.ts` | `Alquimista`, `FrascoAcido`, `BombaDeFumacaToxica`, `ElixirRestaurador`, `CatalisadorVolatil`, `PocaoDeVigor` | munição, DoT e `MunicaoInsuficienteError` |
| `2 - Jogadores/personagens/Invocador.ts` + `InvocadorHabilidades.ts` + `Criaturas.ts` | `Invocador`, `Criatura`, `EspiritoElemental`, `GuardiaoRunico` + 5 habilidades | criaturas com vida/duração; poder escala com elas |
| `2 - Jogadores/personagens/Vampiro.ts` + `VampiroHabilidades.ts` | `Vampiro`, `MordidaVampirica`, `GarrasDilacerantes`, `FormaDeNevoa`, `PactoDeSangue`, `BanqueteCarmesim` | dreno de vida limitado à vida máxima |
| `2 - Jogadores/progressao/ProgressoDoJogador.ts` | `ProgressoDoJogador` | XP, níveis e desbloqueios persistentes |
| `2 - Jogadores/demo.ts` | `AlvoSimulado`, `ContextoSimulado` + cenários `cenario*()` | script manual de verificação (~570 linhas) — use grep pelo `cenario<Nome>` |
| `3 - Mecanicas/excecoes/` | `JogadorDerrotadoError`, `OuroInsuficienteError`, `MunicaoInsuficienteError` | exceções personalizadas usadas pelo domínio |
| `3 - Mecanicas/` | `excecoes/` | destino de `Jogo` e modos de batalha |
| `1 - Design/index.html` | Página HTML base | esqueleto de criação de personagem (nome e classe) |
| `1 - Design/styles.css` | CSS base | tela branca com formulário centralizado |
| `1 - Design/main.ts` | Script TS inicial | popula classes no `<select>` (sem lógica funcional) |
| `.github/workflows/pages.yml` | Workflow GitHub Pages | compila `1 - Design/main.ts` e publica |
| `1 - Design/` | vazio (só `.gitkeep`) | destino de HTML/CSS/assets |

## Onde mexer por tarefa

| Tarefa | Arquivos |
|---|---|
| Novo personagem | `personagens/<Nome>.ts` → registrar em `personagens/personagens.ts` → habilidade em `nucleo/Habilidade.ts` (se reutilizável) |
| Novo efeito (veneno, buff...) | `nucleo/EfeitoDeStatus.ts` + `enum TipoDeEfeito` em `nucleo/Tipos.ts` |
| Balanceamento | `nucleo/Config.ts` |
| Nova exceção | `3 - Mecanicas/excecoes/<Nome>Error.ts` |
| Novo modo de batalha | `3 - Mecanicas/modos/<Modo>.ts` + `enum ModoDeJogo` |
| Orquestração da partida | `3 - Mecanicas/Jogo.ts` |
| Tela/estilo | `1 - Design/design site/` |

## Últimas alterações (mais recente no topo)
- Elenco reduzido às 6 classes da especificação (Bárbaro, Paladino, Arqueiro, Alquimista, Invocador, Vampiro), todas liberadas desde o início.
- Exceções `JogadorDerrotadoError`, `OuroInsuficienteError` e `MunicaoInsuficienteError` em `3 - Mecanicas/excecoes/`.
- Recursos novos na base: `id`, `ouro`, `escudo`, `aceleracao`, `municao`, `cartas`; suíte `tests/run.ts` reescrita (10 cenários).
- Esqueleto de criação de personagem (nome + classe) em `1 - Design/` (`index.html`, `styles.css`, `main.ts`).
- Base web inicial (`1 - Design/index.html`, `styles.css`, `main.ts`) + workflow `.github/workflows/pages.yml` para GitHub Pages.
- `AGENTS.md` + `.ai/PROJECT_MAP.md` criados (regras + mapa de leitura).
