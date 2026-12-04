# SUNRAY — The Light, Shimmer, & Spear Motif

## Core Symbolism

The ambient visual system on the AthenaLib landing page is built around four interconnected elements:

- **The Sun** represents **knowledge** — the quiet, enduring source situated at the top-left origin (`#sun-origin-point`).
- **The Shimmer** represents **the spread of wisdom** — radiating outward from the sun as warm reddish-ochre arcs, slow classical typographic rays (`Latin`, `Old English`, and `Mixed`), and the opening poetic wave across the page.
- **Athena's Spear** represents **guidance and action** — receiving the incoming light at `#spear-contact-point`, lifting in recognition, and striking cleanly back to earth.
- **Each Spear Strike** creates **another wave of learning** (`#spear-base-ripple`) that spreads across the platform — turning passive illumination into active inquiry and shared discovery.

---

## Editorial Copy & Derivation

Both the hero quote and the footer tagline on the landing page are derived directly from this visual choreography:

### Athena-Themed Hero Quote
> *"Like light carried across the horizon, knowledge travels farther when guided by wisdom and put into action."*

- **Placement:** Hero section (`client/src/components/landing/HeroThreshold.tsx`), positioned directly beneath the primary actions (`Enter AthenaLib` and `Inspect Sample Index`) and above the horizontal divider leading into the `02 / EXPOSED-GRID INDEX PREVIEW` section.
- **Derivation:** Mirrors the full diagonal arc across the viewport:
  1. *Light carried across the horizon* → the Sun's expanding shimmer waves.
  2. *Knowledge travels farther* → the wide reach of the primary diagonal ray and opening poetic wave.
  3. *Guided by wisdom and put into action* → Athena's watchful presence and decisive spear strike.

### Footer Tagline
> *"A single spark of knowledge can inspire a lifetime of learning."*

- **Placement:** Landing page footer (`client/src/pages/LandingPage.tsx`).
- **Derivation:** Distills the first ambient pulse into a single statement — one initial spark from the Sun initiates a continuous, unhurried rhythm of shimmer waves, spear strikes, and enduring curiosity across the library.

---

## Implementation Map

- **Canvas & Choreography:** `client/src/components/landing/hero/AthenaSunAmbientCanvas.tsx`
  - Measures `#sun-origin-point`, `#sun-rim-edge-point`, and `#spear-contact-point` so Athena's spear lifts and strikes at the exact moment each expanding `power1.out` wave reaches it.
  - Supports `light`, `dark`, and `system` themes with 700ms GSAP cross-fades, `prefers-reduced-motion` static fallbacks, and tab-visibility pause/resume.
- **Sun & Typographic Rays:** `client/src/components/landing/hero/SunSilhouette.tsx`
  - Renders the quarter-sun rim and radial `<textPath>` rays masked with radial fade gradients.
- **Classical Fragments:** `client/src/components/landing/hero/classicalRaysText.ts`
  - Supplies curated `latin`, `oldEnglish`, and `mixed` inscriptions themed around light, wisdom, craft, and quiet strength.
- **Athena & Spear:** `client/src/components/landing/hero/AthenaSilhouette.tsx`
  - Houses `#athena-figure`, the independently animated `#athena-spear`, `#spear-contact-point`, and `#spear-base-ripple`.
- **Landing Integration:** `client/src/pages/LandingPage.tsx` & `client/src/components/landing/HeroThreshold.tsx`
  - Integrates the ambient canvas, Dawn/Dusk theme toggle (`ThemeToggleButton.tsx`), script selector (`TopIndexBar.tsx`), hero quote, and footer tagline.
