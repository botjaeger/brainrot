# DESIGN.md

Visual rules for Brainrot's two surfaces. Code is the source of truth: when a value here and the CSS disagree, fix this file.

| Surface | Files | Tokens |
|---------|-------|--------|
| Extension pages (popup, "What's new") | `src/popup/popup-template.ts`, `src/changelog/changelog-template.ts` | `THEME_TOKENS_CSS` in `src/shared/page-html.ts` |
| Website (landing, privacy, terms) | `site/*.html`, `site/style.css` | `:root` in `site/style.css` |

Both share the brand: a warm yellow accent on a near-black ink and short, plain copy. The logo is the Hypnobrow mark: a gold tile, one heavy ink brow over half-shut eyes with spiral pupils. Its source is `assets/icon.svg`; `pnpm icons` renders the extension icons (`assets/icon-{16,32,48,128}.png`), the Chrome Web Store icon (`assets/store-icon-128.png`, 96 px artwork in 16 px padding) and the site's copies (`site/icon-32.png`, `site/logo.svg`). The popup (40px) and "What's new" (72px) pages show `assets/icon.svg` itself.

## Voice

- Short, warm, plain. "Just watch." beats "Seamless automated content progression".
- One term per thing: "videos", "feed", "switch on/off", "What's new".
- Say what happens, not how it is built. No jargon in user-facing text.
- Never claim more than the code does. Privacy and permission statements must match `manifest.json` and the stored settings.

## Extension pages

Colours come only from `THEME_TOKENS_CSS`; never hard-code a colour in a template. `data-theme` on `<html>` is the stored `theme`: `light`, `dark`, or `auto` (the default), which follows the system.

| Token | Light | Dark | Use |
|-------|-------|------|-----|
| `--bg` | `#fcfcf9` | `#121212` | Page background |
| `--group` | `#f2f2ed` | `#1f1f1f` | Grouped rows, the switch card when off |
| `--line` | black, 0.09 | white, 0.11 | Separators |
| `--ink` | `#1a1a1a` | `#f0f0f0` | Body text |
| `--muted` | `#646464` | `#a3a3a3` | Secondary text |
| `--accent-ink` | `#5c4b18` | `#ffc20a` | Accent as text |
| `--danger-ink` | `#c62828` | `#ff7a75` | Destructive actions (reset) |
| `--fill` / `--press` | black, 0.08 / 0.14 | white, 0.12 / 0.2 | Neutral buttons, hover / pressed |
| `--segment` | `#ffffff` | `#4a4a4a` | The chosen Appearance segment |
| `--hero-bg` / `--hero-text` | `#ffc20a` / `#1a1400` | same | The switch card when on, badges |

- Font: the system UI stack (`--font-main`). Extension pages load no web fonts.
- Popup width 400px, minimum 320px. Browsers cut a popup at 600px: every state fits, except stats opened away from a feed, which scrolls the opened rows into view.
- The switch card is gold only while Brainrot is on; off, it is a plain group.
- Away from a feed the popup lists the four feeds as links. Stats appear after the first counted video.
- Disclosures: the chevron leads its label, points right when closed and down when open.
- Gold (`--hero-bg`) is a fill, never text on the light ground: it fails contrast there. Use `--accent-ink` for accent text.
- Destructive actions take two steps (Reset stats asks "Reset all stats?" with Cancel and Reset).
- Collapsed content is `hidden`, so keyboard focus never lands on hidden controls.
- Motion stops under `prefers-reduced-motion: reduce` (`REDUCED_MOTION_CSS`).
- The site icons in the stats rows are our own solid glyphs in `currentColor`: a note (TikTok), a vertical player (YouTube Shorts), two people (Facebook Reels) and a camera (Instagram Reels).
- Icon-only buttons carry an `aria-label`; toggles expose their state (`aria-pressed`, `aria-expanded`, or a real checkbox).

## Website

Cream, yellow and charcoal, with a bold grotesque display face.

| Token | Value | Use |
|-------|-------|-----|
| `--cream` | `#f7f1e3` | Page background |
| `--sand` | `#efe5cf` | Alternate band (Get Brainrot), inline code |
| `--paper` | `#fffdf6` | Cards on cream |
| `--ink` / `--ink-2` / `--muted` | `#17150f` / `#36322b` / `#4f4a41` | Headings / body / secondary text |
| `--line` | `rgba(23, 21, 15, 0.12)` | Dividers |
| `--accent` / `--on-accent` | `#ffc20a` / `#1a1400` | Primary buttons, tiles, highlights |
| `--accent-ink` | `#5c4b18` | Accent as text on cream or sand ("Coming soon", "Last updated") |
| `--sticker` | `#ff6b3d` | The hero sticker and the pill dot only |
| `--night*` | `#17150f`, `#26231d`, `#f7f1e3`, `#cfc6b2` | Recordings band, the Open source card |

The website follows the system appearance; the dark values sit beside these in `:root`. Yellow, the sticker, the phone, the mode card and the popup replica keep their light colours in both. On dark, `.btn-ink` turns cream, except on the yellow card.

- Type: `--display` Bricolage Grotesque (800, tight tracking) for headings; `--body` Schibsted Grotesk for text, 17px/1.55. Both self-hosted via `@fontsource-variable`; never add a font CDN.
- Layout: content width `--wrap` 1200px with 24px side padding. Radius `--radius` 24px for cards, 999px for buttons and pills.
- Landing sections, in order: hero (the YouTube recording in a phone frame, the popup's Brainrot mode card, the Hands free sticker), the Works on strip, three numbered steps, the recordings band (one per supported site, 9:14 frames), What it does (a replica of the popup beside the four features), Get Brainrot (one card per browser), the questions, the Privacy and Open source cards, the final call to action, then "Like our work?" with a card for Lurk (`site/lurk.svg`, a copy of botjaeger/lurk's `icons/icon.svg`).
- The popup replica uses the extension's light tokens (`THEME_TOKENS_CSS`), not the website's; its counts are example numbers.
- Legal pages: a yellow "short version" box, then an "On this page" list beside a 760px text column (it stays in view and marks the current section; below 900px it folds); each `h2` sits in a `section` with an id the list links to.
- Buttons: `.btn-accent` (yellow) for the primary install action, `.btn-line` (outlined, same size) for the second one, `.btn-ink` on yellow and in cards, `.link-cta` for text links. The primary button targets the visitor's browser (`data-cta="primary"`), the secondary the other; the Get Brainrot cards keep their own store (`data-store`) (`main.ts`).
- Phones and tablets (`hover: none` and `pointer: coarse`) cannot run Brainrot: `.for-touch` replaces `.for-computer`, so they get "Send to my computer" (share sheet, else copy, else mail) and "View in ..." store links.
- Links hover to `--hover`; focus is a 3px ink outline (`:focus-visible`), never removed.
- Motion: hover lifts and turning chevrons only. Everything stops under `prefers-reduced-motion: reduce`.
- Recordings are muted looping mp4 with a jpg poster in `site/media/`, never GIFs. They play only while on screen, and the visitor can always stop them: a pause button in the hero, "Pause all" for the four recordings. Under reduced motion they start paused (`main.ts`).
- The site ships only files its pages reference (`publicDir: false`); `assets/` belongs to the extension. `404.html` links back home.
- Phone breakpoint at 560px: the header links fold into a Menu button, the recordings show two by two, section padding drops from 112px to 72px.

## Rules for both

- Every standalone link, button and summary is at least 44px tall; links inside running text are exempt. Exception: the popup is dense, so its controls are at least 24px in both dimensions (WCAG 2.2 target size).
- Text contrast at least 4.5:1, icons and outlines 3:1, in both themes.
- No horizontal scroll at 320px wide.
- No third-party requests: no font CDNs, no trackers. The website's only exception is Vercel Web Analytics, and only on `*.vercel.app`.
- Third-party names (YouTube, TikTok, Instagram, Facebook) appear only to say where Brainrot works; never their logos or styling.
