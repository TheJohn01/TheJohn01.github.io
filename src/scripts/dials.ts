// Mostradores (src/components/charts/Dials.astro): o ponteiro parte do zero e assenta no valor, com a mola
// do design, quando o mostrador entra no ecrã. O HTML já traz o ponteiro no valor, para quem não tem JavaScript.

export function initDials(): void {
  const dials = [...document.querySelectorAll<HTMLElement>('.dial')];
  if (dials.length === 0) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;

  const root = document.documentElement;
  // Põe os ponteiros no zero sem transição (o CSS desliga-a enquanto não há .is-set)...
  root.classList.add('dials-armed');
  // ...e só depois de esse estado estar desenhado começa a observar, para a subida ser animada.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add('is-set');
            observer.unobserve(entry.target);
          }
        },
        { threshold: 0.6 },
      );
      for (const dial of dials) observer.observe(dial);
    }),
  );
}
