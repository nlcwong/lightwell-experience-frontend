# LwMetricsDonutChart — roadmap

**Scope:** this unit only — PF `ChartDonut` host, series API, colors, tooltips,
HTML legend, web container ref.  
**Not here:** Lens report types, coverage copy, stack chart, family inventory,
product slice catalogs (Beacon On Hold / In Pipeline, etc.).  
**Prerequisite:** this file + [`README.md`](./README.md) before unit `*.tsx`.

**Family:** [`../ROADMAP.md`](../ROADMAP.md) · Extract plan:
[`../examples/lens-coverage-layout-extract.md`](../examples/lens-coverage-layout-extract.md)

---

## Job

Configurable **donut / utilization** metrics surface. Pages pass series + labels;
kit owns PF chart harness and default match-status color scale.

**Host:** PatternFly Charts `ChartDonut` (Victory). Optional wrapping `div` for
resize-observer call sites (ref on container).

**Convention:** [PF Resize Observer](https://www.patternfly.org/components/charts/resize-observer#responsive-bullet-chart-with-wrapping-legend)
— call site measures width; unit renders at given `width` / `height`.

---

## Proposed API

```tsx
<LwMetricsDonutChart
  data={[
    { x: 'Exact match', y: 60 },
    { x: 'Partial match', y: 15 },
    { x: 'No match', y: 25 },
  ]}
  width={320}
  height={280}
  title='75%'
  subTitle='packages matched'
  containerRef={containerRef}
/>
```

| Prop                  | Role                                                |
| --------------------- | --------------------------------------------------- |
| `data`                | `{ x, y }[]` slices                                 |
| `width` / `height`    | Chart box                                           |
| `title` / `subTitle?` | Center labels                                       |
| `colorScale?`         | Default: match-status exact → partial → none        |
| `allowTooltip?`       | Default true                                        |
| `getLabel?`           | Tooltip label fn                                    |
| `innerData?`          | Optional nested inner-ring slices (`{ x, y }[]`)    |
| `innerColorScale?`    | Inner-ring colors (use `'transparent'` for padding) |
| `innerGetLabel?`      | Inner-ring tooltip label fn                         |
| `innerAriaDesc?`      | Inner-ring a11y description                         |
| `outerData?`          | Optional nested outer-ring slices (`{ x, y }[]`)    |
| `outerColorScale?`    | Outer-ring colors (use `'transparent'` for padding) |
| `outerGetLabel?`      | Outer-ring tooltip label fn                         |
| `outerAriaDesc?`      | Outer-ring a11y description                         |
| `showLegend?`         | HTML legend built from `data` + `colorScale`        |
| `legendPosition?`     | `'right'` (default) \| `'bottom'` \| `'responsive'` |
| `formatLegendLabel?`  | Row text override; default `${x}: ${y}`             |
| `legendAriaLabel?`    | Legend list name; defaults to `${ariaDesc} legend`  |
| `containerRef?`       | Web measure host                                    |
| `ariaDesc?`           | A11y                                                |

**Nested rings:** up to three concentric `ChartDonut`s share one center/SVG, ordered
outside-in: `outerData`, `data`, `innerData`. Each is a band separated by `NESTED_RING_GAP` px,
computed by `getBandRadii(…, ratios, index)` from the outermost in. Band thickness is per-ring:
with an `outerData` ring present it is slim (`OUTER_RING_THICKNESS_RATIO`) and the main ring widens
(`MAIN_RING_THICKNESS_RATIO_WITH_OUTER`), keeping the inner ring near its two-ring position;
otherwise `RING_THICKNESS_RATIO`. With no `outerData` the main ring stays outermost, so existing
one/two-ring call sites (and the legend) are unchanged. The center `title`/`subTitle` live on the
innermost present ring. Every ring uses `padAngle={0}` and the same `startAngle`/order, so a caller
can align a ring's colored segments under one slice of the main ring by padding that ring's series
(transparent segments, unique keys) to the same total. Kit stays generic — the caller owns the
series, colors, and alignment padding.

### Legend

The legend is an HTML `<ul>` rendered **inside the existing host** (no extra wrapper),
not PF's SVG legend. Rows come from the same `data` / `colorScale` the ring uses, so
there is no second series to keep in sync. A semantic list reads and reflows better
than SVG text, and the unit CSS owns layout (plain CSS, no `Flex` / `FlexItem`).

| `legendPosition` | Layout                                                         |
| ---------------- | -------------------------------------------------------------- |
| `right`          | Legend beside the ring                                         |
| `bottom`         | Legend under the ring                                          |
| `responsive`     | Beside the ring while it fits; wraps under it when it does not |

`responsive` is `flex-wrap`, not a media or container query. It follows the host's real
width, so it needs no breakpoint and no knowledge of where the donut is placed. A
container query was tried and rejected: an element cannot be restyled by its own
container query, and an inline-size container collapses a shrink-wrapped parent to its
minimum width, so it would never leave the "under the ring" layout in a card that sizes
itself from its content.

Legend and tooltips both show the same text. Pass one formatter to `getLabel` and
`formatLegendLabel` when you override it.

---

## Phases

| Phase | Deliverable                                                           | Done when |
| ----- | --------------------------------------------------------------------- | --------- |
| D0    | README + this roadmap                                                 | Docs      |
| D1    | Shell + defaults + unit test                                          | Green     |
| D2    | Barrel; Lens CoverageReport compose; thin Lens `MatchDonutChart` wrap | Replace   |
| D3    | HTML legend (`showLegend` / `legendPosition` / `formatLegendLabel`)   | Green     |
| D4    | Harness owns width measurement + aspect ratio (opt-in)                | Follow-up |
| D5    | Nested inner ring (`innerData` / `innerColorScale` / `innerGetLabel`) | Green     |
| D6    | Nested outer ring (`outerData` / `outerColorScale` / `outerGetLabel`) | Green     |

**Progress:** D0 → D2 in extract pass; D3 for the Beacon status summary; D5 for the Beacon
in-pipeline breakdown (inner ring under the In Pipeline slice); D6 for the Beacon severity breakdown
(outer ring under the In Lightwell Network slice).

**D4 (not started):** `useContainerWidth` and a height-from-width helper are repeated
at every donut call site (Lens coverage report, Lens summary block). Move them into
this unit once a second consumer needs them. Until then call sites pass `width` /
`height`.
