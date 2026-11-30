/**
 * Guerreiro: combatente melee equilibrado.
 *
 * Habilidades:
 *  - Golpe Preciso: prepara o próximo ataque com mais acerto e dano.
 *  - Postura Defensiva: reduz dano e contra-ataca ataques corpo a corpo.
 */

import type { ContextoDeCombate } from '../nucleo/ContextoDeCombate';
import type { ResultadoDeHabilidade } from '../nucleo/Tipos';
import { Habilidade } from '../nucleo/Habilidade';
import { Personagem } from '../nucleo/Personagem';
import {
  CONFIG,
  STATUS_BASE,
  duracaoAjustadaPorCarisma,
} from '../nucleo/Config';
import {
  Atributo,
  ClasseDePersonagem,
  Distancia,
  TipoDeAlvo,
  TipoDeDano,
  TipoDeEfeito,
} from '../nucleo/Tipos';
import {
  GolpePrecisoPreparado,
  PosturaDefensiva as PosturaDefensivaEfeito,
} from '../nucleo/EfeitoDeStatus';
import type {
  Ataque,
  Combatente,
  ResultadoDeDano,
} from '../nucleo/Tipos';

/** Golpe Preciso: prepara o próximo ataque básico. */
class GolpePreciso extends Habilidade {
  public constructor() {
    super({
      nome: 'Golpe Preciso',
      descricao:
        'Aumenta o acerto e o dano do próximo ataque básico. Consumido ao atacar.',
      tipoDeAlvo: TipoDeAlvo.SI_MESMO,
      custoDeManaBase: 0,
      cooldownBase: CONFIG.guerreiro.golpePreciso.cooldown,
    });
  }

  protected executar(
    usuario: Personagem,
    _contexto: ContextoDeCombate,
    _alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const eficiencia = this.eficiencia(usuario.nivel);
    const efeito = new GolpePrecisoPreparado(
      CONFIG.guerreiro.golpePreciso.bonusDeDano * eficiencia,
      CONFIG.guerreiro.golpePreciso.bonusDeAcerto * eficiencia,
      CONFIG.guerreiro.golpePreciso.duracao,
      usuario,
    );
    usuario.aplicarEfeito(efeito);
    return this.sucesso(
      `${usuario.nome} prepara um Golpe Preciso (+${Math.round(
        CONFIG.guerreiro.golpePreciso.bonusDeAcerto * eficiencia * 100,
      )}% de acerto, +${Math.round(
        CONFIG.guerreiro.golpePreciso.bonusDeDano * eficiencia * 100,
      )}% de dano).`,
      { efeitos: [efeito], alvosAfetados: [usuario.nome] },
    );
  }
}

/** Postura Defensiva: cria o efeito que habilita contra-ataques. */
class PosturaDefensivaHabilidade extends Habilidade {
  public constructor() {
    super({
      nome: 'Postura Defensiva',
      descricao:
        'Reduz o dano recebido e contra-ataca ataques corpo a corpo enquanto durar.',
      tipoDeAlvo: TipoDeAlvo.SI_MESMO,
      custoDeManaBase: 0,
      cooldownBase: CONFIG.guerreiro.posturaDefensiva.cooldown,
    });
  }

  protected executar(
    usuario: Personagem,
    _contexto: ContextoDeCombate,
    _alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const duracao = duracaoAjustadaPorCarisma(
      CONFIG.guerreiro.posturaDefensiva.duracao,
      usuario.atributo(Atributo.CARISMA),
    );
    const efeito = new PosturaDefensivaEfeito(
      CONFIG.guerreiro.posturaDefensiva.reducaoDeDano,
      duracao,
      usuario,
    );
    usuario.aplicarEfeito(efeito);
    return this.sucesso(
      `${usuario.nome} assume Postura Defensiva por ${efeito.duracao} turnos.`,
      { efeitos: [efeito], alvosAfetados: [usuario.nome] },
    );
  }
}

export class Guerreiro extends Personagem {
  public constructor(nome: string, nivelInicial = 1) {
    super(nome, nivelInicial);
  }

  public get classe(): ClasseDePersonagem {
    return ClasseDePersonagem.GUERREIRO;
  }

  public get usaMana(): boolean {
    return false;
  }

  protected definirAtributosBase(): Readonly<Record<Atributo, number>> {
    return STATUS_BASE[ClasseDePersonagem.GUERREIRO];
  }

  protected criarHabilidades(): Habilidade[] {
    return [new GolpePreciso(), new PosturaDefensivaHabilidade()];
  }

  protected override aoReceberAtaque(
    ataque: Ataque,
    _resultado: ResultadoDeDano,
    contexto?: ContextoDeCombate,
  ): void {
    if (!this.estaVivo()) return;
    if (ataque.flags?.contraAtaque) return;
    if (ataque.distancia !== Distancia.CORPO_A_CORPO) return;
    if (!this.temEfeito(TipoDeEfeito.POSTURA_DEFENSIVA)) return;

    const origem = ataque.origem;
    if (!origem.estaVivo()) return;

    const danoDoContraAtaque =
      this.ataqueFisico *
      CONFIG.guerreiro.posturaDefensiva.fracaoDoAtaqueFisico *
      this.eficienciaDasHabilidades;

    const contraAtaque: Ataque = this.montarAtaque(contexto, {
      alvo: origem,
      danoBruto: danoDoContraAtaque,
      tipo: TipoDeDano.FISICO,
      distancia: Distancia.CORPO_A_CORPO,
      chanceDeCritico: this.chanceDeCriticoBase,
      multiplicadorCritico: CONFIG.multiplicadorCriticoBase,
      flags: { contraAtaque: true },
    });
    const resultado = origem.receberDano(contraAtaque, contexto);
    this.registrarDanoCausado(resultado.danoFinal);
  }
}
