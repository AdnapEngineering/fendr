import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './App';
import { watchInstall } from './lib/install';
import './styles.css';

watchInstall();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Starts once the page has loaded, so saving the app for offline does not slow the first photo.
registerSW();
