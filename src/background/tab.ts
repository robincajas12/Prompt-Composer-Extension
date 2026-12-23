export type SendResult = 'delivered' | 'missing';

export async function getActiveTabId(): Promise<number | null> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return typeof tab?.id === 'number' ? tab.id : null;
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
