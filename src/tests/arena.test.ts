import {
  BatalhaInvalidaError,
  EnergiaInsuficienteError,
  JogadorDerrotadoError,
} from "../domain/errors/index.js";
import {
  Arqueiro,
  Clerigo,
  Guerreiro,
  Mago,
  Paladino,
} from "../domain/models/index.js";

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

// Teste 1: Criação e getters das 5 classes de personagem
registrarTeste(
  "01. Criação e getters das 5 classes (Guerreiro, Mago, Arqueiro, Paladino, Clérigo)",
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
    assertEqual(guerreiro.ataque, 24);
    assertEqual(guerreiro.defesa, 16);
    assertEqual(guerreiro.energia, 40);
    assertEqual(guerreiro.nomeHabilidadeEspecial, "Golpe Pesado");
    assertEqual(guerreiro.custoHabilidadeEspecial, 15);
    assertEqual(guerreiro.estaVivo(), true);

    assertEqual(mago.classe, "Mago");
    assertEqual(mago.vidaMaxima, 90);
    assertEqual(mago.ataque, 30);
    assertEqual(mago.defesa, 6);
    assertEqual(mago.energia, 100);
    assertEqual(mago.nomeHabilidadeEspecial, "Bola de Fogo");
    assertEqual(mago.custoHabilidadeEspecial, 25);

    assertEqual(arqueiro.classe, "Arqueiro");
    assertEqual(arqueiro.vidaMaxima, 110);
    assertEqual(arqueiro.ataque, 26);
    assertEqual(arqueiro.defesa, 10);
    assertEqual(arqueiro.energia, 60);
    assertEqual(arqueiro.chanceCritico, 0.4);
    assertEqual(arqueiro.nomeHabilidadeEspecial, "Tiro Certeiro");
    assertEqual(arqueiro.custoHabilidadeEspecial, 20);

    assertEqual(paladino.classe, "Paladino");
    assertEqual(paladino.vidaMaxima, 160);
    assertEqual(paladino.ataque, 18);
    assertEqual(paladino.defesa, 20);
    assertEqual(paladino.energia, 70);
    assertEqual(paladino.escudoDivinoAtivo, false);
    assertEqual(paladino.nomeHabilidadeEspecial, "Escudo Divino");
    assertEqual(paladino.custoHabilidadeEspecial, 20);

    assertEqual(clerigo.classe, "Clérigo");
    assertEqual(clerigo.vidaMaxima, 120);
    assertEqual(clerigo.ataque, 14);
    assertEqual(clerigo.defesa, 12);
    assertEqual(clerigo.energia, 90);
    assertEqual(clerigo.nomeHabilidadeEspecial, "Cura Sagrada");
    assertEqual(clerigo.custoHabilidadeEspecial, 20);
  }
);

// Teste 2: Guerreiro - Golpe Pesado com dano ampliado e penetração de 70% da defesa
registrarTeste(
  "02. Guerreiro: Golpe Pesado causa dano ampliado ignorando 70% da defesa",
  () => {
    const guerreiro = new Guerreiro();
    const alvo = new Guerreiro("Alvo Blindado", "alvo-1");

    // Ataque básico: 24 - floor(16 * 0.5) = 16
    const danoBasico = guerreiro.atacar(alvo);
    assertEqual(danoBasico, 16, "dano básico do Guerreiro");
    assertEqual(alvo.vida, 134);

    // Golpe Pesado: round(24 * 1.5) - floor(16 * 0.3) = 36 - 4 = 32; energia 40 -> 25
    const danoEspecial = guerreiro.usarHabilidadeEspecial(alvo);
    assertEqual(danoEspecial, 32, "dano do Golpe Pesado");
    assertEqual(alvo.vida, 102);
    assertEqual(guerreiro.energia, 25);
  }
);

// Teste 3: Mago - ataque básico regenera energia (+5) e Bola de Fogo ignora defesa física
registrarTeste(
  "03. Mago: ataque básico regenera +5 de energia e Bola de Fogo ignora defesa física",
  () => {
    const mago = new Mago();
    const alvo = new Guerreiro("Alvo", "alvo-m");

    // Ataque básico: 30 - floor(16 * 0.5) = 22; energia 100 -> 105
    const danoBasico = mago.atacar(alvo);
    assertEqual(danoBasico, 22, "dano básico do Mago");
    assertEqual(mago.energia, 105);
    assertEqual(alvo.vida, 128);

    // Bola de Fogo: custo 25 (energia 105 -> 80), dano = round(30 * 1.6) = 48 ignorando defesa
    const danoMagico = mago.usarHabilidadeEspecial(alvo);
    assertEqual(danoMagico, 48, "dano da Bola de Fogo");
    assertEqual(mago.energia, 80);
    assertEqual(alvo.vida, 80);
  }
);

// Teste 4: Arqueiro - Tiro Certeiro determinístico (crítico 2x e não-crítico 1.25x)
registrarTeste(
  "04. Arqueiro: Tiro Certeiro aplica crítico (2x) e não-crítico (1.25x) deterministicamente",
  () => {
    const alvo1 = new Guerreiro("Alvo 1", "a1");
    const alvo2 = new Guerreiro("Alvo 2", "a2");

    // danoBase contra defesa 16 = 26 - floor(16 * 0.4) = 26 - 6 = 20
    const arqueiroCritico = new Arqueiro("Robin", "arq-crit", 0.4, () => 0.1);
    const danoCritico = arqueiroCritico.usarHabilidadeEspecial(alvo1);
    assertEqual(danoCritico, 40, "Tiro Certeiro crítico");
    assertEqual(alvo1.vida, 110);
    assertEqual(arqueiroCritico.energia, 40);

    const arqueiroNormal = new Arqueiro("Robin", "arq-norm", 0.4, () => 0.9);
    const danoNormal = arqueiroNormal.usarHabilidadeEspecial(alvo2);
    assertEqual(danoNormal, 25, "Tiro Certeiro normal");
    assertEqual(alvo2.vida, 125);
    assertEqual(arqueiroNormal.energia, 40);
  }
);

// Teste 5: Paladino - mitigação passiva (20%) e Escudo Divino (50% no próximo golpe + cura 20)
registrarTeste(
  "05. Paladino: redução passiva de 20% e Escudo Divino (50% no próximo golpe + cura de 20)",
  () => {
    const paladino = new Paladino();

    // Dano passivo sem escudo: 100 * 0.8 = 80 (vida 160 -> 80)
    const danoPassivo = paladino.receberDano(100);
    assertEqual(danoPassivo, 80, "redução passiva de 20%");
    assertEqual(paladino.vida, 80);
    assertEqual(paladino.escudoDivinoAtivo, false);

    // Ativa Escudo Divino em si mesmo: energia 70 -> 50, cura 20 (vida 80 -> 100), escudo ativo
    const cura = paladino.usarHabilidadeEspecial(paladino);
    assertEqual(cura, 20, "cura do Escudo Divino");
    assertEqual(paladino.vida, 100);
    assertEqual(paladino.energia, 50);
    assertEqual(paladino.escudoDivinoAtivo, true);

    // Próximo golpe tem redução de 50%: 60 * 0.5 = 30 (vida 100 -> 70), e desativa escudo
    const danoComEscudo = paladino.receberDano(60);
    assertEqual(danoComEscudo, 30, "redução de 50% com Escudo Divino");
    assertEqual(paladino.vida, 70);
    assertEqual(paladino.escudoDivinoAtivo, false);

    // Golpe subsequente volta à mitigação passiva de 20%: 50 * 0.8 = 40 (vida 70 -> 30)
    const danoPosEscudo = paladino.receberDano(50);
    assertEqual(danoPosEscudo, 40, "retorno à redução passiva de 20%");
    assertEqual(paladino.vida, 30);
  }
);

// Teste 6: Clérigo - Cura Sagrada restaura vida própria e de aliado
registrarTeste(
  "06. Clérigo: Cura Sagrada restaura vida de aliado e própria",
  () => {
    const clerigo = new Clerigo();
    const aliado = new Guerreiro("Aliado", "aliado-1");

    aliado.receberDano(50); // vida 150 -> 100
    const curaAliado = clerigo.usarHabilidadeEspecial(aliado);
    assertEqual(curaAliado, 35, "cura em aliado");
    assertEqual(aliado.vida, 135);
    assertEqual(clerigo.energia, 70);

    clerigo.receberDano(40); // vida 120 -> 80
    const curaPropria = clerigo.usarHabilidadeEspecial(clerigo);
    assertEqual(curaPropria, 35, "cura própria");
    assertEqual(clerigo.vida, 115);
    assertEqual(clerigo.energia, 50);
  }
);

// Teste 7: Casos de borda - vida nunca < 0 e nunca > vidaMaxima
registrarTeste(
  "07. Casos de borda: vida respeita limite mínimo 0 e máximo vidaMaxima",
  () => {
    const mago = new Mago();
    const clerigo = new Clerigo();

    // Cura com vida parcialmente reduzida (90 - 10 = 80; cura de 35 só deve restaurar 10)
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

    // Guerreiro tem 40 de energia e Golpe Pesado custa 15 -> 2 usos (40->25->10), 3º uso falha
    guerreiro.usarHabilidadeEspecial(new Paladino());
    guerreiro.usarHabilidadeEspecial(new Paladino());
    assertEqual(guerreiro.energia, 10);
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
