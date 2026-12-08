/**
 * Painel de informações de um personagem.
 *
 * Só lê getters públicos do domínio; nenhuma regra de batalha é calculada aqui.
 */

import { REGISTRO_DE_CLASSES } from '../personagens/classes/personagens';
import { Invocador } from '../personagens/classes/Invocador';
import type { Habilidade } from '../personagens/nucleo/Habilidade';
import type { Personagem } from '../personagens/nucleo/Personagem';
import { ClasseDePersonagem } from '../personagens/nucleo/Tipos';
import { criarElemento, limpar } from './dom';
import { ATRIBUTOS, ROTULOS_DE_ATRIBUTO } from './rotulos';

/** Formata números inteiros ou com uma casa decimal. */
function formatarNumero(valor: number): string {
  return Number.isInteger(valor) ? String(valor) : valor.toFixed(1);
}

/** Formata uma fração (0–1) como porcentagem. */
function formatarPorcentagem(valor: number): string {
  return `${Math.round(valor * 100)}%`;
}

/** Monta uma barra de recurso com rótulo e valores. */
function criarBarra(
  rotulo: string,
  classe: string,
  atual: number,
  maximo: number,
): HTMLElement {
  const grupo = criarElemento('div', undefined, 'recurso');
  const cabecalho = criarElemento('div', undefined, 'recurso-cabecalho');
  cabecalho.append(
    criarElemento('span', rotulo),
    criarElemento(
      'span',
      `${formatarNumero(Math.max(0, atual))} / ${formatarNumero(
        Math.max(0, maximo),
      )}`,
    ),
  );

  const barra = criarElemento('progress', undefined, classe);
  barra.max = Math.max(1, Math.round(maximo));
  barra.value = Math.max(0, Math.round(atual));
  grupo.append(cabecalho, barra);
  return grupo;
}

/** Adiciona um par rótulo/valor a uma lista de definições. */
function adicionarPar(lista: HTMLElement, rotulo: string, valor: string): void {
  lista.append(
    criarElemento('dt', rotulo),
    criarElemento('dd', valor),
  );
}

/** Renderiza o painel completo dentro do contêiner informado. */
export function renderizarPainel(
  container: HTMLElement,
  personagem: Personagem,
  habilidades: readonly Habilidade[],
): void {
  limpar(container);

  const metadados = REGISTRO_DE_CLASSES[personagem.classe];
  const cabecalho = criarElemento('header', undefined, 'painel-cabecalho');
  cabecalho.append(
    criarElemento('h3', personagem.nome),
    criarElemento(
      'p',
      `${metadados.nomeExibido} • Nível ${personagem.nivel}`,
      'painel-subtitulo',
    ),
  );
  container.append(cabecalho);

  container.append(
    criarBarra(
      'Vida',
      'barra-vida',
      personagem.pontosDeVida,
      personagem.pontosDeVidaMaximos,
    ),
  );
  if (personagem.usaMana) {
    container.append(
      criarBarra('Mana', 'barra-mana', personagem.mana, personagem.manaMaxima),
    );
  }
  container.append(
    criarElemento(
      'p',
      `Escudo: ${formatarNumero(personagem.escudo)}`,
      'linha-recurso',
    ),
  );

  const atributos = personagem.atributos();
  const listaDeAtributos = criarElemento('dl', undefined, 'lista-atributos');
  for (const atributo of ATRIBUTOS) {
    adicionarPar(
      listaDeAtributos,
      ROTULOS_DE_ATRIBUTO[atributo],
      String(atributos[atributo]),
    );
  }
  container.append(listaDeAtributos);

  const derivados = criarElemento('dl', undefined, 'lista-derivados');
  adicionarPar(derivados, 'Ataque físico', formatarNumero(personagem.ataqueFisico));
  adicionarPar(derivados, 'Ataque mágico', formatarNumero(personagem.ataqueMagico));
  adicionarPar(derivados, 'Defesa física', formatarNumero(personagem.defesaFisica));
  adicionarPar(derivados, 'Defesa mágica', formatarNumero(personagem.defesaMagica));
  adicionarPar(derivados, 'Esquiva', formatarPorcentagem(personagem.esquiva));
  adicionarPar(derivados, 'Iniciativa', formatarNumero(personagem.iniciativa));
  adicionarPar(
    derivados,
    'Crítico base',
    formatarPorcentagem(personagem.chanceDeCriticoBase),
  );
  container.append(derivados);

  const secaoDeEfeitos = criarElemento('section', undefined, 'secao-painel');
  secaoDeEfeitos.append(criarElemento('h4', 'Efeitos ativos'));
  if (personagem.efeitosAtivos.length === 0) {
    secaoDeEfeitos.append(
      criarElemento('p', 'Nenhum efeito ativo.', 'texto-suave'),
    );
  } else {
    const lista = criarElemento('ul', undefined, 'lista-efeitos');
    for (const efeito of personagem.efeitosAtivos) {
      lista.append(
        criarElemento(
          'li',
          `${efeito.nome} — ${efeito.duracao} turno(s), ${efeito.categoria}`,
        ),
      );
    }
    secaoDeEfeitos.append(lista);
  }
  container.append(secaoDeEfeitos);

  const recursos = criarElemento('section', undefined, 'secao-painel');
  recursos.append(criarElemento('h4', 'Recursos da classe'));
  let possuiRecurso = false;

  if (personagem.classe === ClasseDePersonagem.PALADINO) {
    recursos.append(
      criarElemento('p', `Ouro: ${formatarNumero(personagem.ouro)}`),
    );
    possuiRecurso = true;
  }
  if (personagem.classe === ClasseDePersonagem.ALQUIMISTA) {
    recursos.append(
      criarElemento('p', `Munição: ${formatarNumero(personagem.municao)}`),
    );
    possuiRecurso = true;
  }
  if (personagem instanceof Invocador) {
    possuiRecurso = true;
    if (personagem.criaturas.length === 0) {
      recursos.append(criarElemento('p', 'Nenhuma criatura ativa.', 'texto-suave'));
    } else {
      const lista = criarElemento('ul', undefined, 'lista-criaturas');
      for (const criatura of personagem.criaturas) {
        lista.append(
          criarElemento(
            'li',
            `${criatura.nome} — vida ${formatarNumero(
              criatura.vida,
            )}/${formatarNumero(criatura.vidaMaxima)}, ${
              criatura.duracao
            } turno(s)`,
          ),
        );
      }
      recursos.append(lista);
    }
  }
  if (!possuiRecurso) {
    recursos.append(
      criarElemento('p', 'Esta classe não usa recursos extras.', 'texto-suave'),
    );
  }
  container.append(recursos);

  const secaoDeHabilidades = criarElemento(
    'section',
    undefined,
    'secao-painel',
  );
  secaoDeHabilidades.append(criarElemento('h4', 'Habilidades equipadas'));
  if (habilidades.length === 0) {
    secaoDeHabilidades.append(
      criarElemento('p', 'Nenhuma habilidade equipada.', 'texto-suave'),
    );
  } else {
    const lista = criarElemento('ul', undefined, 'lista-habilidades-painel');
    for (const habilidade of habilidades) {
      const custo = habilidade.custoAtual(
        personagem.nivel,
        personagem.manaMaxima,
      );
      lista.append(
        criarElemento(
          'li',
          `${habilidade.nome} — mana ${custo} • recarga ${
            habilidade.recargaRestante
          }/${habilidade.cooldownAtual(personagem.nivel)}`,
        ),
      );
    }
    secaoDeHabilidades.append(lista);
  }
  container.append(secaoDeHabilidades);
}
