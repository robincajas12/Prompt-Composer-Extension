import { getActiveTab, isOptionsPageTab, sendWithFallback } from './tab';

export function registerCommandShortcuts(): void {
  chrome.commands.onCommand.addListener(async (command) => {
    if (command !== 'execute-prompt' && command !== 'use-input-text') return;
    const tab = await getActiveTab();
    if (tab?.id == null) return;
    if (await isOptionsPageTab(tab.id, tab.url)) {
      await chrome.runtime.sendMessage({ action: 'practice-command', command });
      return;
    }
    await sendWithFallback(tab.id, { action: command });
  });
}
