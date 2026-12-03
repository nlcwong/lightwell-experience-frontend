# LwMetricsDonutChart — roadmap

**Scope:** this unit only — PF `ChartDonut` host, series API, colors, tooltips,
web container ref.  
**Not here:** Lens report types, coverage copy, stack chart, family inventory.  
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
| `containerRef?`       | Web measure host                                    |
| `ariaDesc?`           | A11y                                                |

**Nested rings:** up to three concentric `ChartDonut`s share one center/SVG, ordered
outside-in: `outerData`, `data`, `innerData`. Each is a band separated by `NESTED_RING_GAP` px,
computed by `getBandRadii(…, ratios, index)` from the outermost in. Band thickness is per-ring:
with an `outerData` ring present it is slim (`OUTER_RING_THICKNESS_RATIO`) and the main ring widens
(`MAIN_RING_THICKNESS_RATIO_WITH_OUTER`), keeping the inner ring at its two-ring position; otherwise
`RING_THICKNESS_RATIO`. With no `outerData` the main ring stays outermost so existing two-ring call
sites are unchanged.
The center `title`/`subTitle` live on the innermost present ring. Every ring uses `padAngle={0}`
and the same `startAngle`/order, so a caller can align a ring's colored segments under one slice
of the main ring by padding that ring's series (transparent segments, unique keys) to the same
total. Kit stays generic — the caller owns series, colors, and alignment padding.

---

## Phases

| Phase | Deliverable                                                           | Done when |
| ----- | --------------------------------------------------------------------- | --------- |
| D0    | README + this roadmap                                                 | Docs      |
| D1    | Shell + defaults + unit test                                          | Green     |
| D2    | Barrel; Lens CoverageReport compose; thin Lens `MatchDonutChart` wrap | Replace   |

**Progress:** D0 → D2 in extract pass.
