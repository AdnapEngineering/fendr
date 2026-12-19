// Part of the service worker; see vite.config.ts. Lets a page ask a waiting version to take over, for
// when the browser did not do it by itself. src/lib/update.ts says when that is.
self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});
