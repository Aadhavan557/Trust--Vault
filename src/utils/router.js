// Trust Vault — SPA Hash Router
const routes = {};
let currentCleanup = null;

export function registerRoute(path, handler) {
  routes[path] = handler;
}

export function navigate(path) {
  window.location.hash = path;
}

export function getCurrentRoute() {
  let hash = window.location.hash.slice(1);
  // Strip out query parameters (e.g. ?id=123) for route matching
  if (hash.includes('?')) {
    hash = hash.split('?')[0];
  }
  return hash || '/landing';
}

async function handleRoute() {
  const path = getCurrentRoute();
  const app = document.getElementById('app');
  
  if (currentCleanup && typeof currentCleanup === 'function') {
    currentCleanup();
    currentCleanup = null;
  }

  const handler = routes[path];
  if (handler) {
    app.innerHTML = '';
    app.className = 'page-enter';
    currentCleanup = await handler(app);
  } else {
    navigate('/landing');
  }
}

export function initRouter() {
  window.addEventListener('hashchange', handleRoute);
  handleRoute();
}
