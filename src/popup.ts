import { getAvailableFunctions, FunctionMetadata } from './template-engine';
import { getFavorites, getUsage } from './shared/storage';

/**
 * Toolbar popup: the one-click entry point into the library.
 *
 * Field research showed the biggest gap was discoverability — the `$$`
 * syntax only made sense after reading the store listing. The popup shows
 * every function (favorites and most-used first), and clicking one sends it
 * to the background, which relays it to the active tab (injecting the
 * content script first if the tab predates the extension).
 */
const search = document.getElementById('search') as HTMLInputElement;
const list = document.getElementById('list') as HTMLUListElement;

let functions: FunctionMetadata[] = [];
let favorites: string[] = [];
let usage: Record<string, number> = {};
let visible: FunctionMetadata[] = [];
let currentIndex = -1;

async function load(): Promise<void> {
  [functions, favorites, usage] = await Promise.all([
    getAvailableFunctions(),
    getFavorites(),
    getUsage(),
  ]);
  render();
}

function render(): void {
  const query = search.value.trim().toLowerCase();
  visible = functions
    .filter((fn) =>
      !query ||
      fn.name.toLowerCase().includes(query) ||
      (fn.description || '').toLowerCase().includes(query))
    .sort((a, b) => {
      const favorite =
        Number(favorites.includes(b.name)) - Number(favorites.includes(a.name));
      if (favorite) return favorite;
      return (usage[b.name] || 0) - (usage[a.name] || 0) || a.name.localeCompare(b.name);
    });

  currentIndex = visible.length ? 0 : -1;
  if (!visible.length) {
    const empty = document.createElement('li');
    empty.className = 'empty';
    empty.textContent = 'No functions match your search.';
    list.replaceChildren(empty);
    return;
  }
  list.replaceChildren(...visible.map(renderRow));
  highlight();
}

function renderRow(fn: FunctionMetadata): HTMLLIElement {
  const row = document.createElement('li');
  row.className = 'row';
  row.setAttribute('role', 'option');

  const name = document.createElement('span');
  name.className = 'name';
  if (favorites.includes(fn.name)) {
    const star = document.createElement('span');
    star.className = 'star';
    star.textContent = '★ ';
    name.append(star);
  }
  name.append(document.createTextNode(fn.name));

  const desc = document.createElement('span');
  desc.className = 'desc';
  desc.textContent = fn.description || '';

  row.append(name, desc);
  row.addEventListener('click', () => void insert(fn.name));
  return row;
}

function highlight(): void {
  const rows = list.querySelectorAll<HTMLElement>('.row');
  rows.forEach((row, index) => row.classList.toggle('active', index === currentIndex));
  rows[currentIndex]?.scrollIntoView({ block: 'nearest' });
}

async function insert(name: string): Promise<void> {
  try {
    await chrome.runtime.sendMessage({ action: 'insert-function', name });
  } catch (error) {
    console.warn('[Prompt Composer] insert failed:', error);
  }
  window.close();
}

search.addEventListener('input', render);
search.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    currentIndex = Math.min(currentIndex + 1, visible.length - 1);
    highlight();
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    currentIndex = Math.max(currentIndex - 1, 0);
    highlight();
  } else if (event.key === 'Enter' && visible[currentIndex]) {
    event.preventDefault();
    void insert(visible[currentIndex].name);
  }
});

void load();
