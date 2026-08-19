# Wanted: Outlaw Profile (vanilla HTML/CSS/JS)

A plain HTML/CSS/JS rebuild of the "Wanted" GraphQL profile dashboard —
no build step, no framework. Just open `index.html` in a browser (or serve
the folder with any static file server).

## Run it

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## What it does

- **Login** — POSTs HTTP Basic credentials to
  `https://learn.reboot01.com/api/auth/signin`, stores the returned JWT in
  `localStorage`.
- **Profile** — decodes the JWT to find the user id, then sends a single
  GraphQL query (plain field, `where`-filtered field, and a nested/aggregate
  field) to `https://learn.reboot01.com/api/graphql-engine/v1/graphql`.
- **Charts** — three hand-drawn inline SVG charts built with vanilla JS,
  no charting library:
  - XP over time (line + filled area, hoverable points with a tooltip)
  - XP by project (horizontal bars, hover highlight)
  - Pass/fail and audit ratio donuts (stacked `stroke-dasharray` circles)
- **Skills** — simple bar-list of your top skill percentages.

## Files

- `index.html` — page shell, loads Google Fonts (Rye + Special Elite), `styles.css`, and `lib/main.js` as an ES module.
- `styles.css` — all styling: the parchment "wanted poster" card, desert backdrop, form, stat grid, charts.
- `lib/auth.js` — sign-in, JWT storage/decoding, user id lookup.
- `lib/api.js` — GraphQL fetch wrapper and queries.
- `lib/derive.js` — turns raw GraphQL data into stats/points/bars for rendering.
- `lib/dom.js` — tiny DOM/SVG element helpers and XP formatting.
- `lib/charts.js` — the three inline SVG charts (XP over time, XP by project, ratio donuts) plus the piscine-attempts bar chart.
- `lib/main.js` — page rendering (login/profile/error views) and the app entry point.
- `assets/desert.jpg`, `assets/parchment.jpg` — background art.

No dependencies, no bundler — just a static file server.
