# Riqueza — Demo interna (v1)

A clickable, front-end-only demo of **Riqueza** — a Spanish-native mobile investment + financial super-app for Spanish-speaking families in the U.S. This is a **pre-launch internal demo** so the founding team can *feel* how the product works in Spanish-native, on desktop, before we write production code.

- **No backend.** All data is either live from free public APIs (market + FX) or simulated client-side and persisted in `localStorage`. **No real money ever moves.**
- **Spanish only.** Every UI string is in Spanish (Latin American, informal `tú`). English appears only in code comments and this README.
- **Static.** Vanilla HTML + CSS + JS ES modules, no build step, no bundler. Deploys to GitHub Pages as-is.
- **Mobile feel on desktop.** The mobile app renders inside a centered phone frame.

---

## Quick start

```bash
# from the repo root
cd riqueza-demo
python3 -m http.server 8000
# open http://localhost:8000
```

That's it. No `npm install`, no build step. You can also open `index.html` directly via any static server (e.g. `npx http-server`, `php -S localhost:8000`).

The first time you load it you'll land on the onboarding flow (Bienvenida → Cuestionario → Banco → Fondeo). After that you'll see Tony's seeded dashboard. You can replay the onboarding any time from **Perfil → Reiniciar demo**.

---

## Adding a Finnhub API key (live market data)

The demo will quietly fall back to a static price snapshot if no key is configured. To turn on real quotes:

1. Get a free key at [https://finnhub.io/register](https://finnhub.io/register) (free tier is ~60 requests/min, which the cache stays under).
2. Open `config.js` and paste your key between the quotes:
   ```js
   export const FINNHUB_API_KEY = "your-key-here";
   ```
3. Reload the demo. The "Datos con retraso" badge will disappear and quotes will be live.

Quotes are cached for 60 seconds in `localStorage` to respect the free tier. If a request fails or returns 0, the app falls back to `/data/fallback-prices.json` without showing a broken UI.

---

## FX (USD → HNL) for remittances

The Enviar flow uses a free, no-key public FX endpoint (`open.er-api.com`). If it fails or is rate-limited, the app falls back to `/data/fx-fallback.json`.

To update the fallback rate (recommended every few weeks for demo realism):

```jsonc
// /data/fx-fallback.json
{
  "asOf": "2026-05-31",
  "base": "USD",
  "rates": {
    "HNL": 24.80   // ← update this number
  }
}
```

---

## Adding Seedance lesson videos (later)

Each Aprende lesson is driven by `/data/lessons.json`. To drop in a real video:

1. Add the `.mp4` to `/assets/videos/` using the filename listed in `lessons.json` (e.g. `leccion-01.mp4`).
2. (Optional) Add Spanish captions next to it as `.es.vtt`, e.g. `leccion-01.es.vtt`.
3. Reload. The branded placeholder hides itself automatically once the video loads.

The default `videoSrc` and `captions` paths are already set in `lessons.json`. You can also change them per lesson:

```jsonc
{
  "id": "leccion-01",
  "videoSrc": "assets/videos/leccion-01.mp4",
  "captions": "assets/videos/leccion-01.es.vtt",
  "poster": ""
}
```

If a file is missing or 404s, the placeholder stays visible — the UI never breaks.

---

## Where to edit Tony's seed data

`/data/tony.json` is the single source of truth for the post-onboarding demo state — name, city, balance, holdings, recipient (Doña Marta), streak, etc. Tweak anything in there to change what the dashboard looks like for the team review.

It gets loaded into state when the user finishes the Fondear step (or when "Reiniciar demo" is run).

---

## Deploying to GitHub Pages

There's no build step, so deploy is just:

1. Push this repo (or a subdirectory containing only the `riqueza-demo/` files) to GitHub.
2. In repo Settings → Pages, set the source to the branch and folder containing `index.html`.
3. Wait ~30 seconds. GitHub gives you a URL like `https://<you>.github.io/<repo>/`.

If you publish from a subdirectory (e.g. `/riqueza-demo/`), the URL is `https://<you>.github.io/<repo>/riqueza-demo/`. All paths are relative, so it just works.

---

## File map

```
riqueza-demo/
  index.html                  # phone frame + mount points
  config.js                   # Finnhub key, FX endpoint, TTLs
  css/
    tokens.css                # palette, type scale, spacing, radii, motion
    base.css                  # reset, typography, phone frame, layout
    components.css            # buttons, cards, tab bar, inputs, sheets, chart, etc.
  js/
    app.js                    # bootstrap + hash router
    state.js                  # central store + localStorage persistence
    format.js                 # es-US money/date/share/pct helpers + html`` tag
    api/
      market.js               # Finnhub + in-memory/disk cache + static fallback
      fx.js                   # USD→HNL live + fallback
    components/
      tabBar.js               # 5 bottom tabs
      chart.js                # warm growth chart + sparkline + compound projection
      sheet.js                # bottom sheet + center modal
      toast.js                # tiny confirmation toast
      confetti.js             # brief tasteful papel-picado burst
      videoPlayer.js          # graceful video w/ placeholder fallback
      progressPath.js         # "El camino" milestones
    screens/
      bienvenida.js
      idoneidad.js            # 5-question suitability quiz
      resultado.js            # perfil + cartera sugerida + proyección
      conectarBanco.js
      fondear.js
      inicio.js               # dashboard
      invertir.js             # explorar + detail + comprar + cartera
      aprende.js              # library + lesson player + ¿entendiste?
      enviar.js               # remittances (USD → HNL)
      tarjeta.js              # apply + card visual + cashback auto-invest
      perfil.js               # profile + reiniciar demo
  data/
    tony.json                 # seed user/state for post-onboarding
    tickers.json              # curated instruments (no speculation)
    fallback-prices.json      # market snapshot when live fails
    fx-fallback.json          # USD→HNL fallback
    lessons.json              # Aprende manifest (drives video slots)
  assets/
    fonts/                    # (optional self-hosting; Google Fonts CDN is default)
    img/                      # warm SVG illustrations
    videos/                   # drop Seedance .mp4 + .vtt files here
```

---

## Brand notes (for anyone touching the code)

- **Voice:** `tú`, warm, plain Spanish, like a trusted tío/tía who understands money. Never `usted`. No FOMO, no urgency, no countdowns, no "hot stocks", no gambling/lottery language.
- **Mantra running through the whole app:** *"Invertir no es apostar: es sembrar hoy para cosechar mañana."*
- **Palette:** Hueso (background), Barro (primary brand), Oro (prosperity), Selva (trust anchor), Café (text). Celebration accents (Cielo/Fiesta/Triunfo) only at real milestones, briefly.
- **Type:** Piazzolla (serif) for emotional headlines + the wordmark. Archivo (sans) for everything else, with tabular lining numerals for money/figures.
- **Charts:** calm, warm-graded growth — sembrar/cosechar, never blinking tickers. Gains/losses always shown with **icon + label + color**, never color alone.
- **Imagery to avoid:** cold neon, money piles, flags, lone-hustle Wall-Street vibes, generic stock clichés.

A complete copy bank (approved Spanish microcopy) lives in the original product brief; the strings in this codebase already match.

---

## What's intentionally not here

This is a demo, not a working product:

- No real auth, KYC, custody, ACH, or settlement.
- No real broker integration — purchases just move numbers in `localStorage`.
- No real remittance rail — the "En camino → Entregado" state flips on a timer.
- No A/B testing, telemetry, or analytics.
- No tests. The whole point is "let the team feel it", quickly.

When it's time to build production, we lift the screens, copy, and brand system out and rebuild the data layer on real infrastructure.
