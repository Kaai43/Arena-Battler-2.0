# PROJECT_MAP — Arena de Batalha 2.0

> **Leia este arquivo antes de abrir qualquer código.** Aqui está "onde está o quê".
> Atualize a seção "Últimas alterações" + a tabela ao criar/mover/remover arquivos (regra T10 do `AGENTS.md`).

## Estado atual
- Branch de trabalho: `personagens`.
- Domínio de personagens **implementado** (núcleo + 7 classes + progressão + demo manual).
- **Não existe** ainda: `package.json`, `tsconfig.json`, exceções personalizadas, modos de batalha/classe `Jogo`, interface web, testes, README.
- Não há build configurado; arquivos TS são executados direto (ex.: `npx tsx "2 - Jogadores/demo.ts"`).

## Mapa de arquivos (1 linha por arquivo)

| Arquivo | Contém | Observação |
|---|---|---|
| `AGENTS.md` | Regras do projeto, requisitos, Git, economia de tokens | regra raiz |
| `.ai/PROJECT_MAP.md` | Este mapa | atualizar sempre |
| `2 - Jogadores/nucleo/Tipos.ts` | `Atributo`, `ClasseDePersonagem`, `ModoDeJogo`, `Elemento`, `TipoDeDano`, `Distancia`, `TagDeCombate`, `TipoDeAlvo`, `TipoDeEfeito`, `Empilhamento` (enums); interfaces `FlagsDeAtaque`, `Ataque`, `OpcoesDeAtaque`, `ResultadoDeDano`, `ResultadoDeHabilidade`, `Combatente`, `ContextoDeHabilidade`, `RequisitoDeDesbloqueio` | contratos base — mexa aqui antes de mudar assinaturas |
| `2 - Jogadores/nucleo/Config.ts` | `CONFIG` (balanceamento), `ESCALA_DESCRITIVA`, `STATUS_BASE`, fórmulas `calcular*`, `limitar`, `xpNecessarioParaProximoNivel`, `duracaoAjustadaPorCarisma` | **todo número de balanceamento fica aqui**, não nas classes |
| `2 - Jogadores/nucleo/Personagem.ts` | `abstract class Personagem implements Combatente` | base: vida/mana, atributos, XP/nível, efeitos, equipa, ataque/dano, `usarHabilidade`, hooks `protected ao*` |
| `2 - Jogadores/nucleo/Habilidade.ts` | `abstract Habilidade`, `abstract HabilidadeComAliados`, `OpcoesHabilidade`, `DadosDoResultado` | ciclo usar/validar/resolver alvos/executar |
| `2 - Jogadores/nucleo/EfeitoDeStatus.ts` | `abstract EfeitoDeStatus`, `DanoPorTurno`, `Queimadura`, `Sangramento`, `Veneno`, `Lentidao`, `Atordoado`, `Molhado`, `Regeneracao`, `Bencao`, `PosturaDefensiva`, `GolpePrecisoPreparado`, `Berserk`, `ProtecaoDivina`, `ResultadoDeAbsorcao` | buffs/debuffs por turno |
| `2 - Jogadores/nucleo/Equipe.ts` | `Equipe`, `LIMITE_DE_MEMBROS_POR_EQUIPE = 4` | interceptação de dano entre aliados |
| `2 - Jogadores/personagens/personagens.ts` | `REGISTRO_DE_CLASSES`, `FabricaDePersonagens`, `MetadadosDeClasse`, `ClasseListada` | **ponto único para registrar personagem novo** |
| `2 - Jogadores/personagens/Guerreiro.ts` | `Guerreiro` | base do exercício |
| `2 - Jogadores/personagens/Mago.ts` | `Mago` | maior arquivo de personagem (afinidades elementais) |
| `2 - Jogadores/personagens/Invocador.ts` | `Invocador` (extends `Mago`) | familiares arcanos e enxame espiritual |
| `2 - Jogadores/personagens/Necromante.ts` | `Necromante` (extends `Mago`) | drenar vida e peste sombria |
| `2 - Jogadores/personagens/Arqueiro.ts` | `Arqueiro` | crítico/distância |
| `2 - Jogadores/personagens/Curandeiro.ts` | `Curandeiro` + habilidades internas de cura | cura em aliados |
| `2 - Jogadores/personagens/Clerigo.ts` | `Clerigo` | dano sagrado/contra mortos-vivos |
| `2 - Jogadores/personagens/Barbaro.ts` | `Barbaro` + `BerserkHabilidade` | força cresce ao perder vida |
| `2 - Jogadores/personagens/Paladino.ts` | `Paladino` | redução de dano/proteção |
| `2 - Jogadores/progressao/ProgressoDoJogador.ts` | `ProgressoDoJogador` | XP, níveis e desbloqueios persistentes |
| `2 - Jogadores/demo.ts` | `AlvoSimulado`, `ContextoSimulado` + cenários `cenario*()` | script manual de verificação (~1000 linhas) — **não leia inteiro**, use grep pelo `cenario<Nome>` |
| `3 - Mecanicas/` | vazio (só `.gitkeep`) | destino de `Jogo`, modos de batalha e exceções |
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
- Esqueleto de criação de personagem (nome + classe) em `1 - Design/` (`index.html`, `styles.css`, `main.ts`).
- Base web inicial (`1 - Design/index.html`, `styles.css`, `main.ts`) + workflow `.github/workflows/pages.yml` para GitHub Pages.
- Adicionados `Invocador` e `Necromante` (subclasses de `Mago`) e registrados em `Tipos.ts`, `Config.ts` e `personagens.ts`.
- `AGENTS.md` + `.ai/PROJECT_MAP.md` criados (regras + mapa de leitura).
