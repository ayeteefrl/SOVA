# TradingCharts terminal vs SOVA /charts: gaps and integration plan

Written 2026-12-14.

## How this was checked

- TradingCharts: the public terminal as a signed-out guest, its public guide pages, and text in the JavaScript it
  sends to the browser. Signed-in features (indicator picker, script editor, orders, premium items) were not
  exercised; they come from the guide and bundle text.
- SOVA: the source code. `/charts` was not run for this comparison.
- Indicator gaps were matched by name, so treat those counts as approximate.

## Where you already stand

| | TradingCharts | SOVA |
|---|---|---|
| Built-in indicators | about 202 | 156 |
| Drawing tools | 87 | 85 plus 16 icon stamps |
| Chart types | 22 | 15 |
| Strategies | 50+ (marketing claim) | 22 |

SOVA also has things their pages did not show: watchlist import from a screenshot or spreadsheet, filings and
keyword alerts, shareholding and deals, a fundamentals scanner and custom indices.

## Missing from SOVA

Size: S is a contained change, M touches the engine and UI, L changes the app's structure or needs new data.

| Feature | What they do | Size |
|---|---|---|
| Bar replay | Pick a start bar, play or step at 0.1x to 10x, random start, finer step interval | M |
| Compare symbols | Overlay other symbols on the chart | M |
| Multi-chart layouts | Up to 8 charts; sync symbol, interval, crosshair, time, date range | L |
| Price and indicator alerts | Crossing, channel, % move conditions; expiry; sounds | M (in browser), L (server-side) |
| Replay trading | Simulated account on replayed prices, session report, CSV | L, after replay |
| Chart settings dialog | Candle colours, status line, scales, canvas, session | M |
| Object tree, Data Window | List and manage drawings and indicators; all values at the cursor | M |
| Templates | Saved indicator sets, drawing style templates, several named layouts | M |
| Command palette (Ctrl+K) | Search any action or tool | S |
| Go to date (Alt+G) | Jump to a date | S |
| Drawing ergonomics | Ctrl for strong magnet, Shift for angle lock, copy/paste, arrow-key nudge, multi-select | S to M |
| Scale and toolbar | Invert scale, undo/redo buttons, copy screenshot to clipboard | S |
| Chart types | HLC bars, volume candles, HLC area, high-low | S |
| Chart types | Time price opportunity, session volume profile as a chart type | M |
| Drawings | Anchored text, anchored note, arrow mark left and right, emoji and stickers | S |
| Intervals in the menu | Seconds (crypto only for you), 20m, 25m, 6h, 8h, 12h | S |
| Watchlist | Colour flags, Space to step through symbols, symbol panel with day range and news | S to M |
| Indicators | See below | S each |
| Option chain, OI profile, max pain | Option chain panel and OI on the chart | L |

### Indicators worth adding first

Popular with Indian intraday traders and computable from the bars you already load: CPR with pivots, opening range
breakout (with targets), previous day OHLC, VWAP bands and deviation, squeeze momentum, fair value gap, order
blocks, WaveTrend, VIX fix, Schaff trend cycle, EMA cross, MA cross, RS comparison vs index, intraday relative
volume, pocket pivot volume, ZigZag fib retracement, volume rate of change, standard error bands.

About 50 to 55 of their indicators have no name match in SOVA. That excludes their third-party "Dext" and
author-branded scripts.

## Recommended to leave out

- **Order placement, DOM, scalper.** Real orders need a broker API, order safety work and regulatory review.
- **OrderFlow footprint, CVD from real trades.** Needs buy/sell classified tick data. Your feeds do not supply it.
- **ChartScript editor and marketplace.** A scripting language, sandbox and moderation is a product of its own.

## Order of work

1. **Quick wins.** All the S rows except indicators. No server or saved-state changes of note. *Done 14 Dec 2026, except multi-select, stickers (emoji are in) and the watchlist's symbol panel with day range and news.*
2. **Indicators.** Add to `lib/hive/indicators/defs/`, written from the published formulas. Do not copy their code.
   Gate on `npm run hive:check-indicators` showing no new problems.
3. **Compare symbols.** `store.compare: string[]`, one line series each in `ChartEngine`, percent scale while active.
4. **Bar replay.**
5. **Alerts.** Start in the browser, reusing the toast and notification path in `lib/hive/alerts.ts`. They only fire
   while a Hive page is open; server-side alerts are a later, separate job.
6. **Settings, object tree, data window, templates.**
7. **Multi-chart layouts.**
8. **Replay trading**, then option chain if you want it (Upstox has an option-chain API; not tested with your token).

## Traps to design around

**Compare must use the main symbol's timestamps.** Lightweight Charts builds one time axis from all series.
`logicalOf` / `timeOfLogical` in `lib/hive/chart/engine.ts` assume it holds only the main symbol's bars. Adding
crypto bars to an NSE chart would add time slots and shift every drawing. Align compare data to the main bars first,
as `withSymbolInputs` already does.

**Replay can leak the future.** Cutting `this.bars` at the replay point is not enough:

- Lower-timeframe indicators: the last chart bar takes every later sub-bar (`end = Infinity` in `withSymbolInputs`).
- Higher-timeframe indicators: `loadMtf` fetches full history, so the forming bar already has its final values.
- Other-symbol inputs on a higher timeframe: the current bar can carry that period's final close.
- Live ticks: stop the live subscription during replay.

Cut or rebuild each of these from data up to the replay time, and test that values at bar N match a run on only the
first N bars. Refuse replay on Renko, line break, Kagi, point and figure and range.

**Multi-chart needs a state migration.** `lib/hive/store.ts` holds one `symbol`, `tf`, `type` and `indicators`. Move
them into `panes[]` with an active pane, and convert existing `terminal.state.v1:<userId>` saves so nobody loses
a layout. `Terminal.tsx` also passes tool and load events through `window`, which would reach every chart. The
data server allows 40 live charts per tab, so 8 panes fit.

**History length.** The engine loads 3000 bars. Go to date and replay further back need paging, within what each
data source returns.
