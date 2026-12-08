import { Atributo } from '../personagens/nucleo/Tipos';

/** Ordem fixa dos atributos exibida na criação e no painel. */
export const ATRIBUTOS: readonly Atributo[] = Object.freeze([
  Atributo.FORCA,
  Atributo.AGILIDADE,
  Atributo.RESISTENCIA,
  Atributo.VITALIDADE,
  Atributo.INTELIGENCIA,
  Atributo.CARISMA,
]);

/** Rótulos em português para cada atributo. */
export const ROTULOS_DE_ATRIBUTO: Readonly<Record<Atributo, string>> =
  Object.freeze({
    [Atributo.FORCA]: 'Força',
    [Atributo.AGILIDADE]: 'Agilidade',
    [Atributo.RESISTENCIA]: 'Resistência',
    [Atributo.VITALIDADE]: 'Vitalidade',
    [Atributo.INTELIGENCIA]: 'Inteligência',
    [Atributo.CARISMA]: 'Carisma',
  });
