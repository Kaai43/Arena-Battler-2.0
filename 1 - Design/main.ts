interface OpcaoDeClasse {
  readonly valor: string;
  readonly rotulo: string;
}

const CLASSES_DISPONIVEIS: readonly OpcaoDeClasse[] = [
  { valor: 'BARBARO', rotulo: 'Bárbaro' },
  { valor: 'PALADINO', rotulo: 'Paladino' },
  { valor: 'ARQUEIRO', rotulo: 'Arqueiro' },
  { valor: 'ALQUIMISTA', rotulo: 'Alquimista' },
  { valor: 'INVOCADOR', rotulo: 'Invocador' },
  { valor: 'VAMPIRO', rotulo: 'Vampiro' },
];

const selectClasse = document.getElementById(
  'classe-personagem',
) as HTMLSelectElement | null;

if (selectClasse) {
  for (const classe of CLASSES_DISPONIVEIS) {
    const option = document.createElement('option');
    option.value = classe.valor;
    option.textContent = classe.rotulo;
    selectClasse.appendChild(option);
  }
}

const form = document.getElementById('form-personagem');
if (form) {
  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
  });
}
