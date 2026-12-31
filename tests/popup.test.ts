import { JSDOM } from "jsdom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createChangelogHtml } from "../src/changelog/changelog-template.js";
import { createPopupHtml } from "../src/popup/popup-template.js";
import { REDUCED_MOTION_CSS, THEME_TOKENS_CSS } from "../src/shared/page-html.js";
import { mountPopup } from "../src/popup/popup.js";
import { describeSupportedSiteFromUrl } from "../src/popup/site-status.js";
import type {
  ExtensionSettings,
  ExtensionSettingsStore,
} from "../src/shared/extension-settings.js";

function loadPopupDom() {
  return new JSDOM(createPopupHtml({ version: "0.0.0-test" }), {
    pretendToBeVisual: true,
    url: "https://brainrot.test/",
  });
}

function makeSettings(overrides: Partial<ExtensionSettings> = {}): ExtensionSettings {
  return {
    enabled: true,
    debugLogging: false,
    scrollStats: { "youtube-shorts": 0, "facebook-reels": 0, tiktok: 0, "instagram-reels": 0 },
    todayDate: "",
    todayStats: { "youtube-shorts": 0, "facebook-reels": 0, tiktok: 0, "instagram-reels": 0 },
    theme: "light",
    changelogSeenVersion: "",
    ...overrides,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("mountPopup", () => {
  it("renders stored settings, detected site, and controls", async () => {
    const dom = loadPopupDom();
    const write = vi.fn(async () => undefined);
    const readActiveSite = vi.fn(async () => ({
      kind: "facebook-reels" as const,
      supported: true,
      label: "Facebook Reels",
      note: "Brainrot supports this page.",
    }));
    const store: ExtensionSettingsStore = {
      read: async () =>
        makeSettings({
          enabled: false,
          scrollStats: {
            "youtube-shorts": 10,
            "facebook-reels": 5,
            tiktok: 20,
            "instagram-reels": 3,
          },
        }),
      write,
    };

    await mountPopup({ document: dom.window.document, store, readActiveSite });

    const doc = dom.window.document;
    const enabledToggle = doc.querySelector<HTMLInputElement>("#enabled-toggle");
    const statusChip = doc.querySelector<HTMLElement>("[data-status-chip]");
    const statusCopy = doc.querySelector<HTMLElement>("[data-status-copy]");

    expect(enabledToggle?.checked).toBe(false);
    expect(statusChip?.textContent).toBe("Facebook Reels detected");
    expect(doc.documentElement.dataset.siteSupported).toBe("true");
    expect(statusCopy?.textContent).toBe("Off. You do the scrolling.");
    expect(doc.documentElement.dataset.theme).toBe("light");
    expect(doc.querySelector("[data-count='youtube-shorts']")?.textContent).toBe("10");
    expect(doc.querySelector("[data-count='facebook-reels']")?.textContent).toBe("5");
    expect(doc.querySelector("[data-count='tiktok']")?.textContent).toBe("20");
    expect(doc.querySelector("[data-count='instagram-reels']")?.textContent).toBe("3");
    expect(doc.querySelector("[data-total-count]")?.textContent).toBe("38");
    expect(
      doc.querySelector("[data-site-stats='facebook-reels']")?.classList.contains("active"),
    ).toBe(true);
    expect(doc.querySelector("[data-site-stats='facebook-reels'] .active-badge")).toBeTruthy();
    expect(doc.querySelector("[data-site-stats='tiktok']")?.classList.contains("active")).toBe(
      false,
    );
    expect(doc.documentElement.classList.contains("is-ready")).toBe(true);
    expect(readActiveSite).toHaveBeenCalledTimes(1);
  });

  it("toggles enabled state and writes to store", async () => {
    const dom = loadPopupDom();
    const write = vi.fn(async () => undefined);
    const store: ExtensionSettingsStore = {
      read: async () => makeSettings({ enabled: false }),
      write,
    };

    await mountPopup({ document: dom.window.document, store });

    const doc = dom.window.document;
    const enabledToggle = doc.querySelector<HTMLInputElement>("#enabled-toggle");
    if (!enabledToggle) throw new Error("Missing #enabled-toggle");

    enabledToggle.checked = true;
    enabledToggle.dispatchEvent(new dom.window.Event("change", { bubbles: true }));

    expect(write).toHaveBeenCalledWith({ enabled: true });
    expect(doc.querySelector<HTMLElement>("[data-status-copy]")?.textContent).toBe(
      "No taps. No swipes. Just watch.",
    );
  });

  it("rolls the toggle back when the write fails", async () => {
    const dom = loadPopupDom();
    const store: ExtensionSettingsStore = {
      read: async () => makeSettings({ enabled: false }),
      write: vi.fn(async () => {
        throw new Error("storage unavailable");
      }),
    };

    await mountPopup({ document: dom.window.document, store });

    const doc = dom.window.document;
    const enabledToggle = doc.querySelector<HTMLInputElement>("#enabled-toggle")!;
    enabledToggle.checked = true;
    enabledToggle.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });

    expect(enabledToggle.checked).toBe(false);
    expect(doc.documentElement.dataset.enabled).toBe("false");
    expect(doc.querySelector<HTMLElement>("[data-status-copy]")?.textContent).toBe(
      "Off. You do the scrolling.",
    );
  });

  it("sets the appearance to auto, light or dark and writes it to the store", async () => {
    const dom = loadPopupDom();
    const write = vi.fn(async () => undefined);
    const store: ExtensionSettingsStore = {
      read: async () => makeSettings({ theme: "auto" }),
      write,
    };

    await mountPopup({ document: dom.window.document, store });

    const doc = dom.window.document;
    const pressed = () =>
      [...doc.querySelectorAll<HTMLElement>("[data-theme-choice][aria-pressed='true']")].map(
        (el) => el.dataset.themeChoice,
      );
    expect(doc.documentElement.dataset.theme).toBe("auto");
    expect(pressed()).toEqual(["auto"]);

    for (const theme of ["dark", "light", "auto"]) {
      doc.querySelector<HTMLElement>(`[data-theme-choice='${theme}']`)?.click();
      expect(doc.documentElement.dataset.theme).toBe(theme);
      expect(pressed()).toEqual([theme]);
      expect(write).toHaveBeenLastCalledWith({ theme });
    }
  });

  it("clicking hero card toggles enabled state", async () => {
    const dom = loadPopupDom();
    const write = vi.fn(async () => undefined);
    const store: ExtensionSettingsStore = {
      read: async () => makeSettings({ enabled: false }),
      write,
    };

    await mountPopup({ document: dom.window.document, store });

    const doc = dom.window.document;
    const hero = doc.querySelector<HTMLElement>(".hero")!;
    const enabledToggle = doc.querySelector<HTMLInputElement>("#enabled-toggle")!;

    expect(enabledToggle.checked).toBe(false);

    // Click on the hero card (not the toggle itself)
    hero.click();

    expect(enabledToggle.checked).toBe(true);
    expect(write).toHaveBeenCalledWith({ enabled: true });
  });

  it("renders today total from todayStats when date matches", async () => {
    const dom = loadPopupDom();
    const today = new Date().toLocaleDateString("en-CA");
    const store: ExtensionSettingsStore = {
      read: async () =>
        makeSettings({
          todayDate: today,
          todayStats: { "youtube-shorts": 7, "facebook-reels": 3, tiktok: 5, "instagram-reels": 0 },
        }),
      write: vi.fn(async () => undefined),
    };

    await mountPopup({ document: dom.window.document, store });

    expect(dom.window.document.querySelector("[data-today-count]")?.textContent).toBe("15");
    expect(dom.window.document.querySelector("[data-today-copy]")?.textContent).toBe(
      "videos watched today",
    );
  });

  it("shows personality copy at 50+ videos", async () => {
    const dom = loadPopupDom();
    const today = new Date().toLocaleDateString("en-CA");
    const store: ExtensionSettingsStore = {
      read: async () =>
        makeSettings({
          todayDate: today,
          todayStats: {
            "youtube-shorts": 30,
            "facebook-reels": 10,
            tiktok: 15,
            "instagram-reels": 0,
          },
        }),
      write: vi.fn(async () => undefined),
    };

    await mountPopup({ document: dom.window.document, store });

    expect(dom.window.document.querySelector("[data-today-copy]")?.textContent).toBe(
      "videos. You're in deep now",
    );
  });

  it("shows zero today total when date is stale", async () => {
    const dom = loadPopupDom();
    const store: ExtensionSettingsStore = {
      read: async () =>
        makeSettings({
          todayDate: "2020-01-01",
          todayStats: {
            "youtube-shorts": 99,
            "facebook-reels": 0,
            tiktok: 0,
            "instagram-reels": 0,
          },
        }),
      write: vi.fn(async () => undefined),
    };

    await mountPopup({ document: dom.window.document, store });

    expect(dom.window.document.querySelector("[data-today-count]")?.textContent).toBe("");
  });

  it("opens and closes the per-site counts, out of the tab order while closed", async () => {
    const dom = loadPopupDom();
    const store: ExtensionSettingsStore = {
      read: async () => makeSettings({ scrollStats: { tiktok: 7 } }),
      write: vi.fn(async () => undefined),
    };

    await mountPopup({ document: dom.window.document, store });

    const doc = dom.window.document;
    const list = doc.querySelector<HTMLElement>("#stats-list")!;
    const toggle = doc.querySelector<HTMLElement>("#stats-toggle")!;
    for (const open of [false, true, false]) {
      expect(list.hidden).toBe(!open);
      expect(toggle.getAttribute("aria-expanded")).toBe(String(open));
      toggle.click();
    }
  });

  it("resets stats only after the question is confirmed", async () => {
    const dom = loadPopupDom();
    const write = vi.fn(async () => undefined);
    const store: ExtensionSettingsStore = {
      read: async () => makeSettings({ scrollStats: { tiktok: 7 } }),
      write,
    };

    await mountPopup({ document: dom.window.document, store });

    const doc = dom.window.document;
    const get = (id: string) => doc.querySelector<HTMLElement>(id)!;
    get("#stats-toggle").click();
    expect(get("#reset-confirm").hidden).toBe(true);

    get("#reset-stats").click();
    expect(write).not.toHaveBeenCalled();
    expect(get("#reset-stats").hidden).toBe(true);
    expect(get("#reset-confirm").hidden).toBe(false);
    expect(doc.activeElement?.id).toBe("reset-cancel");

    get("#reset-cancel").click();
    expect(write).not.toHaveBeenCalled();
    expect(get("#reset-confirm").hidden).toBe(true);
    expect(doc.activeElement?.id).toBe("reset-stats");
    expect(doc.querySelector("[data-count='tiktok']")?.textContent).toBe("7");

    get("#reset-stats").click();
    // Closing the list drops the question.
    get("#stats-toggle").click();
    get("#stats-toggle").click();
    expect(get("#reset-confirm").hidden).toBe(true);

    get("#reset-stats").click();
    get("#reset-accept").click();
    expect(write).toHaveBeenCalledTimes(1);
    expect(write).toHaveBeenCalledWith(expect.objectContaining({ todayDate: "" }));
    expect(doc.querySelector("[data-count='tiktok']")?.textContent).toBe("0");
    expect(doc.documentElement.dataset.hasStats).toBe("false");
    expect(doc.activeElement?.id).toBe("enabled-toggle");
  });

  it("offers links to every supported feed away from one", async () => {
    const dom = loadPopupDom();
    const openPage = vi.fn(async () => undefined);
    const store: ExtensionSettingsStore = {
      read: async () => makeSettings(),
      write: vi.fn(async () => undefined),
    };

    await mountPopup({
      document: dom.window.document,
      store,
      readActiveSite: async () => null,
      openPage,
    });

    const doc = dom.window.document;
    expect(doc.querySelector("[data-feeds-heading]")?.textContent).toBe(
      "Try it: open a feed and let a video play to the end.",
    );
    const links = [...doc.querySelectorAll<HTMLAnchorElement>("[data-feed-link]")];
    const rows = [...doc.querySelectorAll<HTMLElement>("[data-site-stats]")];
    // Each link must open a page the extension itself calls a feed.
    expect(links.map((link) => describeSupportedSiteFromUrl(link.href).kind)).toEqual(
      rows.map((row) => row.dataset.siteStats),
    );
    expect(links).toHaveLength(4);

    links[0].click();
    expect(openPage).toHaveBeenCalledWith(links[0].href, "https://brainrot.test/");
  });

  it("offers the feeds when the tab lookup fails", async () => {
    const dom = loadPopupDom();
    const store: ExtensionSettingsStore = {
      read: async () => makeSettings({ theme: "dark", scrollStats: { tiktok: 7 } }),
      write: vi.fn(async () => undefined),
    };

    await mountPopup({
      document: dom.window.document,
      store,
      readActiveSite: async () => {
        throw new Error("tabs API unavailable");
      },
    });

    const doc = dom.window.document;
    expect(doc.documentElement.dataset.siteSupported).toBe("false");
    expect(doc.querySelector("[data-status-chip]")?.textContent).toBe("");
    expect(doc.querySelector("[data-feeds-heading]")?.textContent).toBe(
      "This tab isn't a feed. Open one:",
    );
  });

  it.each(["promise", "callback"] as const)(
    "reloads the active tab through the %s tabs API",
    async (apiStyle) => {
      const dom = loadPopupDom();
      const reload = vi.fn();
      const query =
        apiStyle === "promise"
          ? vi.fn(() => Promise.resolve([{ id: 42 }]))
          : vi.fn((_options: unknown, callback?: (tabs: Array<{ id: number }>) => void) => {
              if (!callback) {
                throw new TypeError("Callback required");
              }
              callback([{ id: 42 }]);
            });

      vi.stubGlobal("chrome", { tabs: { query, reload } });

      const store: ExtensionSettingsStore = {
        read: async () => makeSettings(),
        write: vi.fn(async () => undefined),
      };

      await mountPopup({
        document: dom.window.document,
        store,
        readActiveSite: async () => null,
      });

      dom.window.document.querySelector<HTMLElement>("#reload-tab")?.click();

      await vi.waitFor(() => {
        expect(reload).toHaveBeenCalledWith(42);
      });
    },
  );

  it("flags an unseen changelog, then opens it and marks it seen", async () => {
    const dom = loadPopupDom();
    const write = vi.fn(async () => undefined);
    const openPage = vi.fn(async () => undefined);
    const store: ExtensionSettingsStore = {
      read: async () => makeSettings({ changelogSeenVersion: "0.0.0-old" }),
      write,
    };

    await mountPopup({
      document: dom.window.document,
      store,
      readActiveSite: async () => null,
      openPage,
    });

    const root = dom.window.document.documentElement;
    expect(root.dataset.changelogUnseen).toBe("true");
    expect(dom.window.document.querySelector("#changelog-link")?.getAttribute("aria-label")).toBe(
      "What's new in v0.0.0-test (unread)",
    );

    dom.window.document.querySelector<HTMLElement>("#changelog-link")?.click();

    expect(write).toHaveBeenCalledWith({ changelogSeenVersion: "0.0.0-test" });
    expect(openPage).toHaveBeenCalledWith("../changelog/index.html", "https://brainrot.test/");
    expect(root.dataset.changelogUnseen).toBe("false");
  });

  it("shows no New badge once the installed version was seen", async () => {
    const dom = loadPopupDom();
    const store: ExtensionSettingsStore = {
      read: async () => makeSettings({ changelogSeenVersion: "0.0.0-test" }),
      write: vi.fn(async () => undefined),
    };

    await mountPopup({ document: dom.window.document, store, readActiveSite: async () => null });

    expect(dom.window.document.documentElement.dataset.changelogUnseen).toBe("false");
  });
});

describe("extension page templates", () => {
  const pages = {
    popup: createPopupHtml({ version: "0.0.0-test" }),
    changelog: createChangelogHtml({ version: "0.1.4" }),
  };

  for (const [name, html] of Object.entries(pages)) {
    it(`${name}: takes every colour from the shared tokens`, () => {
      const outsideTokens = html.replace(THEME_TOKENS_CSS, "");
      expect(outsideTokens.match(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/gi)).toBeNull();
    });

    it(`${name}: stops its motion under prefers-reduced-motion`, () => {
      expect(html).toMatch(/\b(?:transition|animation)\b/);
      expect(html).toContain(REDUCED_MOTION_CSS);
    });

    it(`${name}: stays hidden until the stored theme is applied`, () => {
      expect(html).toContain("html:not(.is-ready) body");
    });
  }

  it("popup: wraps its content in a main landmark and exposes the switch role", () => {
    const doc = new JSDOM(pages.popup).window.document;
    expect(doc.querySelectorAll("main")).toHaveLength(1);
    expect(doc.querySelector("main #enabled-toggle")?.getAttribute("role")).toBe("switch");
    expect(doc.querySelectorAll("body > :not(main):not(script)")).toHaveLength(0);
  });
});

describe("mountPopup with corrupt stored counts", () => {
  it("renders a key that is not a valid selector, and resets counts the store dropped", async () => {
    const dom = loadPopupDom();
    const store: ExtensionSettingsStore = {
      read: async () => makeSettings({ scrollStats: { 'a"]b': 1, tiktok: 2 } }),
      write: vi.fn(async () => undefined),
    };

    await mountPopup({ document: dom.window.document, store, readActiveSite: async () => null });

    const doc = dom.window.document;
    expect(doc.documentElement.classList.contains("is-ready")).toBe(true);
    expect(doc.querySelector("[data-count='tiktok']")?.textContent).toBe("2");
    expect(doc.querySelector("[data-count='youtube-shorts']")?.textContent).toBe("0");
  });
});

describe("mountPopup with large counts", () => {
  it("groups the digits of site and today counts", async () => {
    const dom = loadPopupDom();
    const today = new Date().toLocaleDateString("en-CA");
    const store: ExtensionSettingsStore = {
      read: async () =>
        makeSettings({
          scrollStats: { tiktok: 1234567 },
          todayDate: today,
          todayStats: { tiktok: 1234567 },
        }),
      write: vi.fn(async () => undefined),
    };

    await mountPopup({ document: dom.window.document, store, readActiveSite: async () => null });

    const doc = dom.window.document;
    const grouped = (1234567).toLocaleString();
    expect(grouped).not.toBe("1234567");
    expect(doc.querySelector("[data-count='tiktok']")?.textContent).toBe(grouped);
    expect(doc.querySelector("[data-today-count]")?.textContent).toBe(grouped);
  });
});
