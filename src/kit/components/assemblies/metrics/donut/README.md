# LwMetricsDonutChart

> **Status:** implementing · Unit roadmap: [`ROADMAP.md`](./ROADMAP.md) · Family: [`../ROADMAP.md`](../ROADMAP.md)

## Why it exists

Reusable donut metrics surface for match / utilization summaries. Lens (and
future products) pass series + title; chromatic defaults come from
`lightwellConfig.colors.matchStatus`.

## What it can do

| Capability              | Notes                                                                                                                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Series                  | `{ x, y }[]`                                                                                                                                                                    |
| Center title / subtitle | PF ChartDonut                                                                                                                                                                   |
| Color scale             | Default match-status order; override via `colorScale`                                                                                                                           |
| Tooltips                | Optional `getLabel`                                                                                                                                                             |
| Nested inner ring       | Optional `innerData` / `innerColorScale` / `innerGetLabel` — a second concentric ring inside the main one (e.g. a drill-down of one outer slice)                                |
| Nested outer ring       | Optional `outerData` / `outerColorScale` / `outerGetLabel` — a third concentric ring _outside_ the main one (align its colored span under a main slice via transparent padding) |
| Responsive host         | Optional `containerRef` for call-site resize observer                                                                                                                           |

### Concentric ring layout

Up to three rings share one center/SVG, ordered outside-in: `outerData`, `data`, `innerData`.
Rings are bands separated by `NESTED_RING_GAP` px and can differ in thickness: when an `outerData`
ring is present it is slim (`OUTER_RING_THICKNESS_RATIO`) and the main ring widens
(`MAIN_RING_THICKNESS_RATIO_WITH_OUTER`) so it doesn't look dominated, while the inner ring keeps
its two-ring position; otherwise rings use `RING_THICKNESS_RATIO`. The center title/subtitle live on
the innermost present ring, and every ring uses `padAngle={0}`. With no `outerData` the main ring
stays the outermost band, so existing two-ring call sites are unchanged.
To align a ring's colored segments under one slice of the main ring, size its data so the ring's
total equals the main ring's total, bookended by transparent padding slices (unique `x` keys).

## Related

- Stack: [`../stack/README.md`](../stack/README.md)
- Extract: [`../examples/lens-coverage-layout-extract.md`](../examples/lens-coverage-layout-extract.md)
