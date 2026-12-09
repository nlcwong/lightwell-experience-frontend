# LwMetricsDonutChart

> **Status:** implementing · Unit roadmap: [`ROADMAP.md`](./ROADMAP.md) · Family: [`../ROADMAP.md`](../ROADMAP.md)

## Why it exists

Reusable donut metrics surface for match / utilization summaries. Lens (and
future products) pass series + title; chromatic defaults come from
`lightwellConfig.colors.matchStatus`.

## What it can do

| Capability              | Notes                                                                                                                                            |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Series                  | `{ x, y }[]`                                                                                                                                     |
| Center title / subtitle | PF ChartDonut                                                                                                                                    |
| Color scale             | Default match-status order; override via `colorScale`                                                                                            |
| Tooltips                | Optional `getLabel`                                                                                                                              |
| Nested inner ring       | Optional `innerData` / `innerColorScale` / `innerGetLabel` — a second concentric ring inside the main one (e.g. a drill-down of one outer slice) |
| Nested outer ring       | Optional `outerData` / `outerColorScale` / `outerGetLabel` — a third concentric ring outside the main one (a second drill-down, aligned under one outer slice) |
| Legend                  | Optional HTML list from `data` + `colorScale` (`showLegend`)                                                                                     |
| Legend placement        | `legendPosition`: `right`, `bottom`, or `responsive`                                                                                             |
| Responsive host         | Optional `containerRef` for call-site resize observer                                                                                            |

Call sites own series builders and resize measurement. Kit does not own product
slice catalogs.

## Related

- Stack: [`../stack/README.md`](../stack/README.md)
- Extract: [`../examples/lens-coverage-layout-extract.md`](../examples/lens-coverage-layout-extract.md)
