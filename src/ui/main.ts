/**
 * CAMADA DE INTERFACE WEB (`src/ui/` — Requisito 2.1 e 2.2):
 * Este arquivo cuida exclusivamente de navegação SPA, eventos de DOM e exibição visual de erros (`try/catch`).
 * Toda regra de combate, evolução, loja e exceções permanece isolada na camada de domínio (`src/domain/`).
 */
import { Personagem } from "../domain/base/Personagem.js";
import {
  Arqueiro,
  Clerigo,
  Guerreiro,
  Mago,
  Paladino,
} from "../domain/classes/index.js";
import { BatalhaView } from "./battle/BatalhaView.js";
import { DificuldadeDungeon } from "../domain/dungeon/MapaDungeon.js";
import { ProgressaoJogador } from "../domain/dungeon/ProgressaoJogador.js";
import { DungeonView } from "./dungeon/DungeonView.js";
import { ProgressoStorage } from "./storage/ProgressoStorage.js";
import { inicializarTema } from "./theme.js";

type TelaId = "menu" | "personagens" | "dificuldade" | "ativa";
type ModoJogavel = "duelo" | "dungeon";

interface OpcaoPersonagemMenu {
  nomeExibicao: string;
  caminhoSprite: string;
  fabrica: () => Personagem;
  amostra: Personagem;
}

const CATALOGO_PERSONAGENS_MENU: Array<{
  nomeExibicao: string;
  caminhoSprite: string;
  fabrica: () => Personagem;
}> = [
  {
    nomeExibicao: "Guerreiro",
    caminhoSprite: "./personagens/guerreiro.png",
    fabrica: () => new Guerreiro("Guerreiro", "jog-guerreiro"),
  },
  {
    nomeExibicao: "Mago",
    caminhoSprite: "./personagens/mago.png",
    fabrica: () => new Mago("Mago", "jog-mago"),
  },
  {
    nomeExibicao: "Arqueiro",
    caminhoSprite: "./personagens/arqueiro.png",
    fabrica: () => new Arqueiro("Arqueiro", "jog-arqueiro"),
  },
  {
    nomeExibicao: "Paladino",
    caminhoSprite: "./personagens/paladino.png",
    fabrica: () => new Paladino("Paladino", "jog-paladino"),
  },
  {
    nomeExibicao: "Clérigo",
    caminhoSprite: "./personagens/clerigo.png",
    fabrica: () => new Clerigo("Clérigo", "jog-clerigo"),
  },
];

function exibirErroVisual(mensagem: string): void {
  const containerErro = document.getElementById("erro-ui");
  if (!containerErro) {
    return;
  }
  containerErro.textContent = mensagem;
  containerErro.hidden = false;
}

function limparErroVisual(): void {
  const containerErro = document.getElementById("erro-ui");
  if (!containerErro) {
    return;
  }
  containerErro.hidden = true;
  containerErro.textContent = "";
}

function criarItemAtributo(rotulo: string, valor: number): HTMLLIElement {
  const item = document.createElement("li");
  item.className = "atributo-item";

  const spanRotulo = document.createElement("span");
  spanRotulo.className = "atributo-rotulo";
  spanRotulo.textContent = rotulo;

  const spanValor = document.createElement("strong");
  spanValor.className = "atributo-valor";
  spanValor.textContent = String(valor);

  item.append(spanRotulo, spanValor);
  return item;
}

function renderizarFichaSubmenu(
  containerDetalhes: HTMLElement,
  opcao: OpcaoPersonagemMenu,
  aoResetarProgresso: () => void
): void {
  const personagem = opcao.fabrica();
  const salvo = ProgressoStorage.carregar(personagem.classe);
  let nivelExibido = 1;
  let ouroExibido = 60;
  if (salvo) {
    try {
      const prog = new ProgressaoJogador(personagem);
      prog.restaurarEstado(salvo);
      nivelExibido = prog.nivel;
      ouroExibido = prog.ouro;
    } catch (erro: unknown) {
      ProgressoStorage.limparClasse(personagem.classe);
      exibirErroVisual(
        erro instanceof Error
          ? `Progresso salvo corrompido (${erro.message}). Reiniciado para Nível 1.`
          : "Progresso salvo inválido. Reiniciado para Nível 1."
      );
    }
  }

  const resumo = personagem.obterResumoHabilidade();

  const cabecalho = document.createElement("div");
  cabecalho.className = "submenu-perfil";

  const avatar = document.createElement("img");
  avatar.className = "submenu-avatar";
  avatar.src = opcao.caminhoSprite;
  avatar.alt = `Sprite de ${opcao.nomeExibicao}`;

  const identificacao = document.createElement("div");
  identificacao.className = "submenu-identificacao";

  const nome = document.createElement("h3");
  nome.className = "submenu-nome";
  nome.textContent = personagem.nome;

  const classe = document.createElement("span");
  classe.className = "submenu-classe";
  classe.textContent = `Classe: ${personagem.classe} · Nível salvo: ${nivelExibido}/99 · Ouro: ${ouroExibido}`;

  identificacao.append(nome, classe);
  cabecalho.append(avatar, identificacao);

  const badgeHabilidade = document.createElement("span");
  badgeHabilidade.className = "classe-habilidade";
  badgeHabilidade.textContent = `${resumo.nome} (${resumo.custo} EN)`;

  const descricao = document.createElement("p");
  descricao.className = "classe-descricao";
  descricao.textContent = `${personagem.descricao} Especial: ${resumo.descricao}`;

  const listaAtributos = document.createElement("ul");
  listaAtributos.className = "classe-atributos";
  listaAtributos.append(
    criarItemAtributo("Vida", personagem.vidaMaxima),
    criarItemAtributo("Ataque", personagem.ataque),
    criarItemAtributo("Defesa", personagem.defesa),
    criarItemAtributo("Energia", personagem.energiaMaxima)
  );

  const elementos: HTMLElement[] = [
    cabecalho,
    badgeHabilidade,
    descricao,
    listaAtributos,
  ];

  if (salvo && (salvo.nivel > 1 || salvo.experienciaTotal > 0)) {
    const btnResetar = document.createElement("button");
    btnResetar.type = "button";
    btnResetar.className = "btn-resetar-progresso";
    btnResetar.textContent = `Resetar progresso de ${personagem.classe}`;
    btnResetar.addEventListener("click", () => {
      ProgressoStorage.limparClasse(personagem.classe);
      aoResetarProgresso();
    });
    elementos.push(btnResetar);
  }

  containerDetalhes.replaceChildren(...elementos);
}

function inicializarNavegacaoSpa(): void {
  const telaMenu = document.getElementById("tela-menu");
  const telaPersonagens = document.getElementById("tela-personagens");
  const telaDificuldade = document.getElementById("tela-dificuldade");
  const telaAtiva = document.getElementById("tela-ativa");

  const btnVoltarMenu = document.getElementById("btn-voltar-menu");
  const btnVoltarPersonagens = document.getElementById("btn-voltar-personagens");
  const btnFecharSubmenu = document.getElementById("btn-fechar-submenu");
  const btnConfirmarPersonagem = document.getElementById(
    "btn-confirmar-personagem"
  );
  const subtituloModo = document.getElementById("subtitulo-modo-selecionado");
  const listaClasses = document.getElementById("lista-classes");
  const submenuPersonagem = document.getElementById("submenu-personagem");
  const detalhePersonagem = document.getElementById("detalhe-personagem");

  if (
    !telaMenu ||
    !telaPersonagens ||
    !telaDificuldade ||
    !telaAtiva ||
    !btnVoltarMenu ||
    !btnVoltarPersonagens ||
    !btnFecharSubmenu ||
    !btnConfirmarPersonagem ||
    !subtituloModo ||
    !listaClasses ||
    !submenuPersonagem ||
    !detalhePersonagem
  ) {
    throw new Error("Elementos essenciais da interface não encontrados no HTML.");
  }

  const personagensDisponiveis: OpcaoPersonagemMenu[] =
    CATALOGO_PERSONAGENS_MENU.map((item) => ({
      ...item,
      amostra: item.fabrica(),
    }));

  let modoEscolhido: ModoJogavel = "dungeon";
  let indiceSelecionado: number | null = null;
  let dungeonView: DungeonView | null = null;
  let batalhaView: BatalhaView | null = null;

  const desmontarViewsAtivas = (): void => {
    dungeonView?.desmontar();
    dungeonView = null;
    batalhaView?.desmontar();
    batalhaView = null;
    telaAtiva.replaceChildren();
    document.body.classList.remove("em-dungeon");
  };

  const fecharSubmenu = (preservarSelecao: boolean = false): void => {
    if (!preservarSelecao) {
      indiceSelecionado = null;
    }
    submenuPersonagem.classList.remove("aberto");
    submenuPersonagem.setAttribute("aria-hidden", "true");
    const retangulos = listaClasses.querySelectorAll<HTMLButtonElement>(
      ".personagem-retangulo"
    );
    retangulos.forEach((btn) => {
      btn.classList.remove("ativo");
      btn.setAttribute("aria-selected", "false");
    });
  };

  const abrirSubmenuPara = (indice: number): void => {
    indiceSelecionado = indice;
    const retangulos = listaClasses.querySelectorAll<HTMLButtonElement>(
      ".personagem-retangulo"
    );
    retangulos.forEach((btn, idx) => {
      const ativo = idx === indice;
      btn.classList.toggle("ativo", ativo);
      btn.setAttribute("aria-selected", String(ativo));
    });

    const opcao = personagensDisponiveis[indice];
    renderizarFichaSubmenu(detalhePersonagem, opcao, () => {
      montarRetangulosPersonagens();
      abrirSubmenuPara(indice);
    });
    submenuPersonagem.classList.add("aberto");
    submenuPersonagem.setAttribute("aria-hidden", "false");
  };

  const mostrarTela = (destino: TelaId): void => {
    limparErroVisual();
    if (destino !== "ativa") {
      desmontarViewsAtivas();
    }
    if (destino === "personagens") {
      montarRetangulosPersonagens();
    }
    if (destino !== "personagens") {
      fecharSubmenu(destino === "dificuldade");
    }

    telaMenu.hidden = destino !== "menu";
    telaPersonagens.hidden = destino !== "personagens";
    telaDificuldade.hidden = destino !== "dificuldade";
    telaAtiva.hidden = destino !== "ativa";
  };

  const montarRetangulosPersonagens = (): void => {
    const botoes = personagensDisponiveis.map((opcao, indice) => {
      const retangulo = document.createElement("button");
      retangulo.type = "button";
      retangulo.className = "personagem-retangulo";
      retangulo.setAttribute("role", "option");
      retangulo.setAttribute("aria-selected", "false");
      retangulo.dataset.classeNome = opcao.amostra.classe;

      const molduraImg = document.createElement("div");
      molduraImg.className = "personagem-retangulo-arte";

      const img = document.createElement("img");
      img.className = "personagem-sprite";
      img.src = opcao.caminhoSprite;
      img.alt = opcao.nomeExibicao;
      molduraImg.append(img);

      const salvo = ProgressoStorage.carregar(opcao.amostra.classe);
      const info = document.createElement("div");
      info.className = "personagem-retangulo-info";

      const badgeNivel = document.createElement("span");
      badgeNivel.className = "personagem-nivel-badge";
      badgeNivel.textContent = `Nv. ${salvo?.nivel ?? 1}`;

      const rotulo = document.createElement("span");
      rotulo.className = "personagem-retangulo-nome";
      rotulo.textContent = opcao.nomeExibicao;

      info.append(rotulo, badgeNivel);
      retangulo.append(molduraImg, info);
      retangulo.addEventListener("click", () => {
        try {
          abrirSubmenuPara(indice);
        } catch (erro: unknown) {
          exibirErroVisual(
            erro instanceof Error
              ? `Erro ao abrir ficha do personagem: ${erro.message}`
              : "Erro inesperado ao abrir ficha do personagem."
          );
        }
      });
      return retangulo;
    });

    listaClasses.replaceChildren(...botoes);
  };

  montarRetangulosPersonagens();

  btnVoltarMenu.addEventListener("click", () => {
    mostrarTela("menu");
  });

  btnFecharSubmenu.addEventListener("click", () => {
    fecharSubmenu();
  });

  btnVoltarPersonagens.addEventListener("click", () => {
    mostrarTela("personagens");
  });

  document
    .querySelectorAll<HTMLButtonElement>("[data-dificuldade-dungeon]")
    .forEach((botao) => {
      botao.addEventListener("click", () => {
        try {
          if (modoEscolhido !== "dungeon" || indiceSelecionado === null) {
            throw new Error("Selecione novamente um personagem para a Dungeon.");
          }
          const dificuldade = botao.dataset.dificuldadeDungeon;
          if (dificuldade !== "NORMAL" && dificuldade !== "DIFICIL") {
            throw new Error("Dificuldade de Dungeon inválida.");
          }
          const escolhida = personagensDisponiveis[indiceSelecionado];
          const iniciarDungeon = (modoAutomaticoInicial: boolean = false): void => {
            try {
              desmontarViewsAtivas();
              mostrarTela("ativa");
              dungeonView = new DungeonView(
                telaAtiva,
                escolhida.fabrica,
                dificuldade,
                () => mostrarTela("menu"),
                (modoAuto) => iniciarDungeon(modoAuto),
                modoAutomaticoInicial
              );
              dungeonView.montar();
            } catch (erro: unknown) {
              mostrarTela("menu");
              exibirErroVisual(
                erro instanceof Error
                  ? `Erro ao iniciar Dungeon: ${erro.message}`
                  : "Erro inesperado ao iniciar Dungeon."
              );
            }
          };
          iniciarDungeon(false);
        } catch (erro: unknown) {
          mostrarTela("menu");
          exibirErroVisual(
            erro instanceof Error
              ? `Erro ao iniciar Dungeon: ${erro.message}`
              : "Erro inesperado ao iniciar Dungeon."
          );
        }
      });
    });

  const botoesModo =
    document.querySelectorAll<HTMLButtonElement>("[data-modo-menu]");
  botoesModo.forEach((botao) => {
    botao.addEventListener("click", () => {
      const modo = botao.dataset.modoMenu;
      if (modo === "duelo") {
        modoEscolhido = "duelo";
        mostrarTela("ativa");
        batalhaView = new BatalhaView(telaAtiva, () => {
          mostrarTela("menu");
        });
        batalhaView.montarRegistroPvP();
      } else if (modo === "dungeon") {
        modoEscolhido = "dungeon";
        subtituloModo.textContent = "Modo Dungeon — Selecione seu personagem";
        fecharSubmenu();
        mostrarTela("personagens");
      }
    });
  });

  btnConfirmarPersonagem.addEventListener("click", () => {
    try {
      if (indiceSelecionado === null) {
        exibirErroVisual("Selecione um personagem antes de confirmar.");
        return;
      }

      const escolhida = personagensDisponiveis[indiceSelecionado];
      if (modoEscolhido === "dungeon") {
        mostrarTela("dificuldade");
        return;
      }

      mostrarTela("ativa");
      batalhaView = new BatalhaView(telaAtiva, () => {
        mostrarTela("menu");
      });
      batalhaView.iniciarComClasse(escolhida.fabrica, "duelo");
    } catch (erro: unknown) {
      mostrarTela("menu");
      const mensagem =
        erro instanceof Error
          ? `Erro ao iniciar modo: ${erro.message}`
          : "Erro inesperado ao iniciar modo.";
      exibirErroVisual(mensagem);
    }
  });

  mostrarTela("menu");
}

function inicializarAplicacao(): void {
  try {
    const botaoTema = document.getElementById(
      "btn-tema"
    ) as HTMLButtonElement | null;
    const rotuloTema = document.getElementById("tema-rotulo");

    if (botaoTema && rotuloTema) {
      inicializarTema(botaoTema, rotuloTema);
    }

    inicializarNavegacaoSpa();
  } catch (erro: unknown) {
    const mensagem =
      erro instanceof Error
        ? `Erro ao carregar a Arena: ${erro.message}`
        : "Erro inesperado ao carregar a Arena.";
    exibirErroVisual(mensagem);
  }
}

document.addEventListener("DOMContentLoaded", inicializarAplicacao);
