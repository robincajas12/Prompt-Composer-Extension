import { CustomFunctionMap } from './types';

export async function getStoredLanguage(): Promise<string | null> {
  const result = await chrome.storage.local.get(['userLanguage']);
  return (result as { userLanguage?: string }).userLanguage || null;
}

export async function setStoredLanguage(language: string): Promise<void> {
  await chrome.storage.local.set({ userLanguage: language });
}

export async function getCustomFunctions(): Promise<CustomFunctionMap> {
  const result = await chrome.storage.local.get(['customFunctions']);
  return (result as { customFunctions?: CustomFunctionMap }).customFunctions || {};
}

export async function saveCustomFunctions(functions: CustomFunctionMap): Promise<void> {
  await chrome.storage.local.set({ customFunctions: functions });
}

export async function getFavorites(): Promise<string[]> {
  const result = await chrome.storage.local.get(['favoriteFunctions']);
  return (result as { favoriteFunctions?: string[] }).favoriteFunctions || [];
}

export async function toggleFavorite(name: string): Promise<boolean> {
  const favorites = await getFavorites();
  const next = favorites.includes(name)
    ? favorites.filter((item) => item !== name)
    : [...favorites, name];
  await chrome.storage.local.set({ favoriteFunctions: next });
  return next.includes(name);
}

export async function getUsage(): Promise<Record<string, number>> {
  const result = await chrome.storage.local.get(['functionUsage']);
  return (result as { functionUsage?: Record<string, number> }).functionUsage || {};
}

export async function recordUsage(name: string): Promise<void> {
  const usage = await getUsage();
  usage[name] = (usage[name] || 0) + 1;
  await chrome.storage.local.set({ functionUsage: usage });
}
