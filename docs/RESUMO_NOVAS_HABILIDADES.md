# Resumo — Elenco de seis classes (Arena de Batalha 2.0)

Adaptação do módulo de personagens à especificação de personagens: exatamente
seis classes, recursos novos, exceções personalizadas e criaturas invocadas.

## Elenco
- **Bárbaro**: dano cresce com a vida perdida; Berserk, Golpe Devastador,
  Grito Intimidador e Sede de Sangue.
- **Paladino**: converte ouro em escudo ou vida máxima (`OuroInsuficienteError`);
  Proteção Divina, Martelo da Justiça, Provocar, Imposição de Mãos e Retribuição.
- **Arqueiro**: Tiro Crítico, Chuva de Flechas, Mira Afiada, Recuo Ágil e
  Armadilha; ataque básico usa distância, crítico e aceleração.
- **Alquimista**: habilidades gastam munição (`MunicaoInsuficienteError`);
  Frasco Ácido, Bomba de Fumaça Tóxica, Elixir Restaurador, Catalisador Volátil
  e Poção de Vigor.
- **Invocador**: mantém criaturas com vida, duração e comportamento próprios
  (`Criaturas.ts`); poder escala com as criaturas ativas; cinco habilidades de
  invocação, suporte e comando.
- **Vampiro**: dreno de vida no ataque básico e nas habilidades, limitado pela
  vida máxima; Sangramento, Forma de Névoa, Pacto de Sangue e Banquete Carmesim.

Todas as classes estão disponíveis desde o início (sem desbloqueio por runs).

## Núcleo
- `nucleo/Tipos.ts`: enum com as seis classes, remoção de `Elemento`, `FE` e
  tags exclusivas das classes removidas.
- `nucleo/Config.ts`: balanceamento das seis classes, economia do Paladino,
  munição do Alquimista e criaturas do Invocador.
- `nucleo/Personagem.ts`: `id`, `ouro`, `escudo`, `aceleracao`, `municao`,
  `cartas`, `status`; escudo absorve dano antes da vida; `gastarOuro`,
  `gastarMunicao`, `aumentarVidaMaxima`; ataque/habilidade de personagem
  derrotado lança `JogadorDerrotadoError`.
- `3 - Mecanicas/excecoes/`: `JogadorDerrotadoError`, `OuroInsuficienteError`,
  `MunicaoInsuficienteError`.
- Efeitos reutilizados: Veneno, Queimadura, Sangramento, Regeneração,
  `EfeitoModificadorDeDano`, `EfeitoDeBarreira`, `EfeitoDeControle`,
  `EfeitoDeMarca` e `ImunidadeADebuffs`.

## Testes
- `tests/run.ts`: 10 cenários sem framework, com aleatoriedade determinística.
- Cobertura: elenco, fúria do Bárbaro (1 PV mínimo), dreno e teto de cura do
  Vampiro, ouro/escudo do Paladino, munição/DoT do Alquimista, escala e ações
  das criaturas do Invocador, `JogadorDerrotadoError`, escudo e controle.
- `npm test` compila com `tsc` e executa a suíte.

## Validação
- `npm test` → 10 aprovados, 0 falhas.
- `2 - Jogadores/demo.ts` compila e executa os cenários das seis classes,
  progressão, exceções e efeitos.

## Commits
`e81fb20` núcleo · `ae6a36a` Mago · `1c858df` Guerreiro · `c9f910f` Arqueiro ·
`3fa5904` Curandeiro · `c3f49eb` Clérigo · `833efe0` Bárbaro ·
`8f6ac21` Paladino · `5e389ea` testes · (nova entrega de seis classes).
