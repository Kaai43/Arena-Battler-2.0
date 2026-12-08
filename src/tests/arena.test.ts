import { EstrategiaDecisao } from "../domain/ai/EstrategiaDecisao.js";
import { Personagem } from "../domain/base/Personagem.js";
import {
  Arqueiro,
  Clerigo,
  Guerreiro,
  Mago,
  Paladino,
} from "../domain/classes/index.js";
import {
  ControladorMovimentoDungeon,
  Coordenada,
  GerenciadorSpawnInimigos,
} from "../domain/dungeon/index.js";
import {
  BatalhaInvalidaError,
  EnergiaInsuficienteError,
  JogadorDerrotadoError,
} from "../domain/errors/index.js";
import { ModoAutomatico } from "../domain/modes/ModoAutomatico.js";
import { ModoDuelo } from "../domain/modes/ModoDuelo.js";

interface ResultadoTeste {
  nome: string;
  passou: boolean;
  erro?: unknown;
}

function assertEqual<T>(atual: T, esperado: T, contexto?: string): void {
  if (!Object.is(atual, esperado)) {
    const prefixo = contexto ? `${contexto}: ` : "";
    throw new Error(
      `${prefixo}esperado ${String(esperado)}, mas recebeu ${String(atual)}.`
    );
  }
}

function assertCondition(condicao: boolean, mensagem: string): void {
  if (!condicao) {
    throw new Error(mensagem);
  }
}

function assertClose(
  atual: number,
  esperado: number,
  tolerancia: number = 1e-9,
  contexto?: string
): void {
  if (Math.abs(atual - esperado) > tolerancia) {
    const prefixo = contexto ? `${contexto}: ` : "";
    throw new Error(
      `${prefixo}esperado aproximadamente ${esperado}, mas recebeu ${atual}.`
    );
  }
}

function assertThrows(
  acao: () => void,
  verificarErro: (erro: unknown) => boolean,
  descricaoEsperada: string
): void {
  let lancou = false;
  try {
    acao();
  } catch (erro: unknown) {
    lancou = true;
    if (!verificarErro(erro)) {
      throw new Error(
        `Exceção inesperada lançada (esperava ${descricaoEsperada}): ${String(erro)}`
      );
    }
  }

  if (!lancou) {
    throw new Error(
      `Era esperado lançar ${descricaoEsperada}, mas nenhuma exceção foi lançada.`
    );
  }
}

const testesRegistrados: Array<{ nome: string; fn: () => void }> = [];

function registrarTeste(nome: string, fn: () => void): void {
  testesRegistrados.push({ nome, fn });
}

// Teste 1: Criação, getters e obterResumoHabilidade() das 5 classes de personagem
registrarTeste(
  "01. Criação, getters e obterResumoHabilidade() das 5 classes (Guerreiro, Mago, Arqueiro, Paladino, Clérigo)",
  () => {
    const guerreiro = new Guerreiro("Thorin", "g-1");
    const mago = new Mago("Merlin", "m-1");
    const arqueiro = new Arqueiro("Lyra", "a-1", 0.4, () => 0.5);
    const paladino = new Paladino("Uther", "p-1");
    const clerigo = new Clerigo("Helena", "c-1");

    assertEqual(guerreiro.id, "g-1");
    assertEqual(guerreiro.nome, "Thorin");
    assertEqual(guerreiro.classe, "Guerreiro");
    assertEqual(guerreiro.vida, 150);
    assertEqual(guerreiro.vidaMaxima, 150);
    assertEqual(guerreiro.ataque, 26);
    assertEqual(guerreiro.defesa, 16);
    assertEqual(guerreiro.energia, 45);
    assertEqual(guerreiro.energiaMaxima, 45);
    assertEqual(guerreiro.nomeHabilidadeEspecial, "Golpe Pesado");
    assertEqual(guerreiro.custoHabilidadeEspecial, 15);
    assertEqual(guerreiro.estaVivo(), true);
    const resumoGuerreiro = guerreiro.obterResumoHabilidade();
    assertEqual(resumoGuerreiro.nome, "Golpe Pesado");
    assertEqual(resumoGuerreiro.custo, 15);
    assertEqual(resumoGuerreiro.tipo, "OFENSIVA");
    assertCondition(
      resumoGuerreiro.descricao.length > 0,
      "descrição da habilidade do Guerreiro deve estar preenchida"
    );

    assertEqual(mago.classe, "Mago");
    assertEqual(mago.vidaMaxima, 90);
    assertEqual(mago.ataque, 32);
    assertEqual(mago.defesa, 6);
    assertEqual(mago.energia, 110);
    assertEqual(mago.energiaMaxima, 110);
    assertEqual(mago.nomeHabilidadeEspecial, "Bola de Fogo");
    assertEqual(mago.custoHabilidadeEspecial, 25);
    const resumoMago = mago.obterResumoHabilidade();
    assertEqual(resumoMago.nome, "Bola de Fogo");
    assertEqual(resumoMago.custo, 25);
    assertEqual(resumoMago.tipo, "OFENSIVA");
    assertCondition(
      resumoMago.descricao.length > 0,
      "descrição da habilidade do Mago deve estar preenchida"
    );

    assertEqual(arqueiro.classe, "Arqueiro");
    assertEqual(arqueiro.vidaMaxima, 115);
    assertEqual(arqueiro.ataque, 25);
    assertEqual(arqueiro.defesa, 10);
    assertEqual(arqueiro.energia, 65);
    assertEqual(arqueiro.energiaMaxima, 65);
    assertEqual(arqueiro.chanceCritico, 0.4);
    assertEqual(arqueiro.nomeHabilidadeEspecial, "Tiro Certeiro");
    assertEqual(arqueiro.custoHabilidadeEspecial, 20);
    const resumoArqueiro = arqueiro.obterResumoHabilidade();
    assertEqual(resumoArqueiro.nome, "Tiro Certeiro");
    assertEqual(resumoArqueiro.custo, 20);
    assertEqual(resumoArqueiro.tipo, "OFENSIVA");
    assertCondition(
      resumoArqueiro.descricao.length > 0,
      "descrição da habilidade do Arqueiro deve estar preenchida"
    );

    assertEqual(paladino.classe, "Paladino");
    assertEqual(paladino.vidaMaxima, 170);
    assertEqual(paladino.ataque, 18);
    assertEqual(paladino.defesa, 22);
    assertEqual(paladino.energia, 75);
    assertEqual(paladino.energiaMaxima, 75);
    assertEqual(paladino.escudoDivinoAtivo, false);
    assertEqual(paladino.nomeHabilidadeEspecial, "Escudo Divino");
    assertEqual(paladino.custoHabilidadeEspecial, 20);
    const resumoPaladino = paladino.obterResumoHabilidade();
    assertEqual(resumoPaladino.nome, "Escudo Divino");
    assertEqual(resumoPaladino.custo, 20);
    assertEqual(resumoPaladino.tipo, "DEFENSIVA_CURA");
    assertCondition(
      resumoPaladino.descricao.length > 0,
      "descrição da habilidade do Paladino deve estar preenchida"
    );
    assertCondition(
      paladino.defesa > guerreiro.defesa &&
        paladino.defesa > clerigo.defesa &&
        paladino.defesa > arqueiro.defesa &&
        paladino.defesa > mago.defesa,
      "Paladino deve possuir a maior defesa do jogo"
    );

    assertEqual(clerigo.classe, "Clérigo");
    assertEqual(clerigo.vidaMaxima, 120);
    assertEqual(clerigo.ataque, 14);
    assertEqual(clerigo.defesa, 13);
    assertEqual(clerigo.energia, 100);
    assertEqual(clerigo.energiaMaxima, 100);
    assertEqual(clerigo.nomeHabilidadeEspecial, "Cura Sagrada");
    assertEqual(clerigo.custoHabilidadeEspecial, 20);
    const resumoClerigo = clerigo.obterResumoHabilidade();
    assertEqual(resumoClerigo.nome, "Cura Sagrada");
    assertEqual(resumoClerigo.custo, 20);
    assertEqual(resumoClerigo.tipo, "DEFENSIVA_CURA");
    assertCondition(
      resumoClerigo.descricao.length > 0,
      "descrição da habilidade do Clérigo deve estar preenchida"
    );
  }
);

// Teste 2: Guerreiro - Golpe Pesado (1.45x) ignorando 40% da defesa física
registrarTeste(
  "02. Guerreiro: Golpe Pesado causa dano 1.45x ignorando 40% da defesa",
  () => {
    const guerreiro = new Guerreiro();
    const alvo = new Guerreiro("Alvo Blindado", "alvo-1");

    // Ataque básico: 26 - floor(16 * 0.5) = 26 - 8 = 18
    const danoBasico = guerreiro.atacar(alvo);
    assertEqual(danoBasico, 18, "dano básico do Guerreiro");
    assertEqual(alvo.vida, 132);

    // Golpe Pesado: round(26 * 1.45) - floor(16 * 0.6) = 38 - 9 = 29; energia 45 -> 30
    const danoEspecial = guerreiro.usarHabilidadeEspecial(alvo);
    assertEqual(danoEspecial, 29, "dano do Golpe Pesado");
    assertEqual(alvo.vida, 103);
    assertEqual(guerreiro.energia, 30);
  }
);

// Teste 3: Mago - ataque básico regenera energia (+5) respeitando energiaMaxima e Bola de Fogo ignora defesa física
registrarTeste(
  "03. Mago: ataque básico regenera +5 de energia (até energiaMaxima) e Bola de Fogo ignora 100% da defesa",
  () => {
    const mago = new Mago();
    const alvo = new Guerreiro("Alvo", "alvo-m");

    // Ataque básico com energia cheia: 32 - floor(16 * 0.5) = 24; energia permanece 110 (energiaMaxima)
    const danoBasicoCheio = mago.atacar(alvo);
    assertEqual(danoBasicoCheio, 24, "dano básico do Mago");
    assertEqual(mago.energia, 110, "energia respeita energiaMaxima");
    assertEqual(alvo.vida, 126);

    // Bola de Fogo: custo 25 (energia 110 -> 85), dano = round(32 * 1.6) = 51 ignorando defesa
    const danoMagico = mago.usarHabilidadeEspecial(alvo);
    assertEqual(danoMagico, 51, "dano da Bola de Fogo");
    assertEqual(mago.energia, 85);
    assertEqual(alvo.vida, 75);

    // Ataque básico após gastar energia regenera +5 (energia 85 -> 90)
    const danoBasicoRegen = mago.atacar(alvo);
    assertEqual(danoBasicoRegen, 24, "segundo ataque básico do Mago");
    assertEqual(mago.energia, 90, "regeneração de +5 de energia");
    assertEqual(alvo.vida, 51);
  }
);

// Teste 4: Arqueiro - Tiro Certeiro determinístico (crítico 1.8x e normal 1.2x) com registro em ultimoResultadoAcao
registrarTeste(
  "04. Arqueiro: Tiro Certeiro aplica crítico (1.8x) e normal (1.2x) registrando ultimoResultadoAcao",
  () => {
    const alvo1 = new Guerreiro("Alvo 1", "a1");
    const alvo2 = new Guerreiro("Alvo 2", "a2");

    // danoBase contra defesa 16 = 25 - floor(16 * 0.4) = 25 - 6 = 19
    const arqueiroCritico = new Arqueiro("Robin", "arq-crit", 0.4, () => 0.1);
    const danoCritico = arqueiroCritico.usarHabilidadeEspecial(alvo1);
    assertEqual(danoCritico, 34, "Tiro Certeiro crítico (round(19 * 1.8) = 34)");
    assertEqual(alvo1.vida, 116);
    assertEqual(arqueiroCritico.energia, 45);
    assertEqual(arqueiroCritico.ultimoResultadoAcao?.critico, true);
    assertCondition(
      arqueiroCritico.ultimoResultadoAcao?.descricao.includes("CRÍTICO") === true,
      "descrição deve mencionar acerto crítico"
    );

    const arqueiroNormal = new Arqueiro("Robin", "arq-norm", 0.4, () => 0.9);
    const danoNormal = arqueiroNormal.usarHabilidadeEspecial(alvo2);
    assertEqual(danoNormal, 23, "Tiro Certeiro normal (round(19 * 1.2) = 23)");
    assertEqual(alvo2.vida, 127);
    assertEqual(arqueiroNormal.energia, 45);
    assertEqual(arqueiroNormal.ultimoResultadoAcao?.critico, false);
    assertCondition(
      arqueiroNormal.ultimoResultadoAcao?.descricao
        .toLowerCase()
        .includes("crítico") === true,
      "descrição deve registrar se houve ou não crítico"
    );
  }
);

// Teste 5: Paladino - mitigação passiva (20%) e Escudo Divino (50% no próximo golpe + cura 25)
registrarTeste(
  "05. Paladino: redução passiva de 20% e Escudo Divino (50% no próximo golpe + cura de 25)",
  () => {
    const paladino = new Paladino();

    // Dano passivo sem escudo: 100 * 0.8 = 80 (vida 170 -> 90)
    const danoPassivo = paladino.receberDano(100);
    assertEqual(danoPassivo, 80, "redução passiva de 20%");
    assertEqual(paladino.vida, 90);
    assertEqual(paladino.escudoDivinoAtivo, false);

    // Ativa Escudo Divino em si mesmo: energia 75 -> 55, cura 25 (vida 90 -> 115), escudo ativo
    const cura = paladino.usarHabilidadeEspecial(paladino);
    assertEqual(cura, 25, "cura do Escudo Divino");
    assertEqual(paladino.vida, 115);
    assertEqual(paladino.energia, 55);
    assertEqual(paladino.escudoDivinoAtivo, true);

    // Próximo golpe tem redução de 50%: 60 * 0.5 = 30 (vida 115 -> 85), e desativa escudo
    const danoComEscudo = paladino.receberDano(60);
    assertEqual(danoComEscudo, 30, "redução de 50% com Escudo Divino");
    assertEqual(paladino.vida, 85);
    assertEqual(paladino.escudoDivinoAtivo, false);

    // Golpe subsequente volta à mitigação passiva de 20%: 50 * 0.8 = 40 (vida 85 -> 45)
    const danoPosEscudo = paladino.receberDano(50);
    assertEqual(danoPosEscudo, 40, "retorno à redução passiva de 20%");
    assertEqual(paladino.vida, 45);
  }
);

// Teste 6: Clérigo - Cura Sagrada restaura 40 de vida respeitando vidaMaxima e lança EnergiaInsuficienteError
registrarTeste(
  "06. Clérigo: Cura Sagrada restaura 40 de vida respeitando vidaMaxima e lança EnergiaInsuficienteError sem energia",
  () => {
    const clerigo = new Clerigo();
    const aliado = new Guerreiro("Aliado", "aliado-1");

    aliado.receberDano(50); // vida 150 -> 100
    const curaAliado = clerigo.usarHabilidadeEspecial(aliado);
    assertEqual(curaAliado, 40, "cura de 40 em aliado");
    assertEqual(aliado.vida, 140);
    assertEqual(clerigo.energia, 80);

    clerigo.receberDano(50); // vida 120 -> 70
    const curaPropria = clerigo.usarHabilidadeEspecial(clerigo);
    assertEqual(curaPropria, 40, "cura própria de 40");
    assertEqual(clerigo.vida, 110);
    assertEqual(clerigo.energia, 60);

    // Cura com vida 110/120 deve restaurar apenas 10, respeitando vidaMaxima
    const curaLimitada = clerigo.usarHabilidadeEspecial(clerigo);
    assertEqual(curaLimitada, 10, "cura limitada a vidaMaxima");
    assertEqual(clerigo.vida, clerigo.vidaMaxima);
    assertEqual(clerigo.energia, 40);

    // Esgota os 40 de energia restantes (2 usos de 20) e valida EnergiaInsuficienteError
    clerigo.usarHabilidadeEspecial(aliado);
    clerigo.usarHabilidadeEspecial(aliado);
    assertEqual(clerigo.energia, 0);
    assertThrows(
      () => clerigo.usarHabilidadeEspecial(clerigo),
      (erro) => erro instanceof EnergiaInsuficienteError,
      "EnergiaInsuficienteError ao usar Cura Sagrada sem energia"
    );
  }
);

// Teste 7: Casos de borda - vida nunca < 0 e nunca > vidaMaxima
registrarTeste(
  "07. Casos de borda: vida respeita limite mínimo 0 e máximo vidaMaxima",
  () => {
    const mago = new Mago();
    const clerigo = new Clerigo();

    // Cura com vida parcialmente reduzida (90 - 10 = 80; cura de 40 só deve restaurar 10)
    mago.receberDano(10);
    assertEqual(mago.vida, 80);
    const curaEfetiva = clerigo.usarHabilidadeEspecial(mago);
    assertEqual(curaEfetiva, 10, "cura limitada a vidaMaxima");
    assertEqual(mago.vida, mago.vidaMaxima);

    // Dano massivo letal nunca deixa vida negativa
    const danoAplicado = mago.receberDano(9999);
    assertEqual(danoAplicado, 90, "dano limitado à vida atual");
    assertEqual(mago.vida, 0);
    assertEqual(mago.estaVivo(), false);
  }
);

// Teste 8: Disparo de JogadorDerrotadoError e EnergiaInsuficienteError
registrarTeste(
  "08. Exceções personalizadas: JogadorDerrotadoError e EnergiaInsuficienteError",
  () => {
    const guerreiro = new Guerreiro();
    const alvoDerrotado = new Mago();
    alvoDerrotado.receberDano(500);

    // Alvo derrotado não pode ser atacado nem curado
    assertThrows(
      () => guerreiro.atacar(alvoDerrotado),
      (erro) => erro instanceof JogadorDerrotadoError,
      "JogadorDerrotadoError ao atacar derrotado"
    );
    assertThrows(
      () => alvoDerrotado.receberCura(20),
      (erro) => erro instanceof JogadorDerrotadoError,
      "JogadorDerrotadoError ao curar derrotado"
    );
    // Personagem derrotado não pode agir
    assertThrows(
      () => alvoDerrotado.atacar(guerreiro),
      (erro) => erro instanceof JogadorDerrotadoError,
      "JogadorDerrotadoError quando derrotado tenta agir"
    );

    // Guerreiro tem 45 de energia e Golpe Pesado custa 15 -> 3 usos (45->30->15->0), 4º uso falha
    guerreiro.usarHabilidadeEspecial(new Paladino());
    guerreiro.usarHabilidadeEspecial(new Paladino());
    guerreiro.usarHabilidadeEspecial(new Paladino());
    assertEqual(guerreiro.energia, 0);
    assertThrows(
      () => guerreiro.usarHabilidadeEspecial(new Paladino()),
      (erro) => erro instanceof EnergiaInsuficienteError,
      "EnergiaInsuficienteError ao usar Golpe Pesado sem energia"
    );
  }
);

// Teste 9: Disparo de BatalhaInvalidaError em ações e parâmetros inválidos
registrarTeste(
  "09. Exceção personalizada: BatalhaInvalidaError em autoataque e parâmetros inválidos",
  () => {
    const guerreiro = new Guerreiro();

    // Autoataque não permitido
    assertThrows(
      () => guerreiro.atacar(guerreiro),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError em autoataque básico"
    );
    assertThrows(
      () => guerreiro.usarHabilidadeEspecial(guerreiro),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError em autoataque especial"
    );

    // Parâmetros inválidos no construtor e em dano/cura
    assertThrows(
      () => new Guerreiro("   ", "id-valido"),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError para nome vazio"
    );
    assertThrows(
      () => new Arqueiro("Arqueiro", "arq-inv", 1.5),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError para chanceCritico > 1"
    );
    assertThrows(
      () => guerreiro.receberDano(-10),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError para dano negativo"
    );
    assertThrows(
      () => guerreiro.receberCura(-5),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError para cura negativa"
    );
  }
);

// Teste 10: EstrategiaDecisao - prioriza ACAO_DEFENSIVA_CURA (70 vs 30) quando suporte/tanque tem vida < 40%
registrarTeste(
  "10. EstrategiaDecisao: prioriza ACAO_DEFENSIVA_CURA (70 vs 30) com vida < 40% e sorteio determinístico",
  () => {
    const clerigo = new Clerigo("Helena", "c-ia");
    const paladino = new Paladino("Uther", "p-ia");
    const alvo = new Guerreiro("Alvo", "g-alvo");

    // Clérigo com vida < 40% (120 -> 40, pois 40/120 = 33.3%) e energia 100 >= 20
    clerigo.receberDano(80);
    const estrategiaCura = new EstrategiaDecisao(() => 0.25);
    const opcoesClerigo = estrategiaCura.avaliarOpcoes(clerigo, alvo);

    assertEqual(opcoesClerigo.length, 2, "total de opções para Clérigo");
    assertEqual(opcoesClerigo[0].acao, "ACAO_DEFENSIVA_CURA");
    assertEqual(opcoesClerigo[0].peso, 70);
    assertEqual(opcoesClerigo[1].acao, "ATAQUE_BASICO");
    assertEqual(opcoesClerigo[1].peso, 30);

    const decisaoCura = estrategiaCura.escolherAcao(clerigo, alvo);
    assertEqual(decisaoCura.acao, "ACAO_DEFENSIVA_CURA");
    assertEqual(decisaoCura.pesoEscolhido, 70);
    assertEqual(decisaoCura.pesoTotal, 100);

    // Paladino com vida < 40% (170 -> dano bruto 130 * 0.8 = 104 => vida 66, 66/170 = 38.8%)
    paladino.receberDano(130);
    const estrategiaAtaque = new EstrategiaDecisao(() => 0.85);
    const opcoesPaladino = estrategiaAtaque.avaliarOpcoes(paladino, alvo);

    assertEqual(opcoesPaladino[0].acao, "ACAO_DEFENSIVA_CURA");
    assertEqual(opcoesPaladino[0].peso, 70);
    assertEqual(opcoesPaladino[1].acao, "ATAQUE_BASICO");
    assertEqual(opcoesPaladino[1].peso, 30);

    const decisaoAtaque = estrategiaAtaque.escolherAcao(paladino, alvo);
    assertEqual(decisaoAtaque.acao, "ATAQUE_BASICO");
    assertEqual(decisaoAtaque.pesoEscolhido, 30);
    assertEqual(decisaoAtaque.pesoTotal, 100);
  }
);

// Teste 11: EstrategiaDecisao - prioriza HABILIDADE_ESPECIAL (75 vs 25) para ofensivos com vida >= 40% e energia >= 2x custo
registrarTeste(
  "11. EstrategiaDecisao: prioriza HABILIDADE_ESPECIAL (75 vs 25) para ofensivos com vida >= 40% e energia >= 2x custo",
  () => {
    const guerreiro = new Guerreiro("Thorin", "g-ia"); // vida 150/150, energia 45 >= 2*15
    const mago = new Mago("Merlin", "m-ia"); // vida 90/90, energia 110 >= 2*25

    const estrategiaEspecial = new EstrategiaDecisao(() => 0.5);
    const opcoesGuerreiro = estrategiaEspecial.avaliarOpcoes(guerreiro, mago);
    assertEqual(opcoesGuerreiro.length, 2);
    assertEqual(opcoesGuerreiro[0].acao, "HABILIDADE_ESPECIAL");
    assertEqual(opcoesGuerreiro[0].peso, 75);
    assertEqual(opcoesGuerreiro[1].acao, "ATAQUE_BASICO");
    assertEqual(opcoesGuerreiro[1].peso, 25);

    const decisaoGuerreiro = estrategiaEspecial.escolherAcao(guerreiro, mago);
    assertEqual(decisaoGuerreiro.acao, "HABILIDADE_ESPECIAL");
    assertEqual(decisaoGuerreiro.pesoEscolhido, 75);
    assertEqual(decisaoGuerreiro.pesoTotal, 100);

    const estrategiaBasico = new EstrategiaDecisao(() => 0.8);
    const opcoesMago = estrategiaBasico.avaliarOpcoes(mago, guerreiro);
    assertEqual(opcoesMago[0].acao, "HABILIDADE_ESPECIAL");
    assertEqual(opcoesMago[0].peso, 75);
    assertEqual(opcoesMago[1].acao, "ATAQUE_BASICO");
    assertEqual(opcoesMago[1].peso, 25);

    const decisaoMago = estrategiaBasico.escolherAcao(mago, guerreiro);
    assertEqual(decisaoMago.acao, "ATAQUE_BASICO");
    assertEqual(decisaoMago.pesoEscolhido, 25);
    assertEqual(decisaoMago.pesoTotal, 100);
  }
);

// Teste 12: EstrategiaDecisao - sem energia suficiente retorna apenas ATAQUE_BASICO (peso 100)
registrarTeste(
  "12. EstrategiaDecisao: sem energia suficiente retorna apenas ATAQUE_BASICO (peso 100)",
  () => {
    const guerreiro = new Guerreiro("Thorin", "g-sem-en");
    const clerigo = new Clerigo("Helena", "c-sem-en");
    const sacoDePancadas = new Paladino("Alvo", "p-alvo");

    // Esgota energia do Guerreiro (45 -> 30 -> 15 -> 0 < 15)
    guerreiro.usarHabilidadeEspecial(sacoDePancadas);
    guerreiro.usarHabilidadeEspecial(sacoDePancadas);
    guerreiro.usarHabilidadeEspecial(sacoDePancadas);
    assertEqual(guerreiro.energia, 0);

    // Esgota energia do Clérigo (100 -> 80 -> 60 -> 40 -> 20 -> 0 < 20) e reduz vida < 40%
    clerigo.usarHabilidadeEspecial(clerigo);
    clerigo.usarHabilidadeEspecial(clerigo);
    clerigo.usarHabilidadeEspecial(clerigo);
    clerigo.usarHabilidadeEspecial(clerigo);
    clerigo.usarHabilidadeEspecial(clerigo);
    clerigo.receberDano(80);
    assertEqual(clerigo.energia, 0);

    const estrategiaMin = new EstrategiaDecisao(() => 0);
    const estrategiaMax = new EstrategiaDecisao(() => 0.999);

    const opcoesGuerreiro = estrategiaMin.avaliarOpcoes(guerreiro, sacoDePancadas);
    assertEqual(opcoesGuerreiro.length, 1);
    assertEqual(opcoesGuerreiro[0].acao, "ATAQUE_BASICO");
    assertEqual(opcoesGuerreiro[0].peso, 100);

    const decisaoGuerreiro = estrategiaMax.escolherAcao(guerreiro, sacoDePancadas);
    assertEqual(decisaoGuerreiro.acao, "ATAQUE_BASICO");
    assertEqual(decisaoGuerreiro.pesoEscolhido, 100);
    assertEqual(decisaoGuerreiro.pesoTotal, 100);

    const opcoesClerigo = estrategiaMax.avaliarOpcoes(clerigo, sacoDePancadas);
    assertEqual(opcoesClerigo.length, 1);
    assertEqual(opcoesClerigo[0].acao, "ATAQUE_BASICO");
    assertEqual(opcoesClerigo[0].peso, 100);

    const decisaoClerigo = estrategiaMin.escolherAcao(clerigo, sacoDePancadas);
    assertEqual(decisaoClerigo.acao, "ATAQUE_BASICO");
    assertEqual(decisaoClerigo.pesoEscolhido, 100);
    assertEqual(decisaoClerigo.pesoTotal, 100);
  }
);

// Teste 13: EstrategiaDecisao - exceções para combatentes derrotados ou iguais
registrarTeste(
  "13. EstrategiaDecisao: lança JogadorDerrotadoError e BatalhaInvalidaError para entradas inválidas",
  () => {
    const estrategia = new EstrategiaDecisao(() => 0.5);
    const vivo = new Guerreiro("Vivo", "g-vivo");
    const derrotado = new Mago("Derrotado", "m-morto");
    derrotado.receberDano(500);

    assertThrows(
      () => estrategia.avaliarOpcoes(derrotado, vivo),
      (erro) => erro instanceof JogadorDerrotadoError,
      "JogadorDerrotadoError quando atacante está derrotado"
    );
    assertThrows(
      () => estrategia.escolherAcao(vivo, derrotado),
      (erro) => erro instanceof JogadorDerrotadoError,
      "JogadorDerrotadoError quando alvo está derrotado"
    );
    assertThrows(
      () => estrategia.avaliarOpcoes(vivo, vivo),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError quando atacante === alvo em avaliarOpcoes"
    );
    assertThrows(
      () => estrategia.escolherAcao(vivo, vivo),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError quando atacante === alvo em escolherAcao"
    );
  }
);

// Teste 14: ModoAutomatico - turnos alternados, RegistroTurnoAutomatico completo e histórico
registrarTeste(
  "14. ModoAutomatico: executa turnos alternados, retorna RegistroTurnoAutomatico completo e atualiza histórico",
  () => {
    const guerreiro = new Guerreiro("Thorin", "g-auto");
    const mago = new Mago("Merlin", "m-auto");
    const estrategia = new EstrategiaDecisao(() => 0.1);
    const modo = new ModoAutomatico(guerreiro, mago, estrategia);

    // Turno 1: Thorin (Guerreiro) usa Golpe Pesado em Merlin (defesa 6): round(26*1.45) - floor(6*0.6) = 38 - 3 = 35
    const t1 = modo.executarTurnoAutomatico();
    assertEqual(t1.turno, 1);
    assertEqual(t1.atacanteNome, "Thorin");
    assertEqual(t1.atacanteClasse, "Guerreiro");
    assertEqual(t1.alvoNome, "Merlin");
    assertEqual(t1.acaoSorteada, "HABILIDADE_ESPECIAL");
    assertEqual(t1.pesoEscolhido, 75);
    assertEqual(t1.pesoTotal, 100);
    assertEqual(t1.motivo.length > 0, true, "motivo preenchido");
    assertEqual(t1.valorEfeito, 35);
    assertEqual(t1.vidaRestanteAlvo, 55);
    assertEqual(t1.batalhaFinalizada, false);

    // Turno 2: Merlin (Mago) com vida 55/90 (>= 40%) e energia 110 (>= 50) usa Bola de Fogo (51 dano) em Thorin
    const t2 = modo.executarTurnoAutomatico();
    assertEqual(t2.turno, 2);
    assertEqual(t2.atacanteNome, "Merlin");
    assertEqual(t2.atacanteClasse, "Mago");
    assertEqual(t2.alvoNome, "Thorin");
    assertEqual(t2.acaoSorteada, "HABILIDADE_ESPECIAL");
    assertEqual(t2.pesoEscolhido, 75);
    assertEqual(t2.pesoTotal, 100);
    assertEqual(t2.motivo.length > 0, true, "motivo preenchido");
    assertEqual(t2.valorEfeito, 51);
    assertEqual(t2.vidaRestanteAlvo, 99);
    assertEqual(t2.batalhaFinalizada, false);

    // Turno 3 via executarTurno() (polimorfismo de ModoBatalha)
    const resumo = modo.executarTurno();
    assertEqual(resumo.includes("Turno 3: Thorin"), true, "resumo de executarTurno");

    assertEqual(modo.turnoAtual, 3);
    assertEqual(modo.finalizado, false);
    assertEqual(modo.vencedor, null);
    assertEqual(modo.historico.length, 3);
    assertEqual(modo.historico[0].turno, 1);
    assertEqual(modo.historico[1].turno, 2);
    assertEqual(modo.historico[2].turno, 3);
  }
);

// Teste 15: ModoAutomatico - finalização ao derrotar combatente, vencedor e bloqueio de turno pós-fim
registrarTeste(
  "15. ModoAutomatico: finaliza ao derrotar combatente, define vencedor e lança BatalhaInvalidaError pós-fim",
  () => {
    const mago = new Mago("Merlin", "m-win");
    const guerreiro = new Guerreiro("Thorin", "g-lose");
    guerreiro.receberDano(130); // vida restante: 20

    const modo = new ModoAutomatico(
      mago,
      guerreiro,
      new EstrategiaDecisao(() => 0.1)
    );

    const registroFinal = modo.executarTurnoAutomatico();
    assertEqual(registroFinal.turno, 1);
    assertEqual(registroFinal.atacanteNome, "Merlin");
    assertEqual(registroFinal.acaoSorteada, "HABILIDADE_ESPECIAL");
    assertEqual(registroFinal.valorEfeito, 20);
    assertEqual(registroFinal.vidaRestanteAlvo, 0);
    assertEqual(registroFinal.batalhaFinalizada, true);

    assertEqual(modo.finalizado, true);
    assertEqual(modo.vencedor, mago);
    assertEqual(modo.historico.length, 1);

    assertThrows(
      () => modo.executarTurnoAutomatico(),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError ao executar turno automático após finalização"
    );
    assertThrows(
      () => modo.executarTurno(),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError ao chamar executarTurno() após finalização"
    );
  }
);

// Teste 16: ModoAutomatico - validações de construtor para combatentes iguais ou derrotados
registrarTeste(
  "16. ModoAutomatico: lança BatalhaInvalidaError para combatentes iguais e JogadorDerrotadoError para derrotados",
  () => {
    const vivoA = new Guerreiro("Thorin", "g-1");
    const vivoB = new Clerigo("Helena", "c-1");
    const derrotado = new Mago("Derrotado", "m-0");
    derrotado.receberDano(500);

    assertThrows(
      () => new ModoAutomatico(vivoA, vivoA),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError ao iniciar ModoAutomatico com o mesmo combatente"
    );
    assertThrows(
      () => new ModoAutomatico(derrotado, vivoB),
      (erro) => erro instanceof JogadorDerrotadoError,
      "JogadorDerrotadoError ao iniciar com combatente A derrotado"
    );
    assertThrows(
      () => new ModoAutomatico(vivoA, derrotado),
      (erro) => erro instanceof JogadorDerrotadoError,
      "JogadorDerrotadoError ao iniciar com combatente B derrotado"
    );
  }
);

// Teste 17: Dungeon - Coordenada (encapsulamento, distância euclidiana e validação)
registrarTeste(
  "17. Dungeon: Coordenada calcula distância euclidiana e rejeita valores não finitos",
  () => {
    const origem = new Coordenada(3, 4);
    const destino = new Coordenada(6, 8);

    assertEqual(origem.x, 3);
    assertEqual(origem.y, 4);
    assertEqual(origem.calcularDistancia(destino), 5, "triângulo 3-4-5");
    assertEqual(origem.calcularDistancia(origem), 0);

    assertThrows(
      () => new Coordenada(Number.NaN, 10),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError para coordenada x NaN"
    );
    assertThrows(
      () => new Coordenada(10, Number.POSITIVE_INFINITY),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError para coordenada y Infinity"
    );
  }
);

// Teste 18: Dungeon - GerenciadorSpawnInimigos (limites, distância mínima, pool, teto e limpeza)
registrarTeste(
  "18. Dungeon: GerenciadorSpawnInimigos respeita limites, distância mínima, pool, limiteMaximoInimigos e limparSpawns()",
  () => {
    const valoresSorteio = [0.5, 0.5, 0.05, 0.9, 0.1, 0.8, 0.2, 0.7, 0.6];
    let indice = 0;
    const geradorSequencial = (): number => {
      const valor = valoresSorteio[indice % valoresSorteio.length];
      indice += 1;
      return valor;
    };

    const gerenciador = new GerenciadorSpawnInimigos({
      limitesMapa: { largura: 800, altura: 600, margemParede: 40 },
      limiteMaximoInimigos: 3,
      distanciaMinimaDoJogador: 180,
      poolInimigos: [
        (n) => new Guerreiro(`Orc ${n}`, `orc-${n}`),
        (n) => new Arqueiro(`Bandido ${n}`, `bandido-${n}`, 0.4, () => 0.9),
        (n) => new Mago(`Cultista ${n}`, `cultista-${n}`),
      ],
      geradorAleatorio: geradorSequencial,
    });

    const posicaoJogador = new Coordenada(400, 300);

    // 1) Coordenadas sempre dentro dos limites/margem e respeitando distanciaMinimaDoJogador
    for (let i = 0; i < 12; i += 1) {
      const pos = gerenciador.gerarPosicaoValida(posicaoJogador);
      assertCondition(
        pos.x >= 40 && pos.x <= 760,
        `coordenada X (${pos.x}) deve ficar dentro da margem [40, 760]`
      );
      assertCondition(
        pos.y >= 40 && pos.y <= 560,
        `coordenada Y (${pos.y}) deve ficar dentro da margem [40, 560]`
      );
      assertCondition(
        pos.calcularDistancia(posicaoJogador) >= gerenciador.distanciaMinimaDoJogador,
        `distância (${pos.calcularDistancia(posicaoJogador)}) deve ser >= 180`
      );
    }

    // 2) Mesmo quando RNG sempre cai colado ao jogador, fallback de cantos garante distância mínima
    const gerenciadorFallback = new GerenciadorSpawnInimigos({
      limitesMapa: { largura: 600, altura: 400, margemParede: 30 },
      limiteMaximoInimigos: 2,
      distanciaMinimaDoJogador: 150,
      poolInimigos: [(n) => new Guerreiro(`Guarda ${n}`, `guarda-${n}`)],
      geradorAleatorio: () => 0.5, // cai sempre em (300, 200)
    });
    const posFallback = gerenciadorFallback.gerarPosicaoValida(new Coordenada(300, 200));
    assertCondition(
      posFallback.x >= 30 && posFallback.x <= 570 && posFallback.y >= 30 && posFallback.y <= 370,
      "fallback deve respeitar margem do mapa"
    );
    assertCondition(
      posFallback.calcularDistancia(new Coordenada(300, 200)) >= 150,
      "fallback deve respeitar distanciaMinimaDoJogador"
    );

    // 3) sortearInimigoDoPool() retorna instâncias válidas de Personagem
    const sorteado = gerenciador.sortearInimigoDoPool();
    assertCondition(
      sorteado instanceof Personagem,
      "sortearInimigoDoPool deve retornar instância de Personagem"
    );
    assertEqual(sorteado.estaVivo(), true);

    // 4) tentarSpawnar() respeita limiteMaximoInimigos e limparSpawns() zera inimigosAtivos
    const s1 = gerenciador.tentarSpawnar(posicaoJogador);
    const s2 = gerenciador.tentarSpawnar(posicaoJogador);
    const s3 = gerenciador.tentarSpawnar(posicaoJogador);
    const s4 = gerenciador.tentarSpawnar(posicaoJogador);

    assertCondition(s1 !== null && s2 !== null && s3 !== null, "3 primeiros spawns devem ser criados");
    assertEqual(s4, null, "4º spawn deve retornar null ao atingir limiteMaximoInimigos");
    assertEqual(gerenciador.inimigosAtivos.length, 3);

    gerenciador.limparSpawns();
    assertEqual(gerenciador.inimigosAtivos.length, 0, "limparSpawns deve zerar inimigosAtivos");

    const aposLimpar = gerenciador.tentarSpawnar(posicaoJogador);
    assertCondition(aposLimpar !== null, "novo spawn deve funcionar após limparSpawns()");
    assertEqual(gerenciador.inimigosAtivos.length, 1);

    // 5) Configurações inválidas no construtor lançam BatalhaInvalidaError
    assertThrows(
      () =>
        new GerenciadorSpawnInimigos({
          limitesMapa: { largura: 80, altura: 80, margemParede: 40 },
          limiteMaximoInimigos: 2,
          distanciaMinimaDoJogador: 10,
          poolInimigos: [(n) => new Guerreiro(`G${n}`, `g-${n}`)],
        }),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError para área útil de mapa inválida"
    );
  }
);

// Teste 19: ModoDuelo - execução de ataque básico e habilidade especial contra 1 ou múltiplos inimigos
registrarTeste(
  "19. ModoDuelo: executa ataque básico e habilidade especial contra 1 ou múltiplos inimigos",
  () => {
    // 1v1: Arqueiro contra Guerreiro
    const arqueiro = new Arqueiro("Lyra", "p-arq", 0.4, () => 0.1);
    const orcSolo = new Guerreiro("Orc", "orc-solo");
    const duelo1v1 = new ModoDuelo(arqueiro, orcSolo);

    // Tiro Certeiro crítico: 34 de dano
    const resEspecial = duelo1v1.executarAcaoJogador("HABILIDADE_ESPECIAL", orcSolo);
    assertEqual(resEspecial.turno, 1);
    assertEqual(resEspecial.ator, arqueiro);
    assertEqual(resEspecial.alvo, orcSolo);
    assertEqual(resEspecial.acao, "Tiro Certeiro");
    assertEqual(resEspecial.valor, 34);
    assertEqual(resEspecial.critico, true);
    assertEqual(resEspecial.finalizado, false);
    assertEqual(resEspecial.vencedor, null);
    assertEqual(orcSolo.vida, 116);

    // 1v2: Mago contra dois inimigos
    const mago = new Mago("Merlin", "p-mago");
    const inimigoA = new Guerreiro("Inimigo A", "e-a");
    const inimigoB = new Arqueiro("Inimigo B", "e-b", 0.4, () => 0.9);
    const duelo1v2 = new ModoDuelo(mago, [inimigoA, inimigoB]);

    // Ataque básico no inimigo B (defesa 10): 32 - floor(10 * 0.5) = 27 (já estava em mana máxima 110)
    const resBasico = duelo1v2.executarAcaoJogador("ATAQUE_BASICO", inimigoB);
    assertEqual(resBasico.turno, 1);
    assertEqual(resBasico.acao, "Ataque Básico");
    assertEqual(resBasico.valor, 27);
    assertEqual(resBasico.manaRegenerada, 0);
    assertEqual(inimigoB.vida, 88);

    // Bola de Fogo no inimigo A (defesa 16): 51 ignorando defesa (custo 25 -> 85 + 25% = +6 -> 91)
    const resBola = duelo1v2.executarAcaoJogador("HABILIDADE_ESPECIAL", inimigoA);
    assertEqual(resBola.turno, 2);
    assertEqual(resBola.acao, "Bola de Fogo");
    assertEqual(resBola.valor, 51);
    assertEqual(resBola.manaRegenerada, 6);
    assertEqual(inimigoA.vida, 99);
    assertEqual(mago.energia, 91);
    assertEqual(duelo1v2.inimigos.length, 2);
  }
);

// Teste 20: ModoDuelo - bloqueios por EnergiaInsuficienteError, JogadorDerrotadoError e BatalhaInvalidaError
registrarTeste(
  "20. ModoDuelo: bloqueia ações inválidas com EnergiaInsuficienteError, JogadorDerrotadoError e BatalhaInvalidaError",
  () => {
    const guerreiro = new Guerreiro("Thorin", "g-duelo");
    const inimigo1 = new Paladino("Guarda 1", "p-1");
    const inimigo2 = new Mago("Cultista", "m-2");
    const estranho = new Clerigo("Estranho", "c-fora");
    const duelo = new ModoDuelo(guerreiro, [inimigo1, inimigo2]);

    // Esgota energia do guerreiro (45 -> 0)
    duelo.executarAcaoJogador("HABILIDADE_ESPECIAL", inimigo1);
    duelo.executarAcaoJogador("HABILIDADE_ESPECIAL", inimigo1);
    duelo.executarAcaoJogador("HABILIDADE_ESPECIAL", inimigo1);
    assertEqual(duelo.turnoAtual, 3);

    // Sem energia: lança EnergiaInsuficienteError e não avança turno
    assertThrows(
      () => duelo.executarAcaoJogador("HABILIDADE_ESPECIAL", inimigo1),
      (erro) => erro instanceof EnergiaInsuficienteError,
      "EnergiaInsuficienteError ao usar especial sem energia no ModoDuelo"
    );
    assertEqual(duelo.turnoAtual, 3);

    // Alvo que não pertence à batalha -> BatalhaInvalidaError
    assertThrows(
      () => duelo.executarAcaoJogador("ATAQUE_BASICO", estranho),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError para alvo fora da batalha"
    );

    // Alvo já derrotado -> JogadorDerrotadoError
    inimigo2.receberDano(500);
    assertThrows(
      () => duelo.executarAcaoJogador("ATAQUE_BASICO", inimigo2),
      (erro) => erro instanceof JogadorDerrotadoError,
      "JogadorDerrotadoError ao atacar inimigo já derrotado"
    );

    // Validações de construtor do ModoDuelo
    assertThrows(
      () => new ModoDuelo(guerreiro, []),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError para lista vazia de inimigos"
    );
    assertThrows(
      () => new ModoDuelo(guerreiro, [guerreiro]),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError para jogador incluído como inimigo"
    );
    assertThrows(
      () => new ModoDuelo(inimigo2, inimigo1),
      (erro) => erro instanceof JogadorDerrotadoError,
      "JogadorDerrotadoError para jogador derrotado no construtor"
    );
  }
);

// Teste 21: ModoDuelo - executarTurnoInimigos(), detecção de vitória (JOGADOR) e derrota (INIMIGOS)
registrarTeste(
  "21. ModoDuelo: executa turno dos inimigos, detecta vitória (JOGADOR) e derrota (INIMIGOS)",
  () => {
    // Cenário A: Vitória do JOGADOR contra 2 inimigos (um já derrotado antes do turno dos inimigos)
    const mago = new Mago("Merlin", "m-vencedor");
    const inimigoA = new Mago("Cultista A", "c-a");
    const inimigoB = new Guerreiro("Orc B", "o-b");
    inimigoA.receberDano(70); // resta 20 de vida
    inimigoB.receberDano(130); // resta 20 de vida

    const dueloVitoria = new ModoDuelo(
      mago,
      [inimigoA, inimigoB],
      new EstrategiaDecisao(() => 0.9) // inimigos escolhem ATAQUE_BASICO
    );

    // Jogador derrota inimigoA
    const res1 = dueloVitoria.executarAcaoJogador("ATAQUE_BASICO", inimigoA);
    assertEqual(inimigoA.estaVivo(), false);
    assertEqual(res1.finalizado, false);
    assertEqual(res1.vencedor, null);

    // Apenas inimigoB (vivo) age em executarTurnoInimigos()
    const turnosInimigos = dueloVitoria.executarTurnoInimigos();
    assertEqual(turnosInimigos.length, 1, "apenas o inimigo vivo deve agir");
    assertEqual(turnosInimigos[0].ator, inimigoB);
    assertEqual(turnosInimigos[0].alvo, mago);
    assertEqual(turnosInimigos[0].finalizado, false);

    // Jogador derrota inimigoB -> vitória JOGADOR
    const resFinal = dueloVitoria.executarAcaoJogador("ATAQUE_BASICO", inimigoB);
    assertEqual(resFinal.finalizado, true);
    assertEqual(resFinal.vencedor, "JOGADOR");
    assertEqual(dueloVitoria.finalizado, true);
    assertEqual(dueloVitoria.vencedor, "JOGADOR");

    assertThrows(
      () => dueloVitoria.executarTurnoInimigos(),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError ao chamar executarTurnoInimigos() após vitória"
    );

    // Cenário B: Derrota do jogador (INIMIGOS vencem)
    const jogadorFraco = new Mago("Aprendiz", "m-fraco");
    jogadorFraco.receberDano(75); // resta 15 de vida
    const boss = new Guerreiro("Senhor da Arena", "g-boss");
    const dueloDerrota = new ModoDuelo(
      jogadorFraco,
      boss,
      new EstrategiaDecisao(() => 0.1) // boss usa Golpe Pesado (38 - floor(6*0.6) = 35 dano)
    );

    const acoesBoss = dueloDerrota.executarTurnoInimigos();
    assertEqual(acoesBoss.length, 1);
    assertEqual(jogadorFraco.vida, 0);
    assertEqual(acoesBoss[0].finalizado, true);
    assertEqual(acoesBoss[0].vencedor, "INIMIGOS");
    assertEqual(dueloDerrota.finalizado, true);
    assertEqual(dueloDerrota.vencedor, "INIMIGOS");

    assertThrows(
      () => dueloDerrota.executarAcaoJogador("ATAQUE_BASICO", boss),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError ao agir após derrota do jogador"
    );
  }
);

// Teste 22: ControladorMovimentoDungeon - centro inicial, movimentação nas 4 direções e centralizar()
registrarTeste(
  "22. Dungeon: ControladorMovimentoDungeon inicia centralizado, move nas 4 direções e restaura centro com centralizar()",
  () => {
    const controlador = new ControladorMovimentoDungeon(560, 28, 200);
    const centroEsperado = (560 - 28) / 2; // 266

    assertEqual(controlador.tamanhoSala, 560);
    assertEqual(controlador.tamanhoJogador, 28);
    assertEqual(controlador.velocidadePxPorSeg, 200);
    assertEqual(controlador.posicao.x, centroEsperado, "X inicial centralizado");
    assertEqual(controlador.posicao.y, centroEsperado, "Y inicial centralizado");

    // Direita (+X) por 0.05s -> +10px
    const posDir = controlador.mover(1, 0, 0.05);
    assertEqual(posDir.x, 276, "movimento para direita");
    assertEqual(posDir.y, 266, "Y inalterado ao mover para direita");

    // Esquerda (-X) por 0.05s -> -10px (volta a 266)
    const posEsq = controlador.mover(-1, 0, 0.05);
    assertEqual(posEsq.x, 266, "movimento para esquerda");
    assertEqual(posEsq.y, 266, "Y inalterado ao mover para esquerda");

    // Baixo (+Y) por 0.05s -> +10px
    const posBaixo = controlador.mover(0, 1, 0.05);
    assertEqual(posBaixo.x, 266, "X inalterado ao mover para baixo");
    assertEqual(posBaixo.y, 276, "movimento para baixo");

    // Cima (-Y) por 0.025s -> -5px
    const posCima = controlador.mover(0, -1, 0.025);
    assertEqual(posCima.x, 266, "X inalterado ao mover para cima");
    assertEqual(posCima.y, 271, "movimento para cima");

    // Sem entrada ou delta 0 mantém posição atual
    const posParado = controlador.mover(0, 0, 0.05);
    assertEqual(posParado.x, 266);
    assertEqual(posParado.y, 271);

    // centralizar() restaura para o centro exato
    controlador.mover(1, 0, 0.05);
    const posCentralizada = controlador.centralizar();
    assertEqual(posCentralizada.x, centroEsperado, "X restaurado ao centro");
    assertEqual(posCentralizada.y, centroEsperado, "Y restaurado ao centro");
    assertEqual(controlador.posicao.x, centroEsperado);
    assertEqual(controlador.posicao.y, centroEsperado);
  }
);

// Teste 23: ControladorMovimentoDungeon - normalização diagonal (1 / Math.SQRT2)
registrarTeste(
  "23. Dungeon: ControladorMovimentoDungeon normaliza deslocamento diagonal mantendo velocidade constante",
  () => {
    const controlador = new ControladorMovimentoDungeon(560, 28, 200);
    const centro = new Coordenada(266, 266);
    const delta = 0.05; // deslocamento linear esperado = 200 * 0.05 = 10px
    const passoDiagonal = (200 * delta) / Math.SQRT2;

    const posDiag = controlador.mover(1, -1, delta);
    assertClose(posDiag.x, centro.x + passoDiagonal, 1e-9, "deslocamento X diagonal");
    assertClose(posDiag.y, centro.y - passoDiagonal, 1e-9, "deslocamento Y diagonal");

    // Distância euclidiana total percorrida deve ser igual à velocidade * delta (10px)
    const distanciaTotal = centro.calcularDistancia(posDiag);
    assertClose(
      distanciaTotal,
      200 * delta,
      1e-9,
      "módulo do vetor de deslocamento diagonal deve permanecer constante"
    );
  }
);

// Teste 24: ControladorMovimentoDungeon - colisão com as 4 paredes
registrarTeste(
  "24. Dungeon: ControladorMovimentoDungeon respeita estritamente os limites das 4 paredes",
  () => {
    const tamanhoSala = 100;
    const tamanhoJogador = 20;
    const limiteMaximo = tamanhoSala - tamanhoJogador; // 80
    const controlador = new ControladorMovimentoDungeon(tamanhoSala, tamanhoJogador, 1000);

    // Move repetidamente para esquerda e cima até encostar em (0, 0)
    for (let i = 0; i < 10; i += 1) {
      controlador.mover(-1, -1, 0.05);
    }
    assertEqual(controlador.posicao.x, 0, "limite parede esquerda (>= 0)");
    assertEqual(controlador.posicao.y, 0, "limite parede superior (>= 0)");

    // Tenta ultrapassar parede esquerda e superior novamente
    controlador.mover(-1, 0, 0.05);
    assertEqual(controlador.posicao.x, 0);
    controlador.mover(0, -1, 0.05);
    assertEqual(controlador.posicao.y, 0);

    // Move repetidamente para direita e baixo até encostar em (80, 80)
    for (let i = 0; i < 10; i += 1) {
      controlador.mover(1, 1, 0.05);
    }
    assertEqual(controlador.posicao.x, limiteMaximo, "limite parede direita (<= 80)");
    assertEqual(controlador.posicao.y, limiteMaximo, "limite parede inferior (<= 80)");

    // Tenta ultrapassar parede direita e inferior novamente
    controlador.mover(1, 0, 0.05);
    assertEqual(controlador.posicao.x, limiteMaximo);
    controlador.mover(0, 1, 0.05);
    assertEqual(controlador.posicao.y, limiteMaximo);
  }
);

// Teste 25: ControladorMovimentoDungeon - validação de dimensões, velocidade e parâmetros inválidos
registrarTeste(
  "25. Dungeon: ControladorMovimentoDungeon lança BatalhaInvalidaError para dimensões, velocidade ou parâmetros inválidos",
  () => {
    assertThrows(
      () => new ControladorMovimentoDungeon(0, 28, 220),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError para tamanhoSala <= 0"
    );
    assertThrows(
      () => new ControladorMovimentoDungeon(Number.NaN, 28, 220),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError para tamanhoSala NaN"
    );
    assertThrows(
      () => new ControladorMovimentoDungeon(560, 0, 220),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError para tamanhoJogador <= 0"
    );
    assertThrows(
      () => new ControladorMovimentoDungeon(100, 120, 220),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError para tamanhoJogador > tamanhoSala"
    );
    assertThrows(
      () => new ControladorMovimentoDungeon(560, 28, 0),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError para velocidade <= 0"
    );
    assertThrows(
      () => new ControladorMovimentoDungeon(560, 28, Number.POSITIVE_INFINITY),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError para velocidade Infinity"
    );

    const controlador = new ControladorMovimentoDungeon();
    assertThrows(
      () => controlador.mover(Number.NaN, 0, 0.016),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError para eixoX NaN"
    );
    assertThrows(
      () => controlador.mover(1, Number.POSITIVE_INFINITY, 0.016),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError para eixoY Infinity"
    );
    assertThrows(
      () => controlador.mover(1, 0, Number.NaN),
      (erro) => erro instanceof BatalhaInvalidaError,
      "BatalhaInvalidaError para deltaSegundos NaN"
    );
  }
);

function executarSuiteDeTestes(): void {
  const resultados: ResultadoTeste[] = [];

  for (const teste of testesRegistrados) {
    try {
      teste.fn();
      resultados.push({ nome: teste.nome, passou: true });
      console.log(`[PASS] ${teste.nome}`);
    } catch (erro: unknown) {
      resultados.push({ nome: teste.nome, passou: false, erro });
      console.error(`[FAIL] ${teste.nome}`);
      console.error(erro);
    }
  }

  const total = resultados.length;
  const aprovados = resultados.filter((r) => r.passou).length;
  const reprovados = total - aprovados;

  console.log(`\nResumo: ${aprovados}/${total} testes aprovados.`);

  if (reprovados > 0) {
    throw new Error(`${reprovados} teste(s) falharam na suíte Arena de Batalha 2.0.`);
  }
}

executarSuiteDeTestes();
