# Elara Vane — Folio 2026

A fictional UI/UX designer portfolio landing page. Dark editorial design with an
acid-lime accent, set in Syne, Space Grotesk and Instrument Serif.

![Tech](https://img.shields.io/badge/stack-vanilla%20JS%20·%20GSAP%20·%20Three.js%20·%20Lenis-d4ff4f)

## Highlights

- **WebGL hero** — a Three.js fragment shader (domain-warped fbm noise) renders a
  slowly flowing gradient field with acid filaments that bend toward the pointer.
- **Preloader** — counter + curtain reveal that hands off into a staggered hero intro.
- **Smooth scroll** — Lenis drives the scroll, synced to GSAP ScrollTrigger.
- **Pinned horizontal work gallery** on desktop (scrub + per-card parallax),
  graceful vertical stack on mobile.
- **Scroll choreography** — masked line reveals (SplitText), a word-by-word about
  statement scrub, stat counters, velocity-reactive marquee.
- **Micro-interactions** — custom cursor with contextual labels, magnetic CTA,
  full-screen clip-path menu, live Amsterdam clock.
- **Self-contained** — all libraries and fonts are vendored locally; no CDNs.
- **Accessible by default** — `prefers-reduced-motion` disables animation and shows
  content immediately; content renders without JS; semantic markup throughout.

## Run it

Any static server works:

```sh
python3 -m http.server 8080
# → http://localhost:8080
```

## Verify (headless Chromium)

```sh
npm install
node scripts/check.mjs   # screenshots + console-error + overflow checks
```

## Structure

```
index.html        markup (inline SVG project art)
css/style.css     design system, layout, responsive + reduced-motion rules
js/main.js        shader, Lenis/GSAP orchestration, interactions
vendor/           gsap, ScrollTrigger, SplitText, lenis, three (local builds)
fonts/            woff2 (Syne, Space Grotesk variable, Instrument Serif)
scripts/check.mjs Playwright smoke test
```
