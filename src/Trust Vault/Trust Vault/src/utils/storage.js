// Trust Vault — localStorage Wrapper

const PREFIX = 'tv_';

export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch (e) {
    console.warn('Storage save failed:', e);
  }
}

export function load(key, fallback = null) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function remove(key) {
  localStorage.removeItem(PREFIX + key);
}

export function addToHistory(entry) {
  const history = load('history', []);
  history.unshift({ ...entry, timestamp: new Date().toISOString() });
  if (history.length > 50) history.pop();
  save('history', history);
}
