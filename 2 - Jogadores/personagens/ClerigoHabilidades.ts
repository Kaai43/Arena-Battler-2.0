/**
 * Habilidades novas do Clérigo.
 *
 * Exorcismo reaproveita o predicado de vulnerabilidade sagrada; Purificar usa
 * a categoria positivo/negativo dos efeitos; Julgamento usa o modificador
 * parametrizado de dano.
 */

import { Personagem } from '../nucleo/Personagem';
import type { EfeitoDeStatus } from '../nucleo/EfeitoDeStatus';
import type {
  Combatente,
  ContextoDeHabilidade,
  ResultadoDeHabilidade,
} from '../nucleo/Tipos';
import {
  Distancia,
  TipoDeAlvo,
  TipoDeDano,
  TipoDeEfeito,
} from '../nucleo/Tipos';
import { CONFIG } from '../nucleo/Config';
import { Habilidade, HabilidadeComAliados } from '../nucleo/Habilidade';
import { HabilidadeDeDanoEmAlvoUnico } from '../nucleo/HabilidadesDeDano';
import {
  EfeitoModificadorDeDano,
  ImunidadeADebuffs,
} from '../nucleo/EfeitoDeStatus';
import { alvoEhVulneravelAoSagrado } from '../nucleo/Helpers';

/** Exorcismo: dano sagrado alto contra vulneráveis e reduzido contra o resto. */
export class Exorcismo extends HabilidadeDeDanoEmAlvoUnico {
  public constructor() {
    const cfg = CONFIG.clerigo.exorcismo;
    super({
      nome: 'Exorcismo',
      descricao:
        'Dano sagrado devastador contra mortos-vivos, demônios e fracos ao sagrado; fraco contra os demais.',
      tipoDeAlvo: TipoDeAlvo.INIMIGO,
      custoDeManaBase: cfg.custoDeMana,
      cooldownBase: cfg.cooldown,
      nivelMinimoDesbloqueio: cfg.nivelMinimo,
      multiplicadorDeAtaque: cfg.multiplicadorDeAtaqueResistente,
      danoBase: cfg.danoBase,
      tipoDeDano: TipoDeDano.SAGRADO,
      distancia: Distancia.DISTANCIA,
      fonteDeAtaque: 'magico',
      bonusCondicional: {
        predicado: (alvo) => alvoEhVulneravelAoSagrado(alvo),
        multiplicadorExtra:
          cfg.multiplicadorDeAtaqueVulneravel /
            cfg.multiplicadorDeAtaqueResistente -
          1,
      },
    });
  }
}

/** Purificar: remove todos os debuffs e concede imunidade curta. */
export class Purificar extends HabilidadeComAliados {
  public constructor() {
    const cfg = CONFIG.clerigo.purificar;
    super({
      nome: 'Purificar',
      descricao:
        'Remove todos os efeitos negativos do alvo e concede Imunidade a Debuffs por 1 turno.',
      tipoDeAlvo: TipoDeAlvo.ALIADO,
      custoDeManaBase: cfg.custoDeMana,
      cooldownBase: cfg.cooldown,
      nivelMinimoDesbloqueio: cfg.nivelMinimo,
    });
  }

  protected executarEmSolo(
    usuario: Personagem,
    _contexto: ContextoDeHabilidade,
    _alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    return this.purificar(usuario, usuario);
  }

  protected executarEmParty(
    usuario: Personagem,
    _contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const alvo = alvos.find(
      (candidato): candidato is Personagem =>
        candidato instanceof Personagem && candidato.estaVivo(),
    );
    if (alvo === undefined) {
      return this.falha('Nenhum aliado válido para Purificar.');
    }
    return this.purificar(usuario, alvo);
  }

  private purificar(
    usuario: Personagem,
    alvo: Personagem,
  ): ResultadoDeHabilidade {
    const cfg = CONFIG.clerigo.purificar;
    const removidos: EfeitoDeStatus[] = alvo.removerEfeitosNegativos();
    const imunidade = new ImunidadeADebuffs(cfg.duracaoImunidade, usuario);
    alvo.aplicarEfeito(imunidade);

    const nomes = removidos.map((efeito) => efeito.nome).join(', ');
    return this.sucesso(
      `${usuario.nome} purifica ${alvo.nome}${
        nomes.length > 0 ? `: remove ${nomes}` : ''
      } e concede Imunidade a Debuffs por ${cfg.duracaoImunidade} turno(s).`,
      {
        efeitos: [imunidade],
        alvosAfetados: [alvo.nome],
      },
    );
  }
}

/** Julgamento Divino: marca o alvo para receber mais dano. */
export class JulgamentoDivino extends Habilidade {
  public constructor() {
    const cfg = CONFIG.clerigo.julgamentoDivino;
    super({
      nome: 'Julgamento Divino',
      descricao:
        'Marca o inimigo: ele recebe +10% de dano de qualquer tipo e +25% de dano sagrado por 3 turnos.',
      tipoDeAlvo: TipoDeAlvo.INIMIGO,
      custoDeManaBase: cfg.custoDeMana,
      cooldownBase: cfg.cooldown,
      nivelMinimoDesbloqueio: cfg.nivelMinimo,
    });
  }

  protected executar(
    usuario: Personagem,
    _contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const alvo = alvos[0];
    if (alvo === undefined || !alvo.estaVivo()) {
      return this.falha('Nenhum alvo válido para Julgamento Divino.');
    }

    const cfg = CONFIG.clerigo.julgamentoDivino;
    const marca = new EfeitoModificadorDeDano({
      tipo: TipoDeEfeito.MARCADO_PELO_JULGAMENTO,
      nome: 'Julgamento Divino',
      duracao: cfg.duracao,
      multiplicadorDeDanoRecebido: cfg.multiplicadorGeral,
      multiplicadorDeDanoRecebidoSagrado: cfg.multiplicadorSagrado,
      origem: usuario,
    });
    alvo.aplicarEfeito(marca);

    return this.sucesso(
      `${usuario.nome} marca ${alvo.nome} com Julgamento Divino por ${
        cfg.duracao
      } turnos (+${Math.round(
        (cfg.multiplicadorGeral - 1) * 100,
      )}% de dano, +${Math.round(
        (cfg.multiplicadorGeral * cfg.multiplicadorSagrado - 1) * 100,
      )}% sagrado).`,
      { efeitos: [marca], alvosAfetados: [alvo.nome] },
    );
  }
}

/** Cria as habilidades novas do Clérigo. */
export function criarHabilidadesDeClerigo() {
  return [new Exorcismo(), new Purificar(), new JulgamentoDivino()];
}
