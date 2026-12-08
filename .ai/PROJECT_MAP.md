# PROJECT_MAP — Arena de Batalha 2.0

> **Leia este arquivo antes de abrir qualquer código.** Aqui está "onde está o quê".
> Atualize a seção "Últimas alterações" + a tabela ao criar/mover/remover arquivos (regra T10 do `AGENTS.md`).

## Estado atual
- Arquitetura **100% unificada** (duplicação `src/dominio/` removida): domínio isolado em `src/models/`, `src/engine/` e `src/errors/`; interface modularizada em `src/ui/`.
- Balanceamento centralizado em `src/models/Config.ts`; todas as 6 classes com comportamentos distintos; os 3 modos de batalha orquestrando `MotorBatalhaTicks`; 9 exceções personalizadas; 20 Skills Passivas; 10 Encontros; ciclo Dia/Noite; Ranking Top 5 e pool de 6 Fantasmas.
- Validação: `tsc -p tsconfig.json --noEmit` (0 erros) e `npm test` (`16/16 cenários aprovados`).
- Documentação pronta: `README.md`, `docs/diagrama-classes.md` e `docs/ROTEIRO_APRESENTACAO.md`. Tag `v1.0.0` aguardando autorização final da equipe.

## Mapa de arquivos (1 linha por arquivo)

| Arquivo | Contém | Observação |
|---|---|---|
| `AGENTS.md` | Regras do projeto, requisitos, Git, economia de tokens | regra raiz |
| `README.md` | Documentação oficial do trabalho (8 seções exigidas pelo edital) | preencher nomes/prompts reais dos colegas |
| `.ai/PROJECT_MAP.md` | Este mapa | atualizar sempre |
| `package.json` | Scripts `test` (`tests/bazaar.test.ts`) e `typecheck` | sem dependências externas |
| `tsconfig.json` | Build TypeScript do site/Pages (`src/models`, `src/engine`, `src/errors`, `src/ui`) | saída `dist-pages/` |
| `tsconfig.tests.json` | Build TypeScript de testes (`tests/`, `src/models/`, `src/engine/`, `src/errors/`) | saída `.tmp-tests/` |
| `.github/workflows/pages.yml` | Workflow GitHub Pages | compila `tsconfig.json` e publica `dist-pages/` |
| `itens_catalogo.json` | Catálogo com 100 itens (10 neutros + 15 especiais por classe) | copiado para `dist-pages/` |
| `docs/diagrama-classes.md` | Diagrama de classes Mermaid da arquitetura unificada | referenciado no README |
| `docs/ROTEIRO_APRESENTACAO.md` | Roteiro de 15 min, checklist manual de browser e contingência | apoio à apresentação |
| `src/errors/*` | 9 exceções (`OuroInsuficienteError`, `InventarioCheioError`, `JogadorDuplicadoError`, `JogadorNaoEncontradoError`, `JogadorDerrotadoError`, `BatalhaInvalidaError`, `EnergiaInsuficienteError`, `MunicaoInsuficienteError`, `FantasmaInvalidoError`) | barrel em `index.ts` |
| `src/models/Config.ts` | `CONFIG_ARENA` (atributos das 6 classes, economia, tabuleiro, ciclo e combate) | ponto único de balanceamento |
| `src/models/Personagem.ts` | `abstract Personagem` (`_vida`, `_ataque`, `_defesa`, `_aceleracao`, `_escudo`, `_ouro`, `_rendaDiaria`, `_veneno`, `_queimadura`, `_furia`, `_skillsIds`) | hierarquia oficial única |
| `src/models/{Barbaro,Paladino,Arqueiro,Alquimista,Invocador,Vampiro}.ts` | 6 subclasses com mecânicas próprias (Fúria, Ouro→Escudo, Rajada, Munição/DoT, Criaturas, Roubo de Vida/Overheal) | sobrescrita + `super` |
| `src/models/InimigoPvE.ts` | `abstract InimigoPvE` + 4 inimigos (`SlimeErrante`, `GoblinSaqueador`, `CavaleiroSombrio`, `DragaoDaArena`) | ordenados fácil → difícil |
| `src/models/Item.ts` | `Item` (raridade, tamanho 1/2/3, encantamento, `valorVenda`, `promoverRaridade`) | catálogo de itens |
| `src/models/SkillPassiva.ts` | `SkillPassiva` (medalhão circular, raridade, gatilho, `promoverRaridade`) | fora do tabuleiro |
| `src/models/Carta.ts` | `Carta` | bônus de atributos e recarga |
| `src/engine/MotorBatalhaTicks.ts` | `MotorBatalhaTicks` (recargas por Haste, DoTs, Freeze, 20 skills, Dia/Noite, Tempestade de Areia) | motor real de combate |
| `src/engine/ModoBatalha.ts` | `abstract ModoBatalha` + `ModoDuelo`, `ModoArenaFantasmas` (pool 6 Fantasmas + Base64), `ModoSobrevivencia` (Ranking Top 5) | usam `MotorBatalhaTicks` |
| `src/engine/Tabuleiro.ts` | `Tabuleiro` (10 espaços, Mochila, Skills, upgrade automático, `onSell`/`onBuyWeapon`) | gestão de build |
| `src/engine/CicloDeDias.ts` | `CicloDeDias` (6 Horas, Dia/Noite, Prestígio, renda diária + juros) | progressão da partida |
| `src/engine/Encontros.ts` | `abstract Encontro` → `EncontroLojista`, `EncontroEvento`, `EncontroCombate` + 10 encontros + 3 cartas/hora | rotação de encontros |
| `src/engine/CatalogoSkills.ts` | 20 Skills Passivas obrigatórias (`skill_01`..`skill_20`) | sorteio e busca |
| `src/engine/CatalogoItens.ts`, `SistemaOuro.ts`, `RegistroJogadores.ts`, `Lojas.ts`, `CatalogoHabilidades.ts` | Catálogos, economia, cadastro único e apoio | exportados em `engine/index.ts` |
| `src/ui/index.html`, `styles.css` | Mesa tática estilo *The Bazaar* com tema dinâmico Dia/Noite | sem regras de negócio |
| `src/ui/toasts.ts`, `renderizadores.ts`, `main.ts` | UI modularizada: toasts/tooltips/flutuantes, renderizadores puros e bootstrap | consome domínio |
| `tests/bazaar.test.ts` | 16 cenários automatizados cobrindo classes, modos, encontros, skills, economia e 9 exceções | `npm test` |

## Últimas alterações (mais recente no topo)
- Concluídas todas as fases de refatoração e entrega: unificação de `Personagem` em `src/models` (removendo `src/dominio`), centralização em `Config.ts`, aprofundamento das 6 classes, `MotorBatalhaTicks` integrado aos 3 modos, Ranking Top 5 + Pool de 6 Fantasmas, modularização da UI (`toasts.ts`, `renderizadores.ts`), 16 testes automatizados (`16/16`), `README.md`, `docs/diagrama-classes.md` e `docs/ROTEIRO_APRESENTACAO.md`.
