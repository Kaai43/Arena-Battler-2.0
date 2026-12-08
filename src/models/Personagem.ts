import { JogadorDerrotadoError, OuroInsuficienteError } from '../errors/index.js';
import { Carta } from './Carta.js';
import { EncantamentoItem, Raridade } from './Item.js';

export interface AtributosIniciais {
  readonly vidaMaxima: number;
  readonly ataque: number;
  readonly defesa: number;
  readonly aceleracao: number;
  readonly escudo?: number;
  readonly ouro?: number;
  readonly rendaDiaria?: number;
}

export interface ItemSerializadoFantasma {
  readonly id: string;
  readonly raridade: Raridade;
  readonly encantamento?: EncantamentoItem | null;
  readonly bonusPoder?: number;
}

export interface SnapshotPersonagem {
  readonly id: string;
  readonly nome: string;
  readonly classe: string;
  readonly vidaMaxima: number;
  readonly ataque: number;
  readonly defesa: number;
  readonly aceleracao: number;
  readonly escudo: number;
  readonly ouro: number;
  readonly cartasIds: string[];
  readonly itens?: readonly ItemSerializadoFantasma[];
  readonly skillsIds?: readonly string[];
}

/**
 * Classe base abstrata de todos os personagens jogáveis, inimigos PvE e Fantasmas.
 * Centraliza atributos encapsulados (`_vida`, `_ataque`, `_defesa`, `_aceleracao`,
 * `_escudo`, `_ouro`, `_rendaDiaria`, `_veneno`, `_queimadura`, `_furia`, `_skillsIds`)
 * e o ciclo básico de combate polimórfico.
 */
export abstract class Personagem {
  private readonly _id: string;
  private _nome: string;
  private _vida: number;
  private _vidaMaxima: number;
  private _ataque: number;
  private _defesa: number;
  private _aceleracao: number;
  private _escudo: number;
  private _ouro: number;
  private _rendaDiaria: number;
  private _cartas: Carta[];
  private _skillsIds: string[];

  // Status dinâmicos de combate e buffs de dia
  private _veneno: number;
  private _queimadura: number;
  private _furia: number;
  private _buffAtaqueDiaPct: number;
  private _buffEscudoDiaPct: number;
  private _buffAceleracaoDia: number;

  protected constructor(id: string, nome: string, atributos: AtributosIniciais) {
    const idLimpo = id.trim();
    const nomeLimpo = nome.trim();

    if (!idLimpo) {
      throw new Error('O identificador do personagem não pode ser vazio.');
    }
    if (!nomeLimpo) {
      throw new Error('O nome do personagem não pode ser vazio.');
    }

    this._id = idLimpo;
    this._nome = nomeLimpo;
    this._vidaMaxima = Math.max(1, Math.floor(atributos.vidaMaxima));
    this._vida = this._vidaMaxima;
    this._ataque = Math.max(0, Math.floor(atributos.ataque));
    this._defesa = Math.max(0, Math.floor(atributos.defesa));
    this._aceleracao = Math.max(0, Math.floor(atributos.aceleracao));
    this._escudo = Math.max(0, Math.floor(atributos.escudo ?? 0));
    this._ouro = Math.max(0, Math.floor(atributos.ouro ?? 5));
    this._rendaDiaria = Math.max(0, Math.floor(atributos.rendaDiaria ?? 5));
    this._cartas = [];
    this._skillsIds = [];

    this._veneno = 0;
    this._queimadura = 0;
    this._furia = 0;
    this._buffAtaqueDiaPct = 0;
    this._buffEscudoDiaPct = 0;
    this._buffAceleracaoDia = 0;
  }

  public abstract get classe(): string;

  public get id(): string {
    return this._id;
  }

  public get nome(): string {
    return this._nome;
  }

  public set nome(valor: string) {
    const limpo = valor.trim();
    if (!limpo) {
      throw new Error('O nome do personagem não pode ser vazio.');
    }
    this._nome = limpo;
  }

  public get vida(): number {
    return this._vida;
  }

  public get vidaMaxima(): number {
    return this._vidaMaxima;
  }

  public get ataque(): number {
    return Math.max(0, Math.floor(this._ataque * (1 + this._buffAtaqueDiaPct) + this._furia));
  }

  public get ataqueBase(): number {
    return this._ataque;
  }

  public get defesa(): number {
    return this._defesa;
  }

  public get aceleracao(): number {
    return Math.max(0, this._aceleracao + this._buffAceleracaoDia);
  }

  public get escudo(): number {
    return this._escudo;
  }

  public get ouro(): number {
    return this._ouro;
  }

  public get rendaDiaria(): number {
    return this._rendaDiaria;
  }

  public get cartas(): readonly Carta[] {
    return [...this._cartas];
  }

  public get skillsIds(): readonly string[] {
    return [...this._skillsIds];
  }

  public get veneno(): number {
    return this._veneno;
  }

  public get queimadura(): number {
    return this._queimadura;
  }

  public get furia(): number {
    return this._furia;
  }

  /** Retorna `true` enquanto o personagem possuir vida maior que zero. */
  public estaVivo(): boolean {
    return this._vida > 0;
  }

  // -------------------------------------------------------------------------
  // Economia (Ouro e Renda Diária)
  // -------------------------------------------------------------------------

  /** Adiciona ouro ao saldo do personagem (ignora valores negativos ou inválidos). */
  public ganharOuro(valor: number): void {
    if (!Number.isFinite(valor) || valor <= 0) {
      return;
    }
    this._ouro += Math.floor(valor);
  }

  /** Desconta ouro do saldo ou lança `OuroInsuficienteError` se não houver saldo suficiente. */
  public gastarOuro(valor: number): void {
    if (!Number.isFinite(valor) || valor < 0) {
      throw new OuroInsuficienteError('Valor de ouro inválido para gasto.');
    }
    const custo = Math.floor(valor);
    if (this._ouro < custo) {
      throw new OuroInsuficienteError(custo, this._ouro);
    }
    this._ouro -= custo;
  }

  /** Aumenta permanentemente a renda diária recebida na virada de cada Dia. */
  public aumentarRendaDiaria(valor: number): void {
    if (Number.isFinite(valor) && valor > 0) {
      this._rendaDiaria += Math.floor(valor);
    }
  }

  /** Recebe a renda diária atual e retorna o valor creditado. */
  public receberRendaDiaria(): number {
    this.ganharOuro(this._rendaDiaria);
    return this._rendaDiaria;
  }

  // -------------------------------------------------------------------------
  // Skills Passivas (IDs vinculados ao personagem)
  // -------------------------------------------------------------------------

  public adicionarSkillId(skillId: string): boolean {
    const limpo = skillId.trim();
    if (!limpo || this._skillsIds.includes(limpo)) {
      return false;
    }
    this._skillsIds.push(limpo);
    return true;
  }

  public possuiSkill(skillId: string): boolean {
    return this._skillsIds.includes(skillId);
  }

  // -------------------------------------------------------------------------
  // Cartas, Atributos Permanentes e Buffs Temporários do Dia
  // -------------------------------------------------------------------------

  public adicionarCarta(carta: Carta): void {
    this._cartas.push(carta);
    this.aplicarBonusDeCarta(carta);
  }

  protected aplicarBonusDeCarta(carta: Carta): void {
    const { vida, ataque, defesa, aceleracao, escudo, ouro } = carta.bonus;

    if (vida && vida > 0) {
      this.ganharVidaMaximaPermanente(vida);
    }
    if (ataque && ataque > 0) {
      this._ataque += ataque;
    }
    if (defesa && defesa > 0) {
      this._defesa += defesa;
    }
    if (aceleracao && aceleracao > 0) {
      this._aceleracao += aceleracao;
    }
    if (escudo && escudo > 0) {
      this._escudo += escudo;
    }
    if (ouro && ouro > 0) {
      this.ganharOuro(ouro);
    }
  }

  public ganharVidaMaximaPermanente(valor: number): void {
    this.aumentarVidaMaxima(valor);
  }

  public ganharAtaquePermanente(valor: number): void {
    if (Number.isFinite(valor) && valor > 0) {
      this._ataque += Math.floor(valor);
    }
  }

  public ganharDefesaPermanente(valor: number): void {
    if (Number.isFinite(valor) && valor !== 0) {
      this._defesa = Math.max(0, this._defesa + Math.floor(valor));
    }
  }

  public ganharAceleracaoPermanente(valor: number): void {
    if (Number.isFinite(valor) && valor > 0) {
      this._aceleracao += Math.floor(valor);
    }
  }

  /** Aplica buff temporário de Taverna/Banquete válido até a virada do Dia. */
  public aplicarBuffDoDia(opcoes: {
    ataquePct?: number;
    escudoPct?: number;
    aceleracao?: number;
  }): void {
    if (opcoes.ataquePct) this._buffAtaqueDiaPct += opcoes.ataquePct;
    if (opcoes.escudoPct) this._buffEscudoDiaPct += opcoes.escudoPct;
    if (opcoes.aceleracao) this._buffAceleracaoDia += Math.floor(opcoes.aceleracao);
  }

  /** Limpa os buffs temporários ao virar um novo Dia. */
  public limparBuffsDoDia(): void {
    this._buffAtaqueDiaPct = 0;
    this._buffEscudoDiaPct = 0;
    this._buffAceleracaoDia = 0;
  }

  /** Soma escudo temporário que absorve dano antes da vida. */
  public adicionarEscudo(valor: number): number {
    if (!Number.isFinite(valor) || valor <= 0) {
      return 0;
    }
    const ajustado = Math.max(1, Math.floor(valor * (1 + this._buffEscudoDiaPct)));
    this._escudo += ajustado;
    return ajustado;
  }

  protected aumentarVidaMaxima(valor: number): void {
    if (!Number.isFinite(valor) || valor <= 0) {
      return;
    }
    const incremento = Math.floor(valor);
    this._vidaMaxima += incremento;
    this._vida = Math.min(this._vidaMaxima, this._vida + incremento);
  }

  /** Restaura 100% da vida e limpa efeitos temporários de combate. */
  public restaurarVidaTotal(): void {
    this._vida = this._vidaMaxima;
    this.limparStatusCombate();
  }

  /** Restaura apenas uma fração da vida máxima (usado entre lutas na Sobrevivência). */
  public recuperarVidaParcial(percentual = 0.25): number {
    this.limparStatusCombate();
    if (!this.estaVivo()) {
      this._vida = 1;
    }
    return this.curar(Math.max(1, Math.floor(this._vidaMaxima * percentual)));
  }

  /** Reseta Veneno, Queimadura, Fúria e Escudo temporário ao fim/início da luta. */
  public limparStatusCombate(): void {
    this._veneno = 0;
    this._queimadura = 0;
    this._furia = 0;
    this._escudo = 0;
  }

  // -------------------------------------------------------------------------
  // Efeitos de Status em Combate (Veneno, Queimadura e Fúria)
  // -------------------------------------------------------------------------

  public aplicarVeneno(acumulos: number): void {
    if (Number.isFinite(acumulos) && acumulos > 0) {
      this._veneno += Math.floor(acumulos);
    }
  }

  public aplicarQueimadura(acumulos: number): void {
    if (Number.isFinite(acumulos) && acumulos > 0) {
      this._queimadura += Math.floor(acumulos);
    }
  }

  public adicionarFuria(valor: number): void {
    if (Number.isFinite(valor) && valor > 0) {
      this._furia += Math.floor(valor);
    }
  }

  /** Aplica dano direto na vida ignorando defesa e escudo (ex.: Veneno). */
  public receberDanoVeneno(valor: number): number {
    if (!this.estaVivo() || valor <= 0) return 0;
    const dano = Math.floor(valor);
    const antes = this._vida;
    this._vida = Math.max(0, this._vida - dano);
    return antes - this._vida;
  }

  /**
   * Aplica dano de Queimadura (tick de 0.5s): causa o DOBRO de dano contra Escudo,
   * repassa o restante para a Vida e reduz `-1` acúmulo automaticamente.
   */
  public receberDanoQueimadura(acumulos: number): {
    danoEscudo: number;
    danoVida: number;
    danoTotal: number;
  } {
    if (!this.estaVivo() || acumulos <= 0) {
      return { danoEscudo: 0, danoVida: 0, danoTotal: 0 };
    }

    const valor = Math.floor(acumulos);
    let danoEscudo = 0;
    let danoVida = 0;

    if (this._escudo > 0) {
      const potencialEscudo = valor * 2;
      danoEscudo = Math.min(this._escudo, potencialEscudo);
      this._escudo -= danoEscudo;

      const restanteEscudo = potencialEscudo - danoEscudo;
      if (restanteEscudo > 0) {
        const paraVida = Math.ceil(restanteEscudo / 2);
        const antes = this._vida;
        this._vida = Math.max(0, this._vida - paraVida);
        danoVida = antes - this._vida;
      }
    } else {
      const antes = this._vida;
      this._vida = Math.max(0, this._vida - valor);
      danoVida = antes - this._vida;
    }

    this.decairQueimadura();
    return { danoEscudo, danoVida, danoTotal: danoEscudo + danoVida };
  }

  /** Decai 1 acúmulo de Queimadura após o tick de queimadura. */
  public decairQueimadura(): void {
    if (this._queimadura > 0) {
      this._queimadura -= 1;
    }
  }

  /** Força a vida para um valor específico entre 1 e `_vidaMaxima` (ex.: Último Fôlego). */
  public sobreviverFatalComUmDeVida(): void {
    this._vida = 1;
  }

  // -------------------------------------------------------------------------
  // Combate (esqueleto base passível de sobrescrita pelas 6 classes)
  // -------------------------------------------------------------------------

  public calcularDano(): number {
    return Math.max(1, this.ataque);
  }

  public atacar(alvo: Personagem): number {
    if (!this.estaVivo()) {
      throw new JogadorDerrotadoError(this._nome);
    }
    if (!alvo.estaVivo()) {
      throw new JogadorDerrotadoError(alvo.nome);
    }

    const danoBruto = this.calcularDano();
    return alvo.receberDano(danoBruto, false);
  }

  public receberDano(valor: number, ignorarDefesa = false): number {
    if (!this.estaVivo() || valor <= 0) {
      return 0;
    }

    const danoAposDefesa = ignorarDefesa
      ? Math.max(1, Math.floor(valor))
      : Math.max(1, Math.floor(valor) - this._defesa);

    let danoRestante = danoAposDefesa;

    if (this._escudo > 0) {
      const absorvido = Math.min(this._escudo, danoRestante);
      this._escudo -= absorvido;
      danoRestante -= absorvido;
    }

    const vidaAntes = this._vida;
    this._vida = Math.max(0, this._vida - danoRestante);
    return vidaAntes - this._vida;
  }

  /** Recupera vida sem ultrapassar `_vidaMaxima` e reduz 1 acúmulo de Veneno/Queimadura. */
  public curar(valor: number): number {
    if (!this.estaVivo() || !Number.isFinite(valor) || valor <= 0) {
      return 0;
    }

    const vidaAntes = this._vida;
    this._vida = Math.min(this._vidaMaxima, this._vida + Math.floor(valor));
    if (this._veneno > 0) this._veneno -= 1;
    if (this._queimadura > 0) this._queimadura -= 1;
    return this._vida - vidaAntes;
  }

  /** Serializa o estado atual do personagem em snapshot JSON (usado na Arena de Fantasmas). */
  public toSnapshot(itensSerializados: readonly ItemSerializadoFantasma[] = []): SnapshotPersonagem {
    return {
      id: this._id,
      nome: this._nome,
      classe: this.classe,
      vidaMaxima: this._vidaMaxima,
      ataque: this._ataque,
      defesa: this._defesa,
      aceleracao: this._aceleracao,
      escudo: this._escudo,
      ouro: this._ouro,
      cartasIds: this._cartas.map((carta) => carta.id),
      itens: [...itensSerializados],
      skillsIds: [...this._skillsIds],
    };
  }
}
