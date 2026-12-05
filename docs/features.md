# Features

## Dashboard

The main page (`app/page.tsx`) combines market, map, risk, news, and knowledge sections in one real-time view.

## Market KPIs

- KPI cards show current values, change direction, and sparklines.
- The market drawer provides a larger chart and details for a selected KPI.
- Current live KPI IDs: Brent, world gold, 18K gold, Bitcoin, USDT/IRT, dollar index, vessel traffic.

## Map and Vessel Tracking

- MapLibre-based map centered on the Strait of Hormuz.
- AIS vessel features are rendered as map symbols.
- Vessel type filters, heatmap/routes/ports/terminals/risk-zone layers are available.
- Vessel details are shown from selected map features.
- The client sends viewport bbox updates so the server can subscribe to AIS data for the visible area.

## News Feed

- News is aggregated from GDELT and RSS feeds.
- Items include source, timestamp, category, and importance.
- A critical-news modal highlights critical items.
- Bilingual UI labels support Farsi/English display.

## Risk Panel

- Composite risk score (0-100) with level label.
- Contributor breakdown for the score.
- Risk history is kept in memory for charting.

## Knowledge Section

- Markdown-based bilingual content loaded from `public/note/`.
- Farsi/English content selection follows the UI locale.

## Layout and UX

- Farsi/RTL by default, English/LTR toggle.
- Light/dark theme support.
- Status ticker shows service/update state.
- Export controls support PNG export for map/dashboard sections.

## Real-Time Behavior

- Browser receives updates through `/ws/dashboard`.
- Initial snapshot is followed by incremental updates.
- The UI is designed to show loading states before data arrives and keep existing data visible during reconnects.
