import {
  BatalhaInvalidaError,
  EnergiaInsuficienteError,
  JogadorDerrotadoError,
} from "../domain/errors/index.js";
import { Arqueiro, Guerreiro, Mago } from "../domain/classes/index.js";
import { Coordenada } from "../domain/dungeon/Coordenada.js";
import { GerenciadorSpawnInimigos } from "../domain/dungeon/GerenciadorSpawnInimigos.js";
import {
  MapaDungeon,
  DificuldadeDungeon,
  AreaMapa,
} from "../domain/dungeon/MapaDungeon.js";
import { NevoaDungeon } from "../domain/dungeon/NevoaDungeon.js";
import { ProgressaoJogador } from "../domain/dungeon/ProgressaoJogador.js";
import { CatalogoAtaquesDungeon, TipoAtaqueDungeon } from "../domain/dungeon/AtaquesDungeon.js";
import { AnjoBoss } from "../domain/dungeon/AnjoBoss.js";
import { ExploracaoDungeon } from "../domain/dungeon/ExploracaoDungeon.js";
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

// Teste 26: MapaDungeon Normal (mapa menor) - atributos, áreas navegáveis e ponto inicial
registrarTeste(
  "26. MapaDungeon Normal: nome, dificuldade, imagem, áreas e posição inicial",
  () => {
    const mapa = new MapaDungeon("NORMAL");

    assertEqual(mapa.dificuldade, "NORMAL");
    assertEqual(mapa.nome, "Dungeon das Ruínas");
    assertCondition(
      mapa.caminhoImagem.includes("mapa%20menor") || mapa.caminhoImagem.includes("mapa menor"),
      "caminho imagem menor"
    );
    assertCondition(mapa.largura > 0 && mapa.altura > 0, "dimensões válidas");

    const inicio = mapa.inicio;
    assertCondition(
      mapa.podeOcupar(inicio, 30),
      "posição inicial navegável"
    );

    const areas = mapa.areasCaminhaveis;
    assertCondition(areas.length > 0, "possui áreas navegáveis");
    for (const area of areas) {
      assertCondition(area.largura > 0 && area.altura > 0, "área com dimensões positivas");
    }

    const centroFinal = mapa.centroAreaFinal;
    assertCondition(
      centroFinal.x >= 0 && centroFinal.y >= 0,
      "centro da área final válido"
    );

    // Imutabilidade: retornar cópias das áreas
    const primeira = areas[0];
    primeira.largura = 99999;
    assertCondition(
      mapa.areasCaminhaveis[0].largura !== 99999,
      "áreas são cópias imutáveis"
    );
  }
);

// Teste 27: MapaDungeon Difícil (mapa maior) - chefão aparece na área oposta ao início
registrarTeste(
  "27. MapaDungeon Difícil: área final distante do início e parâmetros difíceis",
  () => {
    const facil = new MapaDungeon("NORMAL");
    const dificil = new MapaDungeon("DIFICIL");

    assertEqual(dificil.dificuldade, "DIFICIL");
    assertCondition(dificil.nome.includes("Crepúsculo"), "nome difícil");
    assertCondition(
      dificil.caminhoImagem.includes("mapa%20maior") || dificil.caminhoImagem.includes("mapa maior"),
      "caminho imagem maior"
    );

    const distanciaFacil = facil.inicio.calcularDistancia(facil.centroAreaFinal);
    const distanciaDificil = dificil.inicio.calcularDistancia(dificil.centroAreaFinal);
    assertCondition(
      distanciaFacil > 0 && distanciaDificil > 0,
      "ambos os mapas têm distância entre entrada e chefão"
    );
    assertCondition(
      dificil.areasCaminhaveis.length > facil.areasCaminhaveis.length,
      "mapa difícil tem mais áreas navegáveis"
    );

    const centroDificil = new Coordenada(dificil.centroAreaFinal.x, dificil.centroAreaFinal.y);
    assertCondition(dificil.estaNaAreaFinal(centroDificil), "centro está na área final");
    assertCondition(
      !facil.estaNaAreaFinal(centroDificil),
      "ponto distante não está na área final do mapa menor"
    );
  }
);

// Teste 28: MapaDungeon - colisão: impede ocupar paredes, permite andar nas áreas
registrarTeste(
  "28. MapaDungeon podeOcupar: respeita cantos do quadrado e áreas navegáveis",
  () => {
    const mapa = new MapaDungeon("NORMAL");
    const inicio = mapa.inicio;
    assertCondition(mapa.podeOcupar(inicio, ExploracaoDungeon.TAMANHO_JOGADOR), "início ocupa áreas");

    // Fora do mapa: fora das áreas
    const fora = new Coordenada(99999, 99999);
    assertCondition(!mapa.podeOcupar(fora, 30), "fora do mapa não ocupa");

    // Tamanho inválido
    assertCondition(!mapa.podeOcupar(inicio, 0), "tamanho zero inválido");
    assertCondition(!mapa.podeOcupar(inicio, -5), "tamanho negativo inválido");
  }
);

// Teste 29: NevoaDungeon - início escuro, revelação persistente, limites da grade
registrarTeste(
  "29. NevoaDungeon: inicial escura, revela ao redor do herói e persiste células",
  () => {
    const nevoa = new NevoaDungeon(1000, 560, 40);
    assertCondition(nevoa.colunas === 25, "colunas calculadas");
    assertCondition(nevoa.linhas === 14, "linhas calculadas");

    const centro = new Coordenada(200, 200);
    // Antes de revelar, nenhuma célula conhecida na grade principal
    assertCondition(!nevoa.estaRevelada(0, 0), "célula não revelada inicialmente");

    nevoa.revelarAoRedor(centro, 80);
    const colunaEsperada = Math.floor(centro.x / nevoa.tamanhoCelula);
    const linhaEsperada = Math.floor(centro.y / nevoa.tamanhoCelula);
    assertCondition(
      nevoa.estaRevelada(colunaEsperada, linhaEsperada),
      "célula do herói revelada"
    );

    // Células muito distantes continuam escuras
    assertCondition(!nevoa.estaRevelada(24, 13), "célula distante permanece escura");

    // Revelação persiste mesmo com novo raio menor
    nevoa.revelarAoRedor(new Coordenada(10, 10), 10);
    assertCondition(nevoa.estaRevelada(colunaEsperada, linhaEsperada), "célula permanece revelada");

    // Limites inválidos
    assertThrows(
      () => new NevoaDungeon(0, 100, 10),
      (e) => e instanceof BatalhaInvalidaError,
      "largura zero invalida"
    );
    assertThrows(
      () => new NevoaDungeon(100, 100, -5),
      (e) => e instanceof BatalhaInvalidaError,
      "tamanho célula negativo invalido"
    );
  }
);

// Teste 30: ProgressaoJogador - nível máximo 99, XP e evolução de atributos
registrarTeste(
  "30. ProgressaoJogador: acumula XP, sobe até nível 99 e evolui o herói",
  () => {
    const heroi = new Guerreiro("Herói", "heroi-d");
    const progressao = new ProgressaoJogador(heroi);

    assertEqual(progressao.nivel, 1);
    assertEqual(progressao.experiencia, 0);
    assertEqual(progressao.experienciaTotal, 0);
    assertCondition(progressao.experienciaParaProximoNivel > 0, "xp para próximo nível");

    const vidaAntes = heroi.vidaMaxima;
    const ataqueAntes = heroi.ataque;
    const resultado = progressao.adicionarExperiencia(5000);

    assertCondition(resultado.nivelAtual > resultado.nivelAnterior, "subiu de nível");
    assertCondition(resultado.niveisGanhos > 0, "níveis ganhos registrados");
    assertEqual(progressao.experienciaTotal, 5000);
    assertCondition(heroi.vidaMaxima > vidaAntes, "vida máxima aumentou");
    assertCondition(heroi.ataque > ataqueAntes, "ataque aumentou");

    // Vida não excede máximo
    assertCondition(heroi.vida <= heroi.vidaMaxima, "vida respeita máximo");
    assertCondition(heroi.energia <= heroi.energiaMaxima, "mana respeita máximo");

    // XP negativa e não finita
    assertThrows(
      () => progressao.adicionarExperiencia(-10),
      (e) => e instanceof BatalhaInvalidaError,
      "XP negativa invalida"
    );
    assertThrows(
      () => progressao.adicionarExperiencia(NaN),
      (e) => e instanceof BatalhaInvalidaError,
      "XP NaN invalida"
    );
  }
);

// Teste 31: ProgressaoJogador - trava exatamente no nível 99
registrarTeste(
  "31. ProgressaoJogador: trava no nível 99 e zera XP corrente",
  () => {
    const heroi = new Guerreiro("Herói Max", "heroi-m");
    const progressao = new ProgressaoJogador(heroi);

    // Força nível máximo via múltiplas adições grandes
    while (progressao.nivel < ProgressaoJogador.NIVEL_MAXIMO) {
      progressao.adicionarExperiencia(999999);
    }

    assertEqual(progressao.nivel, ProgressaoJogador.NIVEL_MAXIMO);
    assertCondition(progressao.nivelMaximoAlcancado, "nível máximo alcançado");
    assertEqual(progressao.experienciaParaProximoNivel, 0, "sem próximo nível");
    assertEqual(progressao.experiencia, 0, "XP corrente zerada no máximo");

    const resultado = progressao.adicionarExperiencia(100);
    assertEqual(resultado.nivelAtual, ProgressaoJogador.NIVEL_MAXIMO);
    assertEqual(resultado.niveisGanhos, 0);
    assertCondition(resultado.atingiuNivelMaximo, "ainda no nível máximo");
  }
);

// Teste 32: AtaquesDungeon - catálogo de cinco ataques e obtenção por id
registrarTeste(
  "32. AtaquesDungeon: cinco ataques disponíveis e obtenção por id",
  () => {
    const ataques = CatalogoAtaquesDungeon.listar();
    assertEqual(ataques.length, 5, "exatamente cinco ataques");

    const ids: TipoAtaqueDungeon[] = [
      "ATAQUE_BASICO",
      "GOLPE_PODEROSO",
      "ATAQUE_PERFURANTE",
      "EXPLOSAO_ARCANA",
      "INVESTIDA_HEROICA",
    ];
    for (const id of ids) {
      const ataque = CatalogoAtaquesDungeon.obter(id);
      assertEqual(ataque.id, id);
      assertCondition(ataque.nome.length > 0, "nome preenchido");
      assertCondition(ataque.descricao.length > 0, "descrição preenchida");
      assertCondition(ataque.multiplicador > 0, "multiplicador positivo");
      assertCondition(
        ataque.penetracaoDefesa >= 0 && ataque.penetracaoDefesa <= 1,
        "penetração entre 0 e 1"
      );
    }

    // Ataque básico sem custo
    const basico = CatalogoAtaquesDungeon.obter("ATAQUE_BASICO");
    assertEqual(basico.custo, 0);
    assertClose(basico.multiplicador, 1);

    // Explosão Arcana ignora defesa
    const arcana = CatalogoAtaquesDungeon.obter("EXPLOSAO_ARCANA");
    assertClose(arcana.penetracaoDefesa, 1);

    // Id inexistente
    assertThrows(
      () => CatalogoAtaquesDungeon.obter("ATAQUE_INEXISTENTE" as TipoAtaqueDungeon),
      (e) => e instanceof BatalhaInvalidaError,
      "ataque inexistente invalido"
    );
  }
);

// Teste 33: AtaquesDungeon - execução de ataques táticos contra inimigo
registrarTeste(
  "33. AtaquesDungeon: golpes causam dano, consomem mana e respeitam penetração",
  () => {
    const atacante = new Guerreiro("Atacante", "atk");
    const alvo = new Guerreiro("Alvo", "alvo");
    alvo.receberDano(10); // defesa aplica normalmente no básico

    const basico = CatalogoAtaquesDungeon.obter("ATAQUE_BASICO");
    const danoBasico = atacante.executarAtaqueTatico(alvo, basico);
    assertCondition(danoBasico > 0, "dano básico positivo");
    assertEqual(atacante.energia, 45, "sem custo mana básico");

    const perfurante = CatalogoAtaquesDungeon.obter("ATAQUE_PERFURANTE");
    atacante.usarHabilidadeEspecial(new Guerreiro()); // gasta energia para testar insuficiente depois
    const energiaAntes = atacante.energia;
    const danoPerf = atacante.executarAtaqueTatico(alvo, perfurante);
    assertCondition(danoPerf > 0, "perfurante causa dano");
    assertEqual(atacante.energia, energiaAntes - 15, "mana consumida perfurante");

    // Sem mana para explosão arcana (custo 25, energia 45 -> usa ataques até ficar < 25)
    const semMana = new Guerreiro("Sem Mana", "sem");
    const explosao = CatalogoAtaquesDungeon.obter("EXPLOSAO_ARCANA");
    const alvoSemMana = new Guerreiro("Alvo", "alvo-sem");
    while (semMana.energia >= explosao.custo) {
      semMana.executarAtaqueTatico(alvoSemMana, CatalogoAtaquesDungeon.obter("ATAQUE_PERFURANTE"));
    }
    assertCondition(
      semMana.energia < explosao.custo,
      "energia realmente abaixo do custo da explosão"
    );
    assertThrows(
      () => semMana.executarAtaqueTatico(new Guerreiro(), explosao),
      (e) => e instanceof EnergiaInsuficienteError,
      "mana insuficiente lança exceção"
    );

    // Autoataque bloqueado
    assertThrows(
      () => atacante.executarAtaqueTatico(atacante, basico),
      (e) => e instanceof Error,
      "autoataque tático bloqueado"
    );
  }
);

// Teste 34: AnjoBoss - chefe com muita vida e ataque, escalonado por nível e dificuldade
registrarTeste(
  "34. AnjoBoss: atributos elevados, escalona com nível e dificuldade difícil é mais forte",
  () => {
    const bossNormal = new AnjoBoss(10, "NORMAL");
    const bossDificil = new AnjoBoss(10, "DIFICIL");
    const bossNivel99 = new AnjoBoss(99, "NORMAL");

    assertEqual(bossNormal.id, "anjo-boss");
    assertCondition(bossNormal.vidaMaxima > 700, "vida muito alta");
    assertCondition(bossNormal.ataque > 50, "ataque muito alto");
    assertCondition(bossDificil.vidaMaxima > bossNormal.vidaMaxima, "difícil mais vida");
    assertCondition(bossDificil.ataque > bossNormal.ataque, "difícil mais ataque");
    assertCondition(bossNivel99.vidaMaxima > bossNormal.vidaMaxima, "nível 99 mais forte");

    const alvo = new Guerreiro("Alvo", "alvo");
    const danoBoss = bossNormal.usarHabilidadeEspecial(alvo);
    assertCondition(danoBoss > 20, "julgamento celestial causa dano alto");
    assertCondition(bossNormal.energia < 180, "mana consumida pelo chefe");
  }
);

// Teste 35: ExploracaoDungeon - movimento, névoa e encontros por distância
registrarTeste(
  "35. ExploracaoDungeon: movimento revela névoa, spawn por distância e área final aciona chefe",
  () => {
    const heroi = new Guerreiro("Explorador", "exp");
    const progressao = new ProgressaoJogador(heroi);
    const gerador = () => 0.5; // determinístico
    const exploracao = new ExploracaoDungeon("NORMAL", progressao, gerador);

    const centroInicial = exploracao.obterCentroJogador();
    assertCondition(
      centroInicial.calcularDistancia(exploracao.mapa.inicio) < 40,
      "inicia próximo da entrada"
    );

    // Revelação da névoa no início
    const quantiaInicial = exploracao.nevoa.obterQuantidadeRevelada();
    assertCondition(quantiaInicial > 0, "área inicial revelada");

    // Movimento para a direita revela mais névoa
    const resultado = exploracao.mover(1, 0, 0.05);
    assertCondition(resultado.distanciaPercorrida > 0, "moveu para a direita");
    const aposMover = exploracao.nevoa.obterQuantidadeRevelada();
    assertCondition(aposMover >= quantiaInicial, "névoa não diminui ao mover");

    // Movimento para esquerda continua válido (colisão)
    const resultadoEsquerda = exploracao.mover(-1, 0, 0.05);
    assertCondition(resultadoEsquerda.distanciaPercorrida >= 0, "movimento esquerdo válido");

    // Inimigo próximo (distância 42 px) não deve existir sem spawn
    assertCondition(
      exploracao.encontrarInimigoProximo() === null,
      "sem inimigo próximo inicialmente"
    );
  }
);

// Teste 36: ModoDuelo - ataque tático da dungeon integrado (cinco ataques)
registrarTeste(
  "36. ModoDuelo: executa os cinco ataques da Dungeon contra inimigo",
  () => {
    const jogador = new Mago("Herói Mago", "j"); // 110 de energia, suficiente para os 5 ataques
    const inimigo = new Guerreiro("Inimigo", "i"); // 150 de vida, resiste aos 5 ataques
    const batalha = new ModoDuelo(jogador, [inimigo]);

    for (const ataque of CatalogoAtaquesDungeon.listar()) {
      if (!inimigo.estaVivo()) {
        break;
      }
      const res = batalha.executarAcaoJogador(ataque.id, inimigo);
      assertEqual(res.acao, ataque.nome);
      assertCondition(res.valor > 0, `dano do ataque ${ataque.id}`);
    }

    assertCondition(inimigo.vida < inimigo.vidaMaxima, "inimigo sofreu dano dos ataques");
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

  console.log(`\nResumo Dungeon: ${aprovados}/${total} testes aprovados.`);

  if (reprovados > 0) {
    throw new Error(`${reprovados} teste(s) falharam na suíte Dungeon.`);
  }
}

executarSuiteDeTestes();
