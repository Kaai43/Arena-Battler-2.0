# Arena de Batalha 2.0

## Identificação

- **Jogo:** Arena de Batalha 2.0
- **Disciplina:** Programação Orientada a Objetos — ADS/IFPI
- **Professor:** Ely
- **Repositório:** <https://github.com/Kaai43/Arena-Battler-2.0>
- **Publicação:** <https://kaai43.github.io/Arena-Battler-2.0/>
- **Integrantes:** preencher com nome e usuário do GitHub de cada integrante.

## Descrição

Arena de Batalha 2.0 é um jogo de batalhas por turnos com interface web. O jogador
escolhe uma classe, distribui atributos e enfrenta adversários usando habilidades
com custo de mana, recarga, efeitos de status, críticos e esquiva. O projeto separa
as regras de negócio (`personagens/` e `gameplay/`) da interface (`interface/`).

## Funcionalidades

- Seis classes jogáveis: Bárbaro, Paladino, Arqueiro, Alquimista, Invocador e Vampiro.
- Atributos, vida, mana, escudo, ouro, munição, criaturas e efeitos de status.
- Habilidades com custo, recarga, alvos próprios, aliados ou inimigos.
- **Modo Duelo local:** dois jogadores no mesmo computador, 1 contra 1, por turnos.
- Criação guiada de cada personagem: nome, classe, distribuição de 20 pontos e
  escolha de exatamente 3 habilidades.
- Painel de informações com vida, mana, escudo, atributos, derivados, efeitos,
  recursos da classe e habilidades equipadas.
- Arena com ordem por iniciativa, log de combate, resultado, revanche e novo duelo.
- Exceções personalizadas exibidas como mensagem clara na interface.

## Modo Duelo

### Fluxo

1. O Jogador 1 cria o personagem em quatro etapas: nome/classe, pontos, ataques e
   resumo/confirmação.
2. O Jogador 2 repete o mesmo fluxo.
3. A arena mostra os dois painéis, o jogador da vez, as ações disponíveis e o log.
4. Ao chegar a 0 de vida, a tela de resultado exibe o vencedor e o número de turnos.
5. **Revanche** restaura vida, mana, efeitos e recargas; **Novo duelo** descarta tudo.

### Regras

- Nível inicial do duelo: **5**, o que gera **20 pontos** (`(5 − 1) × 5`).
- Cada jogador equipa **exatamente 3 habilidades**; o ataque básico é sempre livre.
- Habilidades ainda bloqueadas no nível 5 aparecem desabilitadas na escolha.
- A ordem é definida pela iniciativa; empates usam `Math.random` injetado no `Jogo`.
- Uma habilidade que falha (mana, recarga ou usos) **não consome o turno**.
- Personagem atordoado ou impedido perde o turno automaticamente, com registro no log.
- Toda validação de criação fica em `JogadorDeDuelo`; a interface só exibe a mensagem.

### Decisões de implementação

- **Nível 5 e 20 pontos:** mantém o valor pedido na especificação e garante pelo menos
  três habilidades desbloqueadas em todas as classes. As bloqueadas aparecem
  desabilitadas em vez de aumentar o nível e o poder de todas as classes.
- **Build do front sem bundler:** `tsconfig.interface.json` compila `interface/` junto
  com `personagens/` e `gameplay/`; `scripts/publicar-interface.mjs` acrescenta `.js`
  aos imports relativos e copia HTML/CSS/assets para `dist-pages/`.
- **Aleatoriedade injetada:** a interface passa `Math.random`; os testes usam uma
  função determinística.

## Diferenciais criativos

- Classes com recursos próprios: ouro do Paladino, munição do Alquimista e criaturas
  com vida/duração do Invocador.
- Habilidades que interagem com efeitos de status, escudo, esquiva, crítico e cura.
- Duelo local completo na mesma tela, com painéis atualizados a cada ação e revanche.
- Separação estrita entre domínio, regras de jogo e DOM.

## Contribuições

| Integrante | Contribuições |
|---|---|
| Preencher | Núcleo de personagens, classes, habilidades e progressão. |
| Preencher | Modo Duelo, interface, testes e documentação. |

## Utilização de IA

A IA foi usada de forma incremental: cada trecho gerado foi compilado, testado e
revisado pela equipe. **Cada integrante deve registrar dois exemplos próprios**
(prompt + validação). Exemplos desta entrega:

### Exemplo 1 — modo Duelo

- **Prompt:** "Implemente o modo Duelo local seguindo a especificação, com criação de
  dois jogadores, validação de pontos e habilidades, turnos por iniciativa, log,
  resultado e revanche. Mantenha as regras fora da interface."
- **Validação:** `npm run typecheck` e `npm test` (19/19), além de um duelo completo
  executado na interface: criação dos dois jogadores, ataques até a vitória, revanche
  e novo duelo. As mensagens de erro foram conferidas na área `aria-live`.

### Exemplo 2 — build do front sem bundler

- **Prompt:** "Faça o GitHub Pages compilar a interface que importa `personagens/` e
  `gameplay/` sem adicionar bundler nem dependência, garantindo imports `.js` no
  navegador."
- **Validação:** `node scripts/publicar-interface.mjs` gerou `dist-pages/`; a página
  foi servida com `python3 -m http.server -d dist-pages` e testada no navegador sem
  erros de console. O workflow `.github/workflows/pages.yml` usa o mesmo script.

## Execução

Pré-requisitos: Node.js 22+ e um navegador. O projeto não possui dependências de
runtime; o TypeScript é baixado sob demanda pelo `npx`.

```bash
# Tipos
npm run typecheck

# Testes (compila e executa os 19 cenários)
npm test

# Gera o site em dist-pages/
node scripts/publicar-interface.mjs

# Serve localmente
python3 -m http.server -d dist-pages 8765
# ou: npx -y http-server dist-pages
```

Abra <http://localhost:8765/> e clique em **Novo duelo**.

## Publicação

O workflow `.github/workflows/pages.yml` publica automaticamente nos pushes das
branches `d3lwin`, `personagens` e `main`. O artefato é a pasta `dist-pages/`,
gerada por `scripts/publicar-interface.mjs`.

## Estrutura

```text
interface/                -> HTML, CSS, tema, assets e fluxo das telas
personagens/nucleo/       -> Personagem, Habilidade, EfeitoDeStatus, Equipe, Tipos, Config
personagens/classes/      -> 6 classes + registro/fábrica
personagens/progressao/   -> ProgressoDoJogador
personagens/demo.ts       -> cenários manuais (não ler inteiro)
gameplay/                 -> Jogo, JogadorDeDuelo, modos/Duelo, exceções
tests/                    -> testes automatizados em TypeScript
scripts/                  -> build do site para GitHub Pages
.ai/                      -> PROJECT_MAP.md (mapa para economia de tokens)
```

## Diagrama de classes

```mermaid
classDiagram
  class Combatente {
    <<interface>>
    +nome
    +pontosDeVida
    +estaVivo() boolean
  }

  class Personagem {
    <<abstract>>
    -nomeInterno
    -pontosDeVidaAtuais
    -manaAtual
    +atributo()
    +atributos()
    +atacarBasico()
    +usarHabilidade()
    +iniciarTurno()
    +finalizarTurno()
    +recuperarTotalmente()
  }

  Combatente <|.. Personagem
  Personagem <|-- Barbaro
  Personagem <|-- Paladino
  Personagem <|-- Arqueiro
  Personagem <|-- Alquimista
  Personagem <|-- Invocador
  Personagem <|-- Vampiro

  class Habilidade {
    <<abstract>>
    +nome
    +descricao
    +custoAtual()
    +cooldownAtual()
    +usar()
    +desbloqueada()
  }

  class EfeitoDeStatus {
    <<abstract>>
    +nome
    +duracao
    +categoria
  }

  Personagem o-- Habilidade
  Personagem o-- EfeitoDeStatus

  class JogadorDeDuelo {
    +criar()
    +numero
    +personagem
    +habilidadesEquipadas
  }

  class Duelo {
    +jogadorDaVez
    +oponente
    +turno
    +encerrado
    +resultado
    +executar()
    +reiniciar()
  }

  class Jogo {
    +criarJogador()
    +iniciarDuelo()
    +novoDuelo()
  }

  JogadorDeDuelo --> Personagem
  JogadorDeDuelo o-- Habilidade
  Duelo --> JogadorDeDuelo
  Jogo --> JogadorDeDuelo
  Jogo --> Duelo

  Error <|-- BatalhaInvalidaError
  Error <|-- CriacaoInvalidaError
  Error <|-- JogadorDerrotadoError
  Error <|-- OuroInsuficienteError
  Error <|-- MunicaoInsuficienteError
```

## Testes

`npm test` executa 19 cenários sem framework. Os oito cenários do Duelo cobrem:

1. pontos acima do saldo;
2. pontos sobrando;
3. limite de três habilidades e habilidade desconhecida;
4. ordem por iniciativa, alternância e desempate por sorteio;
5. fim do duelo no 0 de vida e bloqueio de ações posteriores;
6. habilidade em recarga sem consumir o turno;
7. revanche restaurando vida, mana, efeitos e recargas;
8. fachada `Jogo` exigindo os dois jogadores e limpando tudo em `novoDuelo`.

## Git

O trabalho é entregue na branch `d3lwin`, com commits pequenos e mensagens em
português. A integração com `personagens` é feita por pull request.
