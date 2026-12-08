import { Personagem } from "../../domain/base/Personagem.js";

export function obterSpriteInimigo(inimigo: Personagem): string {
  if (inimigo.id === "anjo-boss") {
    return "./inimigos/anjo_boss.png";
  }
  if (inimigo.id.startsWith("goblin-soldado-")) {
    return "./inimigos/soldadinho_goblin.png";
  }
  if (inimigo.id.startsWith("goblin-arqueiro-")) {
    return "./inimigos/arqueiro_goblin.png";
  }
  if (inimigo.id.startsWith("bruxa-")) {
    return "./inimigos/bruxa.png";
  }
  return "./inimigos/gigante.png";
}
