/* Pantalla de carga · «Aterrizaje»
 * Las letras de «higuera» suben en cascada mientras carga la escena (fotos de nubes y fuente);
 * una línea finísima sigue el progreso real. Cuando todo está listo, el punto cae y aterriza
 * (se aplasta y rebota, como en la animación del logo) y la palabra vuela hasta su sitio en la
 * barra mientras el azul se disuelve sobre el cielo ya dibujado: sin cortes. */

export interface Loader {
  progress(p: number): void;
  done(): void;
}

export function createLoader(opts: { reduce: boolean; onFinish?: () => void }): Loader {
  const el = document.querySelector<HTMLElement>('[data-loader]');
  const noop: Loader = { progress() {}, done() {} };
  if (!el) {
    queueMicrotask(() => opts.onFinish?.());
    return noop;
  }
  const bar = el.querySelector<HTMLElement>('[data-loader-bar]')!;
  const word = el.querySelector<SVGSVGElement>('[data-loader-word]')!;
  const root = document.documentElement;

  // en la misma sesión la segunda visita va más rápido (la caché ya tiene todo)
  let seen = false;
  try {
    seen = sessionStorage.getItem('cielo-aterrizaje') === '1';
    sessionStorage.setItem('cielo-aterrizaje', '1');
  } catch {
    /* sin almacenamiento: entrada normal */
  }
  if (seen) el.classList.add('is-quick');
  // las letras terminan de subir en este tiempo: el punto nunca cae antes
  const intro = opts.reduce ? 0 : seen ? 0.32 : 1.46;
  const minFill = opts.reduce ? 0.2 : seen ? 0.5 : 1.3; // segundos mínimos para llenar la línea

  let target = 0;
  let shown = 0;
  let finished = false;
  let leaving = false;
  let last = performance.now();
  const t0 = last;

  const leave = () => {
    if (leaving) return;
    leaving = true;
    el.classList.add('is-landing');
    const land = opts.reduce ? 0 : 780;
    setTimeout(() => {
      // la palabra viaja a la barra (mismo trazado, mismo color): al llegar, son una sola
      const to = document.querySelector('.bar__name svg')?.getBoundingClientRect();
      const from = word.getBoundingClientRect();
      if (to && to.width > 0 && from.width > 0) {
        const s = to.width / from.width;
        word.style.transform = `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${s})`;
      }
      el.classList.add('is-done');
      root.classList.remove('is-loading');
      opts.onFinish?.();
      const end = () => el.remove();
      el.addEventListener('transitionend', (ev) => ev.target === el && ev.propertyName === 'background-color' && end());
      setTimeout(end, 2200);
    }, land);
  };

  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    // nunca más rápido que el llenado mínimo, nunca por delante del progreso real
    const goal = finished ? 1 : Math.min(target, 0.96);
    shown = Math.min(goal, shown + dt / minFill);
    bar.style.setProperty('--p', shown.toFixed(4));
    if (finished && shown >= 1 && (now - t0) / 1000 >= intro) {
      setTimeout(leave, opts.reduce ? 0 : 120);
      return;
    }
    requestAnimationFrame(frame);
  };
  root.classList.add('is-loading');
  requestAnimationFrame(frame);

  // red de seguridad: pase lo que pase, a los 12 s la web queda a la vista
  setTimeout(() => {
    finished = true;
  }, 12000);

  return {
    progress(p) {
      target = Math.max(target, Math.min(1, p));
    },
    done() {
      target = 1;
      finished = true;
    },
  };
}
