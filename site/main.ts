// Only allowed imports from src/shared/ — no extension-specific modules
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/schibsted-grotesk";
import { STORE_URLS } from "../src/shared/store-urls.js";
import manifest from "../manifest.json";
import { inject } from "@vercel/analytics";

type Browser = "chrome" | "firefox";

const LABELS: Record<Browser, string> = { chrome: "Add to Chrome", firefox: "Add to Firefox" };

function detectBrowser(): Browser {
  return navigator.userAgent.toLowerCase().includes("firefox") ? "firefox" : "chrome";
}

// Primary buttons point at the visitor's browser, secondary ones at the other.
const primary = detectBrowser();
const secondary: Browser = primary === "firefox" ? "chrome" : "firefox";

for (const link of document.querySelectorAll<HTMLAnchorElement>("[data-cta]")) {
  const browser = link.dataset.cta === "primary" ? primary : secondary;
  const entry = STORE_URLS[browser];
  if (entry.state === "live") link.href = entry.url;

  link.textContent = LABELS[browser];
}

// Per-browser buttons ("Get Brainrot" cards) always point at their own store.
for (const link of document.querySelectorAll<HTMLAnchorElement>("[data-store]")) {
  const browser = link.dataset.store;
  if (browser !== "chrome" && browser !== "firefox") continue;
  const entry = STORE_URLS[browser];
  if (entry.state === "live") link.href = entry.url;
}

for (const el of document.querySelectorAll("[data-version]")) {
  el.textContent = `v${manifest.version}`;
}

// --- Vercel Web Analytics ---
// Its script is served only by Vercel; other hosts (GitHub Pages) would 404.
if (import.meta.env.MODE === "development" || location.hostname.endsWith(".vercel.app")) {
  inject({
    mode: import.meta.env.MODE === "development" ? "development" : "production",
  });
}

// --- Phones and tablets ---
// Brainrot does not run there, so the page offers its own address instead. Without
// a share sheet the address is copied; without either, the link's mailto: opens.
const pageUrl =
  document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href ?? location.href;

for (const link of document.querySelectorAll<HTMLAnchorElement>("[data-share]")) {
  const label = link.querySelector("[data-share-label]");
  link.addEventListener("click", (event) => {
    if (typeof navigator.share === "function") {
      event.preventDefault();
      // Rejects when the visitor closes the sheet.
      void navigator.share({ title: document.title, url: pageUrl }).catch(() => undefined);
    } else if (navigator.clipboard) {
      event.preventDefault();
      void navigator.clipboard.writeText(pageUrl).then(
        () => {
          if (label) label.textContent = "Link copied";
        },
        () => {
          location.href = link.href;
        },
      );
    }
  });
}

// --- Header menu (phones) ---
for (const menu of document.querySelectorAll<HTMLDetailsElement>(".menu")) {
  document.addEventListener("click", (event) => {
    const target = event.target as Element;
    if (!menu.contains(target) || target.closest("a")) menu.open = false;
  });
  menu.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !menu.open) return;
    menu.open = false;
    menu.querySelector("summary")?.focus();
  });
}

// --- "On this page" (privacy, terms) ---
// Beside the text the list stays open and marks the section being read; above it, it folds.
const contents = document.querySelector<HTMLDetailsElement>("[data-toc]");
if (contents) {
  const summary = contents.querySelector("summary");
  const beside = matchMedia("(min-width: 900px)");
  const applyLayout = (): void => {
    contents.open = beside.matches;
    if (summary) summary.tabIndex = beside.matches ? -1 : 0;
  };
  applyLayout();
  beside.addEventListener("change", applyLayout);

  const links = [...contents.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')];
  const markCurrent = (): void => {
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    let current = links[0];
    for (const link of links) {
      const section = document.getElementById(link.hash.slice(1));
      if (atEnd || (section && section.getBoundingClientRect().top <= innerHeight / 3)) {
        current = link;
      }
    }
    for (const link of links) {
      if (link === current) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
  };
  markCurrent();
  addEventListener("scroll", markCurrent, { passive: true });
  addEventListener("resize", markCurrent);
}

// --- Recordings ---
// Play only while on screen and not paused. The hero has its own button; "Pause all" is
// for the four recordings. Under reduced motion they start paused. The buttons need this
// script, so they are hidden in the HTML.
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const onScreen = new Set<HTMLVideoElement>();

function setUpPlayback(name: string, videos: HTMLVideoElement[]): (() => void) | null {
  const button = document.querySelector<HTMLButtonElement>(`[data-playback="${name}"]`);
  if (!button) return null;
  const label = button.querySelector("[data-playback-label]");
  let paused = reducedMotion.matches;

  const update = (): void => {
    button.toggleAttribute("data-paused", paused);
    if (label) label.textContent = paused ? "Play all" : "Pause all";
    else button.setAttribute("aria-label", `${paused ? "Play" : "Pause"} the recording`);

    for (const video of videos) {
      if (paused || !onScreen.has(video)) {
        video.pause();
      } else {
        void video.play().catch((error: unknown) => {
          // The browser refuses to play on its own (low power mode): the button must say so.
          if (error instanceof DOMException && error.name === "NotAllowedError") {
            paused = true;
            update();
          }
        });
      }
    }
  };

  button.addEventListener("click", () => {
    paused = !paused;
    update();
  });
  reducedMotion.addEventListener("change", () => {
    paused = reducedMotion.matches;
    update();
  });
  button.hidden = false;
  update();
  return update;
}

const allVideos = [...document.querySelectorAll<HTMLVideoElement>("video")];
const updates = [
  setUpPlayback(
    "hero",
    allVideos.filter((video) => !video.hasAttribute("data-lazy-play")),
  ),
  setUpPlayback(
    "recordings",
    allVideos.filter((video) => video.hasAttribute("data-lazy-play")),
  ),
];

const visibility = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    const video = entry.target as HTMLVideoElement;
    if (entry.isIntersecting) onScreen.add(video);
    else onScreen.delete(video);
  }
  for (const update of updates) update?.();
});
for (const video of allVideos) visibility.observe(video);
