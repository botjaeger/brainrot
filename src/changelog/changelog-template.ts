import { APP_NAME } from "../shared/brand.js";
import {
  CHANGELOG,
  compareVersions,
  type ChangeKind,
  type ChangelogEntry,
} from "../shared/changelog.js";
import { escapeHtml, REDUCED_MOTION_CSS, THEME_TOKENS_CSS } from "../shared/page-html.js";

const KIND_LABELS: Record<ChangeKind, string> = {
  new: "New",
  improved: "Improved",
  fixed: "Fixed",
};

function formatDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

const CHANGE_KINDS = Object.keys(KIND_LABELS) as ChangeKind[];

function renderRelease(entry: ChangelogEntry, installed: string): string {
  const isInstalled = entry.version === installed;
  const date = entry.date
    ? `<time datetime="${escapeHtml(entry.date)}">${escapeHtml(formatDate(entry.date))}</time>`
    : "";
  const groups = CHANGE_KINDS.map((kind) => {
    const changes = entry.changes.filter((change) => change.kind === kind);
    if (changes.length === 0) return "";
    const items = changes
      .map((change) => `<li class="change">${escapeHtml(change.text)}</li>`)
      .join("");
    return `
          <h3 class="kind">${KIND_LABELS[kind]}</h3>
          <ul>${items}</ul>`;
  }).join("");

  return `
      <li class="release${isInstalled ? " is-installed" : ""}" data-release="${escapeHtml(entry.version)}">
        <div class="release-meta">
          <h2>Version ${escapeHtml(entry.version)}</h2>
          ${date}
          ${isInstalled ? '<span class="installed-badge">Installed</span>' : ""}
        </div>
        <div class="changes">${groups}
        </div>
      </li>`;
}

/** Releases past the newest few are folded away. */
const RECENT_RELEASES = 4;

function renderEarlier(entries: readonly ChangelogEntry[], installed: string): string {
  if (entries.length === 0) return "";
  const newest = entries[0].version;
  const oldest = entries[entries.length - 1].version;
  return `
      <details>
        <summary><svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>Earlier versions<span>${escapeHtml(newest === oldest ? newest : `${oldest} to ${newest}`)}</span></summary>
        <ol>${entries.map((entry) => renderRelease(entry, installed)).join("")}
        </ol>
      </details>`;
}

/**
 * Builds changelog/index.html. Only versions up to the installed one are
 * listed, so notes written ahead of a release stay hidden until it ships.
 */
export function createChangelogHtml({
  version,
  entries = CHANGELOG,
}: {
  version: string;
  entries?: readonly ChangelogEntry[];
}): string {
  const shown = entries.filter((entry) => compareVersions(entry.version, version) <= 0);
  const recent = shown
    .slice(0, RECENT_RELEASES)
    .map((entry) => renderRelease(entry, version))
    .join("");

  return `<!doctype html>
<html lang="en" data-theme="auto">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>What's new · ${escapeHtml(APP_NAME)}</title>
    <link rel="icon" href="../assets/icon-32.png" />
    <style>${THEME_TOKENS_CSS}
      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        background: var(--bg);
        color: var(--ink);
        font: 400 15px/22px var(--font-main);
        -webkit-font-smoothing: antialiased;
      }

      /* Hidden until the stored theme is applied, so dark users see no flash. */
      html:not(.is-ready) body {
        opacity: 0;
      }

      .page {
        max-width: 720px;
        margin: 0 auto;
        padding: 56px 24px 72px;
      }

      .masthead {
        display: flex;
        align-items: center;
        gap: 16px;
        margin-bottom: 40px;
      }

      .masthead img {
        flex: none;
        width: 64px;
        height: 64px;
      }

      .masthead p {
        margin: 0;
        color: var(--muted);
      }

      h1 {
        margin: 0;
        font-size: 34px;
        line-height: 41px;
        font-weight: 700;
        letter-spacing: -0.02em;
      }

      ol {
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .release {
        display: grid;
        grid-template-columns: 160px minmax(0, 1fr);
        gap: 24px;
        padding: 24px 0;
        border-top: 1px solid var(--line);
      }

      .release-meta {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 4px;
      }

      h2 {
        margin: 0;
        font-size: 17px;
        line-height: 22px;
        font-weight: 600;
      }

      time {
        font-size: 13px;
        line-height: 18px;
        color: var(--muted);
      }

      .installed-badge {
        margin-top: 4px;
        padding: 0 10px;
        border-radius: 10px;
        background: var(--hero-bg);
        color: var(--hero-text);
        font-size: 12px;
        line-height: 20px;
        font-weight: 600;
      }

      .kind {
        margin: 0 0 4px;
        font-size: 13px;
        line-height: 22px;
        font-weight: 600;
        color: var(--accent-ink);
      }

      ul + .kind {
        margin-top: 16px;
      }

      .changes ul {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin: 0;
        padding-left: 18px;
        list-style: disc;
      }

      .change::marker {
        color: var(--muted);
      }

      details {
        border-top: 1px solid var(--line);
      }

      summary {
        display: flex;
        align-items: center;
        gap: 10px;
        min-height: 44px;
        font-weight: 600;
        cursor: pointer;
        list-style: none;
      }

      summary::-webkit-details-marker {
        display: none;
      }

      summary svg {
        flex: none;
        transition: transform 0.2s ease;
      }

      details[open] summary svg {
        transform: rotate(90deg);
      }

      summary span {
        margin-left: auto;
        font-size: 13px;
        font-weight: 400;
        color: var(--muted);
      }

      summary:focus-visible {
        outline: 2px solid var(--ink);
        outline-offset: 2px;
        border-radius: 8px;
      }

      @media (max-width: 560px) {
        .page {
          padding-top: 32px;
        }

        .release {
          grid-template-columns: minmax(0, 1fr);
          gap: 12px;
        }

        .release-meta {
          flex-flow: row wrap;
          align-items: baseline;
          gap: 4px 12px;
        }

        .installed-badge {
          margin-top: 0;
        }
      }
${REDUCED_MOTION_CSS}    </style>
  </head>
  <body>
    <main class="page">
      <header class="masthead">
        <img src="../assets/icon.svg" alt="" />
        <div>
          <h1>What's new</h1>
          <p>${escapeHtml(APP_NAME)} ${escapeHtml(version)}</p>
        </div>
      </header>
      <ol>${recent}
      </ol>${renderEarlier(shown.slice(RECENT_RELEASES), version)}
    </main>
    <script type="module" src="./index.js"></script>
  </body>
</html>
`;
}
