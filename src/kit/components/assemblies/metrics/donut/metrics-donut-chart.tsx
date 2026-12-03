import { ChartContainer, ChartDonut, ChartLabel } from '@patternfly/react-charts/victory';
import { chart_donut_label_subtitle_Fill } from '@patternfly/react-tokens/dist/esm/chart_donut_label_subtitle_Fill';
import { chart_donut_label_title_Fill } from '@patternfly/react-tokens/dist/esm/chart_donut_label_title_Fill';
import { chart_global_FontSize_sm } from '@patternfly/react-tokens/dist/esm/chart_global_FontSize_sm';
import { chart_global_FontSize_xs } from '@patternfly/react-tokens/dist/esm/chart_global_FontSize_xs';
import { t_global_font_weight_heading_bold } from '@patternfly/react-tokens/dist/esm/t_global_font_weight_heading_bold';
import type { CSSProperties, Ref } from 'react';

import { mergeClassNames } from 'kit/components/components.config';
import { lightwellConfig } from 'kit/lightwell.config';
import './metrics-donut-chart.css';

export type LwMetricsDonutDatum = {
  x: string;
  y: number;
};

const DEFAULT_PADDING = { bottom: 10, left: 10, right: 10, top: 10 };
const DEFAULT_TITLE_LINE_HEIGHT = 1.6;
// PF draws a 9px band when innerRadius is omitted. This share of the outer radius is the ring.
const RING_THICKNESS_RATIO = 0.14;
// Slim band for the outermost ring when three rings are stacked, so it doesn't dominate.
const OUTER_RING_THICKNESS_RATIO = 0.08;
// Widened main ring when an outer ring sits above it; paired with OUTER_RING_THICKNESS_RATIO
// so the main ring's inner edge (and thus the inner ring) lands where the 2-ring layout had it.
const MAIN_RING_THICKNESS_RATIO_WITH_OUTER = 0.2;
// Radial gap (px) between the outer ring's inner edge and the inner ring's outer edge.
const NESTED_RING_GAP = 6;

const getOuterRadius = (
  width: number,
  height: number,
  padding: { bottom?: number; left?: number; right?: number; top?: number },
): number =>
  Math.min(
    width - (padding.left ?? 0) - (padding.right ?? 0),
    height - (padding.top ?? 0) - (padding.bottom ?? 0),
  ) / 2;

// Radii for the ring at `index`, counting in from the outermost (0 = outermost). `ratios`
// gives each ring's band thickness (fraction of its own radius), outside-in; rings are
// separated by NESTED_RING_GAP px. Index 0 returns the full disc, so a single/outermost
// ring is unaffected.
const getBandRadii = (
  width: number,
  height: number,
  padding: { bottom?: number; left?: number; right?: number; top?: number },
  ratios: number[],
  index: number,
): { radius: number; innerRadius: number } => {
  let radius = getOuterRadius(width, height, padding);
  for (let i = 0; i < index; i += 1) {
    radius = radius * (1 - ratios[i]) - NESTED_RING_GAP;
  }
  radius = Math.max(radius, 1);
  return { radius, innerRadius: Math.max(radius * (1 - ratios[index]), 1) };
};

const DEFAULT_TITLE_STYLE: CSSProperties[] = [
  {
    fill: chart_donut_label_title_Fill.var,
    fontSize: chart_global_FontSize_xs.value * 3,
    fontWeight: t_global_font_weight_heading_bold.var,
  },
  {
    fill: chart_donut_label_subtitle_Fill.var,
    fontSize: chart_global_FontSize_sm.value,
  },
];

const DEFAULT_COLOR_SCALE = [
  lightwellConfig.colors.matchStatus.exact,
  lightwellConfig.colors.matchStatus.partial,
  lightwellConfig.colors.matchStatus.none,
];

export type LwMetricsDonutChartProps = {
  data: LwMetricsDonutDatum[];
  width: number;
  height: number;
  title: string;
  subTitle?: string;
  colorScale?: string[];
  ariaDesc?: string;
  allowTooltip?: boolean;
  getLabel?: (args: { datum: LwMetricsDonutDatum }) => string;
  /** Optional nested inner ring (e.g. a drill-down of one outer slice). */
  innerData?: LwMetricsDonutDatum[];
  innerColorScale?: string[];
  innerGetLabel?: (args: { datum: LwMetricsDonutDatum }) => string | null;
  innerAriaDesc?: string;
  /** Optional ring nested *outside* the main one (a second drill-down aligned under an outer slice). */
  outerData?: LwMetricsDonutDatum[];
  outerColorScale?: string[];
  outerGetLabel?: (args: { datum: LwMetricsDonutDatum }) => string | null;
  outerAriaDesc?: string;
  containerRef?: Ref<HTMLDivElement>;
  padding?: { bottom?: number; left?: number; right?: number; top?: number };
  className?: string;
};

/**
 * Kit **assembly** — PF `ChartDonut` harness for match / utilization metrics.
 * Call site owns series builders and resize measurement. Up to three concentric rings
 * share one center/SVG (outside-in: `outerData`, `data`, `innerData`); the center
 * title/subtitle live on the innermost ring and every ring uses `padAngle={0}`, so a
 * caller can align a ring's segments under an outer slice via transparent padding.
 */
export function LwMetricsDonutChart({
  data,
  width,
  height,
  title,
  subTitle,
  colorScale = DEFAULT_COLOR_SCALE,
  ariaDesc = 'Donut chart',
  allowTooltip = true,
  getLabel,
  innerData,
  innerColorScale,
  innerGetLabel,
  innerAriaDesc = 'Nested donut chart',
  outerData,
  outerColorScale,
  outerGetLabel,
  outerAriaDesc = 'Nested donut chart',
  containerRef,
  padding = DEFAULT_PADDING,
  className,
}: LwMetricsDonutChartProps) {
  const hasInnerRing = innerData != null && innerData.length > 0;
  const hasOuterRing = outerData != null && outerData.length > 0;
  const nested = hasInnerRing || hasOuterRing;

  // Outside-in band thicknesses for the rings actually present: a slim outer (CVE) ring and a
  // widened main ring when an outer ring is stacked, so the inner ring keeps its 2-ring position.
  const ringRatios = [
    ...(hasOuterRing ? [OUTER_RING_THICKNESS_RATIO] : []),
    hasOuterRing ? MAIN_RING_THICKNESS_RATIO_WITH_OUTER : RING_THICKNESS_RATIO,
    ...(hasInnerRing ? [RING_THICKNESS_RATIO] : []),
  ];
  const matchIndex = hasOuterRing ? 1 : 0;
  const matchRadii = getBandRadii(width, height, padding, ringRatios, matchIndex);

  const matchDonut = (
    <ChartDonut
      key='match'
      ariaDesc={ariaDesc}
      constrainToVisibleArea
      standalone={!nested}
      data={data}
      colorScale={colorScale}
      allowTooltip={allowTooltip}
      labels={allowTooltip && getLabel ? getLabel : undefined}
      padAngle={0}
      // Center labels move to the inner ring when one is present.
      title={hasInnerRing ? undefined : title}
      subTitle={hasInnerRing ? undefined : subTitle}
      titleComponent={
        <ChartLabel lineHeight={DEFAULT_TITLE_LINE_HEIGHT} style={DEFAULT_TITLE_STYLE} />
      }
      width={width}
      height={height}
      padding={padding}
      radius={matchRadii.radius}
      innerRadius={matchRadii.innerRadius}
    />
  );

  let chart = matchDonut;

  if (nested) {
    const outerRadii = getBandRadii(width, height, padding, ringRatios, 0);
    const innerRadii = getBandRadii(width, height, padding, ringRatios, matchIndex + 1);

    // Outside-in: outer (CVE) ring, main match ring, inner (partial) ring.
    const rings = [
      hasOuterRing ? (
        <ChartDonut
          key='outer'
          ariaDesc={outerAriaDesc}
          constrainToVisibleArea
          standalone={false}
          data={outerData}
          colorScale={outerColorScale}
          allowTooltip={allowTooltip}
          labels={allowTooltip && outerGetLabel ? outerGetLabel : undefined}
          padAngle={0}
          width={width}
          height={height}
          padding={padding}
          radius={outerRadii.radius}
          innerRadius={outerRadii.innerRadius}
        />
      ) : null,
      matchDonut,
      hasInnerRing ? (
        <ChartDonut
          key='inner'
          ariaDesc={innerAriaDesc}
          constrainToVisibleArea
          standalone={false}
          data={innerData}
          colorScale={innerColorScale}
          allowTooltip={allowTooltip}
          labels={allowTooltip && innerGetLabel ? innerGetLabel : undefined}
          padAngle={0}
          title={title}
          subTitle={subTitle}
          titleComponent={
            <ChartLabel lineHeight={DEFAULT_TITLE_LINE_HEIGHT} style={DEFAULT_TITLE_STYLE} />
          }
          width={width}
          height={height}
          padding={padding}
          radius={innerRadii.radius}
          innerRadius={innerRadii.innerRadius}
        />
      ) : null,
    ].filter((ring): ring is JSX.Element => ring !== null);

    chart = (
      <ChartContainer width={width} height={height}>
        {rings}
      </ChartContainer>
    );
  }

  return (
    <div ref={containerRef} className={mergeClassNames('lw-c-metrics-donut-chart', className)}>
      {chart}
    </div>
  );
}

export default LwMetricsDonutChart;
