# PROJECT_MAP — Arena de Batalha 2.0

> Mapa de leitura rápida para a IA. Atualize a cada mudança estrutural (1 linha por arquivo).
> Regra: consulte este arquivo antes de abrir código. Se o alvo não estiver aqui, use busca por símbolo.

## Estado atual
- Fase: estrutura inicial (baseline), sem código de domínio implementado.
- Branch de trabalho: `personagens`.

## Estrutura
```
AGENTS.md                        Regras do projeto e economia de tokens
.ai/PROJECT_MAP.md               Este mapa
1 - Design/design itens/         assets de itens (vazio)
1 - Design/design jogadores/     assets de personagens (vazio)
1 - Design/design site/          HTML/CSS/telas (vazio)
2 - Jogadores/                   hierarquia de personagens (vazio)
3 - Mecanicas/                   batalha, modos, exceções, Jogo (vazio)
```

## Arquivos e símbolos
<!-- formato: caminho — classes/funções principais — observação -->
| Arquivo | Contém | Notas |
|---|---|---|
| — | — | preencher conforme implementação |

## Pendências mapeadas
- [ ] `Personagem` base + `Guerreiro`, `Mago`
- [ ] 3 novos personagens com habilidades próprias
- [ ] Exceções personalizadas (mín. 3)
- [ ] Classe `Jogo` + 3 modos de batalha (incl. Duelo)
- [ ] Interface web (cadastro, seleção, atributos, batalha, erros)
- [ ] Testes automatizados (mín. 5)
- [ ] README + diagrama de classes
