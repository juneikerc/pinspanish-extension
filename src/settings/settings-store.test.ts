import {
  getSettings,
  setSettings,
  type SettingsStorageArea,
} from "./settings-store";
import { DEFAULT_SETTINGS } from "../types";

describe("settings store", () => {
  it("uses privacy-conscious defaults", async () => {
    const storage: SettingsStorageArea = {
      get: vi.fn().mockResolvedValue({}),
      set: vi.fn(),
    };
    await expect(getSettings(storage)).resolves.toEqual(DEFAULT_SETTINGS);
    expect(DEFAULT_SETTINGS.enabled).toBe(false);
  });

  it("repairs invalid stored settings and saves valid preferences", async () => {
    const storage: SettingsStorageArea = {
      get: vi.fn().mockResolvedValue({
        enabled: true,
        showEnglish: "yes",
        subtitleSize: "huge",
      }),
      set: vi.fn().mockResolvedValue(undefined),
    };
    const settings = await getSettings(storage);
    expect(settings).toEqual({
      enabled: true,
      showEnglish: true,
      subtitleSize: "medium",
    });
    await setSettings(settings, storage);
    expect(storage.set).toHaveBeenCalledWith(settings);
  });
});
