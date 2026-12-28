'use strict';

// Offline use and installing: the service worker, the bar that offers a new
// version, the manifest and "Install app". app.js loads this file when the page is
// complete.
const Pwa = (() => {
  const LOCAL = ['localhost', '127.0.0.1', '[::1]'];

  // nodes: { updateBar, updateReload, installItem }. onUpdate() is called when a
  // new version is ready, onReload() before the page is loaded again for it, and
  // onInstall() when "Install app" was pressed.
  function create(nodes, { onUpdate, onReload, onInstall }) {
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

    // ===== Installing =====

    let installEvent = null;
    function offerInstall(event) {
      installEvent = event;
      nodes.installItem.hidden = !event;
    }
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault(); // The menu has it, so no bar of the browser.
      offerInstall(event);
    });
    window.addEventListener('appinstalled', () => offerInstall(null));
    nodes.installItem.addEventListener('click', () => {
      const event = installEvent;
      // The browser allows one answer for each event, and may send another.
      offerInstall(null);
      onInstall();
      event.prompt();
    });

    // Not in the page itself, because browsers refuse it from a file on disk.
    const manifest = document.createElement('link');
    manifest.rel = 'manifest';
    manifest.href = 'manifest.webmanifest';
    document.head.append(manifest);
  }

  return { create };
})();
