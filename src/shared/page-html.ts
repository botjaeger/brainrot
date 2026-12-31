// Build-time helpers shared by the extension pages generated as HTML strings
// (popup, changelog). `data-theme` on <html> is the stored setting: "light", "dark",
// or "auto", which follows the system.
const DARK_TOKENS = `
        --bg: #121212;
        --group: #1f1f1f;
        --line: rgba(255, 255, 255, 0.11);
        --ink: #f0f0f0;
        --muted: #a3a3a3;
        --accent-ink: #ffc20a;
        --danger-ink: #ff7a75;
        --fill: rgba(255, 255, 255, 0.12);
        --press: rgba(255, 255, 255, 0.2);
        --segment: #4a4a4a;
        color-scheme: dark;`;

export const THEME_TOKENS_CSS = `
      :root {
        --bg: #fcfcf9;
        --group: #f2f2ed;
        --line: rgba(0, 0, 0, 0.09);
        --ink: #1a1a1a;
        --muted: #646464;
        /* Accent as text or outline: gold fails contrast on the light ground. */
        --accent-ink: #5c4b18;
        --danger-ink: #c62828;
        --fill: rgba(0, 0, 0, 0.08);
        --press: rgba(0, 0, 0, 0.14);
        --segment: #ffffff;
        color-scheme: light;

        /* On the gold, the same in both themes. */
        --hero-bg: #ffc20a;
        --hero-text: #1a1400;
        --hero-fill: rgba(26, 20, 0, 0.12);
        --hero-press: rgba(26, 20, 0, 0.22);
        --switch-thumb: #ffffff;
        --segment-shadow: 0 1px 2px rgba(0, 0, 0, 0.18);

        --font-main: system-ui, -apple-system, "Segoe UI", sans-serif;
      }

      :root[data-theme="dark"] {${DARK_TOKENS}
      }

      @media (prefers-color-scheme: dark) {
        :root[data-theme="auto"] {${DARK_TOKENS}
        }
      }
`;

// Every transition and animation in the page templates stops for users who ask
// for less motion. Include it in each template that moves.
export const REDUCED_MOTION_CSS = `
      @media (prefers-reduced-motion: reduce) {
        *, *::before, *::after {
          animation: none !important;
          transition: none !important;
        }
      }
`;

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
