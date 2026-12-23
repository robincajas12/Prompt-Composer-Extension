export type SendResult = 'delivered' | 'missing';

export async function getActiveTab(): Promise<chrome.tabs.Tab | undefined> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

export async function getActiveTabId(): Promise<number | null> {
  const tab = await getActiveTab();
  return typeof tab?.id === 'number' ? tab.id : null;
}

export async function isOptionsPageTab(tabId: number, tabUrl?: string): Promise<boolean> {
  if (typeof chrome.runtime.getContexts === 'function') {
    const contexts = await chrome.runtime.getContexts({
      contextTypes: ['TAB'],
      documentUrls: [chrome.runtime.getURL('options.html')],
    });
    if (contexts.some((context) => context.tabId === tabId)) return true;
  }
  return tabUrl?.startsWith(chrome.runtime.getURL('options.html')) ?? false;
}

export async function sendToTab(tabId: number, message: unknown): Promise<SendResult> {
  try {
    await chrome.tabs.sendMessage(tabId, message);
    return 'delivered';
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    return /Receiving end does not exist|Could not establish connection/i.test(text)
      ? 'missing'
      : 'delivered';
  }
}

export async function sendWithFallback(tabId: number, message: unknown): Promise<void> {
  if ((await sendToTab(tabId, message)) === 'missing' && await ensureContentScript(tabId)) {
    await sendToTab(tabId, message);
  }
}

export async function ensureContentScript(tabId: number): Promise<boolean> {
  try {
    await chrome.scripting.executeScript({
      target: { tabId, allFrames: true },
      files: ['content.js'],
    });
    return true;
  } catch (error) {
    console.warn('[Prompt Composer] Could not inject content script:', error);
    return false;
  }
}
