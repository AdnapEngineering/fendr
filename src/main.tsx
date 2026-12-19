import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './App';
import { watchInstall } from './lib/install';
import { finishUpdates } from './lib/update';
import './styles.css';

watchInstall();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

let reloading = false;
function reloadOnce() {
  if (reloading) return;
  reloading = true;
  window.location.reload();
}
// A new version can take over before registerSW is ready to notice: on a slow connection, Safari
// looks for one before the page has finished loading. On a first visit there is nothing to replace.
if (navigator.serviceWorker?.controller) {
  navigator.serviceWorker.addEventListener('controllerchange', reloadOnce);
}
// Starts once the page has loaded, so saving the app for offline does not slow the first photo.
registerSW({
  onNeedReload: reloadOnce,
  onRegisteredSW: (_url, registration) => registration && finishUpdates(registration),
});
