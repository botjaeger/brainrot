import {
  DEFAULT_EXTENSION_SETTINGS,
  type ExtensionSettings,
  type ExtensionSettingsStore,
} from "../shared/extension-settings.js";
import type { SupportedSiteStatus } from "./site-status.js";
import { openExtensionPage, readActiveSupportedSite, reloadActiveTab } from "./site-status.js";

/** A count with the reader's digit grouping: 1234567 reads as "1,234,567". */
function formatCount(count: number): string {
  return count.toLocaleString();
}

export interface PopupMountEnvironment {
  document: Document;
  store: ExtensionSettingsStore;
  readActiveSite?: () => Promise<SupportedSiteStatus | null>;
  openPage?: (path: string, base: string) => Promise<void>;
}

function getRequiredElement<T extends Element>(document: Document, selector: string): T {
  const element = document.querySelector<T>(selector);

  if (!element) {
    throw new Error(`Missing popup element: ${selector}`);
  }

  return element;
}

function renderExtensionState(
  document: Document,
  settings: ExtensionSettings,
  siteState: SupportedSiteStatus | null,
  statusChip: HTMLElement,
  statusCopy: HTMLElement,
): void {
  document.documentElement.dataset.enabled = String(settings.enabled);
  document.documentElement.dataset.theme = settings.theme;
  const version = document.documentElement.dataset.version;
  const changelogUnseen = settings.changelogSeenVersion !== version;
  document.documentElement.dataset.changelogUnseen = String(changelogUnseen);
  // The aria-label replaces the visible text, so the badge must be in it.
  document
    .querySelector("#changelog-link")
    ?.setAttribute("aria-label", `What's new in v${version}${changelogUnseen ? " (unread)" : ""}`);

  for (const choice of document.querySelectorAll<HTMLElement>("[data-theme-choice]")) {
    choice.setAttribute("aria-pressed", String(choice.dataset.themeChoice === settings.theme));
  }

  // Null means the tab lookup failed: offer the feeds, as on any other page.
  const supported = siteState?.supported === true;
  document.documentElement.dataset.siteSupported = String(supported);
  statusChip.textContent = supported ? `${siteState.label} detected` : "";

  statusCopy.textContent = settings.enabled
    ? "No taps. No swipes. Just watch."
    : "Off. You do the scrolling.";

  // Update Stats counts
  // Walk the page's own rows, never selectors built from stored keys.
  for (const span of document.querySelectorAll<HTMLElement>("[data-count]")) {
    span.textContent = formatCount(settings.scrollStats?.[span.dataset.count ?? ""] ?? 0);
  }

  // Update today total
  const todayStats =
    settings.todayDate === new Date().toLocaleDateString("en-CA")
      ? (settings.todayStats ?? {})
      : {};
  const todayTotal = Object.values(todayStats).reduce((sum, n) => sum + n, 0);
  const todaySpan = document.querySelector("[data-today-count]");
  const todayCopy = document.querySelector("[data-today-copy]");
  const allTimeTotal = Object.values(settings.scrollStats ?? {}).reduce((sum, n) => sum + n, 0);
  const totalSpan = document.querySelector("[data-total-count]");
  if (totalSpan) totalSpan.textContent = formatCount(allTimeTotal);
  document.documentElement.dataset.hasStats = String(allTimeTotal > 0);
  const feedsHeading = document.querySelector("[data-feeds-heading]");
  if (feedsHeading) {
    feedsHeading.textContent =
      allTimeTotal > 0
        ? "This tab isn't a feed. Open one:"
        : "Try it: open a feed and let a video play to the end.";
  }

  if (todayTotal === 0) {
    if (todaySpan) todaySpan.textContent = "";
    if (todayCopy) todayCopy.textContent = "Start watching 👀";
  } else {
    if (todaySpan) todaySpan.textContent = formatCount(todayTotal);
    if (todayCopy) {
      todayCopy.textContent =
        todayTotal < 25
          ? "videos watched today"
          : todayTotal < 50
            ? "videos today... nice."
            : "videos. You're in deep now";
    }
  }
}

function renderSiteState(siteState: SupportedSiteStatus | null, statsRows: HTMLElement[]): void {
  const kind = siteState?.kind ?? "checking";

  // Update Stats rows active state
  for (const row of statsRows) {
    const isActive = row.dataset.siteStats === kind;
    if (isActive) {
      row.classList.add("active");
    } else {
      row.classList.remove("active");
    }
  }
}

export async function mountPopup({
  document,
  store,
  readActiveSite = readActiveSupportedSite,
  openPage = openExtensionPage,
}: PopupMountEnvironment): Promise<void> {
  const enabledToggle = getRequiredElement<HTMLInputElement>(document, "#enabled-toggle");

  const statusChip = getRequiredElement<HTMLElement>(document, "[data-status-chip]");
  const statusCopy = getRequiredElement<HTMLElement>(document, "[data-status-copy]");
  const statsRows = Array.from(document.querySelectorAll<HTMLElement>("[data-site-stats]"));
  const statsToggle = getRequiredElement<HTMLElement>(document, "#stats-toggle");
  const statsList = getRequiredElement<HTMLElement>(document, "#stats-list");
  const resetButton = getRequiredElement<HTMLElement>(document, "#reset-stats");
  const resetConfirm = getRequiredElement<HTMLElement>(document, "#reset-confirm");
  const resetCancel = getRequiredElement<HTMLElement>(document, "#reset-cancel");
  const resetAccept = getRequiredElement<HTMLElement>(document, "#reset-accept");

  const askReset = (asking: boolean): void => {
    resetButton.hidden = asking;
    resetConfirm.hidden = !asking;
  };
  const openStats = (open: boolean): void => {
    statsToggle.setAttribute("aria-expanded", String(open));
    statsList.hidden = !open;
    askReset(false);
  };
  statsToggle.addEventListener("click", () => {
    openStats(statsList.hidden);
    // Off a feed the popup is taller than the 600px browsers allow, so show the opened rows.
    if (!statsList.hidden) statsList.scrollIntoView?.({ block: "nearest" });
  });

  const [initialSettings, activeSite] = await Promise.all([
    store.read().catch(() => DEFAULT_EXTENSION_SETTINGS),
    readActiveSite().catch(() => null),
  ]);

  let currentSettings = initialSettings;
  const currentSiteState = activeSite;

  const render = (settings: ExtensionSettings): void => {
    enabledToggle.checked = settings.enabled;
    renderExtensionState(document, settings, currentSiteState, statusChip, statusCopy);
  };

  // Render optimistically, persist only the changed keys, roll back on failure.
  const commitSettings = async (patch: Partial<ExtensionSettings>): Promise<void> => {
    const previousSettings = currentSettings;
    currentSettings = { ...currentSettings, ...patch };
    render(currentSettings);

    try {
      await store.write(patch);
    } catch {
      currentSettings = previousSettings;
      render(currentSettings);
    }
  };

  enabledToggle.addEventListener("change", () => {
    void commitSettings({ enabled: enabledToggle.checked });
  });

  const hero = getRequiredElement<HTMLElement>(document, ".hero");
  hero.addEventListener("click", (e) => {
    const target = e.target as HTMLElement;
    if (target.closest("#reload-tab") || target.closest(".switch")) return;
    void commitSettings({ enabled: !currentSettings.enabled });
  });

  for (const choice of document.querySelectorAll<HTMLElement>("[data-theme-choice]")) {
    choice.addEventListener("click", () => {
      void commitSettings({ theme: choice.dataset.themeChoice as ExtensionSettings["theme"] });
    });
  }

  for (const link of document.querySelectorAll<HTMLAnchorElement>("[data-feed-link]")) {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      void openPage(link.href, document.baseURI).catch(() => undefined);
    });
  }

  const changelogLink = document.querySelector<HTMLElement>("#changelog-link");
  changelogLink?.addEventListener("click", () => {
    const version = document.documentElement.dataset.version ?? "";
    if (currentSettings.changelogSeenVersion !== version) {
      void commitSettings({ changelogSeenVersion: version });
    }
    void openPage("../changelog/index.html", document.baseURI).catch(() => undefined);
  });

  const reloadBtn = document.querySelector<HTMLElement>("#reload-tab");
  reloadBtn?.addEventListener("click", () => {
    void reloadActiveTab().catch(() => undefined);
  });

  // Wiping every count is not undoable, so the button only asks. Focus follows the
  // controls that appear and disappear.
  resetButton.addEventListener("click", () => {
    askReset(true);
    resetConfirm.scrollIntoView?.({ block: "nearest" });
    resetCancel.focus();
  });
  resetCancel.addEventListener("click", () => {
    askReset(false);
    resetButton.focus();
  });
  resetAccept.addEventListener("click", () => {
    openStats(false);
    enabledToggle.focus();
    void commitSettings({
      scrollStats: DEFAULT_EXTENSION_SETTINGS.scrollStats,
      todayDate: DEFAULT_EXTENSION_SETTINGS.todayDate,
      todayStats: DEFAULT_EXTENSION_SETTINGS.todayStats,
    });
  });

  render(currentSettings);
  renderSiteState(currentSiteState, statsRows);

  // Keep counts live — content script increments scrollStats in storage
  // while the popup is open; re-render whenever storage changes.
  store.watch?.((freshSettings) => {
    currentSettings = freshSettings;
    render(currentSettings);
  });

  document.documentElement.classList.add("is-ready");
}
