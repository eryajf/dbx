import { describe, expect, it } from "vitest";
import { buildSettingsCategoryNav, buildSettingsSearchCatalog, createEnglishSettingsFallbackTranslator, createSettingsSearchTranslator, settingsSearchEntryToQuickOpenItem } from "@/lib/settings/settingsSearchCatalog";

describe("settingsSearchCatalog", () => {
  const translate = (key: string) => key;

  it("includes security category only on web", () => {
    const desktopNav = buildSettingsCategoryNav(translate, false);
    const webNav = buildSettingsCategoryNav(translate, true);
    expect(desktopNav.map((item) => item.value)).not.toContain("security");
    expect(webNav.map((item) => item.value)).toContain("security");
    expect(webNav.length).toBe(desktopNav.length + 1);
  });

  it("resolves static settings and shortcut entries from a single catalog", () => {
    const catalog = buildSettingsSearchCatalog({
      isWeb: false,
      hasSqlServerConnection: false,
      sqlServerSpaceConfirmsCompletionEnabled: false,
      translate: createSettingsSearchTranslator((key, params) => (params?.shortcut ? `${key}:${params.shortcut}` : key), "Mod+Enter"),
    });

    expect(catalog.entries.some((entry) => entry.id === "editor-line-numbers")).toBe(true);
    expect(catalog.entries.some((entry) => entry.shortcutId === "executeSql")).toBe(true);
    expect(catalog.entries.some((entry) => entry.id === "security-login-password")).toBe(false);
  });

  it("maps SettingsSearchEntry into a Global Search QuickOpenItem", () => {
    const item = settingsSearchEntryToQuickOpenItem({
      id: "formatter-json",
      category: "formatter",
      title: "SQL 格式化 JSON 配置",
      description: "直接编辑格式化 JSON 规则",
      keywords: "json\nformatter\nformat",
      categoryLabel: "SQL 格式化",
      targetId: "formatter-json",
      route: { formatterMode: "json" },
    });

    expect(item).toMatchObject({
      id: "setting-formatter-json",
      type: "setting",
      label: "SQL 格式化 JSON 配置",
      description: "直接编辑格式化 JSON 规则",
      connectionId: "",
      settingId: "formatter-json",
      settingCategory: "formatter",
      settingCategoryLabel: "SQL 格式化",
      source: "setting",
    });
    expect(item.searchText).not.toContain("\n");
    expect(item.searchText).toContain("SQL 格式化");
    expect(item.searchText).toContain("formatter");
  });

  it("indexes English fallback labels and palette/formatter aliases alongside localized labels", () => {
    const zhMap: Record<string, string> = {
      "settings.appearanceTab": "外观",
      "settings.sqlFormatterTab": "SQL 格式化",
      "settings.colorTheme": "配色主题",
    };
    const fallbackTranslate = createEnglishSettingsFallbackTranslator();
    const catalog = buildSettingsSearchCatalog({
      isWeb: false,
      hasSqlServerConnection: false,
      sqlServerSpaceConfirmsCompletionEnabled: false,
      translate: (key) => zhMap[key] ?? key,
      fallbackTranslate,
    });

    const colorTheme = catalog.entries.find((entry) => entry.id === "appearance-color-theme");
    expect(colorTheme?.title).toBe("配色主题");
    expect(colorTheme?.keywords).toContain("Color Theme");
    expect(colorTheme?.keywords).toContain("palette");

    const formatter = catalog.entries.find((entry) => entry.id === "formatter");
    expect(formatter?.title).toBe("SQL 格式化");
    expect(formatter?.keywords).toContain("SQL Formatter");

    const quickOpenItem = settingsSearchEntryToQuickOpenItem(colorTheme!);
    expect(quickOpenItem.searchText?.toLowerCase()).toContain("palette");
    expect(quickOpenItem.searchText?.toLowerCase()).toContain("color theme");
  });
});
