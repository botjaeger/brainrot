import { APP_NAME } from "../shared/brand.js";
import { escapeHtml, REDUCED_MOTION_CSS, THEME_TOKENS_CSS } from "../shared/page-html.js";

function strokeIcon(body: string, size: number, width = 2.4, className = ""): string {
  return `<svg${className ? ` class="${className}"` : ""} aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
}

const CHECK = '<path d="M20 6 9 17l-5-5"/>';
const CHEVRON = '<path d="m9 6 6 6-6 6"/>';
const OPEN_OUT = '<path d="M7 17 17 7M8 7h9v9"/>';
const RELOAD =
  '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>';

// The icons are our own drawings, never the sites' logos (DESIGN.md).
const SITES = [
  {
    key: "tiktok",
    label: "TikTok",
    url: "https://www.tiktok.com/foryou",
    icon: "M20 4.2V16a3.5 3 0 1 1-2-2.71V8.3l-8 1.7v8a3.5 3 0 1 1-2-2.71V6.1a1.5 1.5 0 0 1 1.2-1.47l9-1.9A1.5 1.5 0 0 1 20 4.2z",
  },
  {
    key: "youtube-shorts",
    label: "YouTube Shorts",
    url: "https://www.youtube.com/shorts",
    icon: "M9 2h6a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4zM9.5 8.4v7.2a.8.8 0 0 0 1.23.67l5.6-3.6a.8.8 0 0 0 0-1.34l-5.6-3.6a.8.8 0 0 0-1.23.67z",
  },
  {
    key: "facebook-reels",
    label: "Facebook Reels",
    url: "https://www.facebook.com/reel",
    icon: "M9 3.5a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM9 13c4.2 0 7.5 2.7 7.5 6.2a1.3 1.3 0 0 1-1.3 1.3H2.8a1.3 1.3 0 0 1-1.3-1.3C1.5 15.7 4.8 13 9 13zM15.2 5.1a3.3 3.3 0 1 1 0 5.8 6 6 0 0 0 0-5.8zM16.6 12.9c3.5.1 6 2.5 6 5.5a1.2 1.2 0 0 1-1.2 1.2h-2.9c.2-2.7-.6-5-1.9-6.7z",
  },
  {
    key: "instagram-reels",
    label: "Instagram Reels",
    url: "https://www.instagram.com/reels/",
    icon: "M9.3 3.5h5.4a2 2 0 0 1 1.7.95L17.3 6H19a3 3 0 0 1 3 3v8.5a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3h1.7l.9-1.55a2 2 0 0 1 1.7-.95zM12 8.3a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4zM12 10.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z",
  },
] as const;

function siteIcon(path: string): string {
  return `<svg class="site-icon" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd"><path d="${path}"/></svg>`;
}

const feedLinks = SITES.map(
  (site) => `
          <li><a class="row" data-feed-link href="${site.url}" target="_blank" rel="noopener">${siteIcon(site.icon)}<b>${site.label}</b><span class="end">${strokeIcon(OPEN_OUT, 14)}</span></a></li>`,
).join("");

const statsRows = SITES.map(
  (site) => `
            <li class="row" data-site-stats="${site.key}">${siteIcon(site.icon)}<span>${site.label}</span><span class="badge active-badge">Active now</span><span class="end" data-count="${site.key}">0</span></li>`,
).join("");

export function createPopupHtml({ version }: { version: string }): string {
  return `<!doctype html>
<html lang="en" data-enabled="true" data-theme="auto" data-site-supported="false" data-has-stats="false" data-version="${escapeHtml(version)}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(APP_NAME)}</title>
    <style>${THEME_TOKENS_CSS}
      * {
        box-sizing: border-box;
      }

      [hidden] {
        display: none !important;
      }

      body {
        margin: 0;
        width: 400px;
        max-width: 100%;
        min-width: 320px;
        /* Browsers cut a popup at 600px. */
        max-height: 600px;
        overflow-y: auto;
        padding: 16px;
        background: var(--bg);
        color: var(--ink);
        font: 400 13px/18px var(--font-main);
        -webkit-font-smoothing: antialiased;
      }

      main,
      .section {
        display: flex;
        flex-direction: column;
      }

      main {
        gap: 12px;
      }

      .section {
        gap: 6px;
      }

      h1, h2, p, ul {
        margin: 0;
        padding: 0;
        list-style: none;
      }

      button {
        font: inherit;
        color: inherit;
        background: none;
        border: 0;
        padding: 0;
        cursor: pointer;
      }

      :focus-visible {
        outline: 2px solid var(--ink);
        outline-offset: 2px;
      }

      /* Header */
      .header {
        display: flex;
        align-items: center;
        gap: 8px;
        min-height: 36px;
      }

      .header img {
        width: 32px;
        height: 32px;
      }

      .name {
        font-size: 17px;
        font-weight: 700;
        letter-spacing: -0.01em;
      }

      /* Version doubles as the changelog link. */
      .version {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 28px;
        padding: 0 10px;
        border-radius: 14px;
        color: var(--muted);
      }

      .version:hover {
        background: var(--fill);
        color: var(--ink);
      }

      .version:active {
        background: var(--press);
      }

      .badge {
        padding: 0 8px;
        border-radius: 9px;
        background: var(--hero-bg);
        color: var(--hero-text);
        font-size: 11px;
        line-height: 18px;
        font-weight: 600;
        white-space: nowrap;
      }

      :root:not([data-changelog-unseen="true"]) .new-badge {
        display: none;
      }

      /* Main switch: gold when on, plain when off. */
      .hero {
        display: flex;
        flex-direction: column;
        gap: 14px;
        padding: 16px;
        border: 1px solid transparent;
        border-radius: 20px;
        background: var(--hero-bg);
        color: var(--hero-text);
        cursor: pointer;
        user-select: none;
      }

      .hero :focus-visible {
        outline-color: currentColor;
      }

      .hero-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }

      h1 {
        font-size: 22px;
        line-height: 28px;
        font-weight: 700;
        letter-spacing: -0.015em;
      }

      .switch {
        position: relative;
        flex: none;
        width: 64px;
        height: 36px;
        cursor: pointer;
      }

      .switch input {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        margin: 0;
        opacity: 0;
        cursor: pointer;
      }

      .track {
        display: block;
        height: 100%;
        border: 2px solid var(--hero-text);
        border-radius: 18px;
        background: var(--hero-text);
      }

      .thumb {
        position: absolute;
        top: 4px;
        left: 32px;
        width: 28px;
        height: 28px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
        background: var(--switch-thumb);
        color: var(--hero-text);
        transition: left 0.2s ease;
      }

      /* The switch's real input is invisible: ring its track instead. */
      .switch input:focus-visible {
        outline: none;
      }

      .switch input:focus-visible + .track {
        outline: 2px solid currentColor;
        outline-offset: 2px;
      }

      [data-enabled="false"] .hero {
        background: var(--group);
        border-color: var(--line);
        color: var(--ink);
      }

      [data-enabled="false"] .hero p {
        color: var(--muted);
      }

      [data-enabled="false"] .track {
        background: transparent;
        border-color: var(--muted);
      }

      [data-enabled="false"] .thumb {
        top: 6px;
        left: 6px;
        width: 24px;
        height: 24px;
        background: var(--muted);
      }

      [data-enabled="false"] .thumb svg {
        display: none;
      }

      .detected {
        display: flex;
        align-items: center;
        gap: 8px;
        min-height: 28px;
        font-weight: 600;
      }

      .detected span {
        flex: 1;
      }

      [data-site-supported="false"] .detected,
      [data-site-supported="true"] .feeds {
        display: none;
      }

      .pill {
        flex: none;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 28px;
        padding: 0 12px;
        border-radius: 14px;
        background: var(--fill);
        font-weight: 600;
      }

      .pill:hover,
      .pill:active {
        background: var(--press);
      }

      [data-enabled="true"] .hero .pill {
        background: var(--hero-fill);
      }

      [data-enabled="true"] .hero .pill:hover,
      [data-enabled="true"] .hero .pill:active {
        background: var(--hero-press);
      }

      .pill.danger {
        background: var(--danger-ink);
        color: var(--bg);
      }

      .pill.danger:hover {
        filter: brightness(0.9);
      }

      /* Grouped rows */
      .label {
        padding: 0 12px;
        font-size: 13px;
        line-height: 18px;
        font-weight: 600;
        color: var(--muted);
      }

      .group {
        overflow: hidden;
        border-radius: 14px;
        background: var(--group);
      }

      .row {
        display: flex;
        align-items: center;
        gap: 10px;
        width: 100%;
        min-height: 40px;
        padding: 0 12px;
        color: inherit;
        text-align: left;
        text-decoration: none;
      }

      li + li.row,
      li + li > .row,
      .separated {
        border-top: 1px solid var(--line);
      }

      a.row:hover,
      button.row:hover {
        background: var(--fill);
      }

      a.row:active,
      button.row:active {
        background: var(--press);
      }

      a.row:focus-visible,
      button.row:focus-visible {
        outline-offset: -3px;
        border-radius: 12px;
      }

      .row b {
        font-weight: 600;
      }

      .site-icon {
        flex: none;
        width: 18px;
        height: 18px;
      }

      .end {
        display: inline-flex;
        margin-left: auto;
        color: var(--muted);
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }

      .today {
        min-height: 52px;
        color: var(--muted);
      }

      .today strong {
        font-size: 22px;
        line-height: 28px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        color: var(--ink);
      }

      .today strong:empty {
        display: none;
      }

      .chevron {
        flex: none;
        transition: transform 0.2s ease;
      }

      [aria-expanded="true"] .chevron {
        transform: rotate(90deg);
      }

      [data-site-stats]:not(.active) .active-badge {
        display: none;
      }

      button.reset {
        color: var(--danger-ink);
      }

      .confirm {
        min-height: 56px;
      }

      .confirm div {
        flex: 1;
      }

      .confirm small {
        display: block;
        font-size: 12px;
        line-height: 16px;
        color: var(--muted);
      }

      [data-has-stats="false"] .stats,
      [data-has-stats="true"] .first-run-hint,
      [data-enabled="false"] .first-run-hint {
        display: none;
      }

      /* Appearance */
      .appearance {
        display: flex;
        align-items: center;
        justify-content: space-between;
        min-height: 32px;
        padding-left: 12px;
      }

      .segments {
        display: flex;
        padding: 2px;
        border-radius: 16px;
        background: var(--fill);
      }

      .segments button {
        min-height: 28px;
        padding: 0 14px;
        border-radius: 14px;
        font-weight: 500;
      }

      .segments button[aria-pressed="true"] {
        background: var(--segment);
        box-shadow: var(--segment-shadow);
        font-weight: 600;
      }

      /* Hidden until the stored settings are rendered, so the popup never
         flashes its defaults. */
      html:not(.is-ready) body {
        opacity: 0;
      }
${REDUCED_MOTION_CSS}    </style>
  </head>
  <body>
    <main>
      <div class="header">
        <img src="../assets/icon.svg" alt="" />
        <span class="name">${APP_NAME}</span>
        <button class="version" id="changelog-link" type="button" title="What's new" aria-label="What's new in v${escapeHtml(version)}">v${escapeHtml(version)}<span class="badge new-badge">New</span></button>
      </div>

      <div class="hero">
        <div class="hero-top">
          <div>
            <h1 id="hero-title">Brainrot mode</h1>
            <p data-status-copy>No taps. No swipes. Just watch.</p>
          </div>
          <label class="switch">
            <input type="checkbox" id="enabled-toggle" role="switch" aria-labelledby="hero-title">
            <span class="track"><span class="thumb">${strokeIcon(CHECK, 16, 3)}</span></span>
          </label>
        </div>
        <div class="detected">
          ${strokeIcon(CHECK, 16, 3)}
          <span data-status-chip></span>
          <button class="pill" id="reload-tab" type="button" aria-label="Reload page">${strokeIcon(RELOAD, 13)}Reload</button>
        </div>
        <p class="first-run-hint detected">Let a video play to the end.</p>
      </div>

      <section class="section feeds" aria-labelledby="feeds-heading">
        <h2 class="label" id="feeds-heading" data-feeds-heading>This tab isn't a feed. Open one:</h2>
        <ul class="group">${feedLinks}
        </ul>
      </section>

      <section class="section stats" aria-labelledby="stats-heading">
        <h2 class="label" id="stats-heading">Videos watched</h2>
        <div class="group">
          <p class="row today"><strong data-today-count></strong><span data-today-copy></span></p>
          <button class="row separated" id="stats-toggle" type="button" aria-expanded="false" aria-controls="stats-list">${strokeIcon(CHEVRON, 14, 2.4, "chevron")}<b>All time by site</b><span class="end" data-total-count>0</span></button>
          <div class="separated" id="stats-list" hidden>
            <ul>${statsRows}
            </ul>
            <button class="row separated reset" id="reset-stats" type="button">Reset stats</button>
            <div class="row separated confirm" id="reset-confirm" role="group" aria-labelledby="reset-question" hidden>
              <div><b id="reset-question">Reset all stats?</b><small>You can't undo this.</small></div>
              <button class="pill" id="reset-cancel" type="button">Cancel</button>
              <button class="pill danger" id="reset-accept" type="button">Reset</button>
            </div>
          </div>
        </div>
      </section>

      <div class="appearance">
        <span id="appearance-label">Appearance</span>
        <div class="segments" role="group" aria-labelledby="appearance-label">
          <button type="button" data-theme-choice="auto" aria-pressed="true">Auto</button>
          <button type="button" data-theme-choice="light" aria-pressed="false">Light</button>
          <button type="button" data-theme-choice="dark" aria-pressed="false">Dark</button>
        </div>
      </div>
    </main>

    <script type="module" src="./index.js"></script>
  </body>
</html>
`;
}
