import { ensureContentScript, getActiveTabId, sendToTab } from './background/tab';
import { getAvailableFunctions } from './template-engine';
import { getFavorites, getUsage } from './shared/storage';

type Message = Record<string, unknown>;

async function sendWithFallback(tabId: number, message: Message): Promise<void> {
  if ((await sendToTab(tabId, message)) === 'missing') {
    if (await ensureContentScript(tabId)) {
      await sendToTab(tabId, message);
    }
  }
}

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'execute-prompt' && command !== 'use-input-text') return;
  const tabId = await getActiveTabId();
  if (tabId == null) return;
  await sendWithFallback(tabId, { action: command });
});

/**
 * Toolbar popup relay: the popup cannot touch the page itself, and the
 * content script may be missing on tabs opened before the extension was
 * installed — so reuse the same inject-on-demand path as the commands.
 */
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.action !== 'insert-function' || typeof message.name !== 'string') return false;
  void (async () => {
    const tabId = await getActiveTabId();
    if (tabId != null) {
      await sendWithFallback(tabId, { action: 'insert-function', name: message.name });
    }
    sendResponse({ ok: tabId != null });
  })();
  return true;
});

// --- Context menus ---------------------------------------------------------

const MENU_QUOTE = 'pc-quote';
const MENU_PARENT = 'pc-insert';
const MENU_FN_PREFIX = 'pc-fn:';
const MENU_LIMIT = 10;

async function rebuildContextMenus(): Promise<void> {
  const [functions, favorites, usage] = await Promise.all([
    getAvailableFunctions(),
    getFavorites(),
    getUsage(),
  ]);
  const ranked = [...functions]
    .sort((a, b) => {
      const favorite =
        Number(favorites.includes(b.name)) - Number(favorites.includes(a.name));
      if (favorite) return favorite;
      return (usage[b.name] || 0) - (usage[a.name] || 0) || a.name.localeCompare(b.name);
    })
    .slice(0, MENU_LIMIT);

  // Menus live as long as the extension stays loaded, so the service worker
  // rebuilds them on every wake: it is cheap, idempotent (removeAll first)
  // and keeps the list fresh after installs, reloads and library edits.
  await chrome.contextMenus.removeAll();
  try {
    chrome.contextMenus.create({
      id: MENU_QUOTE,
      title: 'Prompt Composer: quote selection (Alt+O)',
      contexts: ['editable'],
    });
    if (ranked.length) {
      chrome.contextMenus.create({
        id: MENU_PARENT,
        title: 'Prompt Composer: insert function',
        contexts: ['editable'],
      });
      for (const fn of ranked) {
        chrome.contextMenus.create({
          id: MENU_FN_PREFIX + fn.name,
          title: fn.name,
          parentId: MENU_PARENT,
          contexts: ['editable'],
        });
      }
    }
  } catch (error) {
    console.warn('[Prompt Composer] context menu creation failed:', error);
  }
}
void rebuildContextMenus().catch((error) =>
  console.warn('[Prompt Composer] could not build context menus:', error));

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes.favoriteFunctions || changes.customFunctions) {
    void rebuildContextMenus().catch(() => {});
  }
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!tab?.id) return;
  const id = String(info.menuItemId);
  if (id === MENU_QUOTE) {
    void sendWithFallback(tab.id, { action: 'use-input-text' });
    return;
  }
  if (id.startsWith(MENU_FN_PREFIX)) {
    void sendWithFallback(tab.id, {
      action: 'insert-function',
      name: id.slice(MENU_FN_PREFIX.length),
    });
  }
});
