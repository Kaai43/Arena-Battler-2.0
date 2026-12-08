import {
  BatalhaInvalidaError,
  EnergiaInsuficienteError,
  JogadorDerrotadoError,
} from "../errors/index.js";

export type TipoHabilidadeEspecial = "OFENSIVA" | "DEFENSIVA_CURA";

export interface AtributosIniciais {
  id: string;
  nome: string;
  vidaMaxima: number;
  ataque: number;
  defesa: number;
  energia: number;
}

export interface ResultadoAcao {
  valor: number;
  critico: boolean;
  descricao: string;
}

export interface ResumoHabilidade {
  nome: string;
  custo: number;
  descricao: string;
  tipo: TipoHabilidadeEspecial;
}

export interface AtaqueTatico {
  nome: string;
  custo: number;
  multiplicador: number;
  penetracaoDefesa: number;
}

export interface CrescimentoAtributos {
  vidaMaxima: number;
  ataque: number;
  defesa: number;
  energiaMaxima: number;
}

/**
 * Classe abstrata base para todos os combatentes do RPG Arena de Batalha 2.0.
 *
 * - **Responsabilidade:** Definir o estado fundamental, validações de combate e contrato de ações de um personagem.
 * - **Conceito de POO aplicado:** Encapsulamento (atributos `_nomeAtributo`), Abstração e Polimorfismo (`usarHabilidadeEspecial`).
 * - **Comportamento exclusivo:** Centraliza proteção de invariantes de vida/energia e delega a especialização tática às subclasses.
 */
export abstract class Personagem {
  // ENCAPSULAMENTO (Requisito 2.1): todos os atributos internos são private/protected com prefixo `_`,
  // impedindo alteração externa direta e garantindo invariantes (ex.: vida nunca negativa nem acima do máximo).
  private readonly _id: string;
  private readonly _nome: string;
  protected _vida: number;
  protected _vidaMaxima: number;
  protected _ataque: number;
  protected _defesa: number;
  protected _energia: number;
  protected _energiaMaxima: number;
  protected _ultimoResultadoAcao: ResultadoAcao | null = null;

  constructor(atributos: AtributosIniciais) {
    // VALIDAÇÃO COM EXCEÇÕES PERSONALIZADAS (Requisito 2.3): rejeita estados inválidos com `throw`.
    if (!atributos.id.trim()) {
      throw new BatalhaInvalidaError("O identificador do personagem não pode ser vazio.");
    }
    if (!atributos.nome.trim()) {
      throw new BatalhaInvalidaError("O nome do personagem não pode ser vazio.");
    }
    if (!Number.isFinite(atributos.vidaMaxima) || atributos.vidaMaxima <= 0) {
      throw new BatalhaInvalidaError("A vida máxima do personagem deve ser maior que zero.");
    }
    if (!Number.isFinite(atributos.ataque) || atributos.ataque < 0) {
      throw new BatalhaInvalidaError("O ataque do personagem não pode ser negativo.");
    }
    if (!Number.isFinite(atributos.defesa) || atributos.defesa < 0) {
      throw new BatalhaInvalidaError("A defesa do personagem não pode ser negativa.");
    }
    if (!Number.isFinite(atributos.energia) || atributos.energia < 0) {
      throw new BatalhaInvalidaError("A energia do personagem não pode ser negativa.");
    }

    this._id = atributos.id.trim();
    this._nome = atributos.nome.trim();
    this._vidaMaxima = Math.round(atributos.vidaMaxima);
    this._vida = this._vidaMaxima;
    this._ataque = Math.round(atributos.ataque);
    this._defesa = Math.round(atributos.defesa);
    this._energiaMaxima = Math.round(atributos.energia);
    this._energia = this._energiaMaxima;
  }

  // GETTERS DE ACESSO SOMENTE LEITURA (Requisito 2.1): expõem o estado encapsulado sem permitir mutação externa indevida.
  get id(): string {
    return this._id;
  }

  get nome(): string {
    return this._nome;
  }

  get vida(): number {
    return this._vida;
  }

  get vidaMaxima(): number {
    return this._vidaMaxima;
  }

  get ataque(): number {
    return this._ataque;
  }

  get defesa(): number {
    return this._defesa;
  }

  get energia(): number {
    return this._energia;
  }

  get energiaMaxima(): number {
    return this._energiaMaxima;
  }

  get ultimoResultadoAcao(): ResultadoAcao | null {
    return this._ultimoResultadoAcao ? { ...this._ultimoResultadoAcao } : null;
  }

  // CONTRATO ABSTRATO / POLIMORFISMO (Requisito 2.1 e 2.4): cada subclasse DEVE sobrescrever estes membros
  // com sua identidade e comportamento exclusivo de combate.
  abstract get classe(): string;
  abstract get descricao(): string;
  abstract get nomeHabilidadeEspecial(): string;
  abstract get custoHabilidadeEspecial(): number;
  abstract get descricaoHabilidadeEspecial(): string;

  /**
   * Indica polimorficamente a natureza tática da habilidade especial da classe.
   */
  get tipoHabilidadeEspecial(): TipoHabilidadeEspecial {
    return "OFENSIVA";
  }

  /**
   * Expõe nome, custo, descrição e tipo da habilidade própria para consumo na interface e batalha.
   */
  obterResumoHabilidade(): ResumoHabilidade {
    return {
      nome: this.nomeHabilidadeEspecial,
      custo: this.custoHabilidadeEspecial,
      descricao: this.descricaoHabilidadeEspecial,
      tipo: this.tipoHabilidadeEspecial,
    };
  }

  /**
   * Informa se o personagem ainda possui pontos de vida positivos.
   */
  estaVivo(): boolean {
    return this._vida > 0;
  }

  /**
   * Aplica dano ao personagem garantindo que a vida nunca fique abaixo de zero.
   */
  receberDano(dano: number): number {
    if (!Number.isFinite(dano) || dano < 0) {
      throw new BatalhaInvalidaError("O dano recebido não pode ser negativo ou inválido.");
    }

    const danoAplicado = Math.max(0, Math.round(dano));
    const vidaAnterior = this._vida;
    this._vida = Math.max(0, this._vida - danoAplicado);
    return vidaAnterior - this._vida;
  }

  /**
   * Restaura pontos de vida respeitando o limite máximo de `_vidaMaxima`.
   */
  receberCura(quantidade: number): number {
    if (!Number.isFinite(quantidade) || quantidade < 0) {
      throw new BatalhaInvalidaError("A cura recebida não pode ser negativa ou inválida.");
    }
    if (!this.estaVivo()) {
      throw new JogadorDerrotadoError(
        `${this._nome} já foi derrotado e não pode receber cura.`
      );
    }

    const vidaAnterior = this._vida;
    this._vida = Math.min(this._vidaMaxima, this._vida + Math.round(quantidade));
    return this._vida - vidaAnterior;
  }

  /**
   * Restaura 100% da vida do personagem vivo (usado ao vencer combates na Dungeon).
   */
  restaurarVidaCompleta(): number {
    if (!this.estaVivo()) {
      return 0;
    }

    const vidaAnterior = this._vida;
    this._vida = this._vidaMaxima;
    return this._vida - vidaAnterior;
  }

  /**
   * Valida se atacante e alvo estão vivos e se o autoalvo é permitido para a ação.
   */
  protected validarAcao(alvo: Personagem, permitirAutoAlvo: boolean): void {
    if (!this.estaVivo()) {
      throw new JogadorDerrotadoError(
        `${this._nome} já foi derrotado e não pode agir.`
      );
    }
    if (!alvo.estaVivo()) {
      throw new JogadorDerrotadoError(
        `${alvo.nome} já foi derrotado e não pode ser alvo desta ação.`
      );
    }
    if (!permitirAutoAlvo && alvo === this) {
      throw new BatalhaInvalidaError(
        `${this._nome} não pode atacar a si mesmo.`
      );
    }
  }

  /**
   * Consome energia para execução de habilidade ou lança `EnergiaInsuficienteError`.
   */
  protected consumirEnergia(
    custo: number,
    nomeAcao: string = this.nomeHabilidadeEspecial
  ): void {
    if (!Number.isFinite(custo) || custo < 0) {
      throw new BatalhaInvalidaError("O custo de energia da habilidade é inválido.");
    }
    if (this._energia < custo) {
      throw new EnergiaInsuficienteError(
        `${this._nome} não possui mana suficiente (${this._energia}/${custo}) para usar ${nomeAcao}.`
      );
    }
    this._energia -= custo;
  }

  /**
   * Executa um ataque físico básico contra o alvo mitigado por metade da defesa.
   */
  atacar(alvo: Personagem): number {
    this.validarAcao(alvo, false);
    const danoCalculado = Math.max(1, this._ataque - Math.floor(alvo.defesa * 0.5));
    const danoAplicado = alvo.receberDano(danoCalculado);
    this._ultimoResultadoAcao = {
      valor: danoAplicado,
      critico: false,
      descricao: `${this._nome} realizou Ataque Básico em ${alvo.nome}, causando ${danoAplicado} de dano.`,
    };
    return danoAplicado;
  }

  /**
   * Executa um golpe tático configurado pelo modo de jogo sem expor escritas diretas nos atributos.
   */
  executarAtaqueTatico(alvo: Personagem, ataque: AtaqueTatico): number {
    this.validarAcao(alvo, false);
    if (
      !ataque.nome.trim() ||
      !Number.isFinite(ataque.multiplicador) ||
      ataque.multiplicador <= 0 ||
      !Number.isFinite(ataque.penetracaoDefesa) ||
      ataque.penetracaoDefesa < 0 ||
      ataque.penetracaoDefesa > 1
    ) {
      throw new BatalhaInvalidaError("A configuração do ataque tático é inválida.");
    }

    this.consumirEnergia(ataque.custo, ataque.nome);
    const danoBruto = Math.round(this._ataque * ataque.multiplicador);
    const mitigacao = Math.floor(
      alvo.defesa * 0.5 * (1 - ataque.penetracaoDefesa)
    );
    const danoAplicado = alvo.receberDano(Math.max(1, danoBruto - mitigacao));
    this._ultimoResultadoAcao = {
      valor: danoAplicado,
      critico: false,
      descricao: `${this._nome} usou ${ataque.nome} em ${alvo.nome}, causando ${danoAplicado} de dano.`,
    };
    return danoAplicado;
  }

  /** Aplica crescimento de nível e aumenta vida/mana atuais pelo mesmo ganho dos máximos. */
  aprimorarAtributos(crescimento: CrescimentoAtributos): void {
    const valores = Object.values(crescimento);
    if (valores.some((valor) => !Number.isFinite(valor) || valor < 0)) {
      throw new BatalhaInvalidaError("O crescimento dos atributos não pode ser negativo ou inválido.");
    }

    const ganhoVida = Math.round(crescimento.vidaMaxima);
    const ganhoEnergia = Math.round(crescimento.energiaMaxima);
    this._vidaMaxima += ganhoVida;
    this._vida = Math.min(this._vidaMaxima, this._vida + ganhoVida);
    this._ataque += Math.round(crescimento.ataque);
    this._defesa += Math.round(crescimento.defesa);
    this._energiaMaxima += ganhoEnergia;
    this._energia = Math.min(this._energiaMaxima, this._energia + ganhoEnergia);
  }

  /**
   * Restaura mana/energia diretamente respeitando `_energiaMaxima`.
   */
  regenerarEnergia(quantidade: number): number {
    if (!Number.isFinite(quantidade) || quantidade < 0) {
      throw new BatalhaInvalidaError("A regeneração de mana não pode ser negativa.");
    }
    if (!this.estaVivo()) {
      return 0;
    }

    const energiaAnterior = this._energia;
    this._energia = Math.min(
      this._energiaMaxima,
      this._energia + Math.round(quantidade)
    );
    return this._energia - energiaAnterior;
  }

  /**
   * Regenera mana ao fim da rodada: 25% da mana gasta no ataque, ou +6 se não houve gasto de mana.
   */
  regenerarManaPorRodada(manaGasta: number): number {
    if (!Number.isFinite(manaGasta) || manaGasta < 0) {
      throw new BatalhaInvalidaError("A mana gasta na rodada deve ser não negativa.");
    }
    if (!this.estaVivo()) {
      return 0;
    }

    const recuperacao =
      manaGasta > 0 ? Math.max(1, Math.round(manaGasta * 0.25)) : 6;
    return this.regenerarEnergia(recuperacao);
  }

  /**
   * Executa a habilidade especial única de cada subclasse sobre o alvo informado.
   */
  abstract usarHabilidadeEspecial(alvo: Personagem): number;
}
