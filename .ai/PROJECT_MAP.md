# PROJECT_MAP — Arena de Batalha 2.0

> **Leia este arquivo antes de abrir qualquer código.** Aqui está "onde está o quê".
> Atualize a seção "Últimas alterações" + a tabela ao criar/mover/remover arquivos (regra T10 do `AGENTS.md`).

## Estado atual
- Arquitetura reorganizada seguindo o edital POO e `ideia_plano_1.md` (sem pastas enumeradas).
- Domínio separado da interface web (`src/models`, `src/engine`, `src/errors` ≠ `src/ui`).
- Esqueletos implementados: atributos (`_vida`, `_vidaMaxima`, `_ataque`, `_defesa`, `_aceleracao`/Haste, `_escudo`, `_ouro`), 6 subclasses de `Personagem`, `Carta`, `SistemaOuro`, `ModoBatalha` + 3 modos (`ModoDuelo`, `ModoSobrevivencia`, `ModoArenaFantasmas`), 6 exceções personalizadas e tela inicial de escolha de 1 entre 3 cartas.
- Ainda pendente para próximas etapas: refinamento das regras do Duelo, loja completa de cartas, testes automatizados em `tests/`, README final e diagrama de classes.

## Mapa de arquivos (1 linha por arquivo)

| Arquivo | Contém | Observação |
|---|---|---|
| `AGENTS.md` | Regras do projeto, requisitos, Git, economia de tokens | regra raiz |
| `.ai/PROJECT_MAP.md` | Este mapa | atualizar sempre |
| `tsconfig.json` | Configuração TypeScript (`rootDir: src`, `outDir: dist-pages`, `strict: true`) | build e validação |
| `.github/workflows/pages.yml` | Workflow GitHub Pages | compila `src/` e publica `dist-pages/` |
| `src/errors/OuroInsuficienteError.ts` | `OuroInsuficienteError` | saldo insuficiente de ouro |
| `src/errors/JogadorDuplicadoError.ts` | `JogadorDuplicadoError` | ID duplicado |
| `src/errors/JogadorNaoEncontradoError.ts` | `JogadorNaoEncontradoError` | jogador inexistente |
| `src/errors/JogadorDerrotadoError.ts` | `JogadorDerrotadoError` | personagem derrotado tentando agir/receber ação |
| `src/errors/EnergiaInsuficienteError.ts` | `EnergiaInsuficienteError` | energia/munição insuficiente |
| `src/errors/BatalhaInvalidaError.ts` | `BatalhaInvalidaError` | modo/configuração de batalha inválida |
| `src/errors/index.ts` | Barrel export das exceções | import único |
| `src/models/Carta.ts` | `Carta`, `BonusCarta`, `OpcoesCarta` | bônus de atributos, custo em ouro e cálculo de recarga (Haste) |
| `src/models/Personagem.ts` | `abstract Personagem`, `AtributosIniciais`, `SnapshotPersonagem` | base com `_vida`, `_ataque`, `_defesa`, `_aceleracao`, `_escudo`, `_ouro`, `_cartas` |
| `src/models/Barbaro.ts` | `Barbaro` | sobrescreve `calcularDano()` com Fúria |
| `src/models/Paladino.ts` | `Paladino` | sobrescreve `receberDano()` + conversão de ouro em escudo/vida máxima |
| `src/models/Arqueiro.ts` | `Arqueiro` | sobrescreve `atacar()` com crítico/rajada favorecida por aceleração |
| `src/models/Alquimista.ts` | `Alquimista`, `TipoPocao` | poções com `_municao` (Veneno e Queimadura) |
| `src/models/Invocador.ts` | `Invocador` | lista `_criaturas` escalando dano |
| `src/models/Vampiro.ts` | `Vampiro` | sobrescreve `atacar()` com `super` + roubo de vida |
| `src/models/index.ts` | Barrel export dos modelos | import único |
| `src/engine/SistemaOuro.ts` | `SistemaOuro` | compra de cartas e recompensas de ouro |
| `src/engine/ModoBatalha.ts` | `abstract ModoBatalha` | base polimórfica de batalhas (`_turnoAtual`, `_limiteTurnos`, `_logBatalha`) |
| `src/engine/ModoDuelo.ts` | `ModoDuelo` | esqueleto 1v1 com restauração de vida ao final |
| `src/engine/ModoArenaFantasmas.ts` | `ModoArenaFantasmas` | esqueleto PvP assíncrono com snapshot/localStorage/Base64 e recompensa de ouro |
| `src/engine/ModoSobrevivencia.ts` | `ModoSobrevivencia` | esqueleto de fila de Fantasmas com vida persistente, ouro e recorde |
| `src/engine/index.ts` | Barrel export da engine | import único |
| `src/ui/index.html` | Tela em branco com 3 cartas de modo → Personalização (Duelo/Fantasmas) ou Escolha de Personagem (Sobrevivência) → Arena | sem regras de negócio |
| `src/ui/styles.css` | Estilos da interface web | fundo branco minimalista |
| `src/ui/main.ts` | Fluxo DOM: 3 cartas de modo, personalização, escolha de personagem e arena | consome `src/models` e `src/engine` |
| `tests/.gitkeep` | Pasta de testes automatizados | a implementar |

## Onde mexer por tarefa

| Tarefa | Arquivos |
|---|---|
| Novo personagem | `src/models/<Nome>.ts` → exportar em `src/models/index.ts` |
| Atributos / economia base | `src/models/Personagem.ts`, `src/models/Carta.ts`, `src/engine/SistemaOuro.ts` |
| Nova exceção | `src/errors/<Nome>Error.ts` → exportar em `src/errors/index.ts` |
| Novo modo de batalha | `src/engine/<Modo>.ts` → exportar em `src/engine/index.ts` |
| Tela / estilo | `src/ui/index.html`, `src/ui/styles.css`, `src/ui/main.ts` |
| Testes automatizados | `tests/` |

## Últimas alterações (mais recente no topo)
- UI refeita em estilo branco minimalista: 3 cartas de modo lado a lado (Duelo → Personalização, Sobrevivência → Escolha de Personagem, Arena de Fantasmas → Personalização) antes de entrar na arena.
- Reorganização completa de pastas (`src/models`, `src/engine`, `src/errors`, `src/ui`, `tests`) removendo pastas enumeradas; implementação do Plano 1 (atributos Vida/Ataque/Defesa/Aceleração/Escudo/Ouro, 6 subclasses, 6 exceções, `SistemaOuro`, 3 modos de batalha e tela inicial de escolha de 1 entre 3 cartas) e atualização do GitHub Pages.
