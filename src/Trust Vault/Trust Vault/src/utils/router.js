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
  return window.location.hash.slice(1) || '/landing';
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
