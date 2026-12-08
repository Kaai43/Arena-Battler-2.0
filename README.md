# Arena de Batalha 2.0 — Edição O Bazar

Trabalho da disciplina de **Programação Orientada a Objetos (POO)** — Curso de Análise e Desenvolvimento de Sistemas (ADS / IFPI), Prof. Ely.

---

## 1. Identificação

- **Jogo:** Arena de Batalha 2.0 (Edição *O Bazar*)
- **Tecnologias:** TypeScript, HTML5 e CSS3 (100% client-side, sem frameworks externos)
- **Integrantes e GitHub:**
  - `[Preencher Nome 1]` — [@Kaai43](https://github.com/Kaai43)
  - `[Preencher Nome 2]` — [@d3lwin](https://github.com/d3lwin)
  - `[Preencher Nome 3]` — `@[usuario-github-3]`
  - `[Preencher Nome 4]` — `@[usuario-github-4]` *(remover linha se a equipe tiver 3 integrantes)*

---

## 2. Descrição

**Arena de Batalha 2.0** é um jogo web de batalhas estratégicas inspirado em *The Bazaar*, construído sobre os pilares de Programação Orientada a Objetos (encapsulamento estrito `_nomeAtributo`, herança, polimorfismo, sobrescrita, `super` e separação clara entre domínio e interface).

O jogador escolhe um modo de jogo, monta sua build comprando itens em lojistas, acumulando **Skills Passivas** (medalhões circulares fora do tabuleiro) e gerenciando economia de **Ouro** ao longo de um ciclo de **Dia e Noite** antes de enfrentar oponentes em um **motor de combate automático por ticks**.

---

## 3. Funcionalidades

### 3.1 As 6 Classes Jogáveis (`src/models/`)
Todas herdam de `abstract class Personagem` com atributos privados (`_vida`, `_vidaMaxima`, `_ataque`, `_defesa`, `_aceleracao`, `_escudo`, `_ouro`, `_rendaDiaria`, `_veneno`, `_queimadura`, `_furia`) e sobrescrevem métodos de combate:
- **Bárbaro:** acumula `_furiaAcumulada` ao receber dano e sobrescreve `calcularDano()` escalando o ataque conforme perde Vida.
- **Paladino:** sobrescreve `receberDano()` reduzindo dano recebido e converte `_ouro` em `_escudo` ou `_vidaMaxima` (lançando `OuroInsuficienteError`).
- **Arqueiro:** alta Aceleração (Haste) e `atacar()` sobrescrito com rajada garantida a cada 2 disparos (Foco) e crítico escalado.
- **Alquimista:** gerencia `_municao` para lançar poções de **Veneno** e **Queimadura**, com recarga e exceção `MunicaoInsuficienteError`.
- **Invocador:** mantém lista de `_criaturas` auxiliares que somam poder ao dano do grupo e sinergizam com itens de tag `Amigo`.
- **Vampiro:** sobrescreve `atacar()` via `super.atacar()` com **Roubo de Vida** e converte o excesso (overheal) em **Escudo de Sangue** limitado por `_overhealMaximoEscudo`.

### 3.2 Os 3 Modos de Batalha (`src/engine/`)
Todos herdam de `abstract class ModoBatalha` e operam sobre `MotorBatalhaTicks`:
1. **Modo Duelo (1v1):** cadastro de lutadores únicos via `RegistroJogadores` (`JogadorDuplicadoError`), combate direto 1v1 e restauração total de vida ao final.
2. **Arena de Fantasmas (PvP Assíncrono):** ciclo completo de Horas (Dia/Noite), 10 encontros, pool de 6 Fantasmas pré-prontos, salvamento local no `localStorage` e exportação/importação de build em **Base64** (`FantasmaInvalidoError`).
3. **Modo Sobrevivência:** ondas sucessivas mantendo recuperação parcial de vida entre lutas e salvando o **Ranking Top 5** no `localStorage`.

### 3.3 Exceções Personalizadas (`src/errors/`)
9 classes personalizadas (`throw` / `try` / `catch`) tratadas na interface como toasts amigáveis:
`OuroInsuficienteError`, `InventarioCheioError`, `JogadorDuplicadoError`, `JogadorNaoEncontradoError`, `JogadorDerrotadoError`, `BatalhaInvalidaError`, `EnergiaInsuficienteError`, `MunicaoInsuficienteError` e `FantasmaInvalidoError`.

### 3.4 Arquitetura e Diagrama de Classes
- Domínio isolado em `src/models/`, `src/engine/` e `src/errors/`; interface DOM isolada em `src/ui/` (`index.html`, `styles.css`, `toasts.ts`, `renderizadores.ts`, `main.ts`).
- Balanceamento centralizado em `src/models/Config.ts`.
- Veja o diagrama completo em [docs/diagrama-classes.md](./docs/diagrama-classes.md).

---

## 4. Diferenciais Criativos

- **Combate Automático por Ticks (`MotorBatalhaTicks`):** recarga contínua escalada pela **Aceleração (Haste)**, controle de velocidade (`1x`/`2x`), Veneno (ignora escudo), Queimadura (decai), Congelamento (*Freeze*) e **Tempestade de Areia** em overtime após 28s.
- **20 Skills Passivas em Medalhões Circulares (`CatalogoSkills.ts`):** ficam fora do tabuleiro de itens, têm anel por raridade (Bronze, Prata, Ouro, Diamante) e pulsam visualmente ao disparar em combate ou economia.
- **Economia Completa & Venda (`onSell`):** Renda Diária automática, Juros Compostos (`skill_08`), Reroll transparente, upgrade automático ao comprar cópia, venda por arraste/tecla `E`/mochila com hooks de venda e compradores especializados (`+1g`).
- **Ciclo Dinâmico Dia/Noite e 10 Encontros Polimórficos:** transição visual e mecânica entre Dia (Horas 1–3) e Noite (Horas 4–6), com 3 cartas de encontro por hora (incluindo opção secreta da *Criatura Misteriosa* para itens com tag `Amigo`).
- **Tabuleiro Tático com Tamanhos Proporcionais (1, 2 e 3 espaços) e Drag-and-Drop Fluido** via Pointer Events.

---

## 5. Contribuições

> *Preencher nomes reais e revisar a divisão com a equipe antes da entrega final.*

| Integrante | GitHub | Responsabilidade | Principais contribuições |
| :--- | :--- | :--- | :--- |
| `[Nome 1]` | `@Kaai43` | Arquitetura / Engine / UI | Reorganização `src/`, `MotorBatalhaTicks`, `Tabuleiro`, `Encontros`, 20 Skills, UI estilo *The Bazaar* e publicação Pages |
| `[Nome 2]` | `@d3lwin` | Mecânicas / Personagens | Elenco de 6 classes, habilidades, exceções iniciais e testes (PR #9) |
| `[Nome 3]` | `@[usuario-3]` | `[Papel]` | `[Preencher arquivos/commits]` |
| `[Nome 4]` | `@[usuario-4]` | `[Papel]` | `[Preencher arquivos/commits]` |

---

## 6. Utilização de IA

> *O edital exige 2 exemplos reais por integrante (prompt utilizado + validação). Complete com os prompts reais de cada membro.*

| Integrante | Prompt utilizado | Resultado e validação |
| :--- | :--- | :--- |
| `[Nome 1]` | *"Reorganize as pastas sem numeração separando domínio (`src/models`, `src/engine`, `src/errors`) e interface (`src/ui`), e crie o motor de combate por ticks."* | Estrutura reorganizada e `MotorBatalhaTicks` implementado; validado com `tsc --noEmit` e testes de recarga/Tempestade de Areia. |
| `[Nome 1]` | *"Unifique a hierarquia de `Personagem` removendo a duplicação entre `src/models` e `src/dominio` e amplie a suíte de testes."* | Duplicação removida, `Config.ts` centralizado e 16 cenários automatizados validados com `npm test`. |
| `[Nome 2]` | `[Inserir prompt real 1 do integrante 2]` | `[Inserir validação real]` |
| `[Nome 2]` | `[Inserir prompt real 2 do integrante 2]` | `[Inserir validação real]` |
| `[Nome 3]` | `[Inserir prompt real 1 do integrante 3]` | `[Inserir validação real]` |
| `[Nome 3]` | `[Inserir prompt real 2 do integrante 3]` | `[Inserir validação real]` |

---

## 7. Execução e Testes

Pré-requisito: **Node.js 18+** (não é necessário instalar dependências externas; `npx` utiliza o compilador TypeScript).

### 7.1 Verificar tipos (Typecheck)
```bash
npx tsc -p tsconfig.json --noEmit
npx tsc -p tsconfig.tests.json --noEmit
```

### 7.2 Executar os 16 cenários de teste automatizados
```bash
npm test
```
*(ou manualmente: `npx tsc -p tsconfig.tests.json && node .tmp-tests/tests/bazaar.test.js`)*

**Cenários cobertos em `tests/bazaar.test.ts` (16/16 aprovados):**
1. **C01** Bárbaro (acúmulo de Fúria + dano por vida perdida)
2. **C02** Paladino (mitigação de dano + conversão ouro→escudo/vida máx.)
3. **C03** Arqueiro (Haste + rajada garantida no 2º disparo)
4. **C04** Alquimista (munição, Veneno/Queimadura e recarga)
5. **C05** Invocador (criaturas auxiliares e escalonamento)
6. **C06** Vampiro (Roubo de Vida + limite de overheal em Escudo de Sangue)
7. **C07** Ciclo Dia/Noite, Prestígio, Renda Diária e Juros Compostos (`skill_08`)
8. **C08** Economia, Upgrade automático, `onSell` (`Consumivel`, `skill_09`, comprador especial) e `skill_13`
9. **C09** Catálogo de 20 Skills e gatilhos no `MotorBatalhaTicks` (`Bênção Solar`, `Freeze`, `Último Fôlego`)
10. **C10** Tempestade de Areia (Overtime após 28s)
11. **C11** 10 Encontros (Liquidação, Ferreiro Estelar, Taverna, Fonte dos Desejos, Criatura Misteriosa com tag `Amigo`)
12. **C12** `ModoDuelo` via `MotorBatalhaTicks` + restauração de vida
13. **C13** `ModoArenaFantasmas` (Pool de 6 Fantasmas + Base64)
14. **C14** `ModoSobrevivencia` (ondas via `MotorBatalhaTicks` + Ranking Top 5)
15. **C15** `RegistroJogadores` isolado
16. **C16** Todas as 9 exceções personalizadas

### 7.3 Compilar e abrir localmente
```bash
npx tsc -p tsconfig.json
cp src/ui/index.html dist-pages/index.html
cp src/ui/styles.css dist-pages/styles.css
cp itens_catalogo.json dist-pages/itens_catalogo.json
npx serve dist-pages
```

---

## 8. Publicação

- **GitHub Pages:** `https://kaai43.github.io/Arena-Battler-2.0/` *(atualizado automaticamente pelo workflow `.github/workflows/pages.yml` a cada push em `main`)*
- **Roteiro de Apresentação (15 min):** [docs/ROTEIRO_APRESENTACAO.md](./docs/ROTEIRO_APRESENTACAO.md)
