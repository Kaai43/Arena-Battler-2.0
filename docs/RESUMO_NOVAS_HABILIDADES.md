# Resumo — Novas habilidades (Arena de Batalha 2.0)

Implementação do documento *Novas Habilidades* sobre o domínio existente, sem
quebrar o comportamento anterior (demo com saída idêntica à baseline).

## Núcleo
- `nucleo/Tipos.ts`: `FlagsDeAtaque.devolvido`, 13 novos `TipoDeEfeito`,
  `Combatente.obterEfeito?()` e `ContextoDeHabilidade.consumirAcao?()`.
- `nucleo/EfeitoDeStatus.ts`: efeitos genéricos reutilizáveis —
  `EfeitoModificadorDeDano`, `EfeitoDeBarreira`, `EfeitoDeMarca`,
  `EfeitoDeControle` (imunidade pós-controle), `Congelado`, `MiraAfiada`,
  `EsquivaAumentada`, `Provocado`, `ImunidadeADebuffs`, `ImunidadeAControle`,
  `SedeDeSangue`.
- `nucleo/Habilidade.ts`: `custoDeManaPercentual`, `usosMaximosPorCombate`,
  `reduzirCooldown`, `reiniciarUsosDoCombate` e seleção de aliados mortos para
  ressurreição.
- `nucleo/Personagem.ts`: esquiva/`podeAgir` consideram efeitos, bloqueio de
  debuffs/controle por imunidade, `revivir`, `registrarDanoCausado` e gancho
  `registrarUsoDeElemento`.
- Novos `nucleo/Helpers.ts` (cura percentual, custo percentual de mana,
  vulnerabilidade sagrada, alvo de provocação) e `nucleo/HabilidadesDeDano.ts`
  (bases de dano em área/alvo único com bônus condicional).
- Todo balanceamento permanece em `nucleo/Config.ts`.

## Habilidades por classe
- **Guerreiro**: Golpe Giratório, Quebra-Armadura, Segundo Fôlego.
- **Mago**: Escudo Arcano, Meditação, Explosão Ígnea, Corrente Elétrica,
  Prisão de Gelo, Vapor Escaldante, Muralha de Chamas, Choque Atordoante,
  Nova Gélida, Tempestade Arcana, Tempestade de Raios Avançada, Chuva de
  Meteoros, Era Glacial, Nuvem de Tempestade, Prisma Elemental, Cataclismo.
  Foco e maestria elementais (10 usos e razão 2x; 6 usos em cada elemento).
  Invocador e Necromante **não** herdam essas magias.
- **Arqueiro**: Chuva de Flechas, Mira Afiada (consumida pelo Tiro Crítico),
  Recuo Ágil, Armadilha.
- **Curandeiro**: Cura em Grupo, Escudo de Luz, Reviver.
- **Clérigo**: Exorcismo, Purificar, Julgamento Divino.
- **Bárbaro**: Golpe Devastador, Grito Intimidador, Sede de Sangue.
- **Paladino**: Martelo da Justiça, Provocar, Imposição de Mãos e Retribuição
  (passiva na Proteção Divina).

## Testes
- `tests/run.ts`: 36 cenários sem framework, com aleatoriedade determinística.
- `npm test` compila com `tsc` e executa a suíte; `npm run typecheck` só valida.
- Cobertura: fórmulas, cooldown, nível mínimo, mana, SOLO/PARTY, alvos mortos,
  efeitos, barreiras, controle/imunidade, foco/maestria e herança.

## Divergências e decisões
- `Tempestade de Raios` → **Tempestade de Raios Avançada** (nome já existia).
- `Provocar` expõe `alvoDeProvocacao()`; a escolha forçada de alvo cabe ao
  futuro módulo de combate/IA.
- `Meditação` consome a ação via `ContextoDeHabilidade.consumirAcao?()`.
- `Reviver` não impede o aliado de agir no turno da ressurreição (ordem de
  turnos pertence ao motor de batalha).
- `Julgamento Divino` é multiplicativo: +10% geral e +25% sagrado resultam em
  +37,5% no dano sagrado.
- `Imposição de Mãos` cura 20% da vida máxima do Paladino sem aplicar
  eficiência de habilidade, conforme a tabela de calibração.
- Efeitos novos usam `Empilhamento.NENHUM` (renovam a maior duração, sem somar).

## Ganchos para integração futura
`ContextoDeHabilidade.consumirAcao`, `Combatente.obterEfeito`,
`Habilidade.permiteAlvoMorto`, `reiniciarUsosDoCombate`, `Personagem.revivir`,
`registrarUsoDeElemento` e `alvoDeProvocacao`.

## Validação
- `npm test` → 36 aprovados, 0 falhas.
- Demo compila e mantém a saída idêntica à baseline.

## Commits
`e81fb20` núcleo · `ae6a36a` Mago · `1c858df` Guerreiro · `c9f910f` Arqueiro ·
`3fa5904` Curandeiro · `c3f49eb` Clérigo · `833efe0` Bárbaro ·
`8f6ac21` Paladino · `5e389ea` testes.
