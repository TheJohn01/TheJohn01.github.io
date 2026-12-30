// Botão de tema claro/escuro.
// O tema inicial é aplicado cedo por um script em Base.astro (para não piscar);
// aqui só se trata do clique. O texto do botão diz a ação ("Modo claro" no escuro), por isso não leva aria-pressed.
import type { Theme } from '../lib/ascii';

const STORAGE_KEY = 'dp-theme';

const root = document.documentElement;

export function currentTheme(): Theme {
  return root.classList.contains('dusk') ? 'dusk' : 'day';
}

/** Liga o botão #theme-toggle. `onChange` corre depois de cada troca. */
export function initThemeToggle(onChange: (theme: Theme) => void): void {
  const button = document.getElementById('theme-toggle');
  if (!button) return;

  button.addEventListener('click', () => {
    const next: Theme = currentTheme() === 'dusk' ? 'day' : 'dusk';
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Sem acesso ao armazenamento (ex.: modo privado): o tema muda na mesma.
    }
    const swap = () => {
      root.classList.toggle('dusk', next === 'dusk');
      onChange(next);
    };
    // A página desvanece como uma só imagem: com transições de CSS, os gradientes mudavam de repente e o resto não.
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still || !('startViewTransition' in document)) swap();
    else document.startViewTransition(swap);
  });
}
