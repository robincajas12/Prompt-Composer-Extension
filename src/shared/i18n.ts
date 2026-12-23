export type Messages = Record<string, {
  message: string;
  placeholders?: Record<string, { content: string }>;
}>;

export async function getMessages(): Promise<Messages> {
  const result = await chrome.storage.local.get(['userLanguage']);
  const stored = (result as { userLanguage?: string }).userLanguage;
  const lang = stored || chrome.i18n.getUILanguage().split('-')[0];
  // Only fetch locales that actually ship with the extension: requesting a
  // missing one (e.g. a ja UI with en/es installed) logs a failed request
  // before the fallback kicks in.
  const supported = ['en', 'es'];
  const urls = [
    ...(supported.includes(lang) ? [chrome.runtime.getURL(`_locales/${lang}/messages.json`)] : []),
    chrome.runtime.getURL('_locales/en/messages.json'),
  ];
  for (const url of urls) {
    try {
      const response = await fetch(url);
      if (response.ok) return await response.json();
    } catch {
      // Try the next supported locale.
    }
  }
  return {};
}

export function getMessage(messages: Messages, key: string, substitutions?: string | string[]): string {
  const messageObject = messages[key];
  let message = messageObject?.message || key;
  if (messageObject?.placeholders) {
    Object.entries(messageObject.placeholders).forEach(([placeholder, data]) => {
      message = message.replace(
        new RegExp(`\\$${placeholder}\\$`, 'g'),
        data.content
      );
    });
  }
  const values = substitutions
    ? (Array.isArray(substitutions) ? substitutions : [substitutions])
    : [];
  values.forEach((value, index) => {
    message = message.replace(new RegExp(`\\$${index + 1}`, 'g'), value);
  });
  return message;
}

export function localizePage(messages: Messages): void {
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((element) => {
    const key = element.dataset.i18n;
    if (key) element.textContent = getMessage(messages, key);
  });
  document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-i18n-placeholder]').forEach((element) => {
    const key = element.dataset.i18nPlaceholder;
    if (key) element.placeholder = getMessage(messages, key);
  });
}
