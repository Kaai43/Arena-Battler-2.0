# CHECKPOINT — Arena de Batalha 2.0 (retomar daqui)

> Escrito em 07/12/2026 à noite. Objetivo: retomar o trabalho **sem reler o repositório**.
> Fonte dos requisitos: prompt de 5 fases do usuário + `adapta_o_completa_de_the_bazaar_para_poo.md` + `AGENTS.md`.
> Branch de trabalho atual: `main` (o usuário pediu push direto na `main`; `Design` e `personagens` foram alinhadas em `bd12af5` e já estão atrás da `main`).

---

## 0. ✅ STATUS ATUALIZADO (08/12/2026)

- **Fases 1, 2, 3, 4 e 5 concluídas e validadas!**
- `src/ui/main.ts` reescrito e 100% conectado ao novo `index.html`/`styles.css` (tema Dia/Noite automático, 3 cartas de encontro, lojistas com reroll e upgrade, Grão-Mestre das Skills, eventos com opção secreta, medalhões circulares de Skills com pulso, venda por zona/tecla `E`/mochila, números flutuantes, toasts de erro, Fantasmas Base64 e cadastro de Duelo 1v1).
- `tests/bazaar.test.ts` criada com 7 cenários automatizados passando (`npm test` roda `11/11` + `7/7` = `18/18` aprovados).
- **Restante apenas para entrega final do edital:** escrever `README.md` com as 8 seções obrigatórias + diagrama de classes Mermaid e criar/enviar a tag `v1.0.0` após aprovação da equipe.

---

## 1. O que JÁ está pronto (e commitado)

### Fase 1 — Arquitetura POO (commit `7142043`)
| Arquivo | O que tem |
|---|---|
| `src/errors/*` | `OuroInsuficienteError` (aceita `(msg)` ou `(custo, disponivel)`), `JogadorDuplicadoError`, `JogadorNaoEncontradoError`, `JogadorDerrotadoError`, `BatalhaInvalidaError`, `EnergiaInsuficienteError`, `MunicaoInsuficienteError`, **`FantasmaInvalidoError`**, **`InventarioCheioError`** (9 no total) |
| `src/engine/RegistroJogadores.ts` | cadastra/busca personagens; lança `JogadorDuplicadoError` (id ou nome) e `JogadorNaoEncontradoError` — **ainda não usado pela UI** |
| `src/models/Item.ts` | raridade Bronze/Prata/Ouro/Diamante, `valorVenda` (50% do custo, arred. p/ cima, mín. 1 + bônus de tier + valorização), `promoverRaridade()`, `aplicarEncantamento()` (Ardente/Toxico/Veloz), `adicionarPoderPermanente()`, `valorizarVenda()`, `clonar()`, `possuiTag()`, `tamanhoEspacos` 1/2/3 (inferido por custo/nome) |
| `src/models/Personagem.ts` | `_rendaDiaria` (base 5), veneno/queimadura/fúria, buffs do dia, skills (`_skillsIds`), `recuperarVidaParcial()`, `toSnapshot(itens)` com `itens` e `skillsIds` |
| `src/models/Alquimista.ts` | `_municao`/`_municaoMaxima`, `lancarPocao` lança `MunicaoInsuficienteError` |
| `src/engine/ModoArenaFantasmas.ts` | `importarCodigoFantasma` valida e lança `FantasmaInvalidoError` |

### Fase 2 — Economia, venda, 20 skills (commit `c799de2`)
| Arquivo | O que tem |
|---|---|
| `src/models/SkillPassiva.ts` | classe `SkillPassiva` (raridade, gatilho, `multiplicadorRaridade`, `promoverRaridade`, `clonar`) |
| `src/engine/CatalogoSkills.ts` | as **20 skills** (`skill_01`…`skill_20`) em `DADOS_20_SKILLS_PASSIVAS` + `CatalogoSkills.sortearSkills()` |
| `src/engine/Tabuleiro.ts` | 10 espaços + Mochila (limite 12) + **skills como medalhões fora do tabuleiro**; `adquirirItem()` (upgrade automático se duplicado; cai na mochila se tabuleiro cheio; lança `InventarioCheioError`); `venderItem()` com hooks `onSell` (`skill_09` +1g/+2 VidaMáx; valoriza itens `Propriedade` guardados) e `opcoes.tagCompradorEspecial` (+1g); `skill_13` (Ferro Afia Ferro) em `onBuyWeapon`; `serializarItensParaFantasma()` |
| `src/engine/SistemaOuro.ts` | `pagarReroll()` (lança `OuroInsuficienteError`), `concederRecompensaPorRaridade()` (Bronze 3 / Prata 4 / Ouro 5 / Diamante 7), `processarInicioDeDia()` (renda diária + juros `skill_08`) |
| `src/engine/MotorBatalhaTicks.ts` | motor por ticks com Haste, munição, crítico, veneno (1s), queimadura (0,5s), freeze, **Tempestade de Areia (após 28s)**, bônus Dia/Noite (`periodo`), e **todas as 20 skills implementadas** nos gatilhos; retorna `flutuantes` (números flutuantes) e `skillsDisparadasJogador/Inimigo` (para pulsar medalhões). Construtor: `(jogador, itensJogador, inimigo, itensInimigo, opcoes\|limite)` com `opcoes = {periodo, skillsJogador, skillsInimigo, capacidadeTabuleiroJogador, tempoLimiteSegundos}` |

### Fase 3 — Dia/Noite e encontros (commit `b08c4d3`)
| Arquivo | O que tem |
|---|---|
| `src/engine/CicloDeDias.ts` | `avancarHora(personagem, skills)` (alias `avancarRound`), Hora 1–3 = Dia, 4–6 = Noite, Hora 3 = PvE, Hora 6 = PvP, `obterPeriodo()`, `prestigio` (20) + `descontarPrestigioDerrota()`, paga renda+juros na virada de dia. Construtor `(ouroInicial=5, incomeDiario=5, roundsPorDia=6)` |
| `src/engine/Encontros.ts` | `Encontro` (abstract) → `EncontroLojista`, `EncontroEvento`, `EncontroCombate`; `GeradorDeEncontros` com os **10 encontros** + `listarOsDezEncontrosBase()` + `gerarTresCartasDaHora(hora, periodo)` |

### Fase 4 — parcialmente (NÃO commitado até este checkpoint; entra no commit deste checkpoint)
- `src/ui/index.html` — NOVO layout completo (HUD, 3 cartas de encontro, vitrine do lojista com reroll, painel de evento, combate, mochila, painel Fantasma Base64, trilhos de medalhões, zona de venda, herói, ouro, toasts, tooltip, cadastro de Duelo).
- `src/ui/styles.css` — NOVO tema Dia/Noite via variáveis CSS (`body.periodo-dia` / `body.periodo-noite`), cores de raridade, medalhões redondos, `pulsarSkill`, números flutuantes (`.numero-flutuante`, `.flut-*`), barra de escudo sobreposta, badges de veneno/queimadura/fúria, estado `.congelado`.

### Anteriores à sessão de 5 fases (já existiam)
`Lojas.ts` (6 lojas com lojistas Borin/Mira/Talia/Krag/Elara/Zed), `InimigoPvE.ts` (4 PvE), `CatalogoItens.ts`, `CatalogoHabilidades.ts` (resumo das habilidades da PR #9 para a UI), `src/dominio/*` (domínio detalhado da PR #9), `tests/run.ts` (11 testes da PR #9).

---

## 2. Estado dos testes
- `npm test` / `tsc -p tsconfig.tests.json && node .tmp-tests/tests/run.js` → **11/11 passam**, mas **só cobrem `src/dominio/` (PR #9)**.
- **Nada do código novo (`src/models`, `src/engine`) tem teste ainda.**
- `tsconfig.tests.json` inclui apenas `tests/**`, `src/dominio/**`, `src/errors/**` → **precisa incluir `src/models/**` e `src/engine/**`** para testar o novo código.

---

## 3. O que FALTA (ordem sugerida)

### A. Fase 4 — reescrever `src/ui/main.ts` (PRIORIDADE 1)
Ligar a UI nova ao domínio novo. Checklist:
1. **Tema Dia/Noite automático:** alternar `body.periodo-dia`/`periodo-noite` conforme `CicloDeDias.obterPeriodo()`; botão `#btn-alternar-tema` (Automático ↔ forçar `tema-escuro`).
2. **Fluxo de telas:** modos → (Duelo: `tela-cadastro-duelo` usando `RegistroJogadores` + selects A/B + `ModoDuelo`) | (Fantasmas: `tela-personalizacao`) | (Sobrevivência: `tela-escolha-personagem` + recorde de `ModoSobrevivencia.obterRecordeLocal()` em `#recorde-sobrevivencia-topo`).
3. **3 cartas de encontro por hora:** `GeradorDeEncontros.gerarTresCartasDaHora(hora, periodo)` renderizadas em `#grade-lojistas` (classes `carta-encontro tipo-<CATEGORIA>`).
4. **Lojista:** `EncontroLojista.gerarOfertasItens(catalogo, classe)` com `precoFinal`; compra via `Tabuleiro.adquirirItem()` (mostrar "upgrade!" se `fezUpgrade`); **reroll** com `SistemaOuro.pagarReroll()` (botão `#btn-reroll-loja` mostra o custo; desativar se `!permiteReroll`); **Grão-Mestre**: `gerarOfertasSkills()` + comprar (`Tabuleiro.adicionarOuPromoverSkill`, custo `skill.custoOuro`) OU promover raridade de uma skill já possuída.
5. **Evento:** `EncontroEvento.obterOpcoes(ctx)` em `#opcoes-evento` (destacar `secreta` com `.opcao-secreta`); tratar `iniciarCombateExtra` (Passagem da Montanha) → combate PvE extra + recompensa.
6. **Combate:** `MotorBatalhaTicks` com `{periodo, skillsJogador: tabuleiro.skills, ...}`; loop de 100 ms (botão `#btn-velocidade` 1x/2x → delta 0.1/0.2); atualizar barras, `#barra-escudo-*`, badges veneno/queimadura/fúria, `.congelado`; **números flutuantes** a partir de `res.flutuantes` (ancoras `#anchor-flutuante-jogador/inimigo`); **pulsar medalhões** com `res.skillsDisparadas*`; `#alerta-tempestade` quando `res.tempestadeAtiva`; log lateral.
7. **Recompensas:** `SistemaOuro.concederRecompensaPorRaridade`, skill ao vencer encontro com `concedeSkill`; derrota na Hora 6 → `cicloDeDias.descontarPrestigioDerrota()` (atualizar `#badge-prestigio`).
8. **Venda:** zona `#zona-venda` (arrastar e soltar) + tecla `E` + botão na mochila; passar `tagCompradorEspecial` quando o lojista atual for `EncontroLojista` com `tagEspecializada`; mostrar "Vender +Xg" no tooltip; permitir vender dentro do lojista.
9. **Feedback de ouro:** animação `+4g` / `-5g` flutuando sobre `#painel-gold-hud` sempre que o saldo mudar.
10. **Trilhos de medalhões:** `#trilho-skills-jogador` e `#trilho-skills-oponente` com `.medalhao-skill.raridade-<R>`, `title`/tooltip rico com nome+efeito.
11. **Toasts:** trocar `exibirErro` por toast em `#container-toasts` (`.toast-msg.toast-erro`); capturar `OuroInsuficienteError`, `InventarioCheioError`, `JogadorDuplicadoError`, `JogadorNaoEncontradoError`, `JogadorDerrotadoError`, `BatalhaInvalidaError`, `FantasmaInvalidoError`.
12. **Painel Fantasmas:** exportar (`ModoArenaFantasmas.exportarCodigoFantasma(personagem.toSnapshot(tabuleiro.serializarItensParaFantasma()))`) e importar/desafiar (`importarCodigoFantasma`, tratar `FantasmaInvalidoError`).
13. **Tooltips ricos** (`#tooltip-flutuante`) em itens, medalhões e cartas de encontro.
14. **Atenção:** com o novo `CicloDeDias`, **Hora 3 = PvE e Hora 6 = PvP** (o `main.ts` antigo ainda trata "round 3" como PvP).

### B. Fase 2 — pendências
- Hooks `onSell` **por item** (hoje só existem os de skill/Propriedade): permitir item com efeito próprio ao ser vendido (+1g, +vida máx., valorizar outro item da mochila).
- Compradores especiais: a lógica está no `Tabuleiro.venderItem` (`tagCompradorEspecial`); falta a UI passá-la.
- **Snapshot do Fantasma com itens/skills:** `toSnapshot` já aceita itens e traz `skillsIds`, mas **`ModoArenaFantasmas` ainda não reconstrói** um Fantasma jogável (itens + skills) a partir do snapshot, nem tem pool de fantasmas pré-prontos para o motor por ticks.

### C. Fase 1 — pendências
- **As 6 classes ainda estão "rasas" em `src/models/`** (esqueletos do Plano 1). Falta garantir os comportamentos próprios no motor/modelo: Bárbaro (acúmulo de Fúria + dano por vida perdida), Paladino (conversão ouro→escudo/vida máx. + redução de dano), Arqueiro (rajada de disparos), Alquimista (recarga de munição), Invocador (escala de criaturas `Amigo` pelo tamanho do grupo — hoje só `+3 por Amigo` no motor), Vampiro (overheal).
- **Duplicação de hierarquias:** existem DUAS famílias de `Personagem` — `src/models/` (usada pela UI/engine) e `src/dominio/nucleo/` (PR #9, rica, usada só pelos testes). **Decisão pendente com o usuário:** unificar (migrar o comportamento rico da PR #9 para `src/models`) ou manter as duas.
- **`ModoDuelo`, `ModoSobrevivencia`, `ModoArenaFantasmas` ainda são turn-based simples**, não usam `MotorBatalhaTicks`. Precisam rodar sobre o motor por ticks (Duelo 1v1 sem fase de loja; Sobrevivência com HP parcial via `recuperarVidaParcial()` e **ranking** no `localStorage` — hoje só guarda o recorde numérico; Arena com ciclo completo Dia→Noite).
- Bug de string em `Encontros.ts`: `nomeLojista: ' Cassian'` (espaço à esquerda) e `'Zed, oLiquidante'` (typo → "Zed, o Liquidante").
- Passagem da Montanha: já dá +10 Vida Máx. antes da luta mesmo se perder; mover o bônus para a vitória.

### D. Fase 5 — testes e entrega
- Criar **≥ 6 cenários novos** em TypeScript (script simples): (1) habilidades/comportamento das classes, (2) ciclo Dia/Noite + renda diária/juros, (3) economia/venda (`onSell`, `valorVenda`, compradores especiais), (4) ativação de skills passivas no `MotorBatalhaTicks`, (5) os 3 modos de batalha, (6) lançamento das exceções (`OuroInsuficienteError`, `InventarioCheioError`, `JogadorDuplicadoError`, `JogadorNaoEncontradoError`, `FantasmaInvalidoError`, `BatalhaInvalidaError`, `JogadorDerrotadoError`). Cada um com resultado esperado claro.
- Ajustar `tsconfig.tests.json` (incluir `src/models/**`, `src/engine/**`; atenção às extensões `.js` nos imports — `commonjs` + `moduleResolution` podem exigir ajuste).
- Documentação obrigatória (AGENTS.md §2.7): **`README.md`** (identificação, descrição, funcionalidades, diferenciais, contribuições, uso de IA com 2 exemplos por integrante, execução, publicação) e **diagrama de classes** (Mermaid ok).
- Tags `baseline` (já existe) e `v1.0.0` (só com autorização da equipe).
- Sugestões de mensagens de commit já usadas no histórico; manter padrão objetivo em português.

---

## 4. Decisões em aberto / perguntar ao usuário
1. Unificar `src/dominio` (PR #9) com `src/models` ou manter as duas hierarquias?
2. Continuar commitando direto na `main` (AGENTS.md manda `personagens`)?
3. `teste-relatorio.md` e `adapta_o_completa_de_the_bazaar_para_poo.md` estão **untracked** (não foram commitados por não serem meus) — commitar o segundo como documentação do projeto?

---

## 5. Comandos úteis
```powershell
npx tsc -p tsconfig.json --noEmit                      # typecheck do site (Pages)
npx tsc -p tsconfig.tests.json; node .tmp-tests/tests/run.js   # testes (PR #9)
Remove-Item -Recurse -Force .tmp-tests                 # limpar saída dos testes
git push origin main                                   # dispara o GitHub Pages
```

## 6. Mapa rápido de arquivos novos desta sessão
`src/engine/`: `CatalogoSkills.ts`, `Encontros.ts`, `RegistroJogadores.ts` (novos) · `CicloDeDias.ts`, `MotorBatalhaTicks.ts`, `SistemaOuro.ts`, `Tabuleiro.ts` (reescritos)
`src/models/`: `SkillPassiva.ts` (novo) · `Item.ts`, `Personagem.ts`, `Alquimista.ts` (reescritos)
`src/errors/`: `FantasmaInvalidoError.ts`, `InventarioCheioError.ts` (novos)
`src/ui/`: `index.html`, `styles.css` (reescritos); `main.ts` **pendente**
