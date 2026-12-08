/**
 * Habilidades novas do Arqueiro.
 *
 * Mira Afiada é consultada dentro do Tiro Crítico (mesmo padrão do Golpe
 * Preciso), por isso o efeito é importado pelo arquivo da classe.
 */

import type { Personagem } from '../nucleo/Personagem.js';
import type {
  Combatente,
  ContextoDeHabilidade,
  ResultadoDeHabilidade,
} from '../nucleo/Tipos.js';
import {
  Distancia,
  TipoDeAlvo,
  TipoDeDano,
  TipoDeEfeito,
} from '../nucleo/Tipos.js';
import { CONFIG } from '../nucleo/Config.js';
import { Habilidade } from '../nucleo/Habilidade.js';
import { HabilidadeDeDanoEmArea } from '../nucleo/HabilidadesDeDano.js';
import {
  EfeitoDeMarca,
  EfeitoModificadorDeDano,
  EsquivaAumentada,
  Lentidao,
  MiraAfiada as MiraAfiadaEfeito,
} from '../nucleo/EfeitoDeStatus.js';

/** Chuva de Flechas: dano em área sem crítico e Lentidão curta. */
export class ChuvaDeFlechas extends HabilidadeDeDanoEmArea {
  public constructor() {
    const cfg = CONFIG.arqueiro.chuvaDeFlechas;
    super({
      nome: 'Chuva de Flechas',
      descricao:
        'Dispara flechas em todos os inimigos; não critica, mas deixa os sobreviventes lentos.',
      tipoDeAlvo: TipoDeAlvo.INIMIGOS_EM_AREA,
      custoDeManaBase: 0,
      cooldownBase: cfg.cooldown,
      nivelMinimoDesbloqueio: cfg.nivelMinimo,
      multiplicadorDeAtaque: cfg.multiplicadorDeAtaque,
      danoBase: cfg.danoBase,
      tipoDeDano: TipoDeDano.FISICO,
      distancia: Distancia.DISTANCIA,
      fonteDeAtaque: 'fisico',
      chanceDeCritico: 0,
      aoAtingir: (usuario, alvo) => {
        alvo.aplicarEfeito(
          new Lentidao(
            cfg.reducaoDeAgilidade,
            cfg.duracaoLentidao,
            usuario,
          ),
        );
      },
    });
  }
}

/** Mira Afiada: prepara o próximo Tiro Crítico para ser sempre crítico. */
export class MiraAfiadaHabilidade extends Habilidade {
  public constructor() {
    const cfg = CONFIG.arqueiro.miraAfiada;
    super({
      nome: 'Mira Afiada',
      descricao:
        'O próximo Tiro Crítico tem 100% de chance de crítico. O ataque básico não consome.',
      tipoDeAlvo: TipoDeAlvo.SI_MESMO,
      custoDeManaBase: 0,
      cooldownBase: cfg.cooldown,
      nivelMinimoDesbloqueio: cfg.nivelMinimo,
    });
  }

  protected executar(
    usuario: Personagem,
    _contexto: ContextoDeHabilidade,
    _alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const cfg = CONFIG.arqueiro.miraAfiada;
    const efeito = new MiraAfiadaEfeito(cfg.duracao, usuario);
    usuario.aplicarEfeito(efeito);
    return this.sucesso(
      `${usuario.nome} afia a mira: o próximo Tiro Crítico será crítico.`,
      { efeitos: [efeito], alvosAfetados: [usuario.nome] },
    );
  }
}

/** Recuo Ágil: restaura a distância e aumenta a esquiva por um turno. */
export class RecuoAgil extends Habilidade {
  public constructor() {
    const cfg = CONFIG.arqueiro.recuoAgil;
    super({
      nome: 'Recuo Ágil',
      descricao:
        'Recua para recuperar a distância e ganha esquiva extra por 1 turno.',
      tipoDeAlvo: TipoDeAlvo.SI_MESMO,
      custoDeManaBase: 0,
      cooldownBase: cfg.cooldown,
      nivelMinimoDesbloqueio: cfg.nivelMinimo,
    });
  }

  protected executar(
    usuario: Personagem,
    _contexto: ContextoDeHabilidade,
    _alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const cfg = CONFIG.arqueiro.recuoAgil;
    if (
      usuario.estaMantendoDistancia &&
      usuario.temEfeito(TipoDeEfeito.ESQUIVA_AUMENTADA)
    ) {
      return this.falha(
        'Recuo Ágil não teria efeito: distância já mantida e esquiva já ativa.',
      );
    }

    usuario.definirDistanciaMantida(true);
    const efeito = new EsquivaAumentada(
      cfg.bonusDeEsquiva,
      cfg.duracao,
      usuario,
    );
    usuario.aplicarEfeito(efeito);

    return this.sucesso(
      `${usuario.nome} recua: distância restaurada e +${Math.round(
        cfg.bonusDeEsquiva * 100,
      )}% de esquiva por ${cfg.duracao} turno(s).`,
      { efeitos: [efeito], alvosAfetados: [usuario.nome] },
    );
  }
}

/** Armadilha: imobiliza e deixa o alvo vulnerável a ataques à distância. */
export class Armadilha extends Habilidade {
  public constructor() {
    const cfg = CONFIG.arqueiro.armadilha;
    super({
      nome: 'Armadilha',
      descricao:
        'Prende o alvo e aumenta o dano que ele recebe de ataques à distância.',
      tipoDeAlvo: TipoDeAlvo.INIMIGO,
      custoDeManaBase: 0,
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
      return this.falha('Nenhum alvo válido para Armadilha.');
    }

    const cfg = CONFIG.arqueiro.armadilha;
    const imobilizado = new EfeitoDeMarca(
      TipoDeEfeito.IMOBILIZADO,
      'Imobilizado',
      cfg.duracaoImobilizado,
      usuario,
    );
    // A vulnerabilidade dura o configurado (2 turnos), independentemente do
    // Imobilizado (1 turno). Decisão registrada no relatório.
    const vulneravel = new EfeitoModificadorDeDano({
      tipo: TipoDeEfeito.ARMADILHA,
      nome: 'Armadilha',
      duracao: cfg.duracaoModificador,
      multiplicadorDeDanoRecebido: cfg.multiplicadorDeDanoRecebido,
      filtroDeDistanciaRecebida: Distancia.DISTANCIA,
      origem: usuario,
    });

    alvo.aplicarEfeito(imobilizado);
    alvo.aplicarEfeito(vulneravel);

    return this.sucesso(
      `${usuario.nome} arma uma Armadilha em ${alvo.nome}: Imobilizado por ${
        cfg.duracaoImobilizado
      } turno(s) e +${Math.round(
        (cfg.multiplicadorDeDanoRecebido - 1) * 100,
      )}% de dano à distância por ${cfg.duracaoModificador} turnos.`,
      { efeitos: [imobilizado, vulneravel], alvosAfetados: [alvo.nome] },
    );
  }
}

/** Cria as habilidades novas do Arqueiro. */
export function criarHabilidadesDeArqueiro(): Habilidade[] {
  return [
    new ChuvaDeFlechas(),
    new MiraAfiadaHabilidade(),
    new RecuoAgil(),
    new Armadilha(),
  ];
}
