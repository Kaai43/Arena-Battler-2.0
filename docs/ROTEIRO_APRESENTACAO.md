# Roteiro de Apresentação (15 minutos) — Arena de Batalha 2.0

## 1. Divisão de Tempo Sugerida (15 min)

| Tempo | Bloco | O que demonstrar |
| :--- | :--- | :--- |
| **0:00 – 1:30** | Proposta e Tema | Nome do jogo (*Arena de Batalha 2.0 — Edição O Bazar*), inspiração em *The Bazaar* e pilares de POO aplicados. |
| **1:30 – 4:00** | Duelo 1v1 + Exceções na UI | Abrir o modo **Duelo**, cadastrar um lutador, tentar cadastrar **nome duplicado** (mostrar Toast de `JogadorDuplicadoError`), tentar duelar contra si mesmo (`BatalhaInvalidaError`), depois rodar um Duelo 1v1 por ticks (`1x`/`2x`) até o vencedor. |
| **4:00 – 8:00** | Arena de Fantasmas (Dia/Noite, Lojas, 20 Skills, Venda) | Iniciar na **Arena de Fantasmas** (Dia 1 Hora 1), visitar um Lojista, comprar item (arrastar no tabuleiro, guardar na Mochila, vender com tecla `E` mostrando `+Xg` flutuante), provocar `OuroInsuficienteError` no Reroll, visitar um Evento/Grão-Mestre das Skills (mostrar medalhão circular pulsando), avançar até Hora 3 (PvE) e Hora 6 (Noite / Fantasma + Exportar/Importar Base64 com `FantasmaInvalidoError`). |
| **8:00 – 9:30** | Modo Sobrevivência | Mostrar seleção de herói, recuperação parcial de vida entre ondas e Ranking Top 5 salvo no `localStorage`. |
| **9:30 – 12:30** | Arquitetura POO & Testes | Mostrar [docs/diagrama-classes.md](./diagrama-classes.md), apontar `_atributo` privado, `override`/`super` em `Barbaro`/`Vampiro`/`Paladino`, separação `src/models` + `src/engine` ≠ `src/ui`, e executar `npm test` no terminal (`16/16 cenários aprovados`). |
| **12:30 – 15:00** | Contribuições, Uso de IA & Publicação | Apresentar tabela de contribuições individuais, exemplos reais de uso/validação de IA no `README.md` e link publicado no GitHub Pages. |

---

## 2. Checklist de Validação Manual no Navegador (Executar Antes da Apresentação)

- [ ] Abrir `https://kaai43.github.io/Arena-Battler-2.0/` (ou `npx serve dist-pages`) com DevTools (F12 → Console) aberto e confirmar **0 erros no console**.
- [ ] Testar Modo Duelo: cadastrar nome duplicado → ver Toast vermelho; iniciar duelo válido → barras de vida, escudo, recarga e vencedor.
- [ ] Testar Arena de Fantasmas: comprar item → arrastar esquerda/direita → arrastar para Mochila → apertar `E` para vender → tentar Reroll sem ouro → testar código Base64 inválido (`FantasmaInvalidoError`).
- [ ] Testar transição visual **Dia (Horas 1–3)** → **Noite (Horas 4–6)** e botão **Vel: 1x / 2x**.
- [ ] Testar Modo Sobrevivência: vencer 1 onda e conferir atualização do recorde/Ranking.

---

## 3. Plano de Contingência

1. **Notebook preparado:** levar a aplicação já aberta em duas abas (GitHub Pages + servidor local `npx serve dist-pages`).
2. **Sem internet:** rodar `npx serve dist-pages` localmente (todo o jogo é 100% client-side, sem backend).
3. **Backup em vídeo:** gravar um vídeo curto (~2 min) mostrando Duelo, Loja/Venda, Combate por Ticks e `npm test` passando, caso ocorra imprevisto no projetor.
4. **Tempo apertado:** usar o botão `Vel: 2x` durante os combates por ticks para finalizar lutas em poucos segundos.
