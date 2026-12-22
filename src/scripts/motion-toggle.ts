// Botão do rodapé que pausa o movimento contínuo (campo de cor, gotas e brilho do vidro) e guarda a escolha.
const STORAGE_KEY = 'dp-motion';

export function initMotionToggle(): void {
  const button = document.getElementById('motion-toggle');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!button || reduced || !document.querySelector('.sky')) return;

  const apply = (paused: boolean): void => {
    document.documentElement.classList.toggle('motion-paused', paused);
    button.textContent = paused ? 'Retomar animações' : 'Pausar animações';
  };
  let paused = false;
  try {
    paused = localStorage.getItem(STORAGE_KEY) === 'paused';
  } catch {
    // Sem acesso ao armazenamento: começa com movimento.
  }
  apply(paused);
  button.hidden = false;
  button.addEventListener('click', () => {
    paused = !paused;
    apply(paused);
    try {
      localStorage.setItem(STORAGE_KEY, paused ? 'paused' : 'on');
    } catch {
      // A pausa vale só para esta página.
    }
  });
}
