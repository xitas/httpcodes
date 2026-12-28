'use strict';

// What the service worker (sw.js) saves and what it answers. No caches and no
// page here, so it is tested in Node.
const SwCore = (() => {
  // Written by tools/sw-version.js: do not edit by hand.
  const VERSION = '9729b73f3ff0';
  const FILES = {
    'assets/css/style.css': 'sha256-N/MqfHov9RImOVcAYU4Z83dYJFUOCRLMH1yKNOVADpQ=',
    'assets/css/tokens.css': 'sha256-IGgw618o+GJhNOyY781hl/U2OSawO5ZwVcA86PkJ5Rk=',
    'assets/icons/apple-touch-icon.png': 'sha256-6dB0leRWKsihzTutzfs4uZtoPul4fd6O6ridc9l4EoQ=',
    'assets/icons/favicon-32.png': 'sha256-YmoZZA77xFOKPsOIsGsR/+7SptKamgrwRAAIkH3X9O4=',
    'assets/icons/favicon.svg': 'sha256-OVkKnHNuLRI0XJ/Uf9scYgnnoBPV59RMgmvaQr4/00c=',
    'assets/icons/icon-192.png': 'sha256-AMS7y094FFkPBaGMDtNgMd51idxOJ7NEwqkzGG+ibOk=',
    'assets/icons/icon-512.png': 'sha256-ogq3rkctFOdVZokXW0FNug3iccF+MEkN/RT3ssCr7RE=',
    'assets/icons/icon-maskable-512.png': 'sha256-EaewmyqJCXpHxCy1jWNCsfYVrOdmDd2omwanO6Xub0U=',
    'assets/js/app.js': 'sha256-wNAYCqip/zrxeeNMQHgN5TfJrcGr2G37V7T9AzBMvfY=',
    'assets/js/choose-page.js': 'sha256-jWvmOyirQ/SOflxsaNtWsTcTWvv6wlO4CuVbwxEIPQw=',
    'assets/js/chooser.js': 'sha256-3Oh91jZkaREScztZRIAGhQiVX3hM5h3vIX0WTDgQYs8=',
    'assets/js/code-list.js': 'sha256-75OEz1wu1O6OTsDpnMZ+t4RBOuCTxJb6uCY7Efb1LO0=',
    'assets/js/code-page.js': 'sha256-57ZF62vvgnCnhYFfkfBhl4A1jKV3zHfF8igJxL4S674=',
    'assets/js/codes.js': 'sha256-5qn31K7THYnu2MnF2YRXxdrFdDXhYk0ZoeuFdz30TAs=',
    'assets/js/compare-page.js': 'sha256-E7xd7p7XDxJIzGlDlp7odc3Q6bEMpuSFe09LpasGMJ8=',
    'assets/js/compare.js': 'sha256-/JbQ9UNTQcsDDG6IBQR5F7852uccMbF/nVqZ593FA1c=',
    'assets/js/data/1xx.js': 'sha256-4alnIKCF8sDXMimX4nnuYnvRNNoXwQVoNL9QCMQTeYU=',
    'assets/js/data/2xx.js': 'sha256-7DUU9f64xOwE1ch3BfNU3vStuEOZAb8Psfk4S10wsu0=',
    'assets/js/data/3xx.js': 'sha256-s5beRAivKAXphhJJgi2Bel8fLQoldeZgU4hfuXzU3jY=',
    'assets/js/data/4xx.js': 'sha256-/uyKYJ41b6qmTVspjYmPvQS42BH5mkd1D29v5TrZSAY=',
    'assets/js/data/5xx.js': 'sha256-2DC19CSuDs5fuauV1lUZIBxFpa8Zv+UM0C3+5AVniG8=',
    'assets/js/data/unofficial.js': 'sha256-jikFByRbckY/+raaUUQuziVMP2Ag4iTJ9ZkEVshS8WI=',
    'assets/js/dom.js': 'sha256-2WVeh7uVioqhMDYqJutXbZh11tK4RhE6vSKQjnpCAVY=',
    'assets/js/entry.js': 'sha256-vZzgK3PkemIjh4ZYGtMfK7jhgdIZ1qGwtN3Z+gTLRsE=',
    'assets/js/favorites.js': 'sha256-zRM1dbawEfHF/mfj2jkalLyJWZMUOmiiIRHOoFf2jPo=',
    'assets/js/lists.js': 'sha256-Td18YZ5h+V0PKqhyCvE8rvx9uZSyvbJEi9PFaEPPN1o=',
    'assets/js/pwa.js': 'sha256-k+vQX1OEYAeXTAIau4AFVnJlXXWhe+mG2aRFDrwSDQY=',
    'assets/js/questions.js': 'sha256-+uIn1VwNCmsv9q8hxDnqLX14q6fr2BwhfzwvcVUiVzA=',
    'assets/js/route.js': 'sha256-Awl1hdYiTEj1FEaze2E5avB4uyKrp0MPpaKwOWbsSY8=',
    'assets/js/search.js': 'sha256-rw5OIv64IIhztrJT67TPCckTHrh3Rp6H7iwzWUY1qIo=',
    'assets/js/settings.js': 'sha256-0oxG/iCUPOU0XdXQpsq8i06CtevuzQWi/akppaGumKw=',
    'assets/js/start-page.js': 'sha256-CrPiT9fUzZo1UJURm03cGXx8LQlMHvO0nk+TtV99lm8=',
    'assets/js/theme.js': 'sha256-QaALidqZTWvoFISwJpEq9vk8wzP2nHx6GwPcgMSoZ8Y=',
    'index.html': 'sha256-R3CZCfFY2619n8jVUx5QvANOartA5iS0PlLkL6wodEo=',
    'manifest.webmanifest': 'sha256-4pDaTGL94Ur3J/G4JpEst67BLCqJwQhJnpih1cIYoMU=',
  };
  // End of what tools/sw-version.js writes.

  // Caches are shared with every other app on the same origin.
  const PREFIX = 'httpcodes-';
  const CACHE = `${PREFIX}${VERSION}`;
  const PAGE = 'index.html';

  // The saved file that answers a request, by its path in the app's folder, or
  // null to leave the request to the browser.
  function keyFor(method, url, scope) {
    if (method !== 'GET' || !URL.canParse(url)) return null;
    const { origin, pathname, search } = new URL(url);
    const home = new URL(scope);
    if (origin !== home.origin || !pathname.startsWith(home.pathname)) return null;
    const path = pathname.slice(home.pathname.length);
    // The page is the same with any query, such as one that another site adds.
    if (path === '' || path === PAGE) return PAGE;
    return !search && Object.hasOwn(FILES, path) ? path : null;
  }

  // The caches to delete: old ones of this app only.
  const stale = (names) => names.filter((name) => name.startsWith(PREFIX) && name !== CACHE);

  return { VERSION, FILES, CACHE, keyFor, stale };
})();
