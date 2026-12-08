import { Personagem } from "../domain/base/Personagem.js";
import {
  Arqueiro,
  Clerigo,
  Guerreiro,
  Mago,
  Paladino,
} from "../domain/classes/index.js";
import { BatalhaView } from "./battle/BatalhaView.js";
import { DungeonView } from "./dungeon/DungeonView.js";
import { inicializarTema } from "./theme.js";

type TelaId = "start" | "modos" | "personagens" | "ativa";
type ModoJogavel = "duelo" | "dungeon";

interface OpcaoClasseMenu {
  fabrica: () => Personagem;
  amostra: Personagem;
}

const CATALOGO_CLASSES_MENU: Array<() => Personagem> = [
  () => new Guerreiro("Herói Guerreiro", "jog-guerreiro"),
  () => new Mago("Herói Mago", "jog-mago"),
  () => new Arqueiro("Herói Arqueiro", "jog-arqueiro"),
  () => new Paladino("Herói Paladino", "jog-paladino"),
  () => new Clerigo("Herói Clérigo", "jog-clerigo"),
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

function renderizarDetalhesClasse(
  containerDetalhes: HTMLElement,
  personagem: Personagem
): void {
  const resumo = personagem.obterResumoHabilidade();

  const cabecalho = document.createElement("div");
  cabecalho.className = "classe-card-cabecalho";

  const titulo = document.createElement("h3");
  titulo.className = "classe-nome";
  titulo.textContent = personagem.classe;

  const badge = document.createElement("span");
  badge.className = "classe-habilidade";
  badge.textContent = `${resumo.nome} (${resumo.custo} EN)`;

  cabecalho.append(titulo, badge);

  const descricao = document.createElement("p");
  descricao.className = "classe-descricao";
  descricao.textContent = `${personagem.descricao} Especial: ${resumo.descricao}`;

  const listaAtributos = document.createElement("ul");
  listaAtributos.className = "classe-atributos";
  listaAtributos.append(
    criarItemAtributo("Vida", personagem.vidaMaxima),
    criarItemAtributo("Ataque", personagem.ataque),
    criarItemAtributo("Defesa", personagem.defesa),
    criarItemAtributo("Energia", personagem.energia)
  );

  containerDetalhes.replaceChildren(cabecalho, descricao, listaAtributos);
}

function inicializarNavegacaoSpa(): void {
  const telaStart = document.getElementById("tela-start");
  const telaModos = document.getElementById("tela-modos");
  const telaPersonagens = document.getElementById("tela-personagens");
  const telaAtiva = document.getElementById("tela-ativa");

  const btnIniciar = document.getElementById("btn-iniciar-jogo");
  const btnVoltarStart = document.getElementById("btn-voltar-start");
  const btnVoltarModos = document.getElementById("btn-voltar-modos");
  const btnConfirmarPersonagem = document.getElementById(
    "btn-confirmar-personagem"
  );
  const avisoModo = document.getElementById("aviso-modo");
  const subtituloModo = document.getElementById("subtitulo-modo-selecionado");
  const listaClasses = document.getElementById("lista-classes");
  const detalhePersonagem = document.getElementById("detalhe-personagem");

  if (
    !telaStart ||
    !telaModos ||
    !telaPersonagens ||
    !telaAtiva ||
    !btnIniciar ||
    !btnVoltarStart ||
    !btnVoltarModos ||
    !btnConfirmarPersonagem ||
    !avisoModo ||
    !subtituloModo ||
    !listaClasses ||
    !detalhePersonagem
  ) {
    throw new Error("Elementos essenciais da interface não encontrados no HTML.");
  }

  const classesDisponiveis: OpcaoClasseMenu[] = CATALOGO_CLASSES_MENU.map(
    (fabrica) => ({
      fabrica,
      amostra: fabrica(),
    })
  );

  let modoEscolhido: ModoJogavel = "duelo";
  let indiceClasseSelecionada = 0;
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

  const mostrarTela = (destino: TelaId): void => {
    limparErroVisual();
    if (destino !== "ativa") {
      desmontarViewsAtivas();
    }
    if (destino !== "modos") {
      avisoModo.hidden = true;
    }

    telaStart.hidden = destino !== "start";
    telaModos.hidden = destino !== "modos";
    telaPersonagens.hidden = destino !== "personagens";
    telaAtiva.hidden = destino !== "ativa";
  };

  const atualizarSelecaoPersonagens = (): void => {
    const botoes = listaClasses.querySelectorAll<HTMLButtonElement>(".slot-classe-btn");
    botoes.forEach((btn, idx) => {
      const ativo = idx === indiceClasseSelecionada;
      btn.classList.toggle("ativo", ativo);
      btn.setAttribute("aria-selected", String(ativo));
    });

    const escolhida = classesDisponiveis[indiceClasseSelecionada];
    renderizarDetalhesClasse(detalhePersonagem, escolhida.amostra);
    subtituloModo.textContent =
      modoEscolhido === "dungeon"
        ? "Modo selecionado: Modo Dungeon (Exploração)"
        : "Modo selecionado: Modo Duelo 1v1";
  };

  const montarSlotsClasses = (): void => {
    const botoes = classesDisponiveis.map((item, indice) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "slot-classe-btn";
      btn.setAttribute("role", "option");
      btn.dataset.classeNome = item.amostra.classe;

      const sigla = document.createElement("span");
      sigla.className = "slot-classe-sigla";
      sigla.textContent = item.amostra.classe.slice(0, 2).toUpperCase();

      const rotulo = document.createElement("span");
      rotulo.className = "slot-classe-nome";
      rotulo.textContent = item.amostra.classe;

      btn.append(sigla, rotulo);
      btn.addEventListener("click", () => {
        indiceClasseSelecionada = indice;
        atualizarSelecaoPersonagens();
      });
      return btn;
    });

    listaClasses.replaceChildren(...botoes);
    atualizarSelecaoPersonagens();
  };

  montarSlotsClasses();

  btnIniciar.addEventListener("click", () => {
    mostrarTela("modos");
  });

  btnVoltarStart.addEventListener("click", () => {
    mostrarTela("start");
  });

  btnVoltarModos.addEventListener("click", () => {
    mostrarTela("modos");
  });

  const botoesModo = document.querySelectorAll<HTMLButtonElement>("[data-modo-menu]");
  botoesModo.forEach((botao) => {
    botao.addEventListener("click", () => {
      const modo = botao.dataset.modoMenu;
      if (modo === "duelo" || modo === "dungeon") {
        modoEscolhido = modo;
        atualizarSelecaoPersonagens();
        mostrarTela("personagens");
        return;
      }

      avisoModo.textContent =
        "Modo Automático: Em desenvolvimento — disponível em breve.";
      avisoModo.hidden = false;
    });
  });

  btnConfirmarPersonagem.addEventListener("click", () => {
    try {
      const classeEscolhida = classesDisponiveis[indiceClasseSelecionada];
      mostrarTela("ativa");

      if (modoEscolhido === "dungeon") {
        dungeonView = new DungeonView(telaAtiva, () => {
          mostrarTela("modos");
        });
        dungeonView.montar();
        return;
      }

      batalhaView = new BatalhaView(telaAtiva, () => {
        mostrarTela("modos");
      });
      batalhaView.iniciarComClasse(classeEscolhida.fabrica, "duelo");
    } catch (erro: unknown) {
      mostrarTela("modos");
      const mensagem =
        erro instanceof Error
          ? `Erro ao iniciar modo: ${erro.message}`
          : "Erro inesperado ao iniciar modo.";
      exibirErroVisual(mensagem);
    }
  });

  mostrarTela("start");
}

function inicializarAplicacao(): void {
  try {
    const botaoTema = document.getElementById("btn-tema") as HTMLButtonElement | null;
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
