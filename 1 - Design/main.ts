interface OpcaoDeClasse {
  readonly valor: string;
  readonly rotulo: string;
}

const CLASSES_DISPONIVEIS: readonly OpcaoDeClasse[] = [
  { valor: 'GUERREIRO', rotulo: 'Guerreiro' },
  { valor: 'MAGO', rotulo: 'Mago' },
  { valor: 'INVOCADOR', rotulo: 'Invocador' },
  { valor: 'NECROMANTE', rotulo: 'Necromante' },
  { valor: 'ARQUEIRO', rotulo: 'Arqueiro' },
  { valor: 'CURANDEIRO', rotulo: 'Curandeiro' },
  { valor: 'CLERIGO', rotulo: 'Clérigo' },
  { valor: 'BARBARO', rotulo: 'Bárbaro' },
  { valor: 'PALADINO', rotulo: 'Paladino' },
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
