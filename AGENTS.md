# AGENTS.md — Arena de Batalha 2.0

Regras de trabalho para agentes de IA neste repositório.
Fonte dos requisitos: *Trabalho — Arena de Batalha 2.0* (POO, ADS/IFPI, Prof. Ely).
Este arquivo tem prioridade sobre hábitos genéricos do agente. Leia **somente este arquivo + o mapa do projeto** antes de agir.

---

## 0. Regras de economia de tokens (obrigatórias)

O objetivo é **nunca reler o código inteiro a cada pedido**. Trabalhe de forma incremental.

| # | Regra |
|---|-------|
| T1 | Nunca leia o repositório inteiro nem faça varredura recursiva do projeto por padrão. |
| T2 | Comece sempre por `.ai/PROJECT_MAP.md` (mapa de arquivos/símbolos). Ele responde "onde está o quê" sem abrir código. |
| T3 | Antes de abrir um arquivo, localize o alvo com busca (`grep` por classe/método/símbolo). |
| T4 | Abra apenas o trecho necessário (intervalo de linhas). Limite padrão: **200 linhas por leitura**. |
| T5 | **Não releia** arquivo já lido nesta sessão, a menos que ele tenha sido alterado depois. Use o que já está no contexto. |
| T6 | Não imprima arquivos inteiros nem repita código inalterado. Mostre só o diff/trecho que mudou. |
| T7 | Respostas curtas: no máximo ~10 linhas de explicação + o diff. Sem resumo do que o usuário já sabe. |
| T8 | Agrupe comandos independentes em uma única chamada; evite comandos exploratórios repetidos. |
| T9 | Rode só o teste/comando relevante. Não rode build completo a cada micro-alteração. |
| T10 | **Após qualquer mudança estrutural** (arquivo criado, movido, removido, classe/assinatura nova), atualize `.ai/PROJECT_MAP.md` — 1 linha por arquivo, sem detalhes. |
| T11 | Não cole logs grandes, `git status` completo ou árvores inteiras na conversa. |
| T12 | Em tarefas grandes, entregue em etapas e pergunte antes de expandir o escopo. |

### Formato de resposta esperado
1. O que foi alterado (1–3 linhas, com caminho do arquivo).
2. Diff ou trecho alterado.
3. Commit/push realizado (hash + branch).
Nada além disso, salvo se o usuário pedir explicação.

---

## 1. Contexto do projeto

- **Jogo:** batalhas por turnos com interface web, evolução do exercício de revisão (herança, polimorfismo, sobrescrita).
- **Tecnologias:** TypeScript, HTML e CSS. Sem frameworks/bibliotecas novas sem aprovação da equipe.
- **Separação obrigatória:** regras de negócio (domínio) ≠ interface (DOM/UI). Nenhuma regra de batalha dentro de arquivo de tela.
- **Prazo/entrega:** repositório GitHub + aplicação publicada + README + diagrama de classes + tags `baseline` e `v1.0.0`.
- **Uso de IA:** permitido e incentivado, de forma incremental (nunca gerar a aplicação toda de uma vez).

### Estrutura de pastas (manter os nomes atuais)
```
1 - Design/               -> HTML, CSS, assets, telas e identidade visual
2 - Jogadores/nucleo/     -> Personagem, Habilidade, EfeitoDeStatus, Equipe, Tipos, Config
2 - Jogadores/personagens/-> Guerreiro, Mago, Arqueiro, Curandeiro, Clerigo, Barbaro, Paladino + registro/fábrica
2 - Jogadores/progressao/ -> ProgressoDoJogador (XP, níveis, desbloqueios)
2 - Jogadores/demo.ts     -> script manual de cenários (~1000 linhas, NÃO ler inteiro)
3 - Mecanicas/            -> batalha, modos, exceções, classe Jogo (a implementar)
tests/                    -> testes automatizados em TypeScript (a criar)
.ai/                      -> PROJECT_MAP.md (mapa para economia de tokens)
```
Renomear/mover pastas existentes exige aprovação explícita.

### Estado do domínio (evita leitura desnecessária)
- Já implementado: `Personagem`, `Habilidade`/`HabilidadeComAliados`, `EfeitoDeStatus` (12 efeitos), `Equipe`, `ProgressoDoJogador`, 7 personagens e `FabricaDePersonagens`.
- Ainda não existe: `package.json`, `tsconfig.json`, exceções, `Jogo`/modos, interface web, testes, README.
- Todo balanceamento (números) fica em `nucleo/Config.ts`; toda assinatura pública em `nucleo/Tipos.ts`.
- Personagem novo = arquivo em `personagens/` + registro em `personagens/personagens.ts`.
- Arquivos grandes (`demo.ts`, `Config.ts`, `Mago.ts`, `Personagem.ts`): localizar por `grep` do símbolo/cenário e ler só o intervalo.

### Convenções de código
- Classes em `PascalCase`, arquivos com o nome da classe (`Personagem.ts`).
- Atributos privados no padrão `_nomeAtributo`; acesso por `get`/`set` quando necessário.
- Exceções: `NomeError extends Error`, arquivo próprio em `3 - Mecanicas/excecoes/`.
- Português para domínio (nomes de classes, mensagens ao usuário) e mensagens de erro compreensíveis.
- Sem duplicação: reutilize via herança/`super` e composição antes de copiar código.

---

## 2. Requisitos obrigatórios (checklist de aceite)

### 2.1 POO
- [ ] Encapsulamento com `_atributo` privado
- [ ] Getters/setters apenas onde fizer sentido
- [ ] Herança (mínimo uma hierarquia real, ex.: `Personagem` → subclasses)
- [ ] Polimorfismo em uso real (ex.: lista de `Personagem` executando `atacar()`)
- [ ] Sobrescrita de métodos (`override`/mesma assinatura)
- [ ] Reutilização com `super`
- [ ] Regras de negócio separadas da interface

### 2.2 Interface web
- [ ] Cadastrar e selecionar personagens
- [ ] Visualizar atributos e habilidades
- [ ] Escolher modo de batalha
- [ ] Executar e acompanhar ações (log/turnos)
- [ ] Exibir resultado das batalhas
- [ ] Exibir mensagens de erro vindas das exceções

### 2.3 Exceções
- [ ] `throw` + `try/catch` em pontos reais do fluxo
- [ ] **Mínimo 3 classes personalizadas**, por exemplo:
  - `JogadorDuplicadoError` (ID duplicado)
  - `JogadorNaoEncontradoError` (jogador inexistente)
  - `JogadorDerrotadoError` (derrotado tentando agir)
  - `EnergiaInsuficienteError` (energia/mana insuficiente)
  - `BatalhaInvalidaError` (modo/batalha inválida)
- [ ] Toda exceção tratada chega à interface como mensagem clara (nunca `console.log` como única saída)

### 2.4 Personagens — **status: feito** (7 classes)
- [x] `Guerreiro` e `Mago` (base do exercício original)
- [x] **Mínimo 3 novos tipos** com comportamento próprio: `Arqueiro`, `Curandeiro`, `Clerigo`, `Barbaro`, `Paladino`
- [x] Cada novo personagem tem habilidade/regra distinta
- [ ] Faltam exceções, modos de batalha, interface, testes (ver 2.3, 2.5, 2.6)

### 2.5 Modos de batalha
- [ ] **Mínimo 3 modos**, incluindo o **Duelo** tradicional
- [ ] Cada modo tem regra própria e verificável (ex.: Duelo, Equipes, Sobrevivência, Torneio, Todos contra todos, Contra o chefe)
- [ ] Interface permite escolher o modo antes de iniciar

### 2.6 Testes
- [ ] **Mínimo 5 cenários automatizados** (regras, habilidades, modos ou exceções)
- [ ] TS puro, sem framework obrigatório; executáveis por script (`npm test` ou `npx tsx tests/...`)
- [ ] Cada teste com resultado esperado e instrução de execução no README

### 2.7 Documentação
- [ ] `README.md` com: Identificação (jogo + integrantes + usuários GitHub), Descrição, Funcionalidades, Diferenciais criativos, Contribuições, Utilização de IA (**2 exemplos por integrante**, com prompt + validação), Execução, Publicação
- [ ] Diagrama de classes (imagem ou Mermaid)

---

## 3. Git — regra fixa deste repositório

- **Branch de trabalho: `personagens`.** Todo commit e push vai para ela.
- **Nunca** commitar direto em `main` (ou em `Design`) sem pedido explícito.
- Fluxo padrão após cada entrega:
  ```bash
  git add -A
  git commit -m "<mensagem objetiva no imperativo>"
  git push origin personagens
  ```
- Uma alteração lógica por commit. Não acumular várias features em um commit.
- Mensagens objetivas, em português, descrevendo o que mudou. Proibido: `Atualização`, `Parte 2`, `Mudanças`, `Correção`, `Teste`, `Final`.
  - Exemplos aceitos: `Implementa personagem Vampiro com recuperação de vida`, `Cria modo de batalha por equipes`, `Adiciona testes de energia insuficiente`.
- Preservar o histórico: **nunca** `push --force`, `reset --hard` ou reescrever commits já publicados.
- Não commitar `node_modules/`, `dist/`, builds ou arquivos temporários.
- Tags: usar **apenas** `baseline` (início, já aplicada) e `v1.0.0` (versão final). Criar/pushar `v1.0.0` só com autorização da equipe.

---

## 4. Fluxo obrigatório de execução

1. Ler `.ai/PROJECT_MAP.md` (e nada mais, se ele bastar).
2. Localizar o alvo por busca; abrir só o trecho necessário.
3. Planejar em 1–3 linhas quando a tarefa tiver mais de um arquivo.
4. Editar com o mínimo de linhas alteradas; manter estilo do código vizinho.
5. Validar com o teste/comando específico.
6. Atualizar `.ai/PROJECT_MAP.md` se a estrutura mudou.
7. Commit + push em `personagens`.
8. Responder no formato da seção 0.

---

## 5. Limites e guardrails

- Não gerar a aplicação inteira de uma vez; incrementar.
- Não adicionar dependência, framework ou API paga sem aprovação.
- Não apagar/reescrever arquivo de outro integrante sem avisar.
- Não usar `any` para "resolver" erro de tipo; tipar corretamente.
- Não deixar `TODO` silencioso: registrar no mapa ou avisar o usuário.
- Não inventar requisitos: em dúvida, perguntar.
- Código gerado por IA deve ser **explicável e testado** — a equipe é responsável por validar.

---

## 6. Definição de pronto (DoD)

Uma tarefa só está concluída quando:
- [ ] Compila/roda (`tsc --noEmit` ou execução do arquivo)
- [ ] Testes relacionados passam
- [ ] Exceções novas exibem mensagem clara na UI
- [ ] `.ai/PROJECT_MAP.md` atualizado (se houve mudança estrutural)
- [ ] Commit feito e **push em `personagens`**
- [ ] README atualizado quando muda funcionalidade visível ou uso de IA relevante
