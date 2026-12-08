import { Personagem } from "../domain/base/Personagem.js";
import {
  Arqueiro,
  Clerigo,
  Guerreiro,
  Mago,
  Paladino,
} from "../domain/classes/index.js";
import { inicializarTema } from "./theme.js";

function criarInstanciasClassesDisponiveis(): Personagem[] {
  return [
    new Guerreiro(),
    new Mago(),
    new Arqueiro(),
    new Paladino(),
    new Clerigo(),
  ];
}

function exibirErroVisual(mensagem: string): void {
  const containerErro = document.getElementById("erro-ui");
  if (!containerErro) {
    return;
  }
  containerErro.textContent = mensagem;
  containerErro.hidden = false;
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

function criarCardPersonagem(personagem: Personagem): HTMLElement {
  const card = document.createElement("article");
  card.className = "classe-card";

  const cabecalho = document.createElement("div");
  cabecalho.className = "classe-card-cabecalho";

  const titulo = document.createElement("h3");
  titulo.className = "classe-nome";
  titulo.textContent = personagem.classe;

  const badgeHabilidade = document.createElement("span");
  badgeHabilidade.className = "classe-habilidade";
  badgeHabilidade.textContent = `${personagem.nomeHabilidadeEspecial} (${personagem.custoHabilidadeEspecial} EN)`;

  cabecalho.append(titulo, badgeHabilidade);

  const descricao = document.createElement("p");
  descricao.className = "classe-descricao";
  descricao.textContent = personagem.descricao;

  const listaAtributos = document.createElement("ul");
  listaAtributos.className = "classe-atributos";
  listaAtributos.append(
    criarItemAtributo("Vida", personagem.vidaMaxima),
    criarItemAtributo("Ataque", personagem.ataque),
    criarItemAtributo("Defesa", personagem.defesa),
    criarItemAtributo("Energia", personagem.energia)
  );

  card.append(cabecalho, descricao, listaAtributos);
  return card;
}

function configurarMenuPrincipal(): void {
  const botoesModo = document.querySelectorAll<HTMLButtonElement>("[data-modo-menu]");
  const avisoModo = document.getElementById("aviso-modo");

  if (!avisoModo) {
    return;
  }

  botoesModo.forEach((botao) => {
    botao.addEventListener("click", () => {
      if (botao.hasAttribute("data-href-duelo")) {
        window.location.href = "./duelo.html";
        return;
      }
      const nomeModo = botao.dataset.modoMenu ?? "Este modo";
      avisoModo.textContent = `${nomeModo}: Em desenvolvimento — disponível em breve.`;
      avisoModo.hidden = false;
    });
  });
}

function renderizarClassesDisponiveis(): void {
  const gridClasses = document.getElementById("lista-classes");
  if (!gridClasses) {
    return;
  }

  const personagens = criarInstanciasClassesDisponiveis();
  gridClasses.replaceChildren(...personagens.map(criarCardPersonagem));
}

function inicializarAplicacao(): void {
  try {
    const botaoTema = document.getElementById("btn-tema") as HTMLButtonElement | null;
    const rotuloTema = document.getElementById("tema-rotulo");

    if (botaoTema && rotuloTema) {
      inicializarTema(botaoTema, rotuloTema);
    }

    configurarMenuPrincipal();
    renderizarClassesDisponiveis();
  } catch (erro: unknown) {
    const mensagem =
      erro instanceof Error
        ? `Erro ao carregar a Arena: ${erro.message}`
        : "Erro inesperado ao carregar a Arena.";
    exibirErroVisual(mensagem);
  }
}

document.addEventListener("DOMContentLoaded", inicializarAplicacao);
