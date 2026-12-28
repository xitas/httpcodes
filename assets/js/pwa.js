'use strict';

// Offline use: the service worker, and the bar that offers a new version. app.js
// loads this file when the page is complete.
const Pwa = (() => {
  const LOCAL = ['localhost', '127.0.0.1', '[::1]'];

  // nodes: { updateBar, updateReload }. onUpdate() is called when a new version
  // is ready, and onReload() before the page is loaded again for it.
  function create(nodes, { onUpdate, onReload }) {
    const { protocol, hostname } = window.location;
    // Browsers have it only where nobody can change the files on the way.
    const { serviceWorker } = window.navigator;
    if (!serviceWorker || (protocol !== 'https:' && !LOCAL.includes(hostname))) return;
    let waitingWorker = null;
    let isReloading = false;

    function offer(worker) {
      waitingWorker = worker;
      nodes.updateBar.hidden = false;
      onUpdate();
    }

    function watch(registration) {
      const waitFor = (worker) =>
        worker?.addEventListener('statechange', () => {
          // The first worker has no older version to replace.
          if (worker.state === 'installed' && serviceWorker.controller) offer(worker);
        });
      if (registration.waiting && serviceWorker.controller) offer(registration.waiting);
      waitFor(registration.installing);
      registration.addEventListener('updatefound', () => waitFor(registration.installing));
    }

    nodes.updateReload.addEventListener('click', () => {
      isReloading = true;
      onReload();
      // Another window may already have switched to the new version.
      if (waitingWorker.state === 'installed') waitingWorker.postMessage({ type: 'skip-waiting' });
      else window.location.reload();
    });

    serviceWorker.addEventListener('controllerchange', () => {
      // Only after the reader pressed Reload.
      if (isReloading) window.location.reload();
    });
    // Without a service worker only the offline use is missing.
    serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' }).then(watch).catch(() => {});
  }

  return { create };
})();
