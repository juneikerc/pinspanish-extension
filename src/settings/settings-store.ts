import { DEFAULT_SETTINGS, type UserSettings } from "../types";

export interface SettingsStorageArea {
  get(keys?: object | string | string[]): Promise<Record<string, unknown>>;
  set(items: object): Promise<void>;
}

function defaultStorage(): SettingsStorageArea {
  return chrome.storage.local;
}

export async function getSettings(
  storage: SettingsStorageArea = defaultStorage(),
): Promise<UserSettings> {
  const stored = await storage.get(DEFAULT_SETTINGS);
  return {
    enabled:
      typeof stored.enabled === "boolean"
        ? stored.enabled
        : DEFAULT_SETTINGS.enabled,
    showEnglish:
      typeof stored.showEnglish === "boolean"
        ? stored.showEnglish
        : DEFAULT_SETTINGS.showEnglish,
    subtitleSize:
      stored.subtitleSize === "small" ||
      stored.subtitleSize === "medium" ||
      stored.subtitleSize === "large"
        ? stored.subtitleSize
        : DEFAULT_SETTINGS.subtitleSize,
  };
}

export async function setSettings(
  settings: UserSettings,
  storage: SettingsStorageArea = defaultStorage(),
): Promise<void> {
  await storage.set(settings);
}
