# Arena de Batalha 2.0

*Trabalho de Programação Orientada a Objetos - IFPI - Curso de ADS - Prof. Ely*

![Cenário principal — Arena de Batalha 2.0](./Tela-Limpa.jpeg)

## 1. Identificação

**Jogo:** Arena de Batalha 2.0 (repositório: <https://github.com/Kaai43/Arena-Battler-2.0>)

| Integrante | Usuário GitHub |
|---|---|
| Victor | Kaai43 |
| d3lwin | d3lwin |
| Juliana Ferraz | JuFerraz |
| Kaio Costa | KaioDeCosta |

## 2. Descrição

Jogo de batalha por turnos com interface web, desenvolvido em **TypeScript, HTML e CSS puros** (sem frameworks pesados). O projeto evolui o exercício de revisão sobre herança, polimorfismo e sobrescrita, com novos personagens, modos de batalha, tratamento de exceções, exploração de Dungeon, loja progressiva, persistência local e testes automatizados. As regras de negócio ficam isoladas da interface: a camada `src/domain/` não faz nenhuma referência a `document` ou `window`, e a camada `src/ui/` cuida apenas do DOM, Canvas, temas e eventos.

**Tema e ambientação do jogo:** RPG estratégico de turnos.

## 3. Funcionalidades

### Personagens

- **Guerreiro** e **Mago** (base evoluída com atributos encapsulados, reutilização via `super` e comportamentos distintos).
- Novas classes implementadas com comportamento exclusivo: **Arqueiro** (acerto crítico probabilístico com *Tiro Certeiro*), **Paladino** (mitigação passiva de 20% em `receberDano` e *Escudo Divino* com redução de 50% + cura) e **Clérigo** (*Cura Sagrada* em si mesmo ou em aliados vivos respeitando `_vidaMaxima`).
- **Anjo Boss** (`AnjoBoss`), chefe celestial da sala final da Dungeon (Nível 50 no Normal e Nível 99 no Difícil) com *Julgamento Celestial*.

### Modos de batalha

- **Duelo 1v1 Local (PvP):** cadastro de dois lutadores no mesmo computador (Esquerda vs Direita), alternando turnos humanos com mira arrastável e regeneração de mana por rodada.
- **Modo Dungeon (Normal e Difícil):** exploração em mapa real (`dungeon - mapa menor.jpeg` e `dungeon - mapa maior.jpeg`) com colisão nas paredes, névoa de guerra persistente, encontros surpresa aleatórios com progressão de nível (Nv. 1 até Nv. 50 no Normal e Nv. 99 no Difícil), restauração de 100% da vida ao vencer, Loja da Masmorra a cada 10 níveis, recrutamento de aliados (Nv. 25, 50 e 99) e batalha final contra o **Anjo Boss**.
- **Modo Automático:** combate automatizado com estratégia de decisão ponderada (`EstrategiaDecisao`) e **Auto Farm** contínuo na Dungeon (patrulha pelos corredores, lutas automáticas, escolha aleatória na Loja e tentativa automática em caso de derrota).

### Telas e Cenários do Jogo

| Mapa Dungeon Normal | Mapa Dungeon Difícil | Loja da Masmorra |
|---|---|---|
| ![Mapa Dungeon Normal](./dungeon%20-%20mapa%20menor.jpeg) | ![Mapa Dungeon Difícil](./dungeon%20-%20mapa%20maior.jpeg) | ![Loja da Masmorra](./fundo-limpo-loja.jpeg) |

### Exceções personalizadas

Classes filhas de `Error` em `src/domain/errors/`, lançadas com `throw` e tratadas com `try/catch` na interface web (com exibição visual clara ao jogador):
- `BatalhaInvalidaError`: ações inválidas, autoataque, parâmetros fora de faixa, item de outra classe ou tentativa de agir após fim da batalha.
- `EnergiaInsuficienteError`: tentativa de usar habilidade especial ou ataque tático sem mana suficiente.
- `JogadorDerrotadoError`: tentativa de agir, curar ou selecionar como alvo um personagem já derrotado.

### Interface web

- Cadastro e seleção de personagens, visualização de atributos, nível salvo localmente (`localStorage`) e habilidades.
- Escolha do modo de batalha, mira arrastável interativa, velocidade `1x`/`2x`, acompanhamento por log de combate e resultado final com revanche/tentar novamente.
- Mensagens de erro visuais e troca de tema (claro/escuro).

### Testes automatizados

66 cenários automatizados em TypeScript puro (sem framework), executados com `npm test` (`arena.test.ts`, `dungeon.test.ts` e `d3lwin.run.js`), cobrindo:
1. Criação, encapsulamento e comportamento exclusivo das 5 classes (`Guerreiro`, `Mago`, `Arqueiro`, `Paladino`, `Clérigo`).
2. Lançamento e tratamento de `BatalhaInvalidaError`, `EnergiaInsuficienteError` e `JogadorDerrotadoError`.
3. `EstrategiaDecisao` ponderada e `ModoAutomatico` até a detecção do vencedor.
4. `ModoDuelo` e `ModoDueloPvP` (turnos alternados, regeneração de mana de 25% / +6 e aliados automáticos).
5. `MapaDungeon` (conectividade início → chefe e bloqueio de paredes/áreas pretas), `NevoaDungeon` e `ExploracaoDungeon`.
6. `ProgressaoJogador` (nível 1→99, persistência de estado/aliados), `LojaDungeon` (3 ofertas e escolha automática) e balanceamento do *Juízo Final (Nv. 99)* contra o `AnjoBoss` Normal e Difícil.

## 4. Arquitetura

```text
Arena-Battler-2.0/
|-- .github/workflows/     # deploy automático no GitHub Pages
|-- src/
|   |-- domain/            # regras de negócio puras (sem DOM)
|   |   |-- base/          # Personagem.ts (classe abstrata)
|   |   |-- classes/       # Guerreiro, Mago, Arqueiro, Paladino, Clerigo
|   |   |-- dungeon/       # MapaDungeon, ExploracaoDungeon, LojaDungeon, AnjoBoss, ProgressaoJogador
|   |   |-- errors/        # BatalhaInvalidaError, EnergiaInsuficienteError, JogadorDerrotadoError
|   |   |-- modes/         # ModoBatalha, ModoDuelo, ModoDueloPvP, ModoDungeon, ModoAutomatico
|   |   `-- ai/            # EstrategiaDecisao.ts (decisão ponderada)
|   |-- ui/                # DOM, Canvas, temas, storage local e eventos da interface
|   `-- tests/             # 66 testes automatizados em TypeScript puro
|-- personagens/           # sprites (PNG) dos personagens
|-- inimigos/              # sprites (PNG) dos inimigos e Anjo Boss
|-- scripts/               # scripts de build (copy-static, copy-duelo)
|-- index.html / styles.css
`-- package.json / tsconfig.json
```

Conceitos de POO aplicados: encapsulamento com atributos `_nomeAtributo`, getters/setters apenas quando necessário, herança a partir das classes abstratas `Personagem` e `ModoBatalha`, polimorfismo, sobrescrita com `override` e reaproveitamento via `super`.

### Diagrama de Classes

```mermaid
classDiagram
    class Personagem {
        <<abstract>>
        -_id: string
        -_nome: string
        #_vida: number
        #_vidaMaxima: number
        #_ataque: number
        #_defesa: number
        #_energia: number
        #_energiaMaxima: number
        +atacar(alvo: Personagem) number
        +receberDano(dano: number) number
        +receberCura(qtd: number) number
        +restaurarVidaCompleta() number
        +regenerarManaPorRodada(gasta: number) number
        +usarHabilidadeEspecial(alvo: Personagem)* number
    }

    class Guerreiro {
        +usarHabilidadeEspecial(alvo: Personagem) number
    }
    class Mago {
        +atacar(alvo: Personagem) number
        +usarHabilidadeEspecial(alvo: Personagem) number
    }
    class Arqueiro {
        -_chanceCritico: number
        +usarHabilidadeEspecial(alvo: Personagem) number
    }
    class Paladino {
        -_escudoDivinoAtivo: boolean
        +receberDano(dano: number) number
        +usarHabilidadeEspecial(alvo: Personagem) number
    }
    class Clerigo {
        +usarHabilidadeEspecial(alvo: Personagem) number
    }
    class AnjoBoss {
        -_dificuldade: DificuldadeDungeon
        -_nivel: number
        +usarHabilidadeEspecial(alvo: Personagem) number
    }

    Personagem <|-- Guerreiro
    Personagem <|-- Mago
    Personagem <|-- Arqueiro
    Personagem <|-- Paladino
    Personagem <|-- Clerigo
    Personagem <|-- AnjoBoss

    class ModoBatalha {
        <<abstract>>
        -_nome: string
        #_turnoAtual: number
        #_finalizado: boolean
        +executarTurno()* string
    }
    class ModoDuelo {
        -_jogador: Personagem
        -_aliados: Personagem[]
        -_inimigos: Personagem[]
        +executarAcaoJogador() ResultadoTurnoBatalha
        +executarAcaoAutomaticaJogador() ResultadoTurnoBatalha
    }
    class ModoDueloPvP {
        -_jogadorEsquerda: Personagem
        -_jogadorDireita: Personagem
        -_ladoTurno: LadoDueloPvP
        +executarAcaoTurno() ResultadoTurnoPvP
    }
    class ModoDungeon
    class ModoAutomatico

    ModoBatalha <|-- ModoDuelo
    ModoBatalha <|-- ModoDueloPvP
    ModoBatalha <|-- ModoDungeon
    ModoBatalha <|-- ModoAutomatico

    class Error
    class BatalhaInvalidaError
    class EnergiaInsuficienteError
    class JogadorDerrotadoError

    Error <|-- BatalhaInvalidaError
    Error <|-- EnergiaInsuficienteError
    Error <|-- JogadorDerrotadoError
```

## 5. Diferenciais criativos

- **Modo Dungeon completo** com dois mapas (`Normal` e `Difícil`), colisão exata nas paredes, névoa de guerra persistente e encontros surpresa estilo RPG clássico.
- **Evolução até o Nível 99** com habilidades progressivas (até *Juízo Final*), progressão de inimigos por área, recrutamento de aliados e **Loja da Masmorra** a cada 10 níveis.
- **Auto Farm contínuo** no Modo Automático: patrulha, combates, escolha automática de itens na loja e reinício automático em caso de derrota.
- **Persistência local (`localStorage`)** por classe no navegador para nunca perder nível, XP, ouro e aliados.
- **Sprites (PNG) próprios** para personagens, inimigos e Anjo Boss, além de tema claro/escuro.

## 6. Contribuições

| Integrante | GitHub | Responsabilidade | Principais contribuições |
|---|---|---|---|
| Kaio Costa | KaioDeCosta | Arquitetura | Modelagem da hierarquia POO (`Personagem`, `ModoBatalha`), definição do encapsulamento (`_nomeAtributo`), separação estrita entre `src/domain/` e `src/ui/` e revisão do diagrama de classes. |
| d3lwin | d3lwin | Mecânicas do jogo | Implementação de classes jogáveis, habilidades especiais, motor do Modo Duelo e suíte de testes `d3lwin.run` (commits `f61bdf2`, `1a98110`, `51cce6e`, `67e6e49`). |
| Victor | Kaai43 | Interface web | Interface SPA em `Tela-Limpa.jpeg`, arena com mira arrastável, Canvas da Dungeon com câmera/névoa/colisão, Loja da Masmorra, Duelo 1v1 PvP local, Auto Farm, persistência local e deploy no GitHub Pages (commits `4c6a91d`, `079f344`, `b59fb0d`). |
| Juliana Ferraz | JuFerraz | Qualidade e integração | Validação das exceções personalizadas (`BatalhaInvalidaError`, `EnergiaInsuficienteError`, `JogadorDerrotadoError`), testes automatizados (`arena.test.ts` e `dungeon.test.ts`), revisão de usabilidade e integração final. |

## 7. Utilização de IA

Durante o desenvolvimento, a equipe utilizou um fluxo estruturado definido no arquivo `AGENTS.md` (orquestrador + subagente de análise de código/POO + subagente de testes/QA), validando encapsulamento, separação de camadas e cobertura de testes a cada entrega. Abaixo, dois exemplos relevantes por integrante:

| Integrante | Prompt utilizado | Resultado e validação |
|---|---|---|
| Kaio Costa (`KaioDeCosta`) | *"Seguindo o `AGENTS.md`, proponha a hierarquia de classes com `Personagem` abstrata, encapsulamento `_nomeAtributo` e separação total entre `src/domain/` e `src/ui/`."* | Estrutura modular criada em `src/domain/base/`, `classes/`, `errors/` e `modes/`; validada com `tsc --noEmit` em modo `strict` e revisão de ausência de DOM no domínio. |
| Kaio Costa (`KaioDeCosta`) | *"Com base no `AGENTS.md`, revise o código para eliminar duplicações de métodos e garantir uso correto de `super` e `override` nas subclasses."* | Padronizados `validarAcao`, `consumirEnergia` e `executarAtaqueTatico` na classe base `Personagem`, mantendo sobrescritas reais em `Mago` (`super.atacar`) e `Paladino` (`super.receberDano`). |
| d3lwin (`d3lwin`) | *"Seguindo o `AGENTS.md`, implemente as regras de combate por turnos, habilidades exclusivas com custo de energia e o motor de Duelo."* | Regras de combate e modo Duelo implementados sem acoplamento visual; validados com 19/19 testes aprovados em `d3lwin.run.js`. |
| d3lwin (`d3lwin`) | *"Usando o fluxo do `AGENTS.md`, valide o balanceamento de dano, regeneração de mana por rodada e progressão de inimigos na Dungeon."* | Ajustada a regeneração de mana (25% da mana gasta ou +6 sem gasto) e o escalonamento de inimigos (Nv. 1→50 / 1→99); verificado nos testes automatizados. |
| Victor (`Kaai43`) | *"Seguindo rigorosamente o `AGENTS.md`, integre a interface SPA com mira arrastável, Canvas da Dungeon com colisão real nas paredes e Loja a cada 10 níveis."* | Telas de menu, personagens, Duelo 1v1 PvP, Dungeon e Loja implementadas com alinhamento exato da imagem ao mapa de colisão e validadas com `npm run build`. |
| Victor (`Kaai43`) | *"Pelo fluxo do `AGENTS.md`, implemente Auto Farm contínuo na Dungeon com escolha automática na Loja, persistência local e balanceamento do Nível 99 contra o Anjo Boss."* | Auto Farm, auto-retry em derrota, `ProgressoStorage` e *Juízo Final (Nv. 99)* implementados; validados garantindo 1-hit no Boss Normal e combate prolongado no Boss Difícil. |
| Juliana Ferraz (`JuFerraz`) | *"Seguindo o `AGENTS.md`, crie cenários de teste automatizados cobrindo exceções personalizadas, casos de borda de vida/energia e conectividade dos mapas."* | Suítes `arena.test.ts` e `dungeon.test.ts` ampliadas para 66 testes no total (100% aprovados via `npm test`). |
| Juliana Ferraz (`JuFerraz`) | *"Com o checklist do `AGENTS.md`, verifique se todas as exceções lançadas pelo domínio são capturadas com `try/catch` e exibidas visualmente na interface web."* | Confirmado tratamento com `try/catch` e feedback visual em `main.ts`, `BatalhaView.ts`, `DungeonView.ts` e `LojaView.ts`. |

## 8. Execução

```bash
npm install
npm run typecheck   # verifica tipos (strict)
npm run build       # compila para dist/ e copia assets
npm test            # compila e executa os 66 testes automatizados

# servir a aplicação localmente (após o build)
python -m http.server -d dist 8000   # abrir http://localhost:8000
```

Requisitos: Node.js e npm. O TypeScript (`^5.9.3`) é instalado como dependência de desenvolvimento.

## 9. Publicação

Aplicação publicada no GitHub Pages: <https://kaai43.github.io/Arena-Battler-2.0/>

Versões: tag `baseline` (implementação inicial) e `v1.0.0` (versão final entregue).

## 10. Atendimento aos requisitos do trabalho

| Requisito | Situação |
|---|---|
| POO: encapsulamento (`_nomeAtributo`), herança, polimorfismo, `override`, `super` | Implementado em `src/domain/base/`, `classes/` e `modes/` |
| Interface web (cadastro, seleção, batalha, resultados, erros) | Implementada em `src/ui/` com SPA, Duelo 1v1 PvP, Dungeon e Loja |
| 3 exceções personalizadas com `throw`/`try`/`catch` | `BatalhaInvalidaError`, `EnergiaInsuficienteError`, `JogadorDerrotadoError` |
| 3 novos personagens além de Guerreiro e Mago | `Arqueiro`, `Paladino` e `Clerigo` (além de `AnjoBoss`) |
| 3 modos de batalha incluindo Duelo | Duelo 1v1 Local, Modo Dungeon e Modo Automático |
| 5 cenários de teste automatizados | 66 cenários aprovados (`arena.test`, `dungeon.test`, `d3lwin.run`) |
| README e diagrama de classes | Completo neste `README.md` com diagrama Mermaid |
| Publicação no GitHub Pages | Publicado em <https://kaai43.github.io/Arena-Battler-2.0/> |
