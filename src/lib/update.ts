import { isPreloading } from './preload';

/** How long nothing may have loaded before asking, in milliseconds. */
const QUIET = 1500;

/**
 * Makes sure that a new version takes over. It does by itself, but Chrome can drop that: it stops
 * the old version once it is idle, and a photo asked for in that moment starts it again for good.
 * The visitor would then stay on the old version until their next visit.
 *
 * Asking again works once: Chrome can drop that too, and then ignores the rest. So this waits until
 * nothing is loading. It doesn't reload the page instead, because Chrome can leave that hanging when
 * the versions change places at the same time.
 */
export function finishUpdates(registration: ServiceWorkerRegistration) {
  let lastLoad = performance.now();
  new PerformanceObserver(() => (lastLoad = performance.now())).observe({ type: 'resource' });
  const quiet = () =>
    performance.now() - lastLoad >= QUIET &&
    !isPreloading() &&
    // A lazy photo may not have been asked for yet, and then it is never complete.
    [...document.images].every(image => image.complete || image.loading === 'lazy');

  function watch(worker: ServiceWorker | null) {
    if (!worker) return;
    const timer = setInterval(() => {
      if (worker.state === 'installing') return;
      if (worker.state === 'installed') {
        if (!quiet()) return;
        worker.postMessage({ type: 'SKIP_WAITING' });
      }
      clearInterval(timer);
    }, QUIET / 3);
  }
  watch(registration.waiting);
  watch(registration.installing);
  registration.addEventListener('updatefound', () => watch(registration.installing));
}
