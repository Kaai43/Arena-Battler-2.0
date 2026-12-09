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
} from "../domain/classes/index.js";
import { Personagem } from "../domain/base/Personagem.js";
import { EstrategiaDecisao } from "../domain/ai/EstrategiaDecisao.js";
import { Coordenada } from "../domain/dungeon/Coordenada.js";
import { GerenciadorSpawnInimigos } from "../domain/dungeon/GerenciadorSpawnInimigos.js";
import {
  MapaDungeon,
  DificuldadeDungeon,
} from "../domain/dungeon/MapaDungeon.js";
import { NevoaDungeon } from "../domain/dungeon/NevoaDungeon.js";
import { ProgressaoJogador } from "../domain/dungeon/ProgressaoJogador.js";
import { CatalogoAtaquesDungeon, TipoAtaqueDungeon } from "../domain/dungeon/AtaquesDungeon.js";
import { AnjoBoss } from "../domain/dungeon/AnjoBoss.js";
import { ExploracaoDungeon } from "../domain/dungeon/ExploracaoDungeon.js";
import { FabricaInimigosDungeon } from "../domain/dungeon/FabricaInimigosDungeon.js";
import { LojaDungeon } from "../domain/dungeon/LojaDungeon.js";
import { ModoDuelo } from "../domain/modes/ModoDuelo.js";
import { ModoDueloPvP } from "../domain/modes/ModoDueloPvP.js";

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

    // Força nível máximo via múltiplas adições grandes (visitando a loja quando liberar)
    while (progressao.nivel < ProgressaoJogador.NIVEL_MAXIMO) {
      if (progressao.lojaDisponivel) {
        progressao.marcarLojaVisitada();
      }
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

// Teste 32: AtaquesDungeon - catálogo de seis ataques progressivos e obtenção por id
registrarTeste(
  "32. AtaquesDungeon: seis ataques progressivos disponíveis e obtenção por id",
  () => {
    const ataques = CatalogoAtaquesDungeon.listar();
    assertEqual(ataques.length, 6, "exatamente seis ataques");

    const ids: TipoAtaqueDungeon[] = [
      "ATAQUE_BASICO",
      "GOLPE_PODEROSO",
      "ATAQUE_PERFURANTE",
      "INVESTIDA_HEROICA",
      "EXPLOSAO_ARCANA",
      "GOLPE_LENDARIO",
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

// Teste 34: AnjoBoss - chefe no nível 50 (Normal) e nível 99 (Difícil)
registrarTeste(
  "34. AnjoBoss: nível 50 no Normal, nível 99 no Difícil e atributos elevados",
  () => {
    const bossNormal = new AnjoBoss("NORMAL");
    const bossDificil = new AnjoBoss("DIFICIL");

    assertEqual(bossNormal.id, "anjo-boss");
    assertEqual(bossNormal.nivel, 50);
    assertEqual(bossDificil.nivel, 99);
    assertCondition(bossNormal.vidaMaxima > 700, "vida muito alta");
    assertCondition(bossNormal.ataque > 50, "ataque muito alto");
    assertCondition(bossDificil.vidaMaxima > bossNormal.vidaMaxima, "difícil mais vida");
    assertCondition(bossDificil.ataque > bossNormal.ataque, "difícil mais ataque");

    const alvo = new Guerreiro("Alvo", "alvo");
    const danoBoss = bossNormal.usarHabilidadeEspecial(alvo);
    assertCondition(danoBoss > 20, "julgamento celestial causa dano alto");
    assertCondition(bossNormal.energia < 190, "mana consumida pelo chefe");
  }
);

// Teste 35: ExploracaoDungeon - encontros surpresa sem inimigos visíveis no mapa e chefe na área final
registrarTeste(
  "35. ExploracaoDungeon: movimento revela névoa, gera encontro surpresa oculto e aciona chefe na área final",
  () => {
    const heroi = new Guerreiro("Explorador", "exp");
    const progressao = new ProgressaoJogador(heroi);
    const exploracao = new ExploracaoDungeon("NORMAL", progressao, () => 0.1);

    const centroInicial = exploracao.obterCentroJogador();
    assertCondition(
      centroInicial.calcularDistancia(exploracao.mapa.inicio) < 40,
      "inicia próximo da entrada"
    );

    const quantiaInicial = exploracao.nevoa.obterQuantidadeRevelada();
    assertCondition(quantiaInicial > 0, "área inicial revelada");

    // Caminha por posições válidas acumulando distância até disparar encontroSurpresa (sem spawn visível no mapa)
    let encontroGerado: Personagem | null = null;
    const direcoes: Array<[number, number]> = [
      [0, -1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ];
    for (let passo = 0; passo < 60 && !encontroGerado; passo += 1) {
      for (const [dx, dy] of direcoes) {
        const res = exploracao.mover(dx, dy, 0.05);
        assertEqual(res.novoSpawn, null, "não deve criar spawn visível no mapa");
        assertEqual(
          exploracao.inimigosAtivos.length,
          0,
          "inimigosAtivos deve permanecer vazio no modelo de encontro surpresa"
        );
        if (res.encontroSurpresa) {
          encontroGerado = res.encontroSurpresa;
          break;
        }
      }
    }

    assertCondition(encontroGerado !== null, "deve disparar encontroSurpresa ao caminhar");
    assertCondition(encontroGerado instanceof Personagem, "encontroSurpresa é instância de Personagem");
    assertCondition(encontroGerado!.estaVivo(), "inimigo do encontro surpresa inicia vivo");
    assertCondition(
      exploracao.nevoa.obterQuantidadeRevelada() >= quantiaInicial,
      "névoa não diminui ao mover"
    );

    // Verifica que navegar até a área final aciona o chefe
    const exploracaoChefe = new ExploracaoDungeon(
      "NORMAL",
      new ProgressaoJogador(new Guerreiro("Desafiante", "exp-boss")),
      () => 0.99 // evita encontros aleatórios no trajeto
    );
    const mapa = exploracaoChefe.mapa;
    const passo = 10;
    const chave = (x: number, y: number) => `${Math.round(x / passo)},${Math.round(y / passo)}`;
    const inicioSnap = new Coordenada(
      Math.round(mapa.inicio.x / passo) * passo,
      Math.round(mapa.inicio.y / passo) * passo
    );
    const pontoPartida = mapa.podeOcupar(mapa.inicio, ExploracaoDungeon.TAMANHO_JOGADOR)
      ? mapa.inicio
      : inicioSnap;
    const fila: Array<{ x: number; y: number }> = [{ x: pontoPartida.x, y: pontoPartida.y }];
    const visitados = new Set<string>([chave(pontoPartida.x, pontoPartida.y)]);
    const pai = new Map<string, { x: number; y: number; px: number; py: number }>();
    let destinoFinal: { x: number; y: number } | null = null;

    while (fila.length > 0) {
      const atual = fila.shift()!;
      const centro = new Coordenada(
        atual.x + ExploracaoDungeon.TAMANHO_JOGADOR / 2,
        atual.y + ExploracaoDungeon.TAMANHO_JOGADOR / 2
      );
      if (mapa.estaNaAreaFinal(centro)) {
        destinoFinal = atual;
        break;
      }
      for (const [dx, dy] of [
        [passo, 0],
        [-passo, 0],
        [0, passo],
        [0, -passo],
      ]) {
        const nx = atual.x + dx;
        const ny = atual.y + dy;
        const k = chave(nx, ny);
        if (visitados.has(k)) continue;
        if (!mapa.podeOcupar(new Coordenada(nx, ny), ExploracaoDungeon.TAMANHO_JOGADOR)) {
          continue;
        }
        visitados.add(k);
        pai.set(k, { x: nx, y: ny, px: atual.x, py: atual.y });
        fila.push({ x: nx, y: ny });
      }
    }

    assertCondition(destinoFinal !== null, "caminho até a área final deve existir no mapa NORMAL");
    const caminho: Array<{ x: number; y: number }> = [];
    let cursor = destinoFinal!;
    while (chave(cursor.x, cursor.y) !== chave(pontoPartida.x, pontoPartida.y)) {
      caminho.push(cursor);
      const info = pai.get(chave(cursor.x, cursor.y))!;
      cursor = { x: info.px, y: info.py };
    }
    caminho.reverse();

    let bossAcionado = false;
    for (const alvo of caminho) {
      for (let sub = 0; sub < 5; sub += 1) {
        const pos = exploracaoChefe.movimento.posicao;
        const dx = alvo.x - pos.x;
        const dy = alvo.y - pos.y;
        if (Math.hypot(dx, dy) < 2) break;
        const res = exploracaoChefe.mover(
          Math.abs(dx) > 1 ? Math.sign(dx) : 0,
          Math.abs(dy) > 1 ? Math.sign(dy) : 0,
          0.05
        );
        if (res.bossAcionado) {
          bossAcionado = true;
          break;
        }
      }
      if (bossAcionado) break;
    }

    assertCondition(bossAcionado, "chegada à área final deve acionar bossAcionado = true");
  }
);

// Teste 36: ModoDuelo - ataque tático da dungeon integrado (seis ataques)
registrarTeste(
  "36. ModoDuelo: executa os seis ataques da Dungeon contra inimigo",
  () => {
    const jogador = new Mago("Herói Mago", "j");
    const inimigo = new Paladino("Inimigo", "i");
    inimigo.aprimorarAtributos({ vidaMaxima: 500, ataque: 0, defesa: 0, energiaMaxima: 0 });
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

// Teste 37: MapaDungeon (NORMAL e DIFICIL) - conectividade inicio->chefe, paredes e fora do mapa bloqueados
registrarTeste(
  "37. MapaDungeon NORMAL e DIFICIL: podeOcupar(inicio, 24) conectado à área final, paredes e fora do mapa bloqueados",
  () => {
    const dificuldades: DificuldadeDungeon[] = ["NORMAL", "DIFICIL"];

    for (const dif of dificuldades) {
      const mapa = new MapaDungeon(dif);
      assertCondition(
        mapa.podeOcupar(mapa.inicio, ExploracaoDungeon.TAMANHO_JOGADOR),
        `${dif}: podeOcupar(inicio, 24) deve ser true`
      );

      // Fora do mapa bloqueado em todos os lados
      assertCondition(!mapa.podeOcupar(new Coordenada(-10, 100), 24), `${dif}: x negativo bloqueado`);
      assertCondition(!mapa.podeOcupar(new Coordenada(100, -10), 24), `${dif}: y negativo bloqueado`);
      assertCondition(
        !mapa.podeOcupar(new Coordenada(mapa.largura + 5, 100), 24),
        `${dif}: x além da largura bloqueado`
      );
      assertCondition(
        !mapa.podeOcupar(new Coordenada(100, mapa.altura + 5), 24),
        `${dif}: y além da altura bloqueado`
      );

      // Canto (0,0) do mapa é parede sólida
      assertCondition(!mapa.podeOcupar(new Coordenada(0, 0), 24), `${dif}: parede (0,0) bloqueada`);

      // BFS na grade de 10px garantindo que existe caminho válido de inicio até estaNaAreaFinal
      const passo = 10;
      const chave = (x: number, y: number) => `${Math.round(x / passo)},${Math.round(y / passo)}`;
      const fila: Coordenada[] = [mapa.inicio];
      const visitados = new Set<string>([chave(mapa.inicio.x, mapa.inicio.y)]);
      let alcancouAreaFinal = false;

      while (fila.length > 0) {
        const atual = fila.shift()!;
        const centro = new Coordenada(
          atual.x + ExploracaoDungeon.TAMANHO_JOGADOR / 2,
          atual.y + ExploracaoDungeon.TAMANHO_JOGADOR / 2
        );
        if (mapa.estaNaAreaFinal(centro)) {
          alcancouAreaFinal = true;
          break;
        }
        for (const [dx, dy] of [
          [passo, 0],
          [-passo, 0],
          [0, passo],
          [0, -passo],
        ]) {
          const prox = new Coordenada(atual.x + dx, atual.y + dy);
          const k = chave(prox.x, prox.y);
          if (visitados.has(k)) continue;
          if (!mapa.podeOcupar(prox, ExploracaoDungeon.TAMANHO_JOGADOR)) continue;
          visitados.add(k);
          fila.push(prox);
        }
      }

      assertCondition(
        alcancouAreaFinal,
        `${dif}: início deve estar conectado à área final do chefe por posições caminháveis`
      );
    }
  }
);

// Teste 38: CatalogoAtaquesDungeon - desbloqueio progressivo por nível e Juízo Final (Nv. 99) como maior dano
registrarTeste(
  "38. CatalogoAtaquesDungeon: desbloqueio progressivo (Nv 1 vs Nv 99) e Juízo Final como maior dano possível",
  () => {
    const nv1 = CatalogoAtaquesDungeon.listarDesbloqueados(1);
    assertEqual(nv1.length, 1, "nível 1 libera apenas Ataque Básico");
    assertEqual(nv1[0].id, "ATAQUE_BASICO");

    assertEqual(CatalogoAtaquesDungeon.listarDesbloqueados(5).length, 2);
    assertEqual(CatalogoAtaquesDungeon.listarDesbloqueados(15).length, 3);
    assertEqual(CatalogoAtaquesDungeon.listarDesbloqueados(35).length, 4);
    assertEqual(CatalogoAtaquesDungeon.listarDesbloqueados(60).length, 5);

    const nv99 = CatalogoAtaquesDungeon.listarDesbloqueados(99);
    assertEqual(nv99.length, 6, "nível 99 libera todos os 6 golpes");
    const juizoFinal = nv99[nv99.length - 1];
    assertEqual(juizoFinal.id, "GOLPE_LENDARIO");
    assertEqual(juizoFinal.nome, "Juízo Final (Nv. 99)");
    assertEqual(juizoFinal.nivelMinimo, 99);
    assertEqual(CatalogoAtaquesDungeon.proximoDesbloqueio(1)?.id, "GOLPE_PODEROSO");
    assertEqual(CatalogoAtaquesDungeon.proximoDesbloqueio(99), null);

    // Compara dano real de todos os golpes contra alvo blindado usando heróis idênticos
    const danos: Array<{ id: TipoAtaqueDungeon; dano: number }> = [];
    for (const ataque of nv99) {
      const atacante = new Guerreiro("Herói Nv99", `h-${ataque.id}`);
      atacante.aprimorarAtributos({ vidaMaxima: 300, ataque: 120, defesa: 20, energiaMaxima: 200 });
      const alvo = new Paladino("Alvo Blindado", `a-${ataque.id}`);
      alvo.aprimorarAtributos({ vidaMaxima: 5000, ataque: 10, defesa: 100, energiaMaxima: 50 });
      const dano = atacante.executarAtaqueTatico(alvo, ataque);
      danos.push({ id: ataque.id, dano });
    }

    const danoJuizo = danos.find((d) => d.id === "GOLPE_LENDARIO")!.dano;
    for (const registro of danos) {
      if (registro.id !== "GOLPE_LENDARIO") {
        assertCondition(
          danoJuizo > registro.dano,
          `Juízo Final (${danoJuizo}) deve superar ${registro.id} (${registro.dano})`
        );
      }
    }
  }
);

// Teste 39: Personagem.regenerarManaPorRodada e ModoDuelo (25% / +6, aliados automáticos, turno automático do jogador)
registrarTeste(
  "39. Regeneração de mana (25% / +6), executarTurnoAliados() e executarAcaoAutomaticaJogador() no ModoDuelo",
  () => {
    // 1) Testes diretos em Personagem.regenerarManaPorRodada
    const mago = new Mago("Merlin", "m-regen");
    mago.usarHabilidadeEspecial(new Guerreiro("Boneco", "b-1")); // 110 -> 85 (gastou 25)
    assertEqual(mago.energia, 85);

    const regenZero = mago.regenerarManaPorRodada(0);
    assertEqual(regenZero, 6, "gastou 0 -> recupera +6 de mana");
    assertEqual(mago.energia, 91);

    const regen20 = mago.regenerarManaPorRodada(20);
    assertEqual(regen20, 5, "gastou 20 -> recupera 25% = 5 de mana");
    assertEqual(mago.energia, 96);

    const regenCap = mago.regenerarManaPorRodada(100);
    assertEqual(regenCap, 14, "respeita energiaMaxima (110)");
    assertEqual(mago.energia, 110);

    assertThrows(
      () => mago.regenerarManaPorRodada(-1),
      (e) => e instanceof BatalhaInvalidaError,
      "manaGasta negativa inválida"
    );

    // 2) ModoDuelo: regeneração com 0 gasto (+6) e gasto em golpe da Dungeon (25%)
    const heroi = new Guerreiro("Thorin", "g-duelo-regen");
    heroi.aprimorarAtributos({ vidaMaxima: 100, ataque: 20, defesa: 10, energiaMaxima: 55 }); // energia 100
    const saco = new Paladino("Colosso", "p-saco");
    saco.aprimorarAtributos({ vidaMaxima: 800, ataque: 10, defesa: 10, energiaMaxima: 50 });

    const aliadoArqueiro = new Arqueiro("Lyra", "ali-arq", 0.4, () => 0.1);
    const aliadoClerigo = new Clerigo("Helena", "ali-clr");

    const duelo = new ModoDuelo(
      heroi,
      saco,
      new EstrategiaDecisao(() => 0.1),
      [aliadoArqueiro, aliadoClerigo]
    );

    // Gasta 20 de mana com INVESTIDA_HEROICA -> recupera 25% = 5
    const rInvestida = duelo.executarAcaoJogador("INVESTIDA_HEROICA", saco);
    assertEqual(rInvestida.manaRegenerada, 5);
    assertEqual(heroi.energia, 85); // 100 - 20 + 5

    // Gasta 0 de mana com ATAQUE_BASICO -> recupera +6
    const rBasico = duelo.executarAcaoJogador("ATAQUE_BASICO", saco);
    assertEqual(rBasico.manaRegenerada, 6);
    assertEqual(heroi.energia, 91);

    // 3) executarTurnoAliados() age automaticamente (Clérigo cura herói ferido, Arqueiro ataca inimigo)
    heroi.receberDano(Math.round(heroi.vidaMaxima * 0.65)); // deixa herói com < 60% vida
    const vidaHeroiAntes = heroi.vida;
    const vidaInimigoAntes = saco.vida;
    const turnosAliados = duelo.executarTurnoAliados();
    assertEqual(turnosAliados.length, 2, "ambos os aliados vivos devem agir");
    assertCondition(saco.vida < vidaInimigoAntes, "aliado ofensivo causou dano no inimigo");
    assertCondition(heroi.vida > vidaHeroiAntes, "aliado Clérigo curou o herói ferido");

    // 4) executarAcaoAutomaticaJogador(99) escolhe Juízo Final quando há mana suficiente
    heroi.aprimorarAtributos({ vidaMaxima: 50, ataque: 30, defesa: 5, energiaMaxima: 50 });
    const rAuto99 = duelo.executarAcaoAutomaticaJogador(99);
    assertEqual(rAuto99.acao, "Juízo Final (Nv. 99)");
    assertCondition(rAuto99.valor > 0, "ação automática Nv. 99 causou dano");
    assertEqual(rAuto99.manaRegenerada, 9, "25% de 35 de mana = 9");

    // Clérigo automático com vida < 45% prioriza Cura Sagrada
    const clerigoAuto = new Clerigo("Clérigo Auto", "clr-auto");
    clerigoAuto.receberDano(90); // 125 -> 35 (< 45%)
    const dueloCura = new ModoDuelo(clerigoAuto, new Guerreiro("Alvo", "alvo-clr"));
    const rAutoCura = dueloCura.executarAcaoAutomaticaJogador(10);
    assertEqual(rAutoCura.acao, "Cura Sagrada");
    assertCondition(clerigoAuto.vida > 35, "Clérigo automático se curou");
  }
);

// Teste 40: ProgressaoJogador - loja a cada 10 níveis e recrutamento de aliados (25, 50, 99) escalados ao nível do herói
registrarTeste(
  "40. ProgressaoJogador: loja a cada 10 níveis (10, 20...) e aliados nos níveis 25, 50 e 99 escalados ao nível do herói",
  () => {
    const heroi = new Guerreiro("Comandante", "cmd");
    const progressao = new ProgressaoJogador(heroi);

    assertEqual(progressao.lojaDisponivel, false);
    assertEqual(progressao.recrutamentoAliadoDisponivel, false);

    // Sobe até o nível 10
    while (progressao.nivel < 10) {
      progressao.adicionarExperiencia(progressao.experienciaParaProximoNivel);
    }
    assertEqual(progressao.nivel, 10);
    assertEqual(progressao.lojaDisponivel, true, "nível 10 libera loja");
    assertEqual(progressao.nivelLojaDisponivel, 10);
    progressao.marcarLojaVisitada();
    assertEqual(progressao.lojaDisponivel, false);

    // Sobe até o nível 20 -> libera loja novamente
    while (progressao.nivel < 20) {
      progressao.adicionarExperiencia(progressao.experienciaParaProximoNivel);
    }
    assertEqual(progressao.nivel, 20);
    assertEqual(progressao.lojaDisponivel, true, "nível 20 libera loja");
    assertEqual(progressao.nivelLojaDisponivel, 20);

    // Enquanto a loja está aberta, o personagem não sobe de nível
    const resBloqueado = progressao.adicionarExperiencia(9999);
    assertEqual(resBloqueado.nivelAtual, 20, "nível fica pausado enquanto loja está aberta");
    progressao.marcarLojaVisitada();

    // Sobe até o nível 25 -> libera 1º recrutamento de aliado
    while (progressao.nivel < 25) {
      progressao.adicionarExperiencia(progressao.experienciaParaProximoNivel);
    }
    assertEqual(progressao.nivel, 25);
    assertEqual(progressao.recrutamentoAliadoDisponivel, true);
    assertEqual(progressao.nivelMarcoAliadoPendente, 25);

    const aliadoBase25 = new Arqueiro("Arqueira 25", "ali-25");
    const ataqueBaseLv1 = aliadoBase25.ataque;
    const vidaBaseLv1 = aliadoBase25.vidaMaxima;
    const aliado25 = progressao.recrutarAliado(aliadoBase25);
    assertCondition(aliado25.ataque > ataqueBaseLv1, "aliado Nv 25 escalou ataque");
    assertCondition(aliado25.vidaMaxima > vidaBaseLv1, "aliado Nv 25 escalou vida");

    // Compara com herói referência evoluído até o mesmo nível 25
    const refArqueiro25 = new Arqueiro("Ref 25", "ref-25");
    const progRef25 = new ProgressaoJogador(refArqueiro25);
    while (progRef25.nivel < 25) {
      if (progRef25.lojaDisponivel) {
        progRef25.marcarLojaVisitada();
      }
      progRef25.adicionarExperiencia(progRef25.experienciaParaProximoNivel);
    }
    assertEqual(aliado25.vidaMaxima, refArqueiro25.vidaMaxima, "vidaMaxima igual ao nível 25");
    assertEqual(aliado25.ataque, refArqueiro25.ataque, "ataque igual ao nível 25");
    assertEqual(aliado25.defesa, refArqueiro25.defesa, "defesa igual ao nível 25");
    assertEqual(aliado25.energiaMaxima, refArqueiro25.energiaMaxima, "energiaMaxima igual ao nível 25");

    // Sem marco pendente -> erro
    assertThrows(
      () => progressao.recrutarAliado(new Mago("Extra", "extra")),
      (e) => e instanceof BatalhaInvalidaError,
      "recrutamento sem marco disponível deve falhar"
    );

    // Sobe até nível 50 -> recruta 2º aliado
    while (progressao.nivel < 50) {
      if (progressao.lojaDisponivel) {
        progressao.marcarLojaVisitada();
      }
      progressao.adicionarExperiencia(progressao.experienciaParaProximoNivel);
    }
    assertEqual(progressao.nivelMarcoAliadoPendente, 50);
    const aliado50 = progressao.recrutarAliado(new Clerigo("Clériga 50", "ali-50"));
    assertCondition(aliado50.vidaMaxima > 400, "aliado Nv 50 fortemente escalado");

    // Sobe até nível 99 -> recruta 3º aliado (inclui bônus de maestria Nv 99)
    while (progressao.nivel < 99) {
      if (progressao.lojaDisponivel) {
        progressao.marcarLojaVisitada();
      }
      progressao.adicionarExperiencia(progressao.experienciaParaProximoNivel);
    }
    assertEqual(progressao.nivel, 99);
    assertEqual(progressao.nivelMarcoAliadoPendente, 99);
    const aliado99 = progressao.recrutarAliado(new Mago("Arquimago 99", "ali-99"));
    assertEqual(progressao.aliados.length, 3, "total de 3 aliados recrutados (25, 50, 99)");
    assertCondition(aliado99.ataque > 300, "aliado Nv 99 recebe escalonamento completo até Nv 99");
  }
);

// Teste 41: LojaDungeon - 3 poções + 3 armas exclusivas por classe (Ataque, Mana, Vida), compra e erros
registrarTeste(
  "41. LojaDungeon: 3 poções + 3 armas por classe, aplica atributos, debita ouro e rejeita ouro insuficiente/classe errada",
  () => {
    const loja = new LojaDungeon();
    const classesEsperadas = ["Guerreiro", "Mago", "Arqueiro", "Paladino", "Clérigo"];

    for (const nomeClasse of classesEsperadas) {
      const itens = loja.listarItensParaClasse(nomeClasse, 10);
      const pocoes = itens.filter((i) => i.categoria === "POCAO");
      const armas = itens.filter((i) => i.categoria === "ARMA");

      assertEqual(pocoes.length, 3, `${nomeClasse}: 3 poções disponíveis`);
      assertEqual(armas.length, 3, `${nomeClasse}: 3 armas exclusivas disponíveis`);
      assertCondition(
        armas.every((a) => a.classePermitida === nomeClasse),
        `${nomeClasse}: todas as armas exclusivas pertencem à classe`
      );
      assertCondition(
        armas.some((a) => a.bonus.ataque > 0) &&
          armas.some((a) => a.bonus.energiaMaxima > 0) &&
          armas.some((a) => a.bonus.vidaMaxima > 0),
        `${nomeClasse}: armas cobrem Ataque, Mana e Vida`
      );
    }

    const guerreiro = new Guerreiro("Thorin Loja", "g-loja");
    const progressao = new ProgressaoJogador(guerreiro);
    progressao.adicionarOuro(200); // 60 + 200 = 260 ouro
    const ataqueAntes = guerreiro.ataque;

    // Compra arma de ataque do Guerreiro
    const armaAtaque = loja
      .listarItensParaClasse("Guerreiro", 10)
      .find((i) => i.id === "arma-guerreiro-ataque")!;
    const resultadoCompra = loja.comprarItem(armaAtaque.id, guerreiro, progressao, 10);

    assertEqual(resultadoCompra.ouroRestante, 260 - armaAtaque.preco, "debita ouro corretamente");
    assertEqual(progressao.ouro, 260 - armaAtaque.preco);
    assertEqual(guerreiro.ataque, ataqueAntes + armaAtaque.bonus.ataque, "aplica bônus no herói");
    assertEqual(loja.comprasRealizadas.length, 1);

    // Compra arma de outra classe -> BatalhaInvalidaError
    const ouroAntesErroClasse = progressao.ouro;
    assertThrows(
      () => loja.comprarItem("arma-mago-ataque", guerreiro, progressao, 10),
      (e) => e instanceof BatalhaInvalidaError,
      "arma de outra classe deve lançar BatalhaInvalidaError"
    );
    assertEqual(progressao.ouro, ouroAntesErroClasse, "ouro preservado em erro de classe");

    // Compra com ouro insuficiente -> BatalhaInvalidaError
    const pobre = new Mago("Sem Ouro", "m-pobre");
    const progPobre = new ProgressaoJogador(pobre); // inicia com 60 ouro; arma custa 80+
    assertThrows(
      () => loja.comprarItem("arma-mago-ataque", pobre, progPobre, 10),
      (e) => e instanceof BatalhaInvalidaError,
      "ouro insuficiente deve lançar BatalhaInvalidaError"
    );
    assertEqual(progPobre.ouro, 60, "ouro preservado em erro de saldo");
  }
);

// Teste 42: Restaurar vida completa (100%) ao vencer combate e persistência de estado na ProgressaoJogador
registrarTeste(
  "42. Personagem.restaurarVidaCompleta() e ProgressaoJogador.restaurarEstado()/exportarEstado()",
  () => {
    const heroi = new Guerreiro("Valente", "g-full-hp");
    heroi.receberDano(Math.floor(heroi.vidaMaxima * 0.5));
    assertCondition(heroi.vida < heroi.vidaMaxima, "vida reduzida pela metade");

    const curado = heroi.restaurarVidaCompleta();
    assertCondition(curado > 0, "restaurarVidaCompleta retornou pontos restaurados");
    assertEqual(heroi.vida, heroi.vidaMaxima, "vida volta a 100%");

    // Personagem derrotado não ressuscita com restaurarVidaCompleta
    heroi.receberDano(99999);
    assertEqual(heroi.estaVivo(), false);
    assertEqual(heroi.restaurarVidaCompleta(), 0);
    assertEqual(heroi.vida, 0);

    // Exportação e restauração de estado salvo (nível, XP e ouro)
    const origem = new Mago("Salvo", "m-save-1");
    const progOrigem = new ProgressaoJogador(origem);
    progOrigem.adicionarOuro(340);
    progOrigem.adicionarExperiencia(4500);
    const snapshot = progOrigem.exportarEstado();

    const restaurado = new Mago("Restaurado", "m-save-2");
    const progRestaurada = new ProgressaoJogador(restaurado);
    progRestaurada.restaurarEstado(snapshot);

    assertEqual(progRestaurada.nivel, progOrigem.nivel, "nível restaurado");
    assertEqual(progRestaurada.experiencia, progOrigem.experiencia, "XP restaurada");
    assertEqual(progRestaurada.ouro, progOrigem.ouro, "ouro restaurado");
    assertEqual(restaurado.vidaMaxima, origem.vidaMaxima, "vida máxima evoluída igualmente");
    assertEqual(restaurado.ataque, origem.ataque, "ataque evoluído igualmente");
    assertEqual(restaurado.vida, restaurado.vidaMaxima, "herói restaurado inicia com 100% de vida");

    // Restauração com aliados salvos no Nível 99
    const g99 = new Guerreiro("Guerreiro Teste", "g-99-save");
    const prog99 = new ProgressaoJogador(g99);
    prog99.restaurarEstado({
      nivel: 99,
      experiencia: 0,
      experienciaTotal: 999999,
      ouro: 99999,
      aliados: ["Paladino", "Clérigo"],
    });
    assertEqual(prog99.nivel, 99, "guerreiro restaurado no nível 99");
    assertEqual(prog99.aliados.length, 2, "dois aliados restaurados");
    assertCondition(prog99.aliados[0].ataque > 250, "aliado 1 escalado para nível 99");
    assertCondition(prog99.aliados[1].vidaMaxima > 900, "aliado 2 escalado para nível 99");
  }
);

// Teste 43: Juízo Final (Nv. 99) deleta AnjoBoss no Normal (1 hit) e NÃO deleta em 1 hit no Difícil
registrarTeste(
  "43. Juízo Final (Nv. 99): deleta AnjoBoss Normal em 1 golpe, mas não deleta AnjoBoss Difícil em 1 golpe",
  () => {
    const classes: Array<() => Personagem> = [
      () => new Guerreiro("G99", "g99"),
      () => new Mago("M99", "m99"),
      () => new Arqueiro("A99", "a99"),
      () => new Paladino("P99", "p99"),
      () => new Clerigo("C99", "c99"),
    ];
    const juizoFinal = CatalogoAtaquesDungeon.obter("GOLPE_LENDARIO");

    for (const criarHeroi of classes) {
      const heroi = criarHeroi();
      const prog = new ProgressaoJogador(heroi);
      prog.restaurarEstado({ nivel: 99, experiencia: 0, experienciaTotal: 999999, ouro: 100 });

      const bossNormal = new AnjoBoss("NORMAL");
      const danoNormal = heroi.executarAtaqueTatico(bossNormal, juizoFinal);
      assertCondition(
        !bossNormal.estaVivo(),
        `${heroi.classe} Nv.99 deve deletar AnjoBoss Normal em 1 golpe (dano=${danoNormal}, vidaMax=${bossNormal.vidaMaxima})`
      );

      heroi.regenerarEnergia(heroi.energiaMaxima);
      const bossDificil = new AnjoBoss("DIFICIL");
      const danoDificil = heroi.executarAtaqueTatico(bossDificil, juizoFinal);
      assertCondition(
        bossDificil.estaVivo(),
        `${heroi.classe} Nv.99 NÃO deve deletar AnjoBoss Difícil em 1 golpe (dano=${danoDificil}, vidaMax=${bossDificil.vidaMaxima})`
      );
      assertCondition(
        danoDificil >= 2400,
        `${heroi.classe} Nv.99 ainda causa dano massivo no AnjoBoss Difícil`
      );
    }
  }
);

// Teste 44: Progressão de nível dos inimigos na Dungeon (1..50 Normal, 1..99 Difícil)
registrarTeste(
  "44. Progressão de inimigos: Nv. 1 no início escalando até Nv. 50 (Normal) e Nv. 99 (Difícil)",
  () => {
    const mapaNormal = new MapaDungeon("NORMAL");
    const mapaDificil = new MapaDungeon("DIFICIL");

    assertClose(mapaNormal.calcularProgressoMapa(mapaNormal.inicio), 0, 0.05, "progresso inicial ~0");
    assertClose(mapaNormal.calcularProgressoMapa(mapaNormal.centroAreaFinal), 1, 0.05, "progresso final ~1");

    const expNormal = new ExploracaoDungeon(
      "NORMAL",
      new ProgressaoJogador(new Guerreiro("ExpN", "en"))
    );
    assertEqual(expNormal.obterNivelAreaAtual(), 1, "entrada da Dungeon Normal inicia no Nv. 1");

    const inimigoNv1 = FabricaInimigosDungeon.criarInimigoPorNivel(1, "NORMAL", () => 0.1);
    const inimigoNv50 = FabricaInimigosDungeon.criarInimigoPorNivel(50, "NORMAL", () => 0.1);
    const inimigoNv99 = FabricaInimigosDungeon.criarInimigoPorNivel(99, "DIFICIL", () => 0.1);

    assertCondition(inimigoNv1.nome.includes("Nv. 1"), "nome exibe Nv. 1");
    assertCondition(inimigoNv50.nome.includes("Nv. 50"), "nome exibe Nv. 50");
    assertCondition(inimigoNv99.nome.includes("Nv. 99"), "nome exibe Nv. 99");
    assertCondition(inimigoNv50.vidaMaxima > inimigoNv1.vidaMaxima * 3, "Nv. 50 muito mais forte que Nv. 1");
    assertCondition(inimigoNv99.vidaMaxima > inimigoNv50.vidaMaxima * 1.5, "Nv. 99 Difícil superior ao Nv. 50 Normal");
    assertCondition(mapaDificil.calcularProgressoMapa(mapaDificil.centroAreaFinal) === 1, "progresso final Difícil = 1");
  }
);

// Teste 45: ModoDueloPvP - Duelo 1v1 local alternando Esquerda <-> Direita com regeneração de mana
registrarTeste(
  "45. ModoDueloPvP: dois jogadores locais alternam turnos com regeneração de mana e detecção de vencedor",
  () => {
    const esq = new Guerreiro("Ana", "pvp-1");
    const dir = new Mago("Bruno", "pvp-2");
    const pvp = new ModoDueloPvP(esq, dir);

    assertEqual(pvp.ladoTurno, "ESQUERDA", "inicia no lado da Esquerda");
    assertEqual(pvp.jogadorAtivo, esq);

    // Turno 1 (Esquerda): habilidade especial do Guerreiro gasta 15 mana -> regenera 25% = 4
    const t1 = pvp.executarAcaoTurno("HABILIDADE_ESPECIAL", dir);
    assertEqual(t1.ladoAtor, "ESQUERDA");
    assertEqual(t1.proximoLado, "DIREITA");
    assertEqual(t1.manaRegenerada, 4);
    assertEqual(esq.energia, 34); // 45 - 15 + 4
    assertEqual(pvp.ladoTurno, "DIREITA");

    // Turno 2 (Direita): ataque básico gasta 0 mana -> regenera +6 (cap em energiaMaxima)
    dir.usarHabilidadeEspecial(new Guerreiro("Dummy", "d")); // reduz mana do mago para testar regen +6
    const manaDirAntes = dir.energia;
    const t2 = pvp.executarAcaoTurno("ATAQUE_BASICO", esq);
    assertEqual(t2.ladoAtor, "DIREITA");
    assertEqual(t2.proximoLado, "ESQUERDA");
    assertCondition(dir.energia > manaDirAntes, "regeneração de mana aplicada no lado da Direita");
    assertEqual(pvp.ladoTurno, "ESQUERDA");

    // Finalização por derrota
    dir.receberDano(dir.vida - 1);
    const tFinal = pvp.executarAcaoTurno("ATAQUE_BASICO", dir);
    assertEqual(tFinal.finalizado, true);
    assertEqual(tFinal.vencedor, "ESQUERDA");
    assertEqual(pvp.vencedor, "ESQUERDA");

    // Não aceita mais turnos após finalizar
    assertThrows(
      () => pvp.executarAcaoTurno("ATAQUE_BASICO", dir),
      (e) => e instanceof BatalhaInvalidaError,
      "turno pós-fim deve lançar BatalhaInvalidaError"
    );

    // Mesmo personagem dos dois lados -> erro
    assertThrows(
      () => new ModoDueloPvP(esq, esq),
      (e) => e instanceof BatalhaInvalidaError,
      "mesma instância nos dois lados deve falhar"
    );
  }
);

// Teste 46: Modo Automático inteligente economiza mana quando Ataque Básico finaliza o inimigo
registrarTeste(
  "46. ModoDuelo.executarAcaoAutomaticaJogador(): finaliza inimigo fraco com Ataque Básico para economizar mana",
  () => {
    const heroi = new Mago("Tático", "m-auto-smart");
    const inimigoFraco = new Guerreiro("Quase Derrotado", "g-fraco");
    inimigoFraco.receberDano(inimigoFraco.vidaMaxima - 5); // apenas 5 de HP

    const duelo = new ModoDuelo(heroi, [inimigoFraco]);
    const res = duelo.executarAcaoAutomaticaJogador(60);

    assertEqual(res.acao, "Ataque Básico", "deve escolher Ataque Básico quando já é letal");
    assertEqual(duelo.finalizado, true);
    assertEqual(duelo.vencedor, "JOGADOR");
  }
);

// Teste 47: LojaDungeon - sorteio de 3 ofertas, escolha automática aleatória e aplicação do item
registrarTeste(
  "47. LojaDungeon: sortearTresOfertas(), escolherOfertaAleatoria() e resgatarEscolhaLoja()",
  () => {
    const loja = new LojaDungeon();
    const heroi = new Guerreiro("Comprador", "g-loja-auto");
    const prog = new ProgressaoJogador(heroi);
    prog.adicionarOuro(300);

    const ofertas = loja.sortearTresOfertas(heroi.classe, 10, () => 0.2);
    assertEqual(ofertas.length, 3, "loja oferece exatamente 3 itens para escolha");
    const idsUnicos = new Set(ofertas.map((item) => item.id));
    assertEqual(idsUnicos.size, 3, "os 3 itens sorteados são distintos");

    const escolhidoAuto = loja.escolherOfertaAleatoria(ofertas, prog.ouro, () => 0.5);
    assertCondition(escolhidoAuto !== null, "modo automático escolhe 1 item aleatório válido");

    const vidaAntes = heroi.vidaMaxima;
    const ataqueAntes = heroi.ataque;
    const defesaAntes = heroi.defesa;
    const manaAntes = heroi.energiaMaxima;

    const resultado = loja.resgatarEscolhaLoja(escolhidoAuto!.id, heroi, prog, 10);
    assertEqual(resultado.item.id, escolhidoAuto!.id);
    assertCondition(
      heroi.vidaMaxima > vidaAntes ||
        heroi.ataque > ataqueAntes ||
        heroi.defesa > defesaAntes ||
        heroi.energiaMaxima > manaAntes,
      "item escolhido na loja aplica bônus real no herói"
    );

    // Modo Automático gasta todo o ouro disponível em itens aleatórios
    prog.adicionarOuro(500);
    const compradosAuto = loja.comprarTudoAleatoriamente(heroi, prog, 10, () => 0.3);
    assertCondition(compradosAuto.length >= 5, "modo automático compra vários itens até zerar o ouro útil");
    assertCondition(prog.ouro < 45, "ouro restante abaixo do item mais barato");
  }
);

// Teste 48: ProgressaoJogador.calcularExperienciaParaNivel() - curva escalada quadrática até Nv 99
registrarTeste(
  "48. ProgressaoJogador.calcularExperienciaParaNivel(): curva estritamente crescente (1..98), quadrática, 0 no Nv 99 e erros",
  () => {
    const xpNv1 = ProgressaoJogador.calcularExperienciaParaNivel(1);
    const xpNv10 = ProgressaoJogador.calcularExperienciaParaNivel(10);
    const xpNv50 = ProgressaoJogador.calcularExperienciaParaNivel(50);
    const xpNv98 = ProgressaoJogador.calcularExperienciaParaNivel(98);
    const xpNv99 = ProgressaoJogador.calcularExperienciaParaNivel(99);

    assertEqual(xpNv1, 100, "XP base no nível 1");
    assertEqual(xpNv99, 0, "nível 99 retorna 0 para próximo nível");

    // Estritamente crescente de 1 até 98
    for (let nivel = 1; nivel < 98; nivel += 1) {
      const atual = ProgressaoJogador.calcularExperienciaParaNivel(nivel);
      const proximo = ProgressaoJogador.calcularExperienciaParaNivel(nivel + 1);
      assertCondition(
        proximo > atual,
        `XP do nível ${nivel + 1} (${proximo}) deve superar nível ${nivel} (${atual})`
      );
    }

    // Escalamento quadrático rumo ao nível 99
    assertCondition(xpNv50 > xpNv10 * 10, "nível 50 exige muito mais XP que nível 10");
    assertCondition(
      xpNv98 - xpNv50 > xpNv50 - xpNv1,
      "acréscimo de XP cresce quadraticamente rumo ao nível 99"
    );
    assertCondition(xpNv98 > 80000, "nível 98 exige mais de 80.000 XP");

    // Entradas inválidas
    for (const invalido of [0, -1, NaN, Infinity, -Infinity]) {
      assertThrows(
        () => ProgressaoJogador.calcularExperienciaParaNivel(invalido),
        (e) => e instanceof BatalhaInvalidaError,
        `nível inválido (${invalido}) deve lançar BatalhaInvalidaError`
      );
    }
  }
);

// Teste 49: ProgressaoJogador.calcularExperienciaInimigo() - recompensa de XP escalando com o nível e bônus de chefe
registrarTeste(
  "49. ProgressaoJogador.calcularExperienciaInimigo(): escala Nv 1 < Nv 25 < Nv 50 < Nv 99, bônus de chefe e erros",
  () => {
    const xpNv1 = ProgressaoJogador.calcularExperienciaInimigo(1);
    const xpNv25 = ProgressaoJogador.calcularExperienciaInimigo(25);
    const xpNv50 = ProgressaoJogador.calcularExperienciaInimigo(50);
    const xpNv99 = ProgressaoJogador.calcularExperienciaInimigo(99);

    assertCondition(xpNv1 > 0, "XP de inimigo nível 1 positiva");
    assertCondition(
      xpNv1 < xpNv25 && xpNv25 < xpNv50 && xpNv50 < xpNv99,
      `XP deve escalar estritamente: Nv1(${xpNv1}) < Nv25(${xpNv25}) < Nv50(${xpNv50}) < Nv99(${xpNv99})`
    );

    const bossNv50 = ProgressaoJogador.calcularExperienciaInimigo(50, true);
    const bossNv99 = ProgressaoJogador.calcularExperienciaInimigo(99, true);
    assertCondition(bossNv50 > xpNv50 * 3, "chefe Nv 50 concede bônus expressivo de XP");
    assertCondition(bossNv99 > xpNv99 * 3, "chefe Nv 99 concede bônus expressivo de XP");
    assertCondition(bossNv99 > bossNv50, "chefe Nv 99 concede mais XP que chefe Nv 50");

    for (const invalido of [0, -5, NaN, Infinity]) {
      assertThrows(
        () => ProgressaoJogador.calcularExperienciaInimigo(invalido),
        (e) => e instanceof BatalhaInvalidaError,
        `nível de inimigo inválido (${invalido}) deve lançar BatalhaInvalidaError`
      );
    }
  }
);

// Teste 50: ProgressaoJogador.recrutarAliadoAutomatico() - garante Clérigo primeiro e sorteia 5 classes depois
registrarTeste(
  "50. ProgressaoJogador.recrutarAliadoAutomatico(): garante Clérigo sem curandeiro, sorteia 5 classes após e rejeita sem marco",
  () => {
    const avancarAteNivel = (progressao: ProgressaoJogador, alvo: number): void => {
      while (progressao.nivel < alvo) {
        if (progressao.lojaDisponivel) {
          progressao.marcarLojaVisitada();
        }
        progressao.adicionarExperiencia(progressao.experienciaParaProximoNivel);
      }
    };

    // Sem marco pendente -> erro
    const progSemMarco = new ProgressaoJogador(new Guerreiro("Sem Marco", "g-sem-marco"));
    assertThrows(
      () => progSemMarco.recrutarAliadoAutomatico(),
      (e) => e instanceof BatalhaInvalidaError,
      "recrutamento automático sem marco pendente deve lançar BatalhaInvalidaError"
    );

    // 1) Herói Guerreiro sem curandeiro -> força Clérigo no marco 25 mesmo se gerador indicar 0.0 (Guerreiro)
    const progGuerreiro = new ProgressaoJogador(new Guerreiro("Líder", "g-auto-ally"));
    avancarAteNivel(progGuerreiro, 25);
    const aliado25 = progGuerreiro.recrutarAliadoAutomatico(() => 0.0);
    assertCondition(
      aliado25 instanceof Clerigo,
      "marco 25 sem curandeiro no grupo deve garantir Clérigo automaticamente"
    );
    assertCondition(aliado25.vidaMaxima > 200, "Clérigo recrutado automaticamente escalado ao nível 25");

    // 2) Já possui Clérigo -> marcos 50 e 99 usam o gerador injetado entre as 5 classes
    avancarAteNivel(progGuerreiro, 50);
    const aliado50 = progGuerreiro.recrutarAliadoAutomatico(() => 0.25); // índice 1 => Mago
    assertCondition(aliado50 instanceof Mago, "gerador 0.25 após já ter Clérigo deve recrutar Mago");

    avancarAteNivel(progGuerreiro, 99);
    const aliado99 = progGuerreiro.recrutarAliadoAutomatico(() => 0.65); // índice 3 => Paladino
    assertCondition(aliado99 instanceof Paladino, "gerador 0.65 após já ter Clérigo deve recrutar Paladino");
    assertEqual(progGuerreiro.aliados.length, 3, "total de 3 aliados recrutados automaticamente");

    // 3) Herói já é Clérigo -> sorteia as 5 classes já no marco 25 (testa todas as faixas: 0.0, 0.2, 0.4, 0.6, 0.85)
    const esperadoPorGerador: Array<[number, string]> = [
      [0.0, "Guerreiro"],
      [0.2, "Mago"],
      [0.4, "Arqueiro"],
      [0.6, "Paladino"],
      [0.85, "Clérigo"],
    ];
    for (const [valorGerador, classeEsperada] of esperadoPorGerador) {
      const progClerigo = new ProgressaoJogador(new Clerigo("Sacerdotisa", `c-${valorGerador}`));
      avancarAteNivel(progClerigo, 25);
      const sorteado = progClerigo.recrutarAliadoAutomatico(() => valorGerador);
      assertEqual(
        sorteado.classe,
        classeEsperada,
        `herói Clérigo com gerador ${valorGerador} deve sortear ${classeEsperada}`
      );
    }

    // Após consumir marco, nova chamada deve lançar erro
    assertThrows(
      () => progGuerreiro.recrutarAliadoAutomatico(),
      (e) => e instanceof BatalhaInvalidaError,
      "não há mais marcos após nível 99"
    );
  }
);

// Teste 51: Navegação direta do Modo Automático até o chefe (NORMAL e DIFICIL)
registrarTeste(
  "51. MapaDungeon.calcularCaminhoAteChefe() e ExploracaoDungeon.obterDirecaoAutomaticaAteChefe(): chega ao chefe em NORMAL e DIFICIL sem andar em círculos",
  () => {
    const dificuldades: DificuldadeDungeon[] = ["NORMAL", "DIFICIL"];

    for (const dif of dificuldades) {
      const mapa = new MapaDungeon(dif);
      const caminho = mapa.calcularCaminhoAteChefe(
        mapa.inicio,
        ExploracaoDungeon.TAMANHO_JOGADOR
      );
      assertCondition(caminho.length > 0, `${dif}: caminho calculado até o chefe não pode ser vazio`);

      const ultimoPasso = caminho[caminho.length - 1];
      const centroUltimo = new Coordenada(
        ultimoPasso.x + ExploracaoDungeon.TAMANHO_JOGADOR / 2,
        ultimoPasso.y + ExploracaoDungeon.TAMANHO_JOGADOR / 2
      );
      assertCondition(
        mapa.estaNaAreaFinal(centroUltimo),
        `${dif}: último ponto da rota deve estar dentro da área final do chefe`
      );

      const exploracao = new ExploracaoDungeon(
        dif,
        new ProgressaoJogador(new Guerreiro(`Auto-${dif}`, `auto-${dif}`)),
        () => 0.99 // evita encontros aleatórios para validar navegação contínua
      );

      let bossAcionado = false;
      let passos = 0;
      const limitePassos = 800;
      const posicoesVisitadas = new Set<string>();
      let passosSemProgresso = 0;

      while (!bossAcionado && passos < limitePassos) {
        const dir = exploracao.obterDirecaoAutomaticaAteChefe();
        assertCondition(
          dir.eixoX !== 0 || dir.eixoY !== 0,
          `${dif}: direção automática deve permanecer ativa antes de alcançar o chefe (passo ${passos})`
        );

        const res = exploracao.mover(dir.eixoX, dir.eixoY, 0.05);
        passos += 1;

        if (res.distanciaPercorrida < 0.5) {
          passosSemProgresso += 1;
          exploracao.invalidarRotaAutomatica();
        } else {
          passosSemProgresso = 0;
        }
        assertCondition(
          passosSemProgresso < 10,
          `${dif}: navegação automática não deve travar em paredes`
        );

        const pos = exploracao.movimento.posicao;
        const bucket = `${Math.round(pos.x / 10)},${Math.round(pos.y / 10)}`;
        posicoesVisitadas.add(bucket);

        if (res.bossAcionado) {
          bossAcionado = true;
        }
      }

      assertCondition(
        bossAcionado,
        `${dif}: modo automático deve acionar bossAcionado = true (passos=${passos})`
      );
      assertCondition(
        posicoesVisitadas.size >= 15,
        `${dif}: trajetória automática percorreu o mapa até a sala do chefe`
      );

      const dirPosBoss = exploracao.obterDirecaoAutomaticaAteChefe();
      assertEqual(dirPosBoss.eixoX, 0, `${dif}: eixoX zera após acionar chefe`);
      assertEqual(dirPosBoss.eixoY, 0, `${dif}: eixoY zera após acionar chefe`);

      // Casos de borda do cálculo de caminho
      assertEqual(
        mapa.calcularCaminhoAteChefe(new Coordenada(0, 0), ExploracaoDungeon.TAMANHO_JOGADOR).length,
        0,
        `${dif}: origem bloqueada retorna caminho vazio`
      );
      assertThrows(
        () => mapa.calcularCaminhoAteChefe(mapa.inicio, 0),
        (e) => e instanceof BatalhaInvalidaError,
        `${dif}: tamanho de jogador inválido lança BatalhaInvalidaError`
      );
    }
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
