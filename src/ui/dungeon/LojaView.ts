import { Personagem } from "../../domain/base/Personagem.js";
import {
  ItemLoja,
  LojaDungeon,
  ProgressaoJogador,
} from "../../domain/dungeon/index.js";

/**
 * Tela da Loja da Dungeon (aberta a cada 10 níveis), utilizando `fundo-limpo-loja.jpeg`.
 *
 * - **Responsabilidade:** Exibir poções universais e as 3 armas da classe do herói (Ataque, Mana e Vida), processar compras via `LojaDungeon` e retornar à exploração.
 * - **Conceito de POO aplicado:** Encapsulamento e integração desacoplada com `LojaDungeon` e `ProgressaoJogador` via `try/catch`.
 * - **Comportamento exclusivo:** Atualiza dinamicamente ouro e atributos do herói após cada compra sem misturar lógica de preço/estoque na UI.
 */
export class LojaView {
  private readonly _container: HTMLElement;
  private readonly _heroi: Personagem;
  private readonly _progressao: ProgressaoJogador;
  private readonly _loja: LojaDungeon;
  private readonly _nivelLoja: number;
  private readonly _aoFechar: () => void;
  private readonly _modoAutomaticoAtivo: boolean;
  private readonly _ofertasAtuais: ItemLoja[];

  private _erroEl: HTMLElement | null = null;
  private _statusEl: HTMLElement | null = null;
  private _resumoHeroiEl: HTMLElement | null = null;
  private _gridItensEl: HTMLElement | null = null;
  private _escolhaConcluida = false;
  private _timerAuto: number | null = null;

  constructor(
    container: HTMLElement,
    heroi: Personagem,
    progressao: ProgressaoJogador,
    loja: LojaDungeon,
    nivelLoja: number,
    aoFechar: () => void,
    modoAutomaticoAtivo: boolean = false
  ) {
    this._container = container;
    this._heroi = heroi;
    this._progressao = progressao;
    this._loja = loja;
    this._nivelLoja = nivelLoja;
    this._aoFechar = aoFechar;
    this._modoAutomaticoAtivo = modoAutomaticoAtivo;
    this._ofertasAtuais = this._loja.sortearTresOfertas(
      this._heroi.classe,
      this._nivelLoja
    );
  }

  desmontar(): void {
    if (this._timerAuto !== null) {
      window.clearTimeout(this._timerAuto);
      this._timerAuto = null;
    }
  }

  montar(): void {
    document.body.classList.remove("em-dungeon");

    const tela = document.createElement("section");
    tela.className = "loja-tela";
    tela.setAttribute("aria-label", `Loja do Nível ${this._nivelLoja}`);

    const cabecalho = document.createElement("div");
    cabecalho.className = "loja-cabecalho";

    const titulo = document.createElement("h2");
    titulo.className = "loja-titulo";
    titulo.textContent = `Loja da Masmorra · Nível ${this._nivelLoja}`;

    const btnVoltar = document.createElement("button");
    btnVoltar.type = "button";
    btnVoltar.id = "btn-fechar-loja";
    btnVoltar.className = "btn-cenario-voltar";
    btnVoltar.textContent = "Voltar à Dungeon";
    btnVoltar.addEventListener("click", () => {
      this.desmontar();
      this._progressao.marcarLojaVisitada();
      this._aoFechar();
    });

    cabecalho.append(titulo, btnVoltar);

    const resumoHeroi = document.createElement("div");
    resumoHeroi.className = "loja-resumo-heroi";
    this._resumoHeroiEl = resumoHeroi;

    const erro = document.createElement("div");
    erro.className = "alerta-erro";
    erro.setAttribute("role", "alert");
    erro.hidden = true;
    this._erroEl = erro;

    const status = document.createElement("p");
    status.className = "loja-status";
    status.setAttribute("role", "status");
    status.textContent = this._modoAutomaticoAtivo
      ? `[Modo Automático] Avaliando os 3 itens disponíveis para ${this._heroi.classe}...`
      : `Escolha 1 dos 3 itens abaixo para fortalecer ${this._heroi.classe} e retornar à Dungeon.`;
    this._statusEl = status;

    const grid = document.createElement("div");
    grid.className = "loja-grid";
    this._gridItensEl = grid;

    tela.append(cabecalho, resumoHeroi, erro, status, grid);
    this._container.replaceChildren(tela);

    this.atualizarResumoEItens();

    if (this._modoAutomaticoAtivo) {
      this._timerAuto = window.setTimeout(() => {
        this._timerAuto = null;
        const sorteado = this._loja.escolherOfertaAleatoria(
          this._ofertasAtuais,
          this._progressao.ouro
        );
        if (sorteado) {
          this.processarCompra(sorteado, true);
        } else {
          this._progressao.marcarLojaVisitada();
          this._aoFechar();
        }
      }, 850);
    }
  }

  private atualizarResumoEItens(): void {
    if (this._resumoHeroiEl) {
      this._resumoHeroiEl.textContent = `${this._heroi.nome} (${this._heroi.classe}) · Ouro: ${this._progressao.ouro} · Vida ${this._heroi.vida}/${this._heroi.vidaMaxima} · Mana ${this._heroi.energia}/${this._heroi.energiaMaxima} · ATQ ${this._heroi.ataque} · DEF ${this._heroi.defesa}`;
    }

    if (!this._gridItensEl) {
      return;
    }

    this._gridItensEl.replaceChildren(
      ...this._ofertasAtuais.map((item) => this.criarCardItem(item))
    );
  }

  private criarCardItem(item: ItemLoja): HTMLElement {
    const card = document.createElement("article");
    card.className =
      item.categoria === "ARMA"
        ? "loja-card loja-card-arma"
        : "loja-card loja-card-pocao";

    const tag = document.createElement("span");
    tag.className = "loja-item-tag";
    tag.textContent =
      item.categoria === "ARMA"
        ? `Arma (${item.classePermitida ?? "Todas"})`
        : "Poção";

    const nome = document.createElement("h3");
    nome.className = "loja-item-nome";
    nome.textContent = item.nome;

    const desc = document.createElement("p");
    desc.className = "loja-item-desc";
    desc.textContent = item.descricao;

    const bonusPartes: string[] = [];
    if (item.bonus.ataque > 0) bonusPartes.push(`+${item.bonus.ataque} ATQ`);
    if (item.bonus.defesa > 0) bonusPartes.push(`+${item.bonus.defesa} DEF`);
    if (item.bonus.vidaMaxima > 0) bonusPartes.push(`+${item.bonus.vidaMaxima} Vida`);
    if (item.bonus.energiaMaxima > 0) bonusPartes.push(`+${item.bonus.energiaMaxima} Mana`);

    const bonus = document.createElement("strong");
    bonus.className = "loja-item-bonus";
    bonus.textContent = bonusPartes.join(" · ");

    const btnComprar = document.createElement("button");
    btnComprar.type = "button";
    btnComprar.className = "btn-menu loja-btn-comprar";
    const custoTexto =
      this._progressao.ouro >= item.preco
        ? `${item.preco} Ouro`
        : "Escolha da Loja";
    btnComprar.textContent = `Escolher Item (${custoTexto})`;
    btnComprar.disabled = this._escolhaConcluida;
    btnComprar.addEventListener("click", () => this.processarCompra(item, false));

    card.append(tag, nome, desc, bonus, btnComprar);
    return card;
  }

  private processarCompra(item: ItemLoja, automatico: boolean): void {
    if (this._escolhaConcluida) {
      return;
    }
    try {
      if (this._erroEl) {
        this._erroEl.hidden = true;
        this._erroEl.textContent = "";
      }

      const resultado = this._loja.resgatarEscolhaLoja(
        item.id,
        this._heroi,
        this._progressao,
        this._nivelLoja
      );
      this._escolhaConcluida = true;
      this._progressao.marcarLojaVisitada();

      if (this._statusEl) {
        const prefixo = automatico ? "[Modo Automático] " : "";
        this._statusEl.textContent = `${prefixo}Item escolhido: ${resultado.item.nome}! Retornando à Dungeon...`;
      }
      this.atualizarResumoEItens();

      this._timerAuto = window.setTimeout(() => {
        this._timerAuto = null;
        this._aoFechar();
      }, automatico ? 700 : 550);
    } catch (erro: unknown) {
      if (this._erroEl) {
        this._erroEl.textContent =
          erro instanceof Error ? `${erro.name}: ${erro.message}` : "Falha ao escolher item.";
        this._erroEl.hidden = false;
      }
    }
  }
}
